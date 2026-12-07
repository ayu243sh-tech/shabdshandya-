import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleAction = () => {
    if (isInstallable) {
      void install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      {variant === 'card' ? (
        <div className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="font-display-hi text-xl text-[#1C1917] flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
              <span>फ़ोन या डेस्कटॉप पर शब्दसंध्या ऐप जोड़ें</span>
            </p>
            <p className="text-xs font-ui-hi text-[#57534E]">
              एक बार इंस्टॉल करने पर इंटरनेट न होने पर भी सहेजी गई कविताएँ व कहानियाँ पढ़ सकेंगे।
            </p>
          </div>
          <button
            type="button"
            onClick={handleAction}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-xs sm:text-sm font-ui-hi font-medium bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12] transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{isIOS ? 'iPhone पर जोड़ें' : 'ऐप इंस्टॉल करें'}</span>
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleAction}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-ui-hi font-medium bg-[#FBF7F0] text-[#1C1917] border border-[#DDD3C2] rounded-lg hover:border-[#9A3412] hover:text-[#9A3412] transition-colors whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 text-[#9A3412]" aria-hidden="true" />
          <span>{isIOS ? 'iPhone पर जोड़ें' : 'ऐप इंस्टॉल करें'}</span>
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 bg-[#1C1917]/55 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="मोबाइल ऐप इंस्टॉल मार्गदर्शन"
        >
          <div className="w-full max-w-sm bg-[#FBF7F0] border border-[#DDD3C2] rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#DDD3C2] pb-3">
              <h3 className="font-display-hi text-xl text-[#1C1917]">
                {isIOS ? 'iPhone / iPad पर जोड़ें' : 'शब्दसंध्या ऐप इंस्टॉल करें'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-lg text-[#57534E] hover:text-[#1C1917] hover:bg-[#EFE6D6]"
                aria-label="बंद करें"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="text-sm font-ui-hi text-[#57534E] space-y-2.5 leading-relaxed list-decimal list-inside">
                <li>Safari के नीचे या ऊपर स्थित <strong>Share</strong> आइकन पर टैप करें।</li>
                <li>नीचे स्क्रॉल करके <strong>Add to Home Screen</strong> चुनें।</li>
                <li>ऊपर दाईं ओर <strong>Add</strong> दबाएँ—शब्दसंध्या ऐप होम स्क्रीन पर आ जाएगा।</li>
              </ol>
            ) : (
              <ol className="text-sm font-ui-hi text-[#57534E] space-y-2.5 leading-relaxed list-decimal list-inside">
                <li>Chrome या Edge की एड्रेस पट्टी में दाईं ओर <strong>Install</strong> आइकन या मेनू (⋮) खोलें।</li>
                <li><strong>Install App / Add to Home Screen</strong> चुनें।</li>
                <li>इंस्टॉल होने के बाद यह ऑफ़लाइन मोड के साथ स्वतंत्र ऐप की तरह चलेगा।</li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 min-h-[44px] text-sm font-ui-hi font-medium bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12]"
            >
              समझ गया
            </button>
          </div>
        </div>
      )}
    </>
  );
};
