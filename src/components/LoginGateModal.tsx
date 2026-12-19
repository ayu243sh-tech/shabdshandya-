import React from 'react';
import { Lock, Loader2, ShieldAlert } from 'lucide-react';
import { CalligraphyLogo } from './CalligraphyLogo';

interface LoginGateModalProps {
  signingIn: boolean;
  errorMessage: string;
  onSignIn: () => void;
}

export const LoginGateModal: React.FC<LoginGateModalProps> = ({
  signingIn,
  errorMessage,
  onSignIn,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 min-h-screen w-full bg-[#1C1917]/75 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-gate-title"
      aria-describedby="login-gate-desc"
    >
      <div className="w-full max-w-md bg-[#FBF7F0] border border-[#D6C7B2] rounded-2xl shadow-2xl overflow-hidden">
        {/* Top Accent Strip */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#7C2D12] via-[#9A3412] to-[#B45309]" />

        <div className="p-7 sm:p-9 space-y-6 text-center">
          {/* Brand Wordmark */}
          <div className="flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-[#F5EFE4] border border-[#DDD3C2] flex items-center justify-center">
              <Lock className="w-5 h-5 text-[#9A3412]" aria-hidden="true" />
            </div>
            <CalligraphyLogo size="lg" />
          </div>

          {/* Clear Mandatory Login Notice */}
          <div className="bg-[#FDF1EB] border border-[#E5B8A5] rounded-xl px-4 py-3.5 space-y-1.5">
            <p className="inline-flex items-center justify-center gap-1.5 text-sm font-bold tracking-wide text-[#9A3412] uppercase">
              <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Without Login, No Entry</span>
            </p>
            <p className="font-ui-hi text-xs sm:text-sm font-semibold text-[#7C2D12]">
              बिना लॉग-इन के ऐप में प्रवेश नहीं मिलेगा
            </p>
          </div>

          {/* Heading & Description */}
          <div className="space-y-2">
            <h1
              id="login-gate-title"
              className="font-display-hi text-2xl sm:text-3xl text-[#1C1917] leading-snug"
            >
              आगे बढ़ने के लिए लॉग-इन करें
            </h1>
            <p
              id="login-gate-desc"
              className="font-prose-hi text-sm sm:text-base text-[#57534E] leading-relaxed"
            >
              शब्दसंध्या की कविताएँ, कहानियाँ और संग्रह देखने के लिए पहले अपने Google खाते से लॉग-इन करना अनिवार्य है।
            </p>
          </div>

          {/* Error / Auth Feedback */}
          {errorMessage && (
            <div
              role="alert"
              className="bg-[#F5EFE4] border border-[#E5B8A5] rounded-xl px-4 py-3 text-xs font-ui-hi font-medium text-[#9A3412] leading-relaxed text-left"
            >
              {errorMessage}
            </div>
          )}

          {/* Mandatory Google Sign-In Button */}
          <button
            type="button"
            onClick={onSignIn}
            disabled={signingIn}
            className="w-full inline-flex items-center justify-center gap-3 px-6 py-3.5 min-h-[48px] text-sm sm:text-base font-ui-hi font-semibold bg-[#9A3412] hover:bg-[#7C2D12] text-[#FBF7F0] rounded-xl shadow-sm transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {signingIn ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin shrink-0" aria-hidden="true" />
                <span>लॉग-इन हो रहा है…</span>
              </>
            ) : (
              <>
                <span className="w-6 h-6 rounded-full bg-white flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
                    />
                    <path
                      fill="#4285F4"
                      d="M21.1 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.3 1.4-1.1 2.5-2.3 3.2l3.6 2.8c2.1-1.9 3.3-4.8 3.3-8.3z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M6 12c0-.6.1-1.2.3-1.8L2.7 7.4C2 8.8 1.6 10.3 1.6 12s.4 3.2 1.1 4.6l3.6-2.8c-.2-.6-.3-1.2-.3-1.8z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 21.5c2.6 0 4.8-.9 6.4-2.3l-3.6-2.8c-.9.6-1.9.9-2.8.9-2.3 0-4.3-1.6-5-3.7l-3.6 2.8c1.6 3.1 4.8 5.1 8.6 5.1z"
                    />
                  </svg>
                </span>
                <span>Google से लॉग-इन करें</span>
              </>
            )}
          </button>

          <p className="text-[11px] font-ui-hi text-[#78716C] leading-relaxed">
            लॉग-इन पूरा होने के बाद ही वेबसाइट के सभी पृष्ठ खुलेंगे।
          </p>
        </div>
      </div>
    </div>
  );
};
