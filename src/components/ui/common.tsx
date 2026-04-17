import React from 'react';
import { Star, StarHalf } from 'lucide-react';

export const StarRating: React.FC<{ rating: number, size?: number }> = ({ rating, size = 16 }) => {
  const fullStars = Math.floor(rating);
  const hasHalfStar = rating % 1 >= 0.5;
  const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

  return (
    <div className="flex items-center gap-0.5 text-amber-400">
      {[...Array(fullStars)].map((_, i) => (
        <Star key={`f-${i}`} size={size} fill="currentColor" />
      ))}
      {hasHalfStar && <StarHalf size={size} fill="currentColor" />}
      {[...Array(emptyStars)].map((_, i) => (
        <Star key={`e-${i}`} size={size} />
      ))}
      <span className="ml-1 text-xs font-medium text-slate-500">({rating.toFixed(1)})</span>
    </div>
  );
};

export const Badge: React.FC<{ children: React.ReactNode, variant?: 'primary' | 'success' | 'warning' | 'error' | 'info' | 'slate' }> = ({ children, variant = 'slate' }) => {
  const variants = {
    primary: 'bg-blue-100 text-blue-700',
    success: 'bg-emerald-100 text-emerald-700',
    warning: 'bg-amber-100 text-amber-700',
    error: 'bg-rose-100 text-rose-700',
    info: 'bg-sky-100 text-sky-700',
    slate: 'bg-slate-100 text-slate-700'
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${variants[variant]}`}>
      {children}
    </span>
  );
};
