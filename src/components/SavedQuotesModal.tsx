import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Save, Trash2, FolderOpen, Calendar, User, FileText, Check, AlertCircle, RefreshCw, Cloud, Search, Clock } from 'lucide-react';
import { SavedQuote } from '../types';
import { detectSavedQuoteSystem } from '../utils/systemNavigation';

interface SavedQuotesModalProps {
  isOpen: boolean;
  onClose: () => void;
  savedQuotes: SavedQuote[];
  onSaveCurrent: (name: string) => void;
  onLoadQuote: (quote: SavedQuote) => void;
  onDeleteQuote: (id: string) => void;
  currentCustomerName: string;
  formatCurrency: (val: number) => string;
  onRefresh: () => void;
  isOnline?: boolean;
  queuedEntityIds?: string[];
}

export default function SavedQuotesModal({
  isOpen,
  onClose,
  savedQuotes,
  onSaveCurrent,
  onLoadQuote,
  onDeleteQuote,
  currentCustomerName,
  formatCurrency,
  onRefresh,
  isOnline = true,
  queuedEntityIds = [],
}: SavedQuotesModalProps) {
  const [newQuoteName, setNewQuoteName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [showConfirmLoad, setShowConfirmLoad] = useState<string | null>(null);
  const [showConfirmDelete, setShowConfirmDelete] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const filteredQuotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return savedQuotes;
    return savedQuotes.filter((quote) => {
      const matchName = quote.name.toLowerCase().includes(q);
      const matchNumber = (quote.quoteNumber || '').toLowerCase().includes(q);
      const matchCust = (quote.customer?.name || '').toLowerCase().includes(q);
      const matchPhone = (quote.customer?.phone || '').toLowerCase().includes(q);
      const matchDate = (quote.date || '').toLowerCase().includes(q);
      return matchName || matchNumber || matchCust || matchPhone || matchDate;
    });
  }, [savedQuotes, searchQuery]);

  // Set default name when customer name changes or modal opens
  useEffect(() => {
    if (isOpen) {
      const defaultName = currentCustomerName.trim() 
        ? `عرض سعر - ${currentCustomerName.trim()}`
        : `عرض سعر جديد - ${new Date().toLocaleDateString('ar-EG')}`;
      setNewQuoteName(defaultName);
      setSaveSuccess(false);
      setShowConfirmLoad(null);
      setShowConfirmDelete(null);
    }
  }, [isOpen, currentCustomerName]);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuoteName.trim()) return;
    onSaveCurrent(newQuoteName.trim());
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
    }, 2000);
  };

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
        className="relative bg-white w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-3xl shadow-2xl border border-slate-150 z-10 flex flex-col text-right"
        dir="rtl"
      >
        {/* Header decoration */}
        <div className="h-2 bg-gradient-to-r from-[#B88A35] via-[#D6AD55] to-[#F1DDAA]" />

        {/* Modal Header */}
        <div className="flex justify-between items-center px-6 py-5 border-b border-white/10 bg-[#171717] text-white sticky top-0 z-20">
          <div className="flex items-center gap-2.5">
            <div className="p-2 glass-icon-dark rounded-xl">
              <FileText size={22} className="text-[#D6AD55]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black tracking-tight font-display text-white">إدارة عروض الأسعار المحفوظة</h3>
                <span className={`${isOnline ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'bg-[#D6AD55]/20 text-[#F1DDAA] border-[#D6AD55]/40'} border text-[10px] font-black px-2 py-0.5 rounded-full flex items-center gap-1`}>
                  <Cloud size={10} />
                  <span>{isOnline ? 'تخزين سحابي + محلي' : 'تخزين محلي (Offline)'}</span>
                </span>
              </div>
              <p className="text-xs text-slate-300">يتم حفظ عروض الأسعار محلياً فوراً ومزامنتها تلقائياً مع السحابة</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setIsRefreshing(true);
                onRefresh();
                setTimeout(() => setIsRefreshing(false), 800);
              }}
              className="p-1.5 rounded-xl hover:bg-white/10 text-slate-300 hover:text-white transition-all cursor-pointer flex items-center gap-1.5 text-xs font-bold"
              title="تحديث عروض الأسعار من الموقع"
            >
              <RefreshCw size={14} className={isRefreshing ? "animate-spin text-[#D6AD55]" : "text-slate-300"} />
              <span className="hidden sm:inline">مزامنة سحابية</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl hover:bg-white/10 text-slate-400 hover:text-white transition-all cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Modal Body with scrollable area */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-8 scrollbar-thin">
          
          {/* Section: Save Current Quote */}
          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200/80 space-y-4">
            <h4 className="text-slate-800 font-extrabold text-sm flex items-center gap-2 border-b border-slate-200/50 pb-2.5">
              <Save size={16} className="text-slate-500" />
              <span>حفظ عرض السعر الحالي</span>
            </h4>
            
            <form onSubmit={handleSave} className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <input
                  type="text"
                  placeholder="مثال: فيلا المهندس أحمد - التجمع"
                  value={newQuoteName}
                  onChange={(e) => setNewQuoteName(e.target.value)}
                  className="w-full p-3 text-sm bg-white border-2 border-slate-200 rounded-xl focus:ring-2 focus:ring-[#D6AD55]/35 focus:border-[#D6AD55] outline-none transition-all font-bold text-slate-800"
                  required
                />
              </div>
              <button
                type="submit"
                className={`px-6 py-3 rounded-xl font-black text-sm flex items-center justify-center gap-2 shadow-md transition duration-200 cursor-pointer active:scale-95 shrink-0 ${
                  saveSuccess 
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700' 
                    : 'bg-[#D6AD55] text-[#171717] hover:bg-[#B88A35]'
                }`}
              >
                {saveSuccess ? <Check size={16} /> : <Save size={16} />}
                <span>{saveSuccess ? 'تم الحفظ بنجاح!' : 'حفظ العرض الحالي'}</span>
              </button>
            </form>

            <div className="flex items-center gap-2 text-xs text-slate-600 pt-1 font-medium bg-[#F1DDAA]/25 p-2.5 rounded-xl border border-[#D6AD55]/35">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
              <span>ميزة تلقائية: يتم حفظ اسم العميل ورقم هاتفه تلقائياً في <strong>دليل العملاء</strong> عند حفظ أي عرض سعر.</span>
            </div>
          </div>

          {/* Section: List of Saved Quotes */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h4 className="text-slate-800 font-extrabold text-sm flex items-center gap-2">
                <FolderOpen size={16} className="text-[#B88A35]" />
                <span>العروض المحفوظة سابقاً ({filteredQuotes.length})</span>
              </h4>

              {savedQuotes.length > 0 && (
                <div className="relative w-full sm:w-64">
                  <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث بالعرض أو العميل أو الهاتف..."
                    className="w-full pr-9 pl-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-[#D6AD55]/35 focus:border-[#D6AD55] focus:bg-white outline-none transition-all"
                  />
                </div>
              )}
            </div>

            {filteredQuotes.length === 0 ? (
              <div className="text-center py-10 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                <FileText size={40} className="mx-auto text-slate-300 mb-2.5" />
                <p className="text-slate-500 font-extrabold text-sm">
                  {searchQuery ? 'لا توجد عروض مطابقة لبحثك' : 'لا توجد عروض أسعار محفوظة حالياً'}
                </p>
                <p className="text-slate-400 text-xs mt-1">
                  {searchQuery ? 'جرب البحث بكلمة أخرى أو امسح مربع البحث' : 'قم بتسمية وحفظ العرض الحالي لسهولة الوصول إليه لاحقاً'}
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                <AnimatePresence mode="popLayout">
                  {filteredQuotes.map((quote) => {
                    const isConfirming = showConfirmLoad === quote.id;
                    const isQueuedSync = queuedEntityIds.includes(quote.id);
                    const quoteSystem = detectSavedQuoteSystem(quote);
                    const isWpcQuote = quoteSystem === 'wpc';

                    return (
                      <motion.div
                        key={quote.id}
                        layout
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -50 }}
                        className="p-4 border-2 border-slate-150 rounded-2xl hover:border-[#D6AD55]/60 hover:shadow-sm transition-all flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white"
                      >
                        <div className="space-y-1.5 flex-1 text-right">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-black text-[#171717] text-sm sm:text-base">{quote.name}</span>
                            <span
                              className={`text-[10px] font-black px-2 py-0.5 rounded-lg ${
                                isWpcQuote
                                  ? 'bg-[#171717] text-[#D6AD55] border border-[#D6AD55]/50'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {isWpcQuote ? 'WPC' : 'UPVC'}
                            </span>
                            {quote.quoteNumber && (
                              <span className="text-[10px] font-mono font-black bg-[#F1DDAA]/40 text-[#171717] border border-[#D6AD55]/45 px-2 py-0.5 rounded-lg">
                                {quote.quoteNumber}
                              </span>
                            )}
                            <span className="text-[10px] sm:text-xs bg-slate-100 text-slate-600 font-bold px-2 py-0.5 rounded-lg flex items-center gap-1">
                              <Calendar size={11} />
                              {quote.date}
                            </span>
                            {isQueuedSync && (
                              <span className="text-[10px] bg-[#F1DDAA]/40 text-[#171717] border border-[#D6AD55]/50 font-black px-2 py-0.5 rounded-lg flex items-center gap-1">
                                <Clock size={10} />
                                بانتظار المزامنة
                              </span>
                            )}
                          </div>
                          
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 font-bold">
                            <span className="flex items-center gap-1">
                              <User size={12} className="text-slate-400" />
                              العميل: {quote.customer.name || 'غير محدد'}
                            </span>
                            <span>
                              {isWpcQuote
                                ? `أبواب WPC: ${quote.wpcDoors?.length || 0}`
                                : `البنود: ${quote.items.length}`}
                            </span>
                            <span className="text-[#B88A35] font-black">إجمالي القيمة: {formatCurrency(quote.totalPrice)}</span>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                          {isConfirming ? (
                            <div className="flex items-center gap-2 bg-[#F1DDAA]/25 border border-[#D6AD55]/50 p-1.5 rounded-xl text-xs font-bold text-[#171717]">
                              <AlertCircle size={14} className="text-[#B88A35]" />
                              <span>استبدال المسودة الحالية؟</span>
                              <button
                                onClick={() => {
                                  onLoadQuote(quote);
                                  setShowConfirmLoad(null);
                                  onClose();
                                }}
                                className="px-2.5 py-1 bg-[#171717] text-[#D6AD55] hover:bg-black rounded-lg cursor-pointer transition-all text-xs"
                              >
                                نعم
                              </button>
                              <button
                                onClick={() => setShowConfirmLoad(null)}
                                className="px-2.5 py-1 bg-slate-200 text-slate-700 hover:bg-slate-300 rounded-lg cursor-pointer transition-all text-xs"
                              >
                                لا
                              </button>
                            </div>
                          ) : showConfirmDelete === quote.id ? (
                            <div className="flex items-center gap-2 bg-rose-50 border border-rose-200 p-1.5 rounded-xl text-xs font-bold text-rose-950">
                              <AlertCircle size={14} className="text-rose-600 animate-pulse" />
                              <span>هل تريد إزالة عرض السعر هذا؟</span>
                              <button
                                onClick={() => {
                                  onDeleteQuote(quote.id);
                                  setShowConfirmDelete(null);
                                }}
                                className="px-2.5 py-1 bg-rose-600 text-white hover:bg-rose-700 rounded-lg cursor-pointer transition-all text-xs"
                              >
                                نعم
                              </button>
                              <button
                                onClick={() => setShowConfirmDelete(null)}
                                className="px-2.5 py-1 bg-slate-200 text-slate-700 hover:bg-slate-300 rounded-lg cursor-pointer transition-all text-xs"
                              >
                                لا
                              </button>
                            </div>
                          ) : (
                            <>
                              <button
                                onClick={() => {
                                  setShowConfirmLoad(quote.id);
                                  setShowConfirmDelete(null);
                                }}
                                className="px-3.5 py-2 bg-[#171717] hover:bg-black text-[#D6AD55] border border-[#D6AD55]/40 rounded-xl text-xs font-black flex items-center gap-1.5 transition cursor-pointer active:scale-95"
                                title="تحميل واستعادة عرض السعر"
                              >
                                <FolderOpen size={14} />
                                <span>استعادة</span>
                              </button>
                              
                              <button
                                onClick={() => {
                                  setShowConfirmDelete(quote.id);
                                  setShowConfirmLoad(null);
                                }}
                                className="p-2 text-rose-600 hover:text-white hover:bg-rose-600 rounded-xl transition cursor-pointer active:scale-95 border border-rose-100"
                                title="حذف عرض السعر"
                              >
                                <Trash2 size={15} />
                              </button>
                            </>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </div>

        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center shrink-0">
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
