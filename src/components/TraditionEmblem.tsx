import React from 'react';
import { PrayerTraditionKey } from '../types/poetry';

interface TraditionEmblemProps {
  tradition: PrayerTraditionKey;
  className?: string;
}

export const TraditionEmblem: React.FC<TraditionEmblemProps> = ({
  tradition,
  className = 'w-4 h-4',
}) => {
  switch (tradition) {
    case 'hindu':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 3C14 6.5 14.5 9.5 12 13C9.5 9.5 10 6.5 12 3Z"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <path
            d="M5 10C8.5 10.5 10.5 12.2 12 14.5C8.5 15 6 13.5 5 10Z"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <path
            d="M19 10C15.5 10.5 13.5 12.2 12 14.5C15.5 15 18 13.5 19 10Z"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <path d="M4 18C8 16.5 16 16.5 20 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'sikh':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="6.5" stroke="currentColor" strokeWidth="1.6" />
          <path d="M12 3V21" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M6.5 7.5C5 10 5 14 6.5 16.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M17.5 7.5C19 10 19 14 17.5 16.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'sufi':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M14.5 4.5A7.5 7.5 0 1 0 19.5 16.5A6 6 0 1 1 14.5 4.5Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="16.5" cy="8.5" r="1.3" fill="currentColor" />
        </svg>
      );
    case 'christian':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 4V20" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M6.5 9.5H17.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case 'buddhist':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="7.5" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="12" cy="12" r="2" stroke="currentColor" strokeWidth="1.5" />
          <path d="M12 4.5V10M12 14V19.5M4.5 12H10M14 12H19.5" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      );
    case 'jain':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.6" />
          <path d="M12 7.5V16.5M8.5 12H15.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="12" cy="6" r="1" fill="currentColor" />
        </svg>
      );
  }
};
