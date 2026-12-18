import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Lock, Unlock, X } from 'lucide-react';

export type UnlockPromptReason = 'founder' | 'ayush' | 'stories' | 'poem' | 'story';

interface PrivateArchiveModalProps {
  open: boolean;
  reason: UnlockPromptReason;
  onClose: () => void;
  onUnlocked: (token: string) => void;
}

const REASON_COPY: Record<
  UnlockPromptReason,
  { kicker: string; title: string; description: string }
> = {
  founder: {
    kicker: 'सुरक्षित संकलन',
    title: 'मौर्या साहब — निजी फ़ोल्डर',
    description:
      'मौर्या साहब का व्यक्तिगत काव्य संकलन और प्यार से जुड़ी कविताएँ पासवर्ड द्वारा सुरक्षित हैं। खोलने के लिए पासवर्ड दर्ज करें।',
  },
  ayush: {
    kicker: 'निजी पांडुलिपि कक्ष',
    title: 'Ayush — सुरक्षित फ़ोल्डर',
    description:
      'आयुष का व्यक्तिगत काव्य-कक्ष पासवर्ड द्वारा सुरक्षित है। भीतर जाने के लिए पासवर्ड दर्ज करें।',
  },
  stories: {
    kicker: 'सुरक्षित पृष्ठ',
    title: 'कहानियाँ — कथा वीथिका',
    description:
      'सचित्र कहानियों का यह पृष्ठ केवल अधिकृत पाठकों के लिए सुरक्षित है। आगे बढ़ने के लिए पासवर्ड दर्ज करें।',
  },
  poem: {
    kicker: 'सुरक्षित रचना',
    title: 'निजी काव्य पठन',
    description: 'यह कविता पासवर्ड द्वारा सुरक्षित संग्रह का हिस्सा है। पढ़ने के लिए पासवर्ड दर्ज करें।',
  },
  story: {
    kicker: 'सुरक्षित कथा',
    title: 'निजी कथा पठन',
    description: 'यह कहानी पासवर्ड द्वारा सुरक्षित है। पढ़ने के लिए पासवर्ड दर्ज करें।',
  },
};

const STATIC_ARCHIVE_SALT = 'shabdsandhya-vault-2026-v4';
const STATIC_ARCHIVE_SHA256_HASHES = [
  'e1da494150c53b51ee14dbfa63c3c51d7c2a0476ed063a509151f63740c288cf',
  '6f27ecb7b031bf1a507a360c2a601b3d6b3f58ea9749f2546da7dd85ec5ff051',
  'b1a90bf0f2b8c3c1d586b98b6ec58d788139f72c5fc0b1549487af0ee6d38701',
  '5e1f4e7467c66b5b6ec0ce94b132755986c2a573802c15c15dc35a00befcb156',
  '52b05e1d1e8f21588b6ddfa49f4741bf4283fa5a6093b22f9697967b8df9658e',
];

const STATIC_AYUSH_FOLDER_SHA256_HASHES = [
  'bb85d433490074a41746ba21c33d4a00b5f41f5baa631a8777057b865def1dbf',
  '5e1f4e7467c66b5b6ec0ce94b132755986c2a573802c15c15dc35a00befcb156',
  '52b05e1d1e8f21588b6ddfa49f4741bf4283fa5a6093b22f9697967b8df9658e',
];

async function verifyStaticArchivePasscode(
  candidate: string,
  scope: 'private-archive' | 'ayush-folder'
): Promise<boolean> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    return false;
  }
  const normalized = candidate.trim().toLowerCase();
  if (!normalized) return false;
  const encoded = new TextEncoder().encode(`${STATIC_ARCHIVE_SALT}:${normalized}`);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  const hex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  const allowedHashes =
    scope === 'ayush-folder' ? STATIC_AYUSH_FOLDER_SHA256_HASHES : STATIC_ARCHIVE_SHA256_HASHES;
  return allowedHashes.includes(hex);
}

