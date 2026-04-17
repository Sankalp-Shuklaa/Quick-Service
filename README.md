# Quick Service - On-Demand Home Services Platform

An Indian-localized home services booking platform built with React, Express, and SQLite/SQL.

## Features
- **Indian Culture Context**: Prices in Indian Rupees (₹), verified professional verification tips.
- **Provider Hub & Calendar**: Detailed dashboard for service providers with a visual booking calendar (Confirmed and Pending slots).
- **Location Based Search**: Search providers by specific areas or cities.
- **On-Demand Booking**: Real-time availability checks and conflict prevention.
- **Admin Analytics**: Comprehensive monitoring of revenue, user roles, and service demand.

## Tech Stack
- **Frontend**: React, TypeScript, Tailwind CSS, Framer Motion, Lucide Icons, Chart.js.
- **Backend**: Node.js, Express.js.
- **Database**: SQLite (Ready for MySQL/MongoDB migration).

---

## Local Setup Instructions

### 1. Requirements
- Node.js (v18 or higher)
- VS Code

### 2. Installation
1. Clone or download the project.
2. Open the directory in VS Code.
3. Open the terminal and run:
   ```bash
   npm install
   ```

### 3. Database Configuration

#### For MySQL (Production Ready)
If you wish to switch from the default SQLite to MySQL:
1. Install MySQL locally or use a cloud provider.
2. Install `mysql2` package: `npm install mysql2`
3. Update `server.ts`:
   - Replace the `sqlite` import with `mysql2/promise`.
   - Update the `db` initialization to use `mysql.createConnection({ host, user, password, database })`.
   - Ensure the SQL syntax matches (most of the queries in `server.ts` are standard SQL).

#### For MongoDB (Alternative)
1. Install MongoDB.
2. Install `mongoose`: `npm install mongoose`
3. Define schemas for `User`, `Booking`, `Review`, and `Notification`.
4. Update `server.ts` routes to use Mongoose models (`User.find()`, `Booking.save()`, etc.).

### 4. Running the Project
```bash
npm run dev
```
The application will be accessible at `http://localhost:3000`.

---

## Project Structure
- `/src`: React Frontend
  - `/components`: UI Views (Dashboards, Booking, Auth)
  - `/context`: Global state (Auth and Notifications)
  - `/lib`: API client and constants
- `server.ts`: Express backend and Database logic
- `database.sqlite`: Local persistent storage

## Indian Context Notes
- Currency is strictly displayed in **₹ (INR)**.
- **No ampersands (&)** are used in professional UI text to maintain formal Indian standards.
- Location inputs explicitly suggest Indian cities.

---
Quick Service - Built for the Indian Modern Home.
