import React from 'react';
import { AlertCircle, Plus, X } from 'lucide-react';

interface NewQuoteConfirmModalProps {
  isOpen: boolean;
  systemName: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const NewQuoteConfirmModal: React.FC<NewQuoteConfirmModalProps> = ({
  isOpen,
  systemName,
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 print:hidden" dir="rtl">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/70 backdrop-blur-sm cursor-pointer"
        onClick={onCancel}
      />

      {/* Modal Box */}
      <div
        data-testid="new-quote-confirm-modal"
        className="relative bg-[#171717] text-white rounded-3xl border-2 border-[#D6AD55] shadow-2xl w-full max-w-md p-6 z-10 space-y-5"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#D6AD55]/20 border border-[#D6AD55]/40 text-[#D6AD55] flex items-center justify-center shrink-0">
              <Plus size={20} />
            </span>
            <h3 className="text-lg font-black font-display text-[#D6AD55]">
              فتح عرض سعر جديد ({systemName})
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="إغلاق"
            className="p-2 rounded-xl bg-white/10 text-white/70 hover:text-[#D6AD55] transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex items-start gap-3.5 bg-white/[0.04] p-4 rounded-2xl border border-white/10">
          <AlertCircle size={22} className="text-[#D6AD55] shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm font-bold text-slate-200 leading-relaxed">
            هل تريد فتح عرض سعر جديد؟ سيتم حفظ العرض الحالي والانتقال إلى عرض جديد.
          </p>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            data-testid="cancel-new-quote-btn"
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs sm:text-sm font-black transition cursor-pointer"
          >
            إلغاء
          </button>

          <button
            type="button"
            onClick={onConfirm}
            data-testid="confirm-new-quote-btn"
            className="px-5 py-2.5 rounded-xl bg-[#D6AD55] hover:bg-[#B88A35] text-[#171717] text-xs sm:text-sm font-black flex items-center gap-2 shadow-md transition cursor-pointer"
          >
            <Plus size={16} />
            <span>حفظ وفتح عرض جديد</span>
          </button>
        </div>
      </div>
    </div>
  );
};