export const PrivateArchiveModal: React.FC<PrivateArchiveModalProps> = ({
  open,
  reason,
  onClose,
  onUnlocked,
}) => {
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (open) {
      setPasscode('');
      setShowPasscode(false);
      setErrorMessage('');
      setSubmitting(false);
    }
  }, [open, reason]);

  if (!open) return null;

  const copy = REASON_COPY[reason];
  const vaultScope: 'private-archive' | 'ayush-folder' =
    reason === 'ayush' ? 'ayush-folder' : 'private-archive';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = passcode.trim();
    if (!cleaned) {
      setErrorMessage('कृपया पासवर्ड दर्ज करें।');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');
    try {
      let shouldUseStaticFallback = false;

      try {
        const res = await fetch('/api/vault/unlock', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ passcode: cleaned, scope: vaultScope }),
        });

        const contentType = res.headers.get('content-type') || '';
        if (res.status === 404 || res.status === 405 || !contentType.includes('application/json')) {
          shouldUseStaticFallback = true;
        } else {
          const data = (await res.json().catch(() => ({}))) as {
            unlocked?: boolean;
            token?: string;
            error?: string;
          };
          if (!res.ok || !data.unlocked || !data.token) {
            setErrorMessage(data.error || 'गलत पासवर्ड — कृपया सही पासवर्ड दर्ज करें।');
            return;
          }
          setPasscode('');
          onUnlocked(data.token);
          return;
        }
      } catch {
        shouldUseStaticFallback = true;
      }

      if (shouldUseStaticFallback) {
        const matched = await verifyStaticArchivePasscode(cleaned, vaultScope);
        if (!matched) {
          setErrorMessage('गलत पासवर्ड — कृपया सही पासवर्ड दर्ज करें।');
          return;
        }
        setPasscode('');
        onUnlocked(`static-vault-${vaultScope}-${Date.now()}`);
      }
    } catch {
      setErrorMessage('पासवर्ड सत्यापन में समस्या आई। कृपया पुनः प्रयास करें।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1C1917]/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="private-archive-dialog-title"
    >
      <div className="w-full max-w-md bg-[#FBF7F0] border border-[#DDD3C2] rounded-2xl shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#DDD3C2] flex items-center justify-between">
          <p className="text-xs font-ui-hi font-medium text-[#9A3412]">{copy.kicker}</p>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#57534E] hover:text-[#1C1917] hover:bg-[#EFE6D6] transition-colors"
            aria-label="बंद करें"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-5">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-[#EFE6D6] border border-[#DDD3C2] flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5 text-[#9A3412]" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h2
                id="private-archive-dialog-title"
                className="font-display-hi text-2xl text-[#1C1917] leading-snug text-balance"
              >
                {copy.title}
              </h2>
              <p className="font-ui-hi text-xs sm:text-sm text-[#57534E] leading-relaxed">
                {copy.description}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="archive-passcode-input"
              className="block text-xs font-ui-hi font-medium text-[#1C1917]"
            >
              पासवर्ड दर्ज करें
            </label>
            <div className="relative">
              <input
                id="archive-passcode-input"
                type={showPasscode ? 'text' : 'password'}
                value={passcode}
                onChange={(e) => {
                  setPasscode(e.target.value);
                  if (errorMessage) setErrorMessage('');
                }}
                autoFocus
                autoComplete="off"
                placeholder="पासवर्ड लिखें…"
                className="w-full pl-4 pr-11 py-2.5 min-h-[44px] text-sm font-ui-hi bg-[#F5EFE4] border border-[#DDD3C2] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#9A3412]"
              />
              <button
                type="button"
                onClick={() => setShowPasscode((prev) => !prev)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#57534E] hover:text-[#1C1917]"
                aria-label={showPasscode ? 'पासवर्ड छिपाएँ' : 'पासवर्ड देखें'}
              >
                {showPasscode ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>

            {errorMessage && (
              <p
                role="alert"
                className="text-xs font-ui-hi font-medium text-[#9A3412] pt-1"
              >
                {errorMessage}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 min-h-[44px] text-xs sm:text-sm font-ui-hi font-medium text-[#57534E] bg-[#F5EFE4] border border-[#DDD3C2] rounded-lg hover:bg-[#EFE6D6] transition-colors whitespace-nowrap"
            >
              रद्द करें
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] text-xs sm:text-sm font-ui-hi font-medium bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12] disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Unlock className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'जाँच हो रही है…' : 'फ़ोल्डर / पृष्ठ खोलें'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
