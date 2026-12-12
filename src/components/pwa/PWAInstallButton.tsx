import React from 'react';
import { Download, Share, PlusSquare, X, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../../pwa/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'drawer' | 'compact';
  onAfterClick?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
  onAfterClick,
}) => {
  const {
    isInstalled,
    canPromptInstall,
    showIOSGuide,
    setShowIOSGuide,
    promptInstall,
  } = usePWAInstall();

  if (isInstalled || !canPromptInstall) {
    return null;
  }

  const handleClick = async () => {
    await promptInstall();
    if (onAfterClick && variant !== 'drawer') {
      onAfterClick();
    }
  };

  return (
    <>
      {variant === 'drawer' ? (
        <button
          type="button"
          onClick={handleClick}
          data-testid="pwa-install-btn"
          className="w-full p-3 bg-gradient-to-r from-[#D6AD55] to-[#B88A35] hover:from-[#F1DDAA] hover:to-[#D6AD55] text-[#171717] rounded-2xl font-black text-xs flex items-center justify-between shadow-md transition active:scale-98 cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <Smartphone size={16} className="text-[#171717]" />
            <span>تثبيت التطبيق على الهاتف</span>
          </div>
          <Download size={14} className="text-[#171717]" />
        </button>
      ) : variant === 'compact' ? (
        <button
          type="button"
          onClick={handleClick}
          data-testid="pwa-install-btn"
          className="px-2.5 py-1.5 bg-[#D6AD55] hover:bg-[#B88A35] text-[#171717] rounded-xl font-black text-[10px] flex items-center gap-1 shadow-sm transition active:scale-95 cursor-pointer shrink-0"
          title="تثبيت تطبيق GOLDEN HOME"
        >
          <Download size={12} />
          <span>تثبيت</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          data-testid="pwa-install-btn"
          className="glass-icon-dark hover:bg-white/10 text-[#F1DDAA] border border-[#D6AD55]/45 font-extrabold text-xs px-3.5 py-2.5 rounded-xl transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer shadow-sm"
          title="تثبيت GOLDEN HOME كتطبيق على جهازك"
        >
          <Download size={14} className="text-[#D6AD55]" />
          <span>تثبيت التطبيق</span>
        </button>
      )}

      {/* iOS Safari Guided Install Modal */}
      {showIOSGuide && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" dir="rtl">
          <div
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm cursor-pointer"
            onClick={() => setShowIOSGuide(false)}
          />
          <div className="relative bg-white text-slate-900 rounded-3xl w-full max-w-sm p-6 shadow-2xl border-2 border-[#D6AD55] z-10 text-right space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-[#171717] text-[#D6AD55] border border-[#D6AD55]/40 rounded-xl">
                  <Smartphone size={18} />
                </div>
                <div>
                  <h4 className="font-black text-sm text-[#171717]">تثبيت تطبيق GOLDEN HOME</h4>
                  <p className="text-[11px] text-slate-500 font-bold">لأجهزة آيفون وآيباد (Safari)</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <ol className="space-y-3 text-xs font-bold text-slate-700 leading-relaxed">
              <li className="flex items-center gap-2.5 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="w-6 h-6 rounded-lg bg-[#171717] text-[#D6AD55] flex items-center justify-center font-black shrink-0">
                  1
                </span>
                <span>
                  اضغط على أيقونة المشاركة <Share size={14} className="inline mx-1 text-[#B88A35]" /> في شريط متصفح Safari.
                </span>
              </li>
              <li className="flex items-center gap-2.5 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="w-6 h-6 rounded-lg bg-[#171717] text-[#D6AD55] flex items-center justify-center font-black shrink-0">
                  2
                </span>
                <span>
                  اختر <strong className="text-[#171717]">إضافة إلى الشاشة الرئيسية</strong>{' '}
                  <PlusSquare size={14} className="inline mx-1 text-emerald-600" />.
                </span>
              </li>
              <li className="flex items-center gap-2.5 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="w-6 h-6 rounded-lg bg-[#171717] text-[#D6AD55] flex items-center justify-center font-black shrink-0">
                  3
                </span>
                <span>اضغط <strong className="text-[#171717]">إضافة (Add)</strong> ليعمل التطبيق معك Online وOffline.</span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full py-2.5 bg-[#171717] hover:bg-black text-[#D6AD55] border border-[#D6AD55]/45 font-black text-xs rounded-xl cursor-pointer"
            >
              فهمت، إغلاق
            </button>
          </div>
        </div>
      )}
    </>
  );
};
