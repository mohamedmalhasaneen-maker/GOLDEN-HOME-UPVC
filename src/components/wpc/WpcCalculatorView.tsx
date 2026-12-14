import React from 'react';
import {
  DoorClosed,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  FileText,
  AlertCircle,
  Check,
  Lock,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CustomerInfo,
  WpcAddonId,
  WpcCalculationSummary,
  WpcDoorItem,
  WpcDoorSizePreset,
  WpcPackageType,
  WpcPricingConfig,
} from '../../types';
import { WPC_ADDON_DEFS, WPC_PACKAGE_DEFS, WPC_STANDARD_SIZES } from '../../constants';
import { getWpcAddonPrice } from '../../utils/wpcCalculations';

interface WpcCalculatorViewProps {
  customer: CustomerInfo;
  doors: WpcDoorItem[];
  summary: WpcCalculationSummary;
  pricing: WpcPricingConfig;
  quoteNumber: string;
  formatCurrency: (value: number) => string;
  onAddDoor: () => void;
  onRemoveDoor: (id: number) => void;
  onUpdateDoorField: (id: number, field: keyof WpcDoorItem, value: unknown) => void;
  onSelectSizePreset: (id: number, preset: WpcDoorSizePreset) => void;
  onSelectPackage: (id: number, pkg: WpcPackageType) => void;
  onToggleAddon: (id: number, addonId: WpcAddonId) => void;
  onGoToWpcPreview: () => void;
  onOpenNewQuote?: () => void;
  customerFormSlot?: React.ReactNode;
}

