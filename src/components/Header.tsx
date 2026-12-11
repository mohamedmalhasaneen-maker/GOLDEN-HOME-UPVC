import { useState } from 'react';
import { Phone, MessageCircle, Facebook, Instagram, Settings, FileText, Save, Check, Users } from 'lucide-react';
import { motion } from 'motion/react';
import { BRAND_LOGO_URL, GOLDEN_HOME_PHONES, GOLDEN_HOME_SOCIALS } from '../constants';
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
    <header className="bg-[#0F172A] text-white py-6 border-b-4 border-[#FACC15] shadow-lg print:hidden">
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
              className="w-16 h-16 rounded-2xl border-2 border-[#FACC15] object-contain bg-[#141414] shadow-md print:border-slate-800"
              referrerPolicy="no-referrer"
            />
            <div className="text-right">
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight leading-none font-display text-white print:text-[#0F172A] flex items-center gap-2">
                GOLDEN HOME
              </h1>
              <div className="flex flex-wrap items-center gap-2 mt-1.5">
                <p className="text-[#94A3B8] text-[10px] sm:text-xs font-bold tracking-widest uppercase print:text-slate-500">UPVC WINDOWS & DOORS SOLUTIONS</p>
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
                  ? 'bg-teal-600 hover:bg-teal-700' 
                  : 'bg-emerald-600 hover:bg-emerald-700'
              } text-white font-extrabold text-xs px-3.5 py-2.5 rounded-xl transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer shadow-md shadow-emerald-950/20 group/btn`}
              title="حفظ عرض السعر الحالي تلقائياً"
            >
              {justSaved ? (
                <>
                  <Check size={14} className="text-white animate-bounce" />
                  <span>تم حفظ العرض بنجاح! ✓</span>
                </>
              ) : (
                <>
                  <Save size={14} className="text-white" />
                  <span>حفظ عرض السعر</span>
                </>
              )}
            </button>

            {/* Saved Quotes dropdown trigger */}
            <button
              type="button"
              onClick={onOpenSavedQuotes}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs px-3.5 py-2.5 rounded-xl transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer shadow-md shadow-indigo-950/20 group/btn"
              title="عرض وإدارة عروض الأسعار المحفوظة في GOLDEN HOME"
            >
              <FileText size={14} className="text-white" />
              <span>عروض الأسعار {savedQuotesCount > 0 ? `(${savedQuotesCount})` : ''}</span>
            </button>

            {/* Registered Customers Directory Button */}
            {onOpenCustomers && (
              <button
                type="button"
                onClick={onOpenCustomers}
                className="bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs px-3.5 py-2.5 rounded-xl transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer shadow-md shadow-emerald-950/20 group/btn"
                title="عرض وإدارة قائمة العملاء المسجلين في قاعدة البيانات السحابية"
              >
                <Users size={14} className="text-[#FACC15]" />
                <span>دليل العملاء {typeof customersCount === 'number' && customersCount > 0 ? `(${customersCount})` : ''}</span>
              </button>
            )}

            {/* Install PWA Button */}
            <PWAInstallButton variant="header" />

            {/* Developer Settings Trigger Button */}
            <button
              type="button"
              onClick={onOpenDevSettings}
              className="bg-[#FACC15] hover:bg-[#E2B90F] text-[#0F172A] font-extrabold text-xs px-3.5 py-2.5 rounded-xl transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer shadow-md shadow-amber-955/20 group/btn"
              title="تعديل جدول الأسعار الأساسية للمصنع"
            >
              <Settings size={14} className="text-[#0F172A] group-hover/btn:rotate-90 transition-transform duration-300" />
              <span>إعدادات المطور</span>
            </button>

            {/* Phones */}
            <div className="flex gap-2">
              {GOLDEN_HOME_PHONES.map((phone) => (
                <a 
                  key={phone.id}
                  href={phone.telLink} 
                  className="bg-slate-800 hover:bg-slate-700 text-white font-mono font-bold text-xs px-3 py-2 rounded-xl border border-slate-700/50 transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer shadow-sm"
                >
                  <Phone size={12} className="text-[#FACC15]" />
                  <span>{phone.display}</span>
                </a>
              ))}
            </div>

            {/* Green WhatsApp Button */}
            <button 
              type="button"
              onClick={() => setContactModalType('whatsapp')}
              className="bg-[#25D366] hover:bg-[#20ba5a] text-white font-bold text-xs px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer shadow-md shadow-green-950/10"
            >
              <MessageCircle size={14} className="text-white" />
              <span>واتساب</span>
            </button>

            {/* Social channels (Facebook & Instagram only) */}
            <div className="flex gap-2">
              <a 
                href={GOLDEN_HOME_SOCIALS.facebook} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="bg-[#1877F2] hover:bg-[#155fc0] text-white px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm active:scale-95 cursor-pointer"
              >
                <Facebook size={13} />
                <span className="hidden sm:inline">فيسبوك</span>
              </a>
              <a 
                href={GOLDEN_HOME_SOCIALS.instagram} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="bg-gradient-to-r from-[#833AB4] via-[#FD1D1D] to-[#F56040] hover:opacity-95 text-white px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm active:scale-95 cursor-pointer"
              >
                <Instagram size={13} />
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
