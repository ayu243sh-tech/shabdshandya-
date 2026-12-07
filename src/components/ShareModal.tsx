import React, { useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  Link2,
  MessageCircle,
  Share2,
  X,
} from 'lucide-react';
import { PosterFormat, PosterTheme, renderShayariPoster } from '../utils/posterCanvas';

export interface ShareTarget {
  type: 'poem' | 'story';
  id: string;
  title: string;
  author: string;
  excerpt: string;
  imageUrl: string;
  lines?: string[];
}

interface ShareModalProps {
  target: ShareTarget | null;
  user: User | null;
  onClose: () => void;
  onSignIn: () => void;
  onPublishShare: (target: ShareTarget, commentary: string) => Promise<void>;
}

type ModalTab = 'community' | 'poster';

export const ShareModal: React.FC<ShareModalProps> = ({
  target,
  user,
  onClose,
  onSignIn,
  onPublishShare,
}) => {
  const [activeTab, setActiveTab] = useState<ModalTab>('poster');
  const [commentary, setCommentary] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [doneMessage, setDoneMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Poster Studio State
  const [posterFormat, setPosterFormat] = useState<PosterFormat>('instagram');
  const [posterTheme, setPosterTheme] = useState<PosterTheme>('parchment');
  const [selectedLineIndices, setSelectedLineIndices] = useState<number[]>([]);
  const [posterReady, setPosterReady] = useState(false);
  const [posterFeedback, setPosterFeedback] = useState('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const availableLines = useMemo(() => {
    if (!target) return [];
    if (target.lines && target.lines.length > 0) {
      return target.lines.slice(0, 14);
    }
    return target.excerpt
      .split(/\n|।/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 4);
  }, [target]);

  useEffect(() => {
    if (!target) return;
    setSelectedLineIndices(availableLines.slice(0, 4).map((_, i) => i));
    setPosterFeedback('');
    setDoneMessage('');
    setErrorMessage('');
  }, [target, availableLines]);

  const chosenLines = useMemo(() => {
    if (availableLines.length === 0) return [target?.excerpt || ''];
    const picked = selectedLineIndices
      .slice()
      .sort((a, b) => a - b)
      .map((idx) => availableLines[idx])
      .filter(Boolean);
    return picked.length > 0 ? picked : availableLines.slice(0, 4);
  }, [availableLines, selectedLineIndices, target?.excerpt]);

  useEffect(() => {
    if (!target || activeTab !== 'poster' || !canvasRef.current) return;
    let cancelled = false;
    setPosterReady(false);
    void renderShayariPoster(canvasRef.current, {
      format: posterFormat,
      theme: posterTheme,
      title: target.title,
      author: target.author,
      lines: chosenLines,
      imageUrl: target.imageUrl,
    }).then(() => {
      if (!cancelled) setPosterReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [target, activeTab, posterFormat, posterTheme, chosenLines]);

  if (!target) return null;

  const shareUrl = `${window.location.origin}/?${target.type}=${encodeURIComponent(target.id)}`;
  const whatsappText = encodeURIComponent(
    `“${chosenLines.slice(0, 2).join(' / ')}”\n— ${target.author} (${target.title})\n\nशब्दसंध्या पर पढ़ें: ${shareUrl}`
  );
  const whatsappHref = `https://wa.me/?text=${whatsappText}`;

  const toggleLinePick = (idx: number) => {
    setSelectedLineIndices((prev) => {
      if (prev.includes(idx)) {
        return prev.length > 1 ? prev.filter((i) => i !== idx) : prev;
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), idx];
      }
      return [...prev, idx];
    });
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setErrorMessage('लिंक कॉपी नहीं हो सका, कृपया पता पट्टी से कॉपी करें।');
    }
  };

  const handleDownloadPoster = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `shabdsandhya-${target.id}-${posterFormat}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setPosterFeedback('पोस्टर PNG डाउनलोड हो गया — अब WhatsApp या Instagram पर साझा करें!');
  };

  const handleSharePosterImage = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/png')
      );
      if (blob && typeof navigator.share === 'function') {
        const file = new File([blob], `shabdsandhya-${target.id}.png`, { type: 'image/png' });
        const navWithFiles = navigator as Navigator & {
          canShare?: (data: ShareData) => boolean;
        };
        if (navWithFiles.canShare && navWithFiles.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: `${target.title} — शब्दसंध्या`,
            text: `${target.author} की रचना “${target.title}”`,
          });
          return;
        }
      }
      handleDownloadPoster();
    } catch {
      // User dismissed share sheet or fallback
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
      aria-label="रचना साझा करें व पोस्टर बनाएँ"
    >
      <div className="w-full max-w-3xl bg-[#FBF7F0] border border-[#DDD3C2] rounded-2xl shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 border-b border-[#DDD3C2] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
            <h2 className="font-display-hi text-xl text-[#1C1917]">
              साझा करें व शायरी पोस्टर कार्ड
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#57534E] hover:text-[#1C1917] hover:bg-[#EFE6D6]"
            aria-label="बंद करें"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Clean Segmented Tab Switcher */}
        <div className="px-6 pt-4 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-[#EFE6D6] rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab('poster')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs sm:text-sm font-ui-hi font-medium rounded-md transition-colors ${
                activeTab === 'poster'
                  ? 'bg-[#FBF7F0] text-[#1C1917] shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <ImageIcon className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
              <span>WhatsApp / Instagram पोस्टर</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('community')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs sm:text-sm font-ui-hi font-medium rounded-md transition-colors ${
                activeTab === 'community'
                  ? 'bg-[#FBF7F0] text-[#1C1917] shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <Share2 className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
              <span>समुदाय फ़ीड व लिंक</span>
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          {activeTab === 'poster' ? (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              {/* Left: Live Rendered Canvas Preview */}
              <div className="md:col-span-6 flex flex-col items-center justify-center bg-[#EFE6D6] border border-[#DDD3C2] rounded-xl p-4">
                <canvas
                  ref={canvasRef}
                  className={`rounded-lg shadow-md border border-[#DDD3C2] max-w-full ${
                    posterFormat === 'whatsapp' ? 'max-h-[410px] w-auto' : 'max-h-[380px] w-auto'
                  }`}
                />
                {!posterReady && (
                  <p className="text-xs font-ui-hi text-[#78716C] mt-2">
                    पोस्टर तैयार हो रहा है…
                  </p>
                )}
              </div>

              {/* Right: Format, Style, Line Selection & Actions */}
              <div className="md:col-span-6 space-y-5">
                <div>
                  <p className="text-xs font-ui-hi font-medium text-[#57534E] mb-2">
                    १. पोस्टर आकार चुनें
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPosterFormat('instagram')}
                      className={`py-2 px-3 min-h-[44px] text-xs font-ui-hi rounded-lg border transition-colors ${
                        posterFormat === 'instagram'
                          ? 'bg-[#9A3412] text-[#FBF7F0] border-[#9A3412]'
                          : 'bg-[#F5EFE4] text-[#1C1917] border-[#DDD3C2]'
                      }`}
                    >
                      Instagram कार्ड (4:5)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPosterFormat('whatsapp')}
                      className={`py-2 px-3 min-h-[44px] text-xs font-ui-hi rounded-lg border transition-colors ${
                        posterFormat === 'whatsapp'
                          ? 'bg-[#9A3412] text-[#FBF7F0] border-[#9A3412]'
                          : 'bg-[#F5EFE4] text-[#1C1917] border-[#DDD3C2]'
                      }`}
                    >
                      WhatsApp स्टेटस (9:16)
                    </button>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-ui-hi font-medium text-[#57534E] mb-2">
                    २. संपादकीय शैली
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPosterTheme('parchment')}
                      className={`py-2 px-3 min-h-[44px] text-xs font-ui-hi rounded-lg border transition-colors ${
                        posterTheme === 'parchment'
                          ? 'bg-[#1C1917] text-[#FBF7F0] border-[#1C1917]'
                          : 'bg-[#F5EFE4] text-[#1C1917] border-[#DDD3C2]'
                      }`}
                    >
                      हस्तनिर्मित कागज़
                    </button>
                    <button
                      type="button"
                      onClick={() => setPosterTheme('twilight')}
                      className={`py-2 px-3 min-h-[44px] text-xs font-ui-hi rounded-lg border transition-colors ${
                        posterTheme === 'twilight'
                          ? 'bg-[#1C1917] text-[#FBF7F0] border-[#1C1917]'
                          : 'bg-[#F5EFE4] text-[#1C1917] border-[#DDD3C2]'
                      }`}
                    >
                      संध्या जल-रंग
                    </button>
                  </div>
                </div>

                {availableLines.length > 1 && (
                  <div>
                    <p className="text-xs font-ui-hi font-medium text-[#57534E] mb-2">
                      ३. पोस्टर की पंक्तियाँ चुनें (अधिकतम ४)
                    </p>
                    <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                      {availableLines.map((ln, idx) => {
                        const selected = selectedLineIndices.includes(idx);
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => toggleLinePick(idx)}
                            className={`w-full text-left px-3 py-1.5 text-xs font-prose-hi rounded-md border transition-colors truncate ${
                              selected
                                ? 'bg-[#EFE6D6] border-[#9A3412] text-[#1C1917]'
                                : 'bg-[#F5EFE4] border-[#DDD3C2] text-[#57534E]'
                            }`}
                          >
                            {ln}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="space-y-2.5 pt-2">
                  <button
                    type="button"
                    onClick={handleDownloadPoster}
                    disabled={!posterReady}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 min-h-[44px] text-sm font-ui-hi font-medium bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12] disabled:opacity-50 transition-colors"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>पोस्टर PNG डाउनलोड करें</span>
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 min-h-[44px] text-xs font-ui-hi font-medium bg-[#14532D] text-[#FBF7F0] rounded-lg hover:bg-[#166534] transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" aria-hidden="true" />
                      <span>WhatsApp पर भेजें</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleSharePosterImage()}
                      className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 min-h-[44px] text-xs font-ui-hi font-medium bg-[#F5EFE4] border border-[#DDD3C2] text-[#1C1917] rounded-lg hover:bg-[#EFE6D6] transition-colors"
                    >
                      <Share2 className="w-4 h-4" aria-hidden="true" />
                      <span>चित्र साझा करें</span>
                    </button>
                  </div>
                </div>

                {posterFeedback && (
                  <p className="text-xs font-ui-hi text-[#14532D] font-medium">{posterFeedback}</p>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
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
                  className="w-full py-2.5 px-4 min-h-[44px] text-sm font-ui-hi font-medium bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12] disabled:opacity-50 transition-colors"
                >
                  {user
                    ? submitting
                      ? 'समुदाय फ़ीड पर भेजा जा रहा है…'
                      : 'समुदाय फ़ीड पर साझा करें'
                    : 'साझा करने के लिए प्रवेश करें'}
                </button>
              </form>

              {/* Direct Shareable Link + WhatsApp */}
              <div className="pt-4 border-t border-[#DDD3C2] space-y-2.5">
                <p className="text-xs font-ui-hi text-[#78716C] flex items-center gap-1.5">
                  <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>मित्रों के साथ सीधा लिंक साझा करें</span>
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={shareUrl}
                    className="flex-1 min-w-[180px] px-3 py-2 text-xs font-ui-hi bg-[#F5EFE4] border border-[#DDD3C2] rounded-lg text-[#57534E] select-all"
                  />
                  <button
                    type="button"
                    onClick={() => void handleCopyLink()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-ui-hi font-medium bg-[#1C1917] text-[#FBF7F0] rounded-lg hover:bg-[#292524] whitespace-nowrap"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'कॉपी हुआ' : 'लिंक कॉपी'}</span>
                  </button>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-ui-hi font-medium bg-[#14532D] text-[#FBF7F0] rounded-lg hover:bg-[#166534] whitespace-nowrap"
                  >
                    <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