export const WpcCalculatorView: React.FC<WpcCalculatorViewProps> = ({
  customer,
  doors,
  summary,
  pricing,
  quoteNumber,
  formatCurrency,
  onAddDoor,
  onRemoveDoor,
  onUpdateDoorField,
  onSelectSizePreset,
  onSelectPackage,
  onToggleAddon,
  onGoToWpcPreview,
  customerFormSlot,
}) => {
  const hasInvalidCustomDoor = summary.doorsCalculated.some(
    (d) => d.sizePreset === 'custom' && !d.isCustomSizeValid
  );

  return (
    <section
      id="wpc-calculator-section"
      data-testid="wpc-calculator-view"
      className="space-y-6 sm:space-y-8 text-right"
      dir="rtl"
    >
      {/* Header Banner */}
      <div className="bg-white rounded-3xl border-2 border-slate-200 border-r-8 border-r-[#D6AD55] p-5 sm:p-8 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-3">
              <span className="glass-icon-light p-2.5 rounded-xl text-[#B88A35] inline-flex items-center justify-center shrink-0">
                <DoorClosed size={22} />
              </span>
              <h2 className="text-xl sm:text-2xl font-display font-black text-[#171717]">
                حساب أسعار أبواب WPC
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 font-bold leading-relaxed">
              تسعير مستقل بالباب الواحد (حسب المقاس والباقة والإضافات) — لا يختلط هذا الحساب ولا إجماليه مع عرض سعر الشبابيك UPVC.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onGoToWpcPreview}
              data-testid="wpc-to-preview-btn"
              className="px-4 py-2.5 rounded-xl bg-[#171717] hover:bg-black text-[#D6AD55] border border-[#D6AD55]/50 text-xs font-black flex items-center gap-1.5 shadow-sm transition cursor-pointer whitespace-nowrap"
            >
              <FileText size={15} />
              <span>التالي: معاينة عرض سعر WPC (PDF)</span>
              <ArrowLeft size={15} />
            </button>
          </div>
        </div>

        {/* Linked Customer Reference Strip (unboxed clean metadata) */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-bold text-slate-500">
          <span className="tabular-nums">
            رقم العرض:{' '}
            <strong data-testid="wpc-quote-number" className="text-[#171717] font-mono font-black">
              {quoteNumber}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            العميل:{' '}
            <strong className="text-[#171717] font-black">
              {customer.name?.trim() || 'عميل GOLDEN HOME'}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            التاريخ: <strong className="text-[#171717] font-mono">{customer.date || 'اليوم'}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            عدد الأبواب: <strong className="text-[#171717] font-black">{summary.totalDoorsCount}</strong>
          </span>
        </div>
      </div>

      {/* Independent WPC Customer Details Form */}
      {customerFormSlot}

      {/* Custom size validation notice */}
      {hasInvalidCustomDoor && (
        <div
          role="alert"
          data-testid="wpc-custom-size-warning"
          className="bg-amber-50 border border-amber-300 rounded-2xl px-4 py-3 flex items-center gap-2.5 text-xs font-bold text-amber-900"
        >
          <AlertCircle size={16} className="text-amber-600 shrink-0" />
          <span>
            بعض الأبواب محددة بمقاس «مقاس آخر» — يرجى إدخال العرض والارتفاع بالسنتيمتر بشكل إلزامي لكل باب قبل اعتماد المعاينة النهائية.
          </span>
        </div>
      )}

      {/* Doors Cards List */}
      <div className="space-y-6">
        {summary.doorsCalculated.length === 0 ? (
          <div
            data-testid="wpc-empty-doors-state"
            className="bg-white rounded-3xl border-2 border-dashed border-slate-300 p-8 text-center space-y-2"
          >
            <DoorClosed size={36} className="mx-auto text-[#B88A35]" />
            <h3 className="text-base font-black text-[#171717]">
              لا توجد أبواب WPC مضافة في العرض الجديد حالياً
            </h3>
            <p className="text-xs font-bold text-slate-500">
              يمكنك إدخال بيانات العميل ثم الضغط على زر «إضافة باب WPC جديد» بالأسفل لبدء تسعير الأبواب.
            </p>
          </div>
        ) : (
        <AnimatePresence mode="popLayout" initial={false}>
          {summary.doorsCalculated.map((door, index) => {
            const doorNum = String(index + 1).padStart(2, '0');
            const isCollapsed = Boolean(door.isCollapsed);
            const isCustom = door.sizePreset === 'custom';
            const isInclusive = door.packageType === 'inclusive';

            return (
              <motion.div
                key={door.id}
                layout
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                data-testid={`wpc-door-card-${door.id}`}
                className="bg-white rounded-3xl border-2 border-slate-200 overflow-hidden shadow-sm hover:border-[#D6AD55] border-r-8 border-r-[#D6AD55] transition-all duration-200"
              >
                {/* Card Header */}
                <div className="bg-[#F8F9FA] px-4 sm:px-6 py-3.5 border-b-2 border-slate-200 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-9 h-9 sm:w-10 sm:h-10 bg-[#171717] border border-[#D6AD55]/50 rounded-xl flex items-center justify-center font-black text-base sm:text-lg text-[#D6AD55] shrink-0 tabular-nums">
                      {doorNum}
                    </div>
                    <input
                      type="text"
                      aria-label={`اسم باب WPC رقم ${index + 1}`}
                      value={door.title}
                      onChange={(e) => onUpdateDoorField(door.id, 'title', e.target.value)}
                      placeholder="اسم الباب (مثال: باب الغرفة الرئيسية)"
                      className="bg-transparent font-display font-black text-base sm:text-lg text-[#171717] focus:outline-none focus:border-b-2 focus:border-[#D6AD55] w-full min-w-0"
                    />
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onUpdateDoorField(door.id, 'isCollapsed', !isCollapsed)}
                      data-testid={`wpc-toggle-collapse-${door.id}`}
                      aria-expanded={!isCollapsed}
                      aria-label={isCollapsed ? `توسيع ${door.title}` : `تصغير ${door.title}`}
                      className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border font-black text-xs transition cursor-pointer whitespace-nowrap ${
                        isCollapsed
                          ? 'bg-[#D6AD55] text-[#171717] border-[#B88A35]'
                          : 'bg-[#171717] text-[#D6AD55] border-[#D6AD55]/50 hover:bg-black'
                      }`}
                    >
                      {isCollapsed ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
                      <span className="hidden sm:inline">{isCollapsed ? 'توسيع' : 'تصغير'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onRemoveDoor(door.id)}
                      data-testid={`wpc-remove-door-${door.id}`}
                      aria-label={`حذف ${door.title}`}
                      className="text-red-500 hover:text-red-700 p-2 rounded-full hover:bg-red-50 transition cursor-pointer"
                    >
                      <Trash2 size={19} />
                    </button>
                  </div>
                </div>

                {/* Collapsed Summary */}
                {isCollapsed && (
                  <div
                    data-testid={`wpc-collapsed-summary-${door.id}`}
                    className="px-4 sm:px-6 py-3.5 bg-white flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-600 font-bold">
                      <span className="text-[#171717] font-black">{door.sizeLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {isInclusive ? 'شامل النقل والتركيب والإكسسوارات' : 'بدون نقل أو تركيب أو إكسسوارات'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">الكمية: {door.quantity}</span>
                      {door.effectiveAddons.length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">الإضافات: {door.effectiveAddons.length}</span>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500 font-bold">إجمالي الباب:</span>
                      <span className="text-base font-black text-[#171717] font-mono tabular-nums bg-[#F1DDAA]/40 border border-[#D6AD55]/50 px-3 py-1 rounded-xl">
                        {formatCurrency(door.lineTotal)}
                      </span>
                    </div>
                  </div>
                )}

                {/* Expanded Body */}
                {!isCollapsed && (
                  <div className="p-4 sm:p-6 space-y-6">
                    {/* 1. Size Selection & Quantity */}
                    <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 items-start">
                      <div className="lg:col-span-3 space-y-3">
                        <div className="flex items-center justify-between">
                          <h3 className="text-xs sm:text-sm font-black text-[#171717]">
                            1. اختيار مقاس الباب
                          </h3>
                          <span className="text-[11px] text-slate-500 font-bold">{door.sizeLabel}</span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          {WPC_STANDARD_SIZES.map((sz) => {
                            const selected = door.sizePreset === sz.id;
                            const extraPrice = pricing[sz.pricingKey];
                            return (
                              <button
                                key={sz.id}
                                type="button"
                                data-testid={`wpc-size-${sz.id}-${door.id}`}
                                aria-pressed={selected}
                                onClick={() => onSelectSizePreset(door.id, sz.id)}
                                className={`p-3 rounded-xl border-2 text-center transition cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                                  selected
                                    ? 'bg-[#171717] text-[#D6AD55] border-[#D6AD55] shadow-sm'
                                    : 'bg-slate-50 hover:bg-[#F1DDAA]/20 text-[#171717] border-slate-200'
                                }`}
                              >
                                <span className="font-black text-xs sm:text-sm tabular-nums whitespace-nowrap">
                                  <span dir="ltr">{sz.width} × {sz.height}</span> سم
                                </span>
                                {extraPrice > 0 && (
                                  <span className={`text-[10px] font-mono font-bold tabular-nums ${selected ? 'text-[#F1DDAA]' : 'text-slate-500'}`}>
                                    +{formatCurrency(extraPrice)}
                                  </span>
                                )}
                              </button>
                            );
                          })}

                          <button
                            type="button"
                            data-testid={`wpc-size-custom-${door.id}`}
                            aria-pressed={isCustom}
                            onClick={() => onSelectSizePreset(door.id, 'custom')}
                            className={`p-3 rounded-xl border-2 text-center transition cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                              isCustom
                                ? 'bg-[#171717] text-[#D6AD55] border-[#D6AD55] shadow-sm'
                                : 'bg-slate-50 hover:bg-[#F1DDAA]/20 text-[#171717] border-slate-200'
                            }`}
                          >
                            <span className="font-black text-xs sm:text-sm whitespace-nowrap">مقاس آخر</span>
                            <span className={`text-[10px] font-mono font-bold tabular-nums ${isCustom ? 'text-[#F1DDAA]' : 'text-slate-500'}`}>
                              +{formatCurrency(pricing.customSize)} مقاس خاص
                            </span>
                          </button>
                        </div>

                        {/* Mandatory Custom Dimensions when "مقاس آخر" is active */}
                        {isCustom && (
                          <div
                            data-testid={`wpc-custom-dims-${door.id}`}
                            className="bg-[#F1DDAA]/20 border border-[#D6AD55] rounded-2xl p-4 space-y-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black text-[#171717]">
                              <span>إدخال مقاس الباب الخاص بالسنتيمتر (إلزامي)</span>
                              <span className="text-[11px] text-amber-800 font-bold">
                                تم تفعيل إضافة «مقاس خاص» (+{formatCurrency(pricing.customSize)}) تلقائياً
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label
                                  htmlFor={`wpc-custom-width-${door.id}`}
                                  className="block text-xs font-extrabold text-slate-600 mb-1"
                                >
                                  العرض (سم) *
                                </label>
                                <input
                                  id={`wpc-custom-width-${door.id}`}
                                  data-testid={`wpc-custom-width-${door.id}`}
                                  type="number"
                                  min="1"
                                  required
                                  value={door.customWidth || ''}
                                  onChange={(e) =>
                                    onUpdateDoorField(
                                      door.id,
                                      'customWidth',
                                      e.target.value === '' ? 0 : Number(e.target.value)
                                    )
                                  }
                                  placeholder="مثال: 95"
                                  className={`w-full p-2.5 bg-white border-2 rounded-xl text-center font-mono font-black text-sm outline-none transition tabular-nums ${
                                    !door.customWidth || door.customWidth <= 0
                                      ? 'border-amber-400 focus:border-amber-600'
                                      : 'border-slate-200 focus:border-[#D6AD55]'
                                  }`}
                                />
                              </div>

                              <div>
                                <label
                                  htmlFor={`wpc-custom-height-${door.id}`}
                                  className="block text-xs font-extrabold text-slate-600 mb-1"
                                >
                                  الارتفاع (سم) *
                                </label>
                                <input
                                  id={`wpc-custom-height-${door.id}`}
                                  data-testid={`wpc-custom-height-${door.id}`}
                                  type="number"
                                  min="1"
                                  required
                                  value={door.customHeight || ''}
                                  onChange={(e) =>
                                    onUpdateDoorField(
                                      door.id,
                                      'customHeight',
                                      e.target.value === '' ? 0 : Number(e.target.value)
                                    )
                                  }
                                  placeholder="مثال: 220"
                                  className={`w-full p-2.5 bg-white border-2 rounded-xl text-center font-mono font-black text-sm outline-none transition tabular-nums ${
                                    !door.customHeight || door.customHeight <= 0
                                      ? 'border-amber-400 focus:border-amber-600'
                                      : 'border-slate-200 focus:border-[#D6AD55]'
                                  }`}
                                />
                              </div>
                            </div>

                            {!door.isCustomSizeValid && (
                              <p className="text-xs font-bold text-amber-800 flex items-center gap-1.5">
                                <AlertCircle size={14} className="shrink-0" />
                                <span>يرجى إدخال كل من العرض والارتفاع بقيمة أكبر من صفر.</span>
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Quantity Selector */}
                      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2.5">
                        <label
                          htmlFor={`wpc-qty-${door.id}`}
                          className="block text-xs font-black text-[#171717]"
                        >
                          الكمية (عدد الأبواب)
                        </label>
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            aria-label={`تقليل كمية ${door.title}`}
                            onClick={() =>
                              onUpdateDoorField(door.id, 'quantity', Math.max(1, door.quantity - 1))
                            }
                            className="w-10 h-10 bg-slate-200 hover:bg-slate-300 text-[#171717] font-black rounded-xl text-base flex items-center justify-center cursor-pointer"
                          >
                            -
                          </button>
                          <input
                            id={`wpc-qty-${door.id}`}
                            data-testid={`wpc-qty-input-${door.id}`}
                            type="number"
                            min="1"
                            value={door.quantity}
                            onChange={(e) =>
                              onUpdateDoorField(
                                door.id,
                                'quantity',
                                e.target.value ? Math.max(1, Math.floor(Number(e.target.value))) : 1
                              )
                            }
                            className="w-full p-2 bg-white border-2 border-slate-200 rounded-xl text-center font-mono font-black text-base text-[#171717] tabular-nums outline-none focus:border-[#D6AD55]"
                          />
                          <button
                            type="button"
                            aria-label={`زيادة كمية ${door.title}`}
                            onClick={() => onUpdateDoorField(door.id, 'quantity', door.quantity + 1)}
                            className="w-10 h-10 bg-[#171717] hover:bg-black text-[#D6AD55] border border-[#D6AD55]/45 font-black rounded-xl text-base flex items-center justify-center cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* 2. Base Package Selection (Mandatory, Mutually Exclusive) */}
                    <div className="space-y-2.5">
                      <h3 className="text-xs sm:text-sm font-black text-[#171717]">
                        2. اختيار الباقة الأساسية (إلزامي)
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {WPC_PACKAGE_DEFS.map((pkg) => {
                          const selected = door.packageType === pkg.id;
                          const price = pricing[pkg.pricingKey];
                          return (
                            <button
                              key={pkg.id}
                              type="button"
                              data-testid={`wpc-pkg-${pkg.id}-${door.id}`}
                              aria-pressed={selected}
                              onClick={() => onSelectPackage(door.id, pkg.id)}
                              className={`p-4 rounded-2xl border-2 text-right transition cursor-pointer flex items-start justify-between gap-3 ${
                                selected
                                  ? 'bg-[#171717] text-white border-[#D6AD55] shadow-md'
                                  : 'bg-slate-50 hover:bg-[#F1DDAA]/20 text-[#171717] border-slate-200'
                              }`}
                            >
                              <div className="space-y-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                      selected ? 'border-[#D6AD55] bg-[#D6AD55]' : 'border-slate-400'
                                    }`}
                                  >
                                    {selected && <Check size={11} className="text-[#171717]" strokeWidth={3} />}
                                  </span>
                                  <span className={`font-black text-xs sm:text-sm ${selected ? 'text-[#D6AD55]' : 'text-[#171717]'}`}>
                                    {pkg.title}
                                  </span>
                                </div>
                                <p className={`text-[11px] font-semibold pr-6 ${selected ? 'text-slate-300' : 'text-slate-500'}`}>
                                  {pkg.subtitle}
                                </p>
                              </div>

                              <span
                                className={`font-mono font-black text-sm sm:text-base shrink-0 tabular-nums whitespace-nowrap ${
                                  selected ? 'text-[#F1DDAA]' : 'text-[#171717]'
                                }`}
                              >
                                {formatCurrency(price)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 3. Optional Addons */}
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-xs sm:text-sm font-black text-[#171717]">
                          3. الإضافات الاختيارية على الباب
                        </h3>
                        <span className="text-[11px] font-bold text-slate-500">
                          {door.effectiveAddons.length} إضافات مفعّلة
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {WPC_ADDON_DEFS.map((addon) => {
                          const isChecked = door.effectiveAddons.includes(addon.id);
                          const addonPrice = getWpcAddonPrice(addon.id, pricing);
                          const isCustomSizeLockedOn = addon.id === 'customSize' && isCustom;
                          const isCustomSizeLockedOff = addon.id === 'customSize' && !isCustom;
                          const isLocked = isCustomSizeLockedOn || isCustomSizeLockedOff;

                          const helperText =
                            addon.id === 'accessories' && isInclusive
                              ? 'مشمولة في باقة 9000 — فعّل فقط كإكسسوارات إضافية مستقلة'
                              : addon.id === 'customSize'
                              ? isCustom
                                ? 'مفعّلة وإلزامية مع «مقاس آخر»'
                                : 'تُفعّل تلقائياً مع «مقاس آخر» فقط'
                              : addon.description;

                          return (
                            <label
                              key={addon.id}
                              data-testid={`wpc-addon-${addon.id}-${door.id}`}
                              className={`p-3 rounded-2xl border-2 transition flex items-start justify-between gap-2.5 ${
                                isChecked
                                  ? 'bg-[#F1DDAA]/25 border-[#D6AD55]'
                                  : isLocked
                                  ? 'bg-slate-100/80 border-slate-200 opacity-65 cursor-not-allowed'
                                  : 'bg-slate-50 hover:bg-white border-slate-200 hover:border-[#D6AD55]/50 cursor-pointer'
                              }`}
                            >
                              <div className="flex items-start gap-2.5 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  disabled={isLocked}
                                  onChange={() => !isLocked && onToggleAddon(door.id, addon.id)}
                                  className="w-4.5 h-4.5 mt-0.5 accent-[#171717] rounded border-slate-300 shrink-0"
                                />
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-black text-xs sm:text-sm text-[#171717]">
                                      {addon.name}
                                    </span>
                                    {isCustomSizeLockedOn && (
                                      <Lock size={12} className="text-[#B88A35] shrink-0" aria-hidden="true" />
                                    )}
                                  </div>
                                  <p className="text-[10.5px] font-bold text-slate-500 mt-0.5 leading-snug">
                                    {helperText}
                                  </p>
                                </div>
                              </div>

                              <span className="text-[11px] font-mono font-black text-[#171717] shrink-0 tabular-nums whitespace-nowrap">
                                +{formatCurrency(addonPrice)}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    {/* Door Total Breakdown Footer */}
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold text-slate-600 tabular-nums">
                        <span>سعر الباقة: <strong className="text-[#171717] font-mono">{formatCurrency(door.basePackagePrice)}</strong></span>
                        {door.standardSizePrice > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>فرق المقاس: <strong className="text-[#171717] font-mono">+{formatCurrency(door.standardSizePrice)}</strong></span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>الإضافات: <strong className="text-[#171717] font-mono">+{formatCurrency(door.addonsTotal)}</strong></span>
                        <span aria-hidden="true">·</span>
                        <span>سعر الباب الواحد: <strong className="text-[#171717] font-mono">{formatCurrency(door.unitTotal)}</strong></span>
                      </div>

                      <div className="flex items-center gap-2 justify-end shrink-0">
                        {door.quantity > 1 && (
                          <span className="text-xs text-slate-500 font-mono font-bold tabular-nums">
                            ({formatCurrency(door.unitTotal)} × {door.quantity})
                          </span>
                        )}
                        <span className="text-xs font-black text-slate-500">إجمالي الباب:</span>
                        <span
                          data-testid={`wpc-door-total-${door.id}`}
                          className="text-lg sm:text-xl font-black font-mono text-[#171717] tabular-nums"
                        >
                          {formatCurrency(door.lineTotal)}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
        )}
      </div>

      {/* Add Door Action */}
      <div className="flex justify-center">
        <button
          type="button"
          onClick={onAddDoor}
          data-testid="wpc-add-door-btn"
          className="flex items-center justify-center gap-3 bg-[#171717] hover:bg-black text-[#D6AD55] border border-[#D6AD55]/60 px-8 py-4 rounded-2xl font-black text-base sm:text-lg shadow-lg transition w-full sm:w-auto cursor-pointer whitespace-nowrap"
        >
          <span className="glass-icon-dark p-1.5 rounded-xl text-[#F1DDAA] inline-flex items-center justify-center">
            <Plus size={20} />
          </span>
          <span>إضافة باب WPC جديد</span>
        </button>
      </div>

      {/* Independent WPC Section Summary */}
      <div
        data-testid="wpc-summary-box"
        className="bg-[#171717] text-white rounded-3xl p-5 sm:p-8 border-2 border-[#D6AD55] shadow-xl space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <h3 className="text-lg sm:text-xl font-display font-black text-[#D6AD55]">
              ملخص قسم أبواب WPC المستقل
            </h3>
            <p className="text-xs text-slate-300 font-bold mt-1">
              حساب مستقل تماماً عن إجمالي الشبابيك والأبواب الـ UPVC · {summary.doorsCalculated.length} بنود · إجمالي {summary.totalDoorsCount} {summary.totalDoorsCount === 1 ? 'باب' : 'أبواب'}
            </p>
          </div>
          <div className="text-right sm:text-left">
            <span className="text-[11px] text-slate-400 font-bold block">الإجمالي النهائي لأبواب WPC</span>
            <span
              data-testid="wpc-grand-total"
              className="text-2xl sm:text-3xl font-black font-mono text-[#D6AD55] tabular-nums"
            >
              {formatCurrency(summary.totalPrice)}
            </span>
          </div>
        </div>

        {/* Summary table */}
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs border-collapse">
            <thead>
              <tr className="border-b border-white/15 text-slate-300 font-extrabold">
                <th className="py-2 px-2">الباب</th>
                <th className="py-2 px-2">المقاس</th>
                <th className="py-2 px-2">الباقة</th>
                <th className="py-2 px-2">الإضافات</th>
                <th className="py-2 px-2 text-center">الكمية</th>
                <th className="py-2 px-2 text-left">الإجمالي</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {summary.doorsCalculated.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400 font-bold">
                    لا توجد أبواب مضافة حالياً
                  </td>
                </tr>
              ) : (
                summary.doorsCalculated.map((d) => (
                  <tr key={d.id} className="font-bold">
                    <td className="py-2.5 px-2 text-white">{d.title}</td>
                    <td className="py-2.5 px-2 text-slate-200 tabular-nums">{d.sizeLabel}</td>
                    <td className="py-2.5 px-2 text-slate-300">
                      {d.packageType === 'inclusive' ? 'شامل' : 'توريد فقط'} ({formatCurrency(d.basePackagePrice)})
                    </td>
                    <td className="py-2.5 px-2 text-slate-300 tabular-nums">
                      {d.addonsTotal > 0 ? `+${formatCurrency(d.addonsTotal)}` : 'بدون'}
                    </td>
                    <td className="py-2.5 px-2 text-center font-mono tabular-nums">{d.quantity}</td>
                    <td className="py-2.5 px-2 text-left font-mono text-[#F1DDAA] tabular-nums">
                      {formatCurrency(d.lineTotal)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Navigation Button */}
        <div className="pt-3 border-t border-white/10 flex items-center justify-end">
          <button
            type="button"
            onClick={onGoToWpcPreview}
            data-testid="wpc-summary-preview-btn"
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#D6AD55] hover:bg-[#B88A35] text-[#171717] text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-md transition cursor-pointer whitespace-nowrap"
          >
            <FileText size={16} />
            <span>التالي: معاينة عرض سعر WPC وتحميل PDF</span>
            <ArrowLeft size={16} />
          </button>
        </div>
      </div>
    </section>
  );
};
