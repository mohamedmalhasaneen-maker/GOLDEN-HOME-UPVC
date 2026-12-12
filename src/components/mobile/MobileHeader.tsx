import React, { useState } from 'react';
import { 
  Menu, 
  X, 
  Phone, 
  Settings, 
  QrCode, 
  Sun, 
  Moon, 
  Save, 
  Check, 
  MessageCircle, 
  FileText, 
  Users, 
  ShieldCheck, 
  ChevronLeft,
  Facebook,
  Instagram 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { BRAND_LOGO_URL, GOLDEN_HOME_SOCIALS } from '../../constants';
import { ContactSelectModal } from '../ContactSelectModal';
import { ConnectionStatusBadge } from '../pwa/ConnectionStatusBadge';
import { PWAInstallButton } from '../pwa/PWAInstallButton';
import { SyncStatusSnapshot } from '../../pwa/syncEngine';

interface MobileHeaderProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  savedQuotesCount: number;
  customersCount: number;
  onOpenSavedQuotes: () => void;
  onOpenCustomers: () => void;
  onOpenDevSettings: () => void;
  onOpenQr: () => void;
  onSaveQuoteAuto: () => void;
  syncStatus?: SyncStatusSnapshot;
  onSyncNow?: () => void;
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({
  theme,
  onToggleTheme,
  savedQuotesCount,
  customersCount,
  onOpenSavedQuotes,
  onOpenCustomers,
  onOpenDevSettings,
  onOpenQr,
  onSaveQuoteAuto,
  syncStatus,
  onSyncNow,
}) => {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [contactModalType, setContactModalType] = useState<'phone' | 'whatsapp' | 'all' | null>(null);

  const handleAutoSave = () => {
    onSaveQuoteAuto();
    setJustSaved(true);
    setTimeout(() => {
      setJustSaved(false);
    }, 2200);
  };

  return (
    <>
      {/* Mobile Top App Bar */}
      <header className="sticky top-0 z-40 bg-[#171717] text-white border-b-2 border-[#D6AD55] shadow-md px-3 py-2.5 print:hidden">
        <div className="flex items-center justify-between gap-2">
          {/* Brand Logo & Name */}
          <div className="flex items-center gap-2.5 min-w-0">
            <img 
              src={BRAND_LOGO_URL} 
              alt="GOLDEN HOME Logo" 
              className="w-10 h-10 rounded-xl border border-[#D6AD55] object-contain bg-[#171717] shadow-sm shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span dir="ltr" className="font-black text-sm font-display tracking-tight truncate inline-flex items-center gap-1">
                  <span className="text-[#D6AD55]">GOLDEN</span>
                  <span className="text-white">HOME</span>
                </span>
              </div>
              <p className="text-[#F1DDAA]/75 text-[9px] font-bold tracking-widest uppercase truncate">
                UPVC WINDOWS & DOORS
              </p>
            </div>
          </div>

          {/* Quick Header Actions */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Quick Auto Save Button */}
            <button
              type="button"
              onClick={handleAutoSave}
              disabled={justSaved}
              className={`p-2 rounded-xl text-xs font-black transition-all flex items-center gap-1 active:scale-95 cursor-pointer border ${
                justSaved 
                  ? 'bg-emerald-600 border-emerald-500 text-white' 
                  : 'glass-icon-dark text-[#D6AD55] hover:bg-[#D6AD55]/20'
              }`}
              title="حفظ تلقائي"
            >
              {justSaved ? (
                <Check size={16} className="animate-bounce" />
              ) : (
                <Save size={16} />
              )}
            </button>

            {/* Quick WhatsApp Link Button */}
            <button
              type="button"
              onClick={() => setContactModalType('whatsapp')}
              className="p-2 bg-[#25D366]/20 hover:bg-[#25D366]/30 border border-[#25D366] text-[#25D366] rounded-xl transition active:scale-95 shadow-sm flex items-center justify-center cursor-pointer backdrop-blur-xs"
              title="تواصل عبر واتساب"
            >
              <MessageCircle size={16} />
            </button>

            {/* Merged Green Phone Call Button */}
            <button
              type="button"
              onClick={() => setContactModalType('phone')}
              className="p-2 bg-[#25D366] hover:bg-[#20ba5a] border border-[#25D366] text-white rounded-xl transition active:scale-95 shadow-sm flex items-center justify-center cursor-pointer"
              title="أرقام التواصل"
            >
              <Phone size={16} />
            </button>

            {/* Drawer Menu Trigger */}
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              className="p-2 bg-[#D6AD55] hover:bg-[#B88A35] text-[#171717] rounded-xl font-black transition active:scale-95 shadow-sm cursor-pointer"
              title="القائمة"
            >
              <Menu size={18} />
            </button>
          </div>
        </div>

        {/* Slim PWA Status & Quick Install Bar */}
        {syncStatus && (
          <div className="mt-2 pt-2 border-t border-white/10 flex items-center justify-between gap-2">
            <ConnectionStatusBadge syncStatus={syncStatus} onSyncNow={onSyncNow} compact />
            <PWAInstallButton variant="compact" />
          </div>
        )}
      </header>

      {/* Slide-Over Drawer Menu */}
      <AnimatePresence>
        {isDrawerOpen && (
          <div className="fixed inset-0 z-50 flex justify-end print:hidden">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDrawerOpen(false)}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm cursor-pointer"
            />

            {/* Drawer Content */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 280 }}
              className="relative w-full max-w-xs bg-[#171717] text-white h-full shadow-2xl flex flex-col z-10 overflow-y-auto border-l border-[#D6AD55]/30"
              dir="rtl"
            >
              {/* Drawer Header */}
              <div className="p-4 border-b border-[#D6AD55]/30 flex items-center justify-between bg-[#141414]">
                <div className="flex items-center gap-3">
                  <img 
                    src={BRAND_LOGO_URL} 
                    alt="GOLDEN HOME Logo" 
                    className="w-10 h-10 rounded-xl border border-[#D6AD55] object-contain bg-[#171717]"
                  />
                  <div>
                    <h3 dir="ltr" className="font-black text-sm inline-flex items-center gap-1">
                      <span className="text-[#D6AD55]">GOLDEN</span>
                      <span className="text-white">HOME</span>
                    </h3>
                    <p className="text-[10px] text-[#F1DDAA] font-bold">GOLDEN HOME للـ UPVC</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsDrawerOpen(false)}
                  className="p-2 rounded-xl glass-icon-dark text-white/70 hover:text-[#D6AD55] transition cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Drawer Body Items */}
              <div className="p-4 space-y-3 flex-1">
                {/* Theme Toggle */}
                <div className="bg-white/[0.05] p-3 rounded-2xl border border-white/10 flex items-center justify-between">
                  <span className="text-xs font-extrabold text-white/80">مظهر التطبيق:</span>
                  <button
                    type="button"
                    onClick={onToggleTheme}
                    className="px-3 py-1.5 bg-white/10 hover:bg-[#D6AD55]/20 text-white border border-[#D6AD55]/30 rounded-xl text-xs font-black flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
                  >
                    {theme === 'dark' ? (
                      <>
                        <Sun size={14} className="text-[#D6AD55]" />
                        <span>مظهر فاتح</span>
                      </>
                    ) : (
                      <>
                        <Moon size={14} className="text-[#D6AD55]" />
                        <span>مظهر داكن</span>
                      </>
                    )}
                  </button>
                </div>

                {/* PWA Status & Install inside Drawer */}
                {syncStatus && (
                  <div className="space-y-2">
                    <div className="bg-white/[0.05] p-3 rounded-2xl border border-white/10 flex items-center justify-between gap-2">
                      <ConnectionStatusBadge syncStatus={syncStatus} onSyncNow={onSyncNow} />
                    </div>
                    <PWAInstallButton variant="drawer" />
                  </div>
                )}

                {/* Quick App Actions */}
                <div className="space-y-2 pt-1">
                  <p className="text-[10px] font-black text-[#F1DDAA]/70 uppercase tracking-widest px-1">
                    قوائم النظام والحسابات
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      setIsDrawerOpen(false);
                      onOpenSavedQuotes();
                    }}
                    className="w-full p-3 bg-white/[0.05] border border-[#D6AD55]/30 hover:bg-[#D6AD55]/15 text-white rounded-2xl font-black text-xs flex items-center justify-between transition active:scale-98 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-lg glass-icon-dark flex items-center justify-center shrink-0">
                        <FileText size={14} className="text-[#D6AD55]" />
                      </span>
                      <span>عروض الأسعار المحفوظة</span>
                    </div>
                    <span className="bg-[#D6AD55] text-[#171717] text-[11px] font-extrabold px-2 py-0.5 rounded-lg">
                      {savedQuotesCount}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsDrawerOpen(false);
                      onOpenCustomers();
                    }}
                    className="w-full p-3 bg-white/[0.05] border border-[#D6AD55]/30 hover:bg-[#D6AD55]/15 text-white rounded-2xl font-black text-xs flex items-center justify-between transition active:scale-98 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-lg glass-icon-dark flex items-center justify-center shrink-0">
                        <Users size={14} className="text-[#D6AD55]" />
                      </span>
                      <span>دليل العملاء المسجلين</span>
                    </div>
                    <span className="bg-[#D6AD55] text-[#171717] text-[11px] font-extrabold px-2 py-0.5 rounded-lg">
                      {customersCount}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsDrawerOpen(false);
                      onOpenDevSettings();
                    }}
                    className="w-full p-3 bg-[#FFD43B] hover:bg-[#f5c418] border border-[#FFD43B] text-[#171717] rounded-2xl font-black text-xs flex items-center justify-between transition active:scale-98 cursor-pointer shadow-sm"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-lg bg-[#171717]/15 border border-[#171717]/20 flex items-center justify-center shrink-0">
                        <Settings size={14} className="text-[#171717]" />
                      </span>
                      <span>إعدادات المطور والمشرف</span>
                    </div>
                    <ChevronLeft size={14} className="text-[#171717]" />
                  </button>
                </div>

                {/* Quick Tools */}
                <div className="space-y-2 pt-2 border-t border-white/10">
                  <p className="text-[10px] font-black text-[#F1DDAA]/70 uppercase tracking-widest px-1">
                    روابط سريعة
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      setIsDrawerOpen(false);
                      onOpenQr();
                    }}
                    className="w-full p-3 bg-white/[0.05] hover:bg-[#D6AD55]/15 text-white rounded-2xl font-bold text-xs flex items-center justify-between border border-white/10 hover:border-[#D6AD55]/40 transition active:scale-98 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-lg glass-icon-dark flex items-center justify-center shrink-0">
                        <QrCode size={14} className="text-[#D6AD55]" />
                      </span>
                      <span>رمز الاستجابة السريعة (QR Code)</span>
                    </div>
                    <ChevronLeft size={14} className="text-white/50" />
                  </button>
                </div>

                {/* Social Media & Communication Channels */}
                <div className="pt-3 border-t border-white/10 space-y-2">
                  <p className="text-[10px] font-black text-[#F1DDAA]/70 uppercase tracking-widest px-1">
                    صفحاتنا ووسائل التواصل الاجتماعي
                  </p>
                  
                  {/* WhatsApp Button (Original Green) */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsDrawerOpen(false);
                      setContactModalType('whatsapp');
                    }}
                    className="w-full p-3 bg-[#25D366]/18 hover:bg-[#25D366]/28 border border-[#25D366]/65 text-white rounded-2xl font-black text-xs flex items-center justify-between shadow-md transition active:scale-98 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-lg bg-[#25D366] flex items-center justify-center shrink-0 shadow-xs">
                        <MessageCircle size={15} className="text-white" />
                      </span>
                      <span>واتساب المبيعات المباشر</span>
                    </div>
                    <span className="text-[10px] bg-white/10 text-white px-2 py-0.5 rounded-lg font-mono">اختيار الرقم</span>
                  </button>

                  {/* Facebook & Instagram Only (Original Brand Colors) */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <a
                      href={GOLDEN_HOME_SOCIALS.facebook}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2.5 bg-[#1877F2]/18 hover:bg-[#1877F2]/28 text-white border border-[#1877F2]/60 rounded-xl text-center font-bold text-xs flex flex-col items-center justify-center gap-1 active:scale-95 shadow-sm transition"
                    >
                      <span className="w-7 h-7 rounded-lg bg-[#1877F2] flex items-center justify-center shadow-xs">
                        <Facebook size={15} className="text-white" />
                      </span>
                      <span className="text-[10px]">فيسبوك</span>
                    </a>

                    <a
                      href={GOLDEN_HOME_SOCIALS.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2.5 bg-gradient-to-tr from-[#F58529]/18 via-[#DD2A7B]/18 to-[#8134AF]/18 hover:from-[#F58529]/28 hover:via-[#DD2A7B]/28 hover:to-[#8134AF]/28 text-white border border-[#DD2A7B]/60 rounded-xl text-center font-bold text-xs flex flex-col items-center justify-center gap-1 active:scale-95 shadow-sm transition"
                    >
                      <span className="w-7 h-7 rounded-lg bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] flex items-center justify-center shadow-xs">
                        <Instagram size={15} className="text-white" />
                      </span>
                      <span className="text-[10px]">إنستغرام</span>
                    </a>
                  </div>
                </div>

                {/* Merged Sales Phone Button (Single Green #25D366 Button) */}
                <div className="pt-3 border-t border-white/10 space-y-2">
                  <p className="text-[10px] font-black text-[#F1DDAA]/70 uppercase tracking-widest px-1">
                    أرقام المبيعات والدعم الفني
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setIsDrawerOpen(false);
                      setContactModalType('phone');
                    }}
                    className="w-full p-3 bg-[#25D366] hover:bg-[#20ba5a] text-white rounded-2xl font-black text-xs flex items-center justify-between shadow-md transition active:scale-98 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-lg bg-white/20 border border-white/30 flex items-center justify-center shrink-0">
                        <Phone size={15} className="text-white" />
                      </span>
                      <span>أرقام التواصل المباشر</span>
                    </div>
                    <span className="text-[10px] bg-white/20 text-white px-2 py-0.5 rounded-lg font-mono">عرض الأرقام</span>
                  </button>
                </div>
              </div>

              {/* Drawer Footer */}
              <div className="p-4 border-t border-white/10 bg-[#141414] text-center">
                <p className="text-[10px] font-extrabold text-white/60 flex items-center justify-center gap-1">
                  <ShieldCheck size={12} className="text-[#D6AD55]" />
                  <span>GOLDEN HOME • خامات معتمدة وتركيب احترافي</span>
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Selection Modal */}
      <ContactSelectModal
        isOpen={!!contactModalType}
        type={contactModalType || 'phone'}
        onClose={() => setContactModalType(null)}
      />
    </>
  );
};
