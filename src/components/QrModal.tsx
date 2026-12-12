import { useState } from 'react';
import { motion } from 'motion/react';
import { X, MessageCircle, Facebook, ExternalLink, QrCode, Instagram, WifiOff } from 'lucide-react';
import { GOLDEN_HOME_PHONES, GOLDEN_HOME_SOCIALS } from '../constants';

interface QrModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function QrModal({ isOpen, onClose }: QrModalProps) {
  const [failedQr, setFailedQr] = useState<Record<string, boolean>>({});
  if (!isOpen) return null;

  const markFailed = (key: string) => {
    setFailedQr(prev => ({ ...prev, [key]: true }));
  };

  const primaryPhone = GOLDEN_HOME_PHONES[0];
  const secondaryPhone = GOLDEN_HOME_PHONES[1];

  const whatsappPrimaryQrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(primaryPhone.waLink)}`;
  const whatsappSecondaryQrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(secondaryPhone.waLink)}`;
  const facebookQrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(GOLDEN_HOME_SOCIALS.facebook)}`;
  const instagramQrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(GOLDEN_HOME_SOCIALS.instagram)}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm cursor-pointer"
      />

      {/* Modal Content */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ type: "spring", duration: 0.4 }}
        className="relative bg-white w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl shadow-2xl border border-slate-150 z-10 flex flex-col text-right scrollbar-thin"
        dir="rtl"
      >
        {/* Header decoration */}
        <div className="h-2 bg-gradient-to-r from-[#B88A35] via-[#D6AD55] to-[#F1DDAA]" />

        {/* Modal Header */}
        <div className="flex justify-between items-center px-6 py-5 border-b border-white/10 bg-[#171717] text-white sticky top-0 z-20">
          <div className="flex items-center gap-2.5">
            <div className="p-2 glass-icon-dark rounded-xl">
              <QrCode size={22} className="text-[#D6AD55]" />
            </div>
            <div>
              <h3 className="text-lg font-black tracking-tight font-display text-white">روابط الاستجابة السريعة (QR Grid)</h3>
              <p className="text-xs text-slate-300">امسح الكود بكاميرا هاتفك المحمول للتواصل الفوري</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-white/10 text-slate-400 hover:text-white transition-all cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 md:p-8 space-y-6">
          <div className="text-center md:text-right max-w-lg mx-auto md:mx-0">
            <h4 className="text-slate-800 font-extrabold text-base mb-1">GOLDEN HOME للـ UPVC</h4>
            <p className="text-slate-500 text-xs leading-relaxed">
              قم بمسح أي من الرموز التالية باستخدام تطبيق الكاميرا الخاص بهاتفك للتواصل المباشر عبر واتساب أو متابعة صفحات GOLDEN HOME الرسمية.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* WhatsApp 1 QR */}
            <div className="flex flex-col items-center p-5 bg-emerald-50/50 rounded-2xl border border-emerald-100 hover:shadow-md transition-all">
              <div className="flex items-center gap-1.5 text-emerald-800 font-black text-sm mb-3">
                <MessageCircle size={16} />
                <span>المحادثة المباشرة (واتساب 1)</span>
              </div>
              
              <div className="bg-white p-3 rounded-2xl border border-emerald-100 shadow-sm flex items-center justify-center w-42 h-42">
                {failedQr.whatsapp1 ? (
                  <div className="w-36 h-36 flex flex-col items-center justify-center text-center text-slate-400 text-[11px] font-bold gap-1.5">
                    <WifiOff size={20} className="text-slate-300" />
                    <span>يتطلب اتصالاً لتحميل رمز QR</span>
                  </div>
                ) : (
                  <img 
                    src={whatsappPrimaryQrUrl} 
                    alt="WhatsApp 1 QR Code" 
                    loading="lazy"
                    onError={() => markFailed('whatsapp1')}
                    className="w-36 h-36 object-contain rounded-lg"
                    referrerPolicy="no-referrer"
                  />
                )}
              </div>

              <span className="text-slate-400 font-mono text-[10px] mt-2 mb-3">{primaryPhone.display}</span>
              
              <a 
                href={primaryPhone.waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full text-center py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer animate-none"
              >
                <span>افتح المحادثة مباشرة</span>
                <ExternalLink size={12} />
              </a>
            </div>

            {/* WhatsApp 2 QR */}
            <div className="flex flex-col items-center p-5 bg-emerald-50/50 rounded-2xl border border-emerald-100 hover:shadow-md transition-all">
              <div className="flex items-center gap-1.5 text-emerald-800 font-black text-sm mb-3">
                <MessageCircle size={16} />
                <span>المحادثة المباشرة (واتساب 2)</span>
              </div>
              
              <div className="bg-white p-3 rounded-2xl border border-emerald-100 shadow-sm flex items-center justify-center w-42 h-42">
                {failedQr.whatsapp2 ? (
                  <div className="w-36 h-36 flex flex-col items-center justify-center text-center text-slate-400 text-[11px] font-bold gap-1.5">
                    <WifiOff size={20} className="text-slate-300" />
                    <span>يتطلب اتصالاً لتحميل رمز QR</span>
                  </div>
                ) : (
                  <img 
                    src={whatsappSecondaryQrUrl} 
                    alt="WhatsApp 2 QR Code" 
                    loading="lazy"
                    onError={() => markFailed('whatsapp2')}
                    className="w-36 h-36 object-contain rounded-lg"
                    referrerPolicy="no-referrer"
                  />
                )}
              </div>

              <span className="text-slate-400 font-mono text-[10px] mt-2 mb-3">{secondaryPhone.display}</span>
              
              <a 
                href={secondaryPhone.waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full text-center py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer animate-none"
              >
                <span>افتح المحادثة مباشرة</span>
                <ExternalLink size={12} />
              </a>
            </div>

            {/* Facebook QR */}
            <div className="flex flex-col items-center p-5 bg-blue-50/50 rounded-2xl border border-blue-100 hover:border-[#1877F2]/50 hover:shadow-md transition-all">
              <div className="flex items-center gap-2 text-[#1877F2] font-black text-sm mb-3">
                <span className="w-6 h-6 rounded-lg bg-[#1877F2] text-white inline-flex items-center justify-center shadow-xs">
                  <Facebook size={14} />
                </span>
                <span>صفحتنا على فيسبوك</span>
              </div>
              
              <div className="bg-white p-3 rounded-2xl border border-blue-100 shadow-sm flex items-center justify-center w-42 h-42">
                {failedQr.facebook ? (
                  <div className="w-36 h-36 flex flex-col items-center justify-center text-center text-slate-400 text-[11px] font-bold gap-1.5">
                    <WifiOff size={20} className="text-slate-300" />
                    <span>يتطلب اتصالاً لتحميل رمز QR</span>
                  </div>
                ) : (
                  <img 
                    src={facebookQrUrl} 
                    alt="Facebook Page QR Code" 
                    loading="lazy"
                    onError={() => markFailed('facebook')}
                    className="w-36 h-36 object-contain rounded-lg"
                    referrerPolicy="no-referrer"
                  />
                )}
              </div>

              <span className="text-slate-400 font-mono text-[10px] mt-2 mb-3">GOLDEN HOME</span>
              
              <a 
                href={GOLDEN_HOME_SOCIALS.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full text-center py-2 bg-[#1877F2] hover:bg-[#166fe5] text-white font-extrabold text-xs rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
              >
                <span>انتقل لصفحة فيسبوك</span>
                <ExternalLink size={12} />
              </a>
            </div>

            {/* Instagram QR */}
            <div className="flex flex-col items-center p-5 bg-pink-50/40 rounded-2xl border border-pink-100 hover:border-[#DD2A7B]/50 hover:shadow-md transition-all">
              <div className="flex items-center gap-2 text-[#DD2A7B] font-black text-sm mb-3">
                <span className="w-6 h-6 rounded-lg bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white inline-flex items-center justify-center shadow-xs">
                  <Instagram size={14} />
                </span>
                <span>حسابنا على إنستغرام</span>
              </div>
              
              <div className="bg-white p-3 rounded-2xl border border-pink-100 shadow-sm flex items-center justify-center w-42 h-42">
                {failedQr.instagram ? (
                  <div className="w-36 h-36 flex flex-col items-center justify-center text-center text-slate-400 text-[11px] font-bold gap-1.5">
                    <WifiOff size={20} className="text-slate-300" />
                    <span>يتطلب اتصالاً لتحميل رمز QR</span>
                  </div>
                ) : (
                  <img 
                    src={instagramQrUrl} 
                    alt="Instagram QR Code" 
                    loading="lazy"
                    onError={() => markFailed('instagram')}
                    className="w-36 h-36 object-contain rounded-lg"
                    referrerPolicy="no-referrer"
                  />
                )}
              </div>

              <span className="text-slate-400 font-mono text-[10px] mt-2 mb-3" dir="ltr">{GOLDEN_HOME_SOCIALS.instagramHandle}</span>
              
              <a 
                href={GOLDEN_HOME_SOCIALS.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full text-center py-2 bg-gradient-to-r from-[#F58529] via-[#DD2A7B] to-[#8134AF] hover:opacity-95 text-white font-extrabold text-xs rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
              >
                <span>تصفح على إنستغرام</span>
                <ExternalLink size={12} />
              </a>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
          <span className="text-[10px] font-extrabold text-slate-400">© {new Date().getFullYear()} GOLDEN HOME</span>
          <button
            onClick={onClose}
            className="py-1.5 px-4 bg-[#171717] hover:bg-black text-[#D6AD55] border border-[#D6AD55]/40 text-xs font-black rounded-xl transition cursor-pointer"
          >
            إغلاق النافذة
          </button>
        </div>
      </motion.div>
    </div>
  );
}
