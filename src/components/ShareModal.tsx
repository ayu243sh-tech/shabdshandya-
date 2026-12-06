import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { Check, Copy, Link2, Share2, X } from 'lucide-react';

interface ShareTarget {
  type: 'poem' | 'story';
  id: string;
  title: string;
  author: string;
  excerpt: string;
  imageUrl: string;
}

interface ShareModalProps {
  target: ShareTarget | null;
  user: User | null;
  onClose: () => void;
  onSignIn: () => void;
  onPublishShare: (target: ShareTarget, commentary: string) => Promise<void>;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  target,
  user,
  onClose,
  onSignIn,
  onPublishShare,
}) => {
  const [commentary, setCommentary] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [doneMessage, setDoneMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  if (!target) return null;

  const shareUrl = `${window.location.origin}/?${target.type}=${encodeURIComponent(target.id)}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setErrorMessage('लिंक कॉपी नहीं हो सका, कृपया पता पट्टी से कॉपी करें।');
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${target.title} — शब्दसंध्या`,
          text: `${target.author} की रचना "${target.title}" पढ़ें`,
          url: shareUrl,
        });
      } catch {
        // User cancelled native share sheet
      }
    } else {
      await handleCopyLink();
    }
  };

  const handleRepost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onSignIn();
      return;
    }
    setSubmitting(true);
    setErrorMessage('');
    try {
      await onPublishShare(target, commentary.trim());
      setDoneMessage('रचना समुदाय फ़ीड में सफलतापूर्वक साझा हो गई!');
      setCommentary('');
      window.setTimeout(() => {
        setDoneMessage('');
        onClose();
      }, 1100);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'साझा करने में त्रुटि हुई।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1C1917]/55 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="रचना साझा करें"
    >
      <div className="w-full max-w-lg bg-[#FBF7F0] border border-[#DDD3C2] rounded-2xl shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#DDD3C2] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
            <h2 className="font-display-hi text-xl text-[#1C1917]">रचना साझा करें</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#57534E] hover:text-[#1C1917] hover:bg-[#EFE6D6]"
            aria-label="बंद करें"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Preview Card */}
          <div className="p-4 rounded-xl bg-[#F5EFE4] border border-[#DDD3C2]">
            <p className="text-xs font-ui-hi text-[#9A3412] mb-1">
              {target.type === 'poem' ? 'काव्य रचना' : 'सचित्र कहानी'} · {target.author}
            </p>
            <p className="font-display-hi text-lg text-[#1C1917]">{target.title}</p>
            {target.excerpt && (
              <p className="font-prose-hi text-sm text-[#57534E] mt-1.5 line-clamp-2">
                “{target.excerpt}”
              </p>
            )}
          </div>

          {/* Repost to Community Feed */}
          <form onSubmit={handleRepost} className="space-y-3">
            <label className="block text-xs font-ui-hi font-medium text-[#57534E]">
              समुदाय फ़ीड पर अपनी टिप्पणी के साथ साझा करें
            </label>
            <textarea
              rows={3}
              value={commentary}
              onChange={(e) => setCommentary(e.target.value)}
              maxLength={400}
              placeholder="इस रचना के बारे में अपने विचार या पसंदीदा पंक्ति लिखें…"
              className="w-full px-3.5 py-2.5 text-sm font-ui-hi bg-[#F5EFE4] border border-[#DDD3C2] rounded-lg focus:outline-none focus:border-[#9A3412] resize-none text-[#1C1917]"
            />

            {errorMessage && (
              <p className="text-xs font-ui-hi text-[#9A3412]">{errorMessage}</p>
            )}
            {doneMessage && (
              <p className="text-xs font-ui-hi text-[#1C1917] font-medium">{doneMessage}</p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 text-sm font-ui-hi font-medium bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12] disabled:opacity-50 transition-colors"
            >
              {user
                ? submitting
                  ? 'समुदाय फ़ीड पर भेजा जा रहा है…'
                  : 'समुदाय फ़ीड पर साझा करें'
                : 'साझा करने के लिए प्रवेश करें'}
            </button>
          </form>

          {/* Direct Shareable Link */}
          <div className="pt-4 border-t border-[#DDD3C2] space-y-2.5">
            <p className="text-xs font-ui-hi text-[#78716C] flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>मित्रों के साथ सीधा लिंक साझा करें</span>
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="flex-1 px-3 py-2 text-xs font-ui-hi bg-[#F5EFE4] border border-[#DDD3C2] rounded-lg text-[#57534E] select-all"
              />
              <button
                type="button"
                onClick={() => void handleCopyLink()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-ui-hi font-medium bg-[#1C1917] text-[#FBF7F0] rounded-lg hover:bg-[#292524] whitespace-nowrap"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'कॉपी हुआ' : 'लिंक कॉपी'}</span>
              </button>
              {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                <button
                  type="button"
                  onClick={() => void handleNativeShare()}
                  className="px-3 py-2 text-xs font-ui-hi font-medium border border-[#DDD3C2] bg-[#F5EFE4] text-[#1C1917] rounded-lg hover:bg-[#EFE6D6]"
                >
                  अन्य ऐप
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
