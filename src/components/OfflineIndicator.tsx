import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-[#EFE6D6] border-b border-[#DDD3C2] px-4 py-2 text-center text-xs font-ui-hi text-[#1C1917] flex items-center justify-center gap-2"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#9A3412] shrink-0" aria-hidden="true" />
      <span>
        आप अभी ऑफ़लाइन हैं — सहेजी गई कविताएँ, कहानियाँ और दृश्य पढ़ने के लिए उपलब्ध हैं।
      </span>
    </div>
  );
};
