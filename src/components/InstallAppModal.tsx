import React, { useState, useEffect } from 'react';
import { Smartphone, Download, X, Check, Share, PlusSquare, Sparkles, Radio } from 'lucide-react';

interface InstallAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  isEnglish: boolean;
  isNightMode: boolean;
  deferredPrompt: any;
  onInstalledSuccess?: () => void;
}

export const InstallAppModal: React.FC<InstallAppModalProps> = ({
  isOpen,
  onClose,
  isEnglish,
  isNightMode,
  deferredPrompt,
  onInstalledSuccess
}) => {
  const [isIOS, setIsIOS] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    const ua = window.navigator.userAgent.toLowerCase();
    const isIosDevice = /iphone|ipad|ipod/.test(ua);
    setIsIOS(isIosDevice);

    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
    }
  }, []);

  if (!isOpen) return null;

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
        if (onInstalledSuccess) onInstalledSuccess();
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-200 overflow-y-auto">
      <div 
        id="install-app-modal"
        className={`relative w-full max-w-md rounded-2xl border shadow-2xl p-5 sm:p-6 transition-all my-6 ${
          isNightMode 
            ? 'bg-[#152216] border-[#253D27] text-[#E8ECE6]' 
            : 'bg-[#FCFAF2] border-[#E5E0D5] text-[#2C3627]'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-inherit">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-[#2D4A2D] text-[#D4AF37] flex items-center justify-center shadow-xs">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-[#2D4A2D] dark:text-[#D4AF37]">
                {isEnglish ? 'Install Mobile App' : 'മൊബൈൽ ആപ്പായി ഇൻസ്റ്റാൾ ചെയ്യാം'}
              </h3>
              <p className="text-[11px] opacity-75">
                {isEnglish ? 'One-tap access directly from your phone home screen' : 'ഫോൺ ഹോം സ്ക്രീനിൽ നിന്ന് ഒറ്റ ക്ലിക്കിൽ ആക്സസ് ചെയ്യാം'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10 text-gray-400 hover:text-inherit cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* App Showcase Card */}
        <div className={`p-4 rounded-xl border mb-4 flex items-center gap-3 ${
          isNightMode ? 'bg-[#101911] border-[#253D27]' : 'bg-white border-[#E5E0D5] shadow-xs'
        }`}>
          <div className="w-12 h-12 rounded-2xl bg-[#2D4A2D] text-[#D4AF37] flex items-center justify-center shrink-0 shadow-md">
            <Radio className="w-6 h-6 animate-pulse" />
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="text-sm font-extrabold text-[#2D4A2D] dark:text-[#D4AF37]">
              MADH MADEENA. COM
            </h4>
            <p className="text-[11px] opacity-75 truncate">
              {isEnglish ? '24/7 Thirunabi Madh Radio' : '24/7 തിരുനബി മദ്ഹ് തരംഗം'}
            </p>
            <span className="inline-flex items-center gap-1 text-[9px] font-bold text-[#8A9A5B] mt-0.5">
              <Sparkles className="w-2.5 h-2.5" />
              {isEnglish ? 'Lightweight • Fast • Offline Cached' : 'ഡൗൺലോഡ് ആവശ്യമില്ല • ഫാസ്റ്റ്'}
            </span>
          </div>
        </div>

        {/* Android / Chrome 1-Click Install Button */}
        {deferredPrompt && !isInstalled && (
          <button
            id="btn-trigger-pwa-install"
            onClick={handleInstallClick}
            className="w-full mb-4 py-3 px-4 rounded-xl bg-[#2D4A2D] hover:bg-[#1E331E] text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all hover:scale-[1.01]"
          >
            <Download className="w-4 h-4 text-[#D4AF37]" />
            <span>{isEnglish ? 'Install App Now (1-Tap)' : 'ഇപ്പോൾ ഇൻസ്റ്റാൾ ചെയ്യുക'}</span>
          </button>
        )}

        {/* Step by step manual guide (especially for iPhone/Safari or when deferred prompt isn't supported) */}
        <div className="space-y-2.5 mb-5">
          <p className="text-xs font-bold text-[#8A9A5B] uppercase tracking-wider">
            {isIOS ? (isEnglish ? 'iPhone / iPad Instructions:' : 'ഐഫോൺ (iPhone) ഇൻസ്റ്റലേഷൻ രീതി:') : (isEnglish ? 'How to Add to Home Screen:' : 'ഹോം സ്ക്രീനിലേക്ക് ചേർക്കുന്ന വിധം:')}
          </p>

          {isIOS ? (
            <div className={`p-3 rounded-xl border text-xs space-y-2 font-medium ${
              isNightMode ? 'bg-[#101911] border-[#253D27]' : 'bg-[#F4F1E9] border-[#E5E0D5]'
            }`}>
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-[#2D4A2D] text-white flex items-center justify-center text-[10px] font-bold shrink-0">1</span>
                <span>സഫാരിയിൽ താഴെയുള്ള <strong className="text-[#2D4A2D] dark:text-[#D4AF37]">ഷെയർ (Share 📤)</strong> ഐക്കൺ ക്ലിക്ക് ചെയ്യുക.</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-[#2D4A2D] text-white flex items-center justify-center text-[10px] font-bold shrink-0">2</span>
                <span>താഴേക്ക് സ്ക്രോൾ ചെയ്ത് <strong className="text-[#2D4A2D] dark:text-[#D4AF37]">'Add to Home Screen' (➕)</strong> തിരഞ്ഞെടുക്കുക.</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-[#2D4A2D] text-white flex items-center justify-center text-[10px] font-bold shrink-0">3</span>
                <span>മുകളിൽ വലതുവശത്ത് <strong className="text-[#2D4A2D] dark:text-[#D4AF37]">'Add'</strong> ക്ലിക്ക് ചെയ്യുക.</span>
              </div>
            </div>
          ) : (
            <div className={`p-3 rounded-xl border text-xs space-y-2 font-medium ${
              isNightMode ? 'bg-[#101911] border-[#253D27]' : 'bg-[#F4F1E9] border-[#E5E0D5]'
            }`}>
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-[#2D4A2D] text-white flex items-center justify-center text-[10px] font-bold shrink-0">1</span>
                <span>ബ്രൗസറിലെ മുകളിലെ <strong>3 ഡോട്ടുകൾ (⋮)</strong> ക്ലിക്ക് ചെയ്യുക.</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-[#2D4A2D] text-white flex items-center justify-center text-[10px] font-bold shrink-0">2</span>
                <span><strong className="text-[#2D4A2D] dark:text-[#D4AF37]">'Install App'</strong> അല്ലെങ്കിൽ <strong className="text-[#2D4A2D] dark:text-[#D4AF37]">'Add to Home screen'</strong> ക്ലിക്ക് ചെയ്യുക.</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-[#2D4A2D] text-white flex items-center justify-center text-[10px] font-bold shrink-0">3</span>
                <span>ഫോണിലെ മറ്റ് ആപ്പുകൾ പോലെ ഇത് സേവ് ആകും.</span>
              </div>
            </div>
          )}
        </div>

        {/* Benefits list */}
        <div className="grid grid-cols-2 gap-2 text-[11px] font-medium opacity-80 pt-2 border-t border-inherit">
          <div className="flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-[#8A9A5B]" />
            <span>ഇന്റർനെറ്റ് ഡാറ്റ ലാഭിക്കാം</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-[#8A9A5B]" />
            <span>ഫുൾ സ്ക്രീൻ റേഡിയോ പ്ലെയർ</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-[#8A9A5B]" />
            <span>പരസ്യങ്ങളില്ലാത്ത അനുഭവം</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-[#8A9A5B]" />
            <span>ഒരു ക്ലിക്കിൽ ഓപ്പൺ ചെയ്യാം</span>
          </div>
        </div>

        {/* Close action */}
        <div className="mt-4 pt-2 text-center">
          <button
            onClick={onClose}
            className="text-xs font-bold text-[#8A9A5B] hover:underline cursor-pointer"
          >
            {isEnglish ? 'Close' : 'മനസ്സിലായി / ക്ലോസ് ചെയ്യുക'}
          </button>
        </div>
      </div>
    </div>
  );
};
