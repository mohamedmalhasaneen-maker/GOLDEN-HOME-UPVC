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
import { BRAND_LOGO_URL, GOLDEN_HOME_PHONES, GOLDEN_HOME_SOCIALS } from '../../constants';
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
      <header className="sticky top-0 z-40 bg-[#0F172A] text-white border-b-2 border-[#FACC15] shadow-md px-3 py-2.5 print:hidden">
        <div className="flex items-center justify-between gap-2">
          {/* Brand Logo & Name */}
          <div className="flex items-center gap-2.5 min-w-0">
            <img 
              src={BRAND_LOGO_URL} 
              alt="GOLDEN HOME Logo" 
              className="w-10 h-10 rounded-xl border border-[#FACC15] object-contain bg-[#141414] shadow-sm shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-black text-sm text-white font-display tracking-tight truncate">
                  GOLDEN HOME
                </span>
              </div>
              <p className="text-[#94A3B8] text-[9px] font-bold tracking-widest uppercase truncate">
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
              className={`p-2 rounded-xl text-xs font-black transition-all flex items-center gap-1 active:scale-95 cursor-pointer ${
                justSaved 
                  ? 'bg-teal-500 text-white' 
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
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
              className="p-2 bg-[#25D366] hover:bg-[#20ba5a] text-white rounded-xl transition active:scale-95 shadow-sm flex items-center justify-center cursor-pointer"
              title="تواصل عبر واتساب"
            >
              <MessageCircle size={16} />
            </button>

            {/* Direct Phone Call Button */}
            <button
              type="button"
              onClick={() => setContactModalType('phone')}
              className="p-2 bg-slate-800 hover:bg-slate-700 text-[#FACC15] rounded-xl border border-slate-700 transition active:scale-95 cursor-pointer"
              title="اتصال بالمبيعات"
            >
              <Phone size={16} />
            </button>

            {/* Drawer Menu Trigger */}
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              className="p-2 bg-[#FACC15] text-[#0F172A] rounded-xl font-black transition active:scale-95 shadow-sm"
              title="القائمة"
            >
              <Menu size={18} />
            </button>
          </div>
        </div>

        {/* Slim PWA Status & Quick Install Bar */}
        {syncStatus && (
          <div className="mt-2 pt-2 border-t border-slate-800/90 flex items-center justify-between gap-2">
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
              className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm cursor-pointer"
            />

            {/* Drawer Content */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 280 }}
              className="relative w-full max-w-xs bg-[#0F172A] text-white h-full shadow-2xl flex flex-col z-10 overflow-y-auto"
              dir="rtl"
            >
              {/* Drawer Header */}
              <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/80">
                <div className="flex items-center gap-3">
                  <img 
                    src={BRAND_LOGO_URL} 
                    alt="GOLDEN HOME Logo" 
                    className="w-10 h-10 rounded-xl border border-[#FACC15] object-contain bg-[#141414]"
                  />
                  <div>
                    <h3 className="font-black text-sm text-white">GOLDEN HOME</h3>
                    <p className="text-[10px] text-[#FACC15] font-bold">GOLDEN HOME للـ UPVC</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsDrawerOpen(false)}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Drawer Body Items */}
              <div className="p-4 space-y-3 flex-1">
                {/* Theme Toggle */}
                <div className="bg-slate-800/80 p-3 rounded-2xl border border-slate-700/60 flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-300">مظهر التطبيق:</span>
                  <button
                    type="button"
                    onClick={onToggleTheme}
                    className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-white rounded-xl text-xs font-black flex items-center gap-1.5 transition active:scale-95"
                  >
                    {theme === 'dark' ? (
                      <>
                        <Sun size={14} className="text-[#FACC15]" />
                        <span>مظهر فاتح</span>
                      </>
                    ) : (
                      <>
                        <Moon size={14} className="text-indigo-300" />
                        <span>مظهر داكن</span>
                      </>
                    )}
                  </button>
                </div>

                {/* PWA Status & Install inside Drawer */}
                {syncStatus && (
                  <div className="space-y-2">
                    <div className="bg-slate-800/80 p-3 rounded-2xl border border-slate-700/60 flex items-center justify-between gap-2">
                      <ConnectionStatusBadge syncStatus={syncStatus} onSyncNow={onSyncNow} />
                    </div>
                    <PWAInstallButton variant="drawer" />
                  </div>
                )}

                {/* Quick App Actions */}
                <div className="space-y-2 pt-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
                    قوائم النظام والحسابات
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      setIsDrawerOpen(false);
                      onOpenSavedQuotes();
                    }}
                    className="w-full p-3 bg-indigo-600/20 border border-indigo-500/30 hover:bg-indigo-600/30 text-indigo-200 rounded-2xl font-black text-xs flex items-center justify-between transition active:scale-98"
                  >
                    <div className="flex items-center gap-2.5">
                      <FileText size={16} className="text-indigo-400" />
                      <span>عروض الأسعار المحفوظة</span>
                    </div>
                    <span className="bg-indigo-500 text-white text-[11px] font-extrabold px-2 py-0.5 rounded-lg">
                      {savedQuotesCount}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsDrawerOpen(false);
                      onOpenCustomers();
                    }}
                    className="w-full p-3 bg-emerald-600/20 border border-emerald-500/30 hover:bg-emerald-600/30 text-emerald-200 rounded-2xl font-black text-xs flex items-center justify-between transition active:scale-98"
                  >
                    <div className="flex items-center gap-2.5">
                      <Users size={16} className="text-emerald-400" />
                      <span>دليل العملاء المسجلين</span>
                    </div>
                    <span className="bg-emerald-500 text-white text-[11px] font-extrabold px-2 py-0.5 rounded-lg">
                      {customersCount}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsDrawerOpen(false);
                      onOpenDevSettings();
                    }}
                    className="w-full p-3 bg-[#FACC15]/15 border border-[#FACC15]/30 hover:bg-[#FACC15]/25 text-amber-200 rounded-2xl font-black text-xs flex items-center justify-between transition active:scale-98"
                  >
                    <div className="flex items-center gap-2.5">
                      <Settings size={16} className="text-[#FACC15]" />
                      <span>إعدادات المطور والمشرف</span>
                    </div>
                    <ChevronLeft size={14} className="text-slate-400" />
                  </button>
                </div>

                {/* Quick Tools */}
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
                    روابط سريعة
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      setIsDrawerOpen(false);
                      onOpenQr();
                    }}
                    className="w-full p-3 bg-slate-800/80 hover:bg-slate-800 text-slate-200 rounded-2xl font-bold text-xs flex items-center justify-between border border-slate-700/60 transition active:scale-98"
                  >
                    <div className="flex items-center gap-2.5">
                      <QrCode size={16} className="text-teal-400" />
                      <span>رمز الاستجابة السريعة (QR Code)</span>
                    </div>
                    <ChevronLeft size={14} className="text-slate-500" />
                  </button>
                </div>

                {/* Social Media & Communication Channels */}
                <div className="pt-3 border-t border-slate-800 space-y-2">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
                    صفحاتنا ووسائل التواصل الاجتماعي
                  </p>
                  
                  {/* Green WhatsApp Button */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsDrawerOpen(false);
                      setContactModalType('whatsapp');
                    }}
                    className="w-full p-3 bg-[#25D366] hover:bg-[#20ba5a] text-white rounded-2xl font-black text-xs flex items-center justify-between shadow-md transition active:scale-98 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <MessageCircle size={18} className="text-white" />
                      <span>واتساب المبيعات المباشر</span>
                    </div>
                    <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-lg font-mono">اختيار الرقم</span>
                  </button>

                  {/* Facebook & Instagram Only */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <a
                      href={GOLDEN_HOME_SOCIALS.facebook}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2.5 bg-[#1877F2] hover:bg-[#155fc0] text-white rounded-xl text-center font-bold text-xs flex flex-col items-center justify-center gap-1 active:scale-95 shadow-sm"
                    >
                      <Facebook size={18} />
                      <span className="text-[10px]">فيسبوك</span>
                    </a>

                    <a
                      href={GOLDEN_HOME_SOCIALS.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2.5 bg-gradient-to-r from-[#833AB4] via-[#FD1D1D] to-[#F56040] text-white rounded-xl text-center font-bold text-xs flex flex-col items-center justify-center gap-1 active:scale-95 shadow-sm"
                    >
                      <Instagram size={18} />
                      <span className="text-[10px]">إنستغرام</span>
                    </a>
                  </div>
                </div>

                {/* Sales Phones (Clickable tel: links) */}
                <div className="pt-3 border-t border-slate-800 space-y-2">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
                    أرقام المبيعات والدعم الفني
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {GOLDEN_HOME_PHONES.map((phone) => (
                      <a
                        key={phone.id}
                        href={phone.telLink}
                        onClick={() => setIsDrawerOpen(false)}
                        className="p-2.5 bg-slate-800 hover:bg-slate-700 rounded-xl text-center font-mono font-bold text-xs text-[#FACC15] border border-slate-700 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Phone size={13} />
                        <span>{phone.display}</span>
                      </a>
                    ))}
                  </div>
                </div>
              </div>

              {/* Drawer Footer */}
              <div className="p-4 border-t border-slate-800 bg-slate-900/90 text-center">
                <p className="text-[10px] font-extrabold text-slate-400 flex items-center justify-center gap-1">
                  <ShieldCheck size={12} className="text-emerald-400" />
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
