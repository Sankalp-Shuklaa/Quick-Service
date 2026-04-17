import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import sqlite3 from "sqlite3";
import { open } from "sqlite";
import cors from "cors";

const __dirname = path.resolve();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Database setup (SQLite as a local surrogate for SQL)
  const db = await open({
    filename: "./database.sqlite",
    driver: sqlite3.Database,
  });

  // Initialize tables
  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT,
      email TEXT UNIQUE,
      phone TEXT,
      role TEXT,
      passwordHash TEXT,
      location TEXT,
      category TEXT,
      experience INTEGER,
      rating REAL,
      hourlyRate INTEGER,
      status TEXT,
      totalBookings INTEGER,
      totalEarned INTEGER,
      aadharNumber TEXT,
      passportPhoto TEXT,
      aadharPhoto TEXT,
      isApproved INTEGER DEFAULT 0,
      declineReason TEXT,
      loyaltyPoints INTEGER DEFAULT 0,
      tier TEXT DEFAULT 'Bronze',
      language TEXT DEFAULT 'en',
      createdAt TEXT
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      userId TEXT,
      providerId TEXT,
      providerName TEXT,
      service TEXT,
      date TEXT,
      timeSlot TEXT,
      totalCost INTEGER,
      status TEXT,
      reviewed INTEGER DEFAULT 0,
      isUrgent INTEGER DEFAULT 0,
      beforePhoto TEXT,
      afterPhoto TEXT,
      recurringGroupId TEXT,
      hours INTEGER,
      materialsCost INTEGER,
      isWeekend INTEGER DEFAULT 0,
      isEmergency INTEGER DEFAULT 0,
      createdAt TEXT
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      bookingId TEXT,
      userId TEXT,
      providerId TEXT,
      rating INTEGER,
      comment TEXT,
      date TEXT
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      userId TEXT,
      message TEXT,
      type TEXT,
      read INTEGER DEFAULT 0,
      timestamp TEXT
    );

    -- Migration check: ensure new columns exist for existing databases
    PRAGMA table_info(users);
  `);

  // Migration: Add columns if they don't exist
  const columns = await db.all("PRAGMA table_info(users)");
  const colNames = columns.map(c => c.name);
  if (!colNames.includes('aadharNumber')) await db.exec("ALTER TABLE users ADD COLUMN aadharNumber TEXT");
  if (!colNames.includes('passportPhoto')) await db.exec("ALTER TABLE users ADD COLUMN passportPhoto TEXT");
  if (!colNames.includes('aadharPhoto')) await db.exec("ALTER TABLE users ADD COLUMN aadharPhoto TEXT");
  if (!colNames.includes('isApproved')) await db.exec("ALTER TABLE users ADD COLUMN isApproved INTEGER DEFAULT 0");
  if (!colNames.includes('declineReason')) await db.exec("ALTER TABLE users ADD COLUMN declineReason TEXT");
  if (!colNames.includes('loyaltyPoints')) await db.exec("ALTER TABLE users ADD COLUMN loyaltyPoints INTEGER DEFAULT 0");
  if (!colNames.includes('tier')) await db.exec("ALTER TABLE users ADD COLUMN tier TEXT DEFAULT 'Bronze'");
  if (!colNames.includes('language')) await db.exec("ALTER TABLE users ADD COLUMN language TEXT DEFAULT 'en'");

  // Bookings migration
  const bColumns = await db.all("PRAGMA table_info(bookings)");
  const bColNames = bColumns.map(c => c.name);
  if (!bColNames.includes('isUrgent')) await db.exec("ALTER TABLE bookings ADD COLUMN isUrgent INTEGER DEFAULT 0");
  if (!bColNames.includes('beforePhoto')) await db.exec("ALTER TABLE bookings ADD COLUMN beforePhoto TEXT");
  if (!bColNames.includes('afterPhoto')) await db.exec("ALTER TABLE bookings ADD COLUMN afterPhoto TEXT");
  if (!bColNames.includes('recurringGroupId')) await db.exec("ALTER TABLE bookings ADD COLUMN recurringGroupId TEXT");
  if (!bColNames.includes('hours')) await db.exec("ALTER TABLE bookings ADD COLUMN hours INTEGER");
  if (!bColNames.includes('materialsCost')) await db.exec("ALTER TABLE bookings ADD COLUMN materialsCost INTEGER");
  if (!bColNames.includes('isWeekend')) await db.exec("ALTER TABLE bookings ADD COLUMN isWeekend INTEGER DEFAULT 0");
  if (!bColNames.includes('isEmergency')) await db.exec("ALTER TABLE bookings ADD COLUMN isEmergency INTEGER DEFAULT 0");

  // Seed Admin if not exists
  const admin = await db.get("SELECT * FROM users WHERE email = 'admin@quickservice.com'");
  if (!admin) {
    const adminId = 'u_admin';
    const pwdHash = btoa('Admin@123' + '_qs_salt');
    await db.run(
      `INSERT INTO users (id, name, email, phone, role, passwordHash, location, isApproved, createdAt) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [adminId, 'Executive Admin', 'admin@quickservice.com', '+91 000 000 0000', 'admin', pwdHash, 'New Delhi, India', 1, new Date().toISOString()]
    );
  }

  // Seed a sample provider
  const sampleP = await db.get("SELECT * FROM users WHERE email = 'provider@quickservice.com'");
  if(!sampleP) {
     const pId = 'p_sample';
     const pwdHash = btoa('Provider@123' + '_qs_salt');
     await db.run(
       `INSERT INTO users (id, name, email, phone, role, passwordHash, location, category, experience, rating, hourlyRate, status, totalBookings, totalEarned, isApproved, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
       [pId, 'Rajesh Sharma', 'provider@quickservice.com', '+91 98765 43210', 'provider', pwdHash, 'Mumbai, Maharashtra', 'Plumber', 8, 4.8, 450, 'Online', 0, 0, 1, new Date().toISOString()]
     );
  }

  app.use(cors());
  app.use(express.json({ limit: '10mb' }));

  // API Routes
  app.get("/api/users", async (req, res) => {
    const users = await db.all("SELECT * FROM users");
    res.json(users.map(u => ({ ...u, isApproved: Boolean(u.isApproved) })));
  });

  app.post("/api/users", async (req, res) => {
    const user = req.body;
    await db.run(
      `INSERT INTO users (id, name, email, phone, role, passwordHash, location, category, experience, rating, hourlyRate, status, totalBookings, totalEarned, aadharNumber, passportPhoto, aadharPhoto, isApproved, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [user.id, user.name, user.email, user.phone, user.role, user.passwordHash, user.location, user.category, user.experience, user.rating, user.hourlyRate, user.status, user.totalBookings, user.totalEarned, user.aadharNumber, user.passportPhoto, user.aadharPhoto, user.isApproved ? 1 : 0, user.createdAt]
    );
    res.status(201).json(user);
  });

  app.put("/api/users/:id", async (req, res) => {
    const { id } = req.params;
    const user = req.body;
    
    const existing = await db.get("SELECT * FROM users WHERE id = ?", [id]);
    if (!existing) return res.status(404).json({ error: "User not found" });

    const updated = { ...existing, ...user };

    await db.run(
      `UPDATE users SET name=?, phone=?, location=?, category=?, experience=?, rating=?, hourlyRate=?, status=?, totalBookings=?, totalEarned=?, isApproved=? WHERE id=?`,
      [updated.name, updated.phone, updated.location, updated.category, updated.experience, updated.rating, updated.hourlyRate, updated.status, updated.totalBookings, updated.totalEarned, updated.isApproved ? 1 : 0, id]
    );
    res.json({ ...updated, isApproved: Boolean(updated.isApproved) });
  });

  app.post("/api/users/:id/approve", async (req, res) => {
    const { id } = req.params;
    await db.run("UPDATE users SET isApproved = 1, declineReason = NULL WHERE id = ?", [id]);
    const user = await db.get("SELECT * FROM users WHERE id = ?", [id]);
    res.json({ ...user, isApproved: true });
  });

  app.post("/api/users/:id/decline", async (req, res) => {
    const { id } = req.params;
    const { reason } = req.body;
    await db.run("UPDATE users SET isApproved = 0, declineReason = ? WHERE id = ?", [reason, id]);
    const user = await db.get("SELECT * FROM users WHERE id = ?", [id]);
    res.json({ ...user, isApproved: false, declineReason: reason });
  });

  app.get("/api/bookings", async (req, res) => {
    const bookings = await db.all("SELECT * FROM bookings");
    res.json(bookings);
  });

  app.post("/api/bookings", async (req, res) => {
    const booking = req.body;
    await db.run(
      `INSERT INTO bookings (id, userId, providerId, providerName, service, date, timeSlot, totalCost, status, isUrgent, recurringGroupId, hours, materialsCost, isWeekend, isEmergency, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [booking.id, booking.userId, booking.providerId, booking.providerName, booking.service, booking.date, booking.timeSlot, booking.totalCost, booking.status, booking.isUrgent ? 1 : 0, booking.recurringGroupId, booking.hours, booking.materialsCost, booking.isWeekend ? 1 : 0, booking.isEmergency ? 1 : 0, booking.createdAt]
    );

    // Update loyalty points
    if (booking.status === 'Completed') {
       await db.run("UPDATE users SET loyaltyPoints = loyaltyPoints + ? WHERE id = ?", [Math.floor(booking.totalCost), booking.userId]);
       const user = await db.get("SELECT loyaltyPoints FROM users WHERE id = ?", [booking.userId]);
       let newTier = 'Bronze';
       if (user.loyaltyPoints > 5000) newTier = 'Gold';
       else if (user.loyaltyPoints > 2000) newTier = 'Silver';
       await db.run("UPDATE users SET tier = ? WHERE id = ?", [newTier, booking.userId]);
    }

    res.status(201).json(booking);
  });

  app.put("/api/bookings/:id", async (req, res) => {
    const { id } = req.params;
    const booking = req.body;
    await db.run(
      `UPDATE bookings SET status=?, reviewed=?, beforePhoto=?, afterPhoto=? WHERE id=?`,
      [booking.status, booking.reviewed ? 1 : 0, booking.beforePhoto, booking.afterPhoto, id]
    );

    // Points update on completion if not already awarded
    if (booking.status === 'Completed') {
       const b = await db.get("SELECT * FROM bookings WHERE id = ?", [id]);
       await db.run("UPDATE users SET loyaltyPoints = loyaltyPoints + ? WHERE id = ?", [Math.floor(b.totalCost), b.userId]);
       const user = await db.get("SELECT loyaltyPoints FROM users WHERE id = ?", [b.userId]);
       let newTier = 'Bronze';
       if (user.loyaltyPoints > 10000) newTier = 'Gold';
       else if (user.loyaltyPoints > 5000) newTier = 'Silver';
       await db.run("UPDATE users SET tier = ? WHERE id = ?", [newTier, b.userId]);
    }

    res.json(booking);
  });

  app.post("/api/bookings/sos", async (req, res) => {
    const { userId, userName, location } = req.body;
    
    // Find nearest provider (simulated by finding first online available provider)
    const provider = await db.get("SELECT * FROM users WHERE role = 'provider' AND status = 'Online' AND isApproved = 1 LIMIT 1");
    
    if (!provider) {
      return res.status(404).json({ error: "No available providers for emergency SOS." });
    }

    const bookingId = 'SOS-' + Date.now();
    const rate = (provider.hourlyRate || 500) * 2; // SOS 2x pricing
    
    const newBooking = {
      id: bookingId,
      userId,
      providerId: provider.id,
      providerName: provider.name,
      service: provider.category + ' (Emergency)',
      date: new Date().toISOString().split('T')[0],
      timeSlot: 'Emergency SOS',
      totalCost: rate,
      status: 'Confirmed', // SOS is auto-confirmed
      isUrgent: 1,
      isEmergency: 1,
      createdAt: new Date().toISOString()
    };

    await db.run(
      `INSERT INTO bookings (id, userId, providerId, providerName, service, date, timeSlot, totalCost, status, isUrgent, isEmergency, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [newBooking.id, newBooking.userId, newBooking.providerId, newBooking.providerName, newBooking.service, newBooking.date, newBooking.timeSlot, newBooking.totalCost, newBooking.status, 1, 1, newBooking.createdAt]
    );

    res.status(201).json(newBooking);
  });

  app.get("/api/notifications/:userId", async (req, res) => {
    const { userId } = req.params;
    const notifs = await db.all("SELECT * FROM notifications WHERE userId = ? ORDER BY timestamp DESC", [userId]);
    res.json(notifs);
  });

  app.post("/api/notifications", async (req, res) => {
    const notif = req.body;
    await db.run(
      `INSERT INTO notifications (id, userId, message, type, timestamp) VALUES (?, ?, ?, ?, ?)`,
      [notif.id, notif.userId, notif.message, notif.type, notif.timestamp]
    );
    res.status(201).json(notif);
  });

  app.put("/api/notifications/read-all/:userId", async (req, res) => {
    const { userId } = req.params;
    await db.run("UPDATE notifications SET read = 1 WHERE userId = ?", [userId]);
    res.json({ success: true });
  });

  app.get("/api/reviews/:providerId", async (req, res) => {
    const { providerId } = req.params;
    const reviews = await db.all("SELECT * FROM reviews WHERE providerId = ?", [providerId]);
    res.json(reviews);
  });

  app.post("/api/reviews", async (req, res) => {
    const review = req.body;
    await db.run(
      `INSERT INTO reviews (id, bookingId, userId, providerId, rating, comment, date) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [review.id, review.bookingId, review.userId, review.providerId, review.rating, review.comment, review.date]
    );
    res.status(201).json(review);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
