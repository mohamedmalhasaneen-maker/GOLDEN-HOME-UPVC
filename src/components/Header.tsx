import { useState } from 'react';
import { Phone, MessageCircle, Facebook, Instagram, Settings, FileText, Save, Check, Users } from 'lucide-react';
import { motion } from 'motion/react';
import { BRAND_LOGO_URL, GOLDEN_HOME_SOCIALS } from '../constants';
import { ContactSelectModal } from './ContactSelectModal';
import { ConnectionStatusBadge } from './pwa/ConnectionStatusBadge';
import { PWAInstallButton } from './pwa/PWAInstallButton';
import { SyncStatusSnapshot } from '../pwa/syncEngine';

interface HeaderProps {
  onOpenDevSettings: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  savedQuotesCount: number;
  onOpenSavedQuotes: () => void;
  onSaveQuoteAuto: () => void;
  customersCount?: number;
  onOpenCustomers?: () => void;
  syncStatus?: SyncStatusSnapshot;
  onSyncNow?: () => void;
}

export default function Header({ 
  onOpenDevSettings, 
  theme, 
  onToggleTheme, 
  savedQuotesCount, 
  onOpenSavedQuotes,
  onSaveQuoteAuto,
  customersCount,
  onOpenCustomers,
  syncStatus,
  onSyncNow,
}: HeaderProps) {
  const [justSaved, setJustSaved] = useState(false);
  const [contactModalType, setContactModalType] = useState<'phone' | 'whatsapp' | 'all' | null>(null);

  const handleAutoSave = () => {
    onSaveQuoteAuto();
    setJustSaved(true);
    setTimeout(() => {
      setJustSaved(false);
    }, 2000);
  };

  return (
    <header className="bg-[#171717] text-white py-6 border-b-4 border-[#D6AD55] shadow-lg print:hidden">
      <div className="max-w-5xl mx-auto px-4 flex flex-col gap-6 text-right">
        {/* Brand Area and dense links line */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-6">
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-4 text-right w-full lg:w-auto"
          >
            <img 
              src={BRAND_LOGO_URL} 
              alt="GOLDEN HOME Logo" 
              className="w-16 h-16 rounded-2xl border-2 border-[#D6AD55] object-contain bg-[#171717] shadow-md print:border-slate-800"
              referrerPolicy="no-referrer"
            />
            <div className="text-right">
              <h1 dir="ltr" className="text-2xl sm:text-3xl font-black tracking-tight leading-none font-display text-white print:text-[#171717] inline-flex items-center gap-2">
                <span className="text-[#D6AD55]">GOLDEN</span>
                <span className="text-white print:text-[#171717]">HOME</span>
              </h1>
              <div className="flex flex-wrap items-center gap-2 mt-1.5">
                <p className="text-[#F1DDAA]/80 text-[10px] sm:text-xs font-bold tracking-widest uppercase print:text-slate-500">UPVC WINDOWS & DOORS SOLUTIONS</p>
                {syncStatus && <ConnectionStatusBadge syncStatus={syncStatus} onSyncNow={onSyncNow} />}
              </div>
            </div>
          </motion.div>
          
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-wrap items-center gap-2 sm:gap-3 w-full lg:w-auto text-right justify-start lg:justify-end"
          >
            {/* Save current Quote button */}
            <button
              type="button"
              onClick={handleAutoSave}
              disabled={justSaved}
              className={`${
                justSaved 
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-500' 
                  : 'bg-[#D6AD55] hover:bg-[#B88A35] text-[#171717] border-[#F1DDAA]/50'
              } border font-extrabold text-xs px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 active:scale-95 cursor-pointer shadow-md group/btn`}
              title="حفظ عرض السعر الحالي تلقائياً"
            >
              {justSaved ? (
                <>
                  <span className="w-6 h-6 rounded-lg bg-white/20 border border-white/30 flex items-center justify-center shrink-0">
                    <Check size={13} className="text-white animate-bounce" />
                  </span>
                  <span>تم حفظ العرض بنجاح! ✓</span>
                </>
              ) : (
                <>
                  <span className="w-6 h-6 rounded-lg bg-[#171717]/15 border border-[#171717]/20 flex items-center justify-center shrink-0">
                    <Save size={13} className="text-[#171717]" />
                  </span>
                  <span>حفظ عرض السعر</span>
                </>
              )}
            </button>

            {/* Saved Quotes dropdown trigger */}
            <button
              type="button"
              onClick={onOpenSavedQuotes}
              className="bg-white/[0.06] hover:bg-[#D6AD55]/18 text-white border border-[#D6AD55]/35 hover:border-[#D6AD55] font-extrabold text-xs px-3 py-2 rounded-xl transition-all flex items-center gap-2 active:scale-95 cursor-pointer shadow-sm group/btn"
              title="عرض وإدارة عروض الأسعار المحفوظة في GOLDEN HOME"
            >
              <span className="w-6 h-6 rounded-lg glass-icon-dark flex items-center justify-center shrink-0">
                <FileText size={13} className="text-[#D6AD55]" />
              </span>
              <span>عروض الأسعار {savedQuotesCount > 0 ? `(${savedQuotesCount})` : ''}</span>
            </button>

            {/* Registered Customers Directory Button */}
            {onOpenCustomers && (
              <button
                type="button"
                onClick={onOpenCustomers}
                className="bg-white/[0.06] hover:bg-[#D6AD55]/18 text-white border border-[#D6AD55]/35 hover:border-[#D6AD55] font-extrabold text-xs px-3 py-2 rounded-xl transition-all flex items-center gap-2 active:scale-95 cursor-pointer shadow-sm group/btn"
                title="عرض وإدارة قائمة العملاء المسجلين في قاعدة البيانات السحابية"
              >
                <span className="w-6 h-6 rounded-lg glass-icon-dark flex items-center justify-center shrink-0">
                  <Users size={13} className="text-[#D6AD55]" />
                </span>
                <span>دليل العملاء {typeof customersCount === 'number' && customersCount > 0 ? `(${customersCount})` : ''}</span>
              </button>
            )}

            {/* Install PWA Button */}
            <PWAInstallButton variant="header" />

            {/* Developer Settings Trigger Button */}
            <button
              type="button"
              onClick={onOpenDevSettings}
              className="bg-[#FFD43B] hover:bg-[#f5c418] text-[#171717] border border-[#FFD43B] font-extrabold text-xs px-3 py-2 rounded-xl transition-all flex items-center gap-2 active:scale-95 cursor-pointer shadow-md group/btn"
              title="تعديل جدول الأسعار الأساسية للمصنع"
            >
              <span className="w-6 h-6 rounded-lg bg-[#171717]/15 border border-[#171717]/20 flex items-center justify-center shrink-0">
                <Settings size={13} className="text-[#171717] group-hover/btn:rotate-90 transition-transform duration-300" />
              </span>
              <span>إعدادات المطور</span>
            </button>

            {/* Merged Contact Numbers Button (Single Green #25D366 Button) */}
            <button
              type="button"
              onClick={() => setContactModalType('phone')}
              className="bg-[#25D366] hover:bg-[#20ba5a] text-white border border-[#25D366] font-extrabold text-xs px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 active:scale-95 cursor-pointer shadow-md"
              title="عرض أرقام التواصل والاتصال المباشر"
            >
              <span className="w-5 h-5 rounded-md bg-white/20 border border-white/30 flex items-center justify-center shrink-0">
                <Phone size={12} className="text-white" />
              </span>
              <span>أرقام التواصل</span>
            </button>

            {/* WhatsApp Button (Original WhatsApp Green) */}
            <button 
              type="button"
              onClick={() => setContactModalType('whatsapp')}
              className="bg-[#25D366]/18 hover:bg-[#25D366]/30 text-white border border-[#25D366]/70 hover:border-[#25D366] font-bold text-xs px-3 py-2 rounded-xl transition-all flex items-center gap-2 active:scale-95 cursor-pointer shadow-sm"
            >
              <span className="w-6 h-6 rounded-lg bg-[#25D366] flex items-center justify-center shrink-0 shadow-xs">
                <MessageCircle size={13} className="text-white" />
              </span>
              <span>واتساب</span>
            </button>

            {/* Social channels (Facebook Blue & Instagram Gradient — original brand colors) */}
            <div className="flex gap-2">
              <a 
                href={GOLDEN_HOME_SOCIALS.facebook} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="bg-[#1877F2]/18 hover:bg-[#1877F2]/30 text-white border border-[#1877F2]/60 hover:border-[#1877F2] px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm active:scale-95 cursor-pointer"
              >
                <span className="w-5 h-5 rounded-md bg-[#1877F2] flex items-center justify-center shrink-0 shadow-xs">
                  <Facebook size={12} className="text-white" />
                </span>
                <span className="hidden sm:inline">فيسبوك</span>
              </a>
              <a 
                href={GOLDEN_HOME_SOCIALS.instagram} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="bg-gradient-to-tr from-[#F58529]/18 via-[#DD2A7B]/18 to-[#8134AF]/18 hover:from-[#F58529]/30 hover:via-[#DD2A7B]/30 hover:to-[#8134AF]/30 text-white border border-[#DD2A7B]/60 hover:border-[#DD2A7B] px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm active:scale-95 cursor-pointer"
              >
                <span className="w-5 h-5 rounded-md bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] flex items-center justify-center shrink-0 shadow-xs">
                  <Instagram size={12} className="text-white" />
                </span>
                <span className="hidden sm:inline">إنستغرام</span>
              </a>
            </div>
          </motion.div>
        </div>
      </div>

      <ContactSelectModal
        isOpen={!!contactModalType}
        type={contactModalType || 'whatsapp'}
        onClose={() => setContactModalType(null)}
      />
    </header>
  );
}
