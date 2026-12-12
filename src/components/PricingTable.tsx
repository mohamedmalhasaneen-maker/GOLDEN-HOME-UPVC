/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Layers, CheckCircle2, Sliders, ShieldCheck, ChevronDown, ChevronUp, BookOpen, Search, X } from 'lucide-react';
import { Profile, Addon } from '../types';
import { searchProfiles, searchAddons } from '../utils/profileSearch';

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('en-US', { 
    maximumFractionDigits: 0 
  }).format(value) + ' ج.م';
};

interface PricingTableProps {
  profiles: Record<string, Profile>;
  addons: Record<string, Addon>;
}

export default function PricingTable({ profiles, addons }: PricingTableProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const trimmedQuery = searchQuery.trim();

  const filteredProfiles = useMemo(() => {
    return searchProfiles(profiles, searchQuery);
  }, [profiles, searchQuery]);

  const filteredAddons = useMemo(() => {
    return searchAddons(addons, searchQuery);
  }, [addons, searchQuery]);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl sm:rounded-3xl border-2 border-slate-200 shadow-sm relative overflow-hidden print:hidden mb-6 sm:mb-12"
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-[#D6AD55]/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-32 h-32 bg-[#171717]/5 rounded-full blur-3xl pointer-events-none" />

      {/* Accordion Trigger Header */}
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className="p-4 sm:p-6 md:p-8 cursor-pointer flex items-center justify-between transition-colors hover:bg-slate-50/50 select-none group"
      >
        <div className="relative text-right flex-1">
          <div className="flex items-center gap-2">
            <span className="bg-[#171717] text-[#D6AD55] border border-[#D6AD55]/40 text-[9.5px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
              لائحة الأسعار الرسمية
            </span>
            <span className="text-xs text-slate-400 font-extrabold hidden sm:inline">
              (اضغط للتوسيع أو الإغلاق)
            </span>
          </div>
          <h2 className="text-lg sm:text-2xl font-display font-black text-[#171717] mt-2 mb-1 flex items-center gap-2.5">
            <span className="glass-icon-light p-1.5 rounded-xl text-[#B88A35] inline-flex items-center justify-center shrink-0">
              <BookOpen size={18} />
            </span>
            أسعار قطاعات الـ UPVC والإضافات المعتمدة
          </h2>
          <p className="text-slate-500 text-xs sm:text-sm font-bold">
            أسعار شفافة لجميع أنواع القطاعات التركية والأوروبية مع تفاصيل الإضافات والزجاج الدبل.
          </p>
        </div>

        <div className="mr-3 sm:mr-4 p-2 sm:p-2.5 glass-icon-light rounded-xl sm:rounded-2xl text-[#171717] transition-all duration-200 group-hover:bg-[#171717] group-hover:text-[#D6AD55] group-hover:border-[#D6AD55] shrink-0">
          {isOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </div>
      </div>

      {/* Always-Accessible Live Search Input (Desktop, Tablet & Mobile) */}
      <div className="px-4 sm:px-6 md:px-8 pb-4 pt-1 bg-white relative z-10 border-t border-slate-100">
        <div className="relative mt-3">
          <Search size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#B88A35] pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث باسم القطاع أو الإضافة (مثال: وينتك، Wintech، نيولاين، Newline، كومبن)..."
            aria-label="البحث في أسعار القطاعات والإضافات"
            className="w-full pr-10 pl-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-[#171717] placeholder:text-slate-400 focus:ring-2 focus:ring-[#D6AD55]/40 focus:border-[#D6AD55] focus:bg-white outline-none transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#171717] cursor-pointer p-1 rounded-lg hover:bg-slate-200/60 transition"
              aria-label="مسح البحث"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Instant Live Search Results when Accordion is Collapsed */}
        {!isOpen && trimmedQuery.length > 0 && (
          <div className="mt-3 p-3.5 sm:p-4 bg-slate-50/80 rounded-2xl border border-[#D6AD55]/40 space-y-3">
            <div className="flex items-center justify-between text-xs font-extrabold text-slate-600">
              <span>
                نتائج البحث الفورية ({filteredProfiles.length} قطاع • {filteredAddons.length} إضافة)
              </span>
              <button
                type="button"
                onClick={() => setIsOpen(true)}
                className="text-[#B88A35] hover:text-[#171717] font-black cursor-pointer transition"
              >
                عرض اللائحة كاملة
              </button>
            </div>

            {filteredProfiles.length === 0 && filteredAddons.length === 0 ? (
              <div className="text-center py-5 px-4 bg-white rounded-xl border border-dashed border-slate-200 space-y-1.5">
                <p className="text-xs sm:text-sm font-black text-slate-600">
                  لا توجد قطاعات أو إضافات مطابقة لـ "{trimmedQuery}"
                </p>
                <p className="text-[11px] font-bold text-slate-400">
                  جرّب البحث باسم قطاع مثل: نيولاين، بريمير، كرافت لاين، وينتك، برو لاين، كومبن
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredProfiles.length > 0 && (
                  <div className="space-y-2">
                    {filteredProfiles.map((profile) => (
                      <div
                        key={profile.id}
                        className="flex items-center justify-between gap-3 p-3 bg-white rounded-xl border border-[#D6AD55]/45 shadow-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-2 h-2 rounded-full bg-[#D6AD55] shrink-0" />
                          <h4 className="text-xs sm:text-sm font-black text-[#171717] leading-snug">{profile.name}</h4>
                        </div>
                        <div className="text-left font-mono font-black text-xs sm:text-sm text-[#171717] shrink-0 bg-[#F1DDAA]/30 px-2.5 py-1 rounded-lg border border-[#D6AD55]/40">
                          {formatCurrency(profile.price)} / م²
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {filteredAddons.length > 0 && (
                  <div className="space-y-2 pt-1">
                    {filteredAddons.map((addon) => (
                      <div
                        key={addon.id}
                        className="flex items-center justify-between gap-3 p-3 bg-white rounded-xl border border-slate-200 shadow-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <CheckCircle2 size={14} className="text-[#D6AD55] shrink-0" />
                          <h4 className="text-xs sm:text-sm font-bold text-[#171717] leading-snug">{addon.name}</h4>
                        </div>
                        <div className="text-left font-mono font-black text-xs text-[#171717] shrink-0">
                          {addon.id === 'panda'
                            ? 'سعر المتر × 1.5'
                            : addon.isFlat
                            ? `+${formatCurrency(addon.price)} / ${addon.unit || 'قطعة'}`
                            : `${formatCurrency(addon.price)} / م²`}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="overflow-hidden border-t border-slate-150"
          >
            <div className="p-4 sm:p-6 md:p-8 pt-4 grid grid-cols-1 lg:grid-cols-2 gap-5 md:gap-8 relative z-10 bg-white">
              {/* Profiles Section */}
              <div className="bg-slate-50/50 rounded-xl sm:rounded-2xl border border-slate-100 p-3.5 sm:p-5 md:p-6">
                <div className="flex items-center justify-between border-b border-slate-200/60 pb-3.5 mb-4">
                  <h3 className="text-lg font-black text-[#171717] flex items-center gap-2">
                    <span className="glass-icon-light p-1.5 rounded-lg text-[#B88A35] inline-flex items-center justify-center">
                      <Layers size={16} />
                    </span>
                    <span>أسعار قطاعات الـ UPVC</span>
                  </h3>
                  <span className="text-xs text-slate-400 font-bold">سعر المتر المربع</span>
                </div>
                
                <div className="space-y-3">
                  {filteredProfiles.length === 0 ? (
                    <div className="text-center py-6 px-3 text-xs font-bold text-slate-500 bg-white rounded-xl border border-dashed border-slate-200">
                      لا توجد قطاعات مطابقة للبحث {trimmedQuery ? `"${trimmedQuery}"` : ''}
                    </div>
                  ) : (
                    filteredProfiles.map((profile) => (
                      <div 
                        key={profile.id}
                        className="flex items-center justify-between p-3.5 bg-white rounded-xl border border-slate-150 transition-all hover:shadow-md hover:border-[#D6AD55]/50"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-2 h-2 rounded-full bg-[#D6AD55]" />
                          <h4 className="text-sm font-black text-[#171717]">{profile.name}</h4>
                        </div>
                        <div className="text-left font-mono font-black text-[#171717]">
                          {formatCurrency(profile.price)}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="mt-4 flex items-start gap-2 bg-[#F1DDAA]/20 p-3 rounded-xl border border-[#D6AD55]/30">
                  <ShieldCheck size={16} className="text-[#B88A35] shrink-0 mt-0.5" />
                  <p className="text-xs leading-normal font-bold text-slate-600">
                    جميع قطاعات الـ UPVC لدينا تتميز بمقاومتها الشديدة للعوامل الجوية والحرارة وعزل تام للصوت والتربة.
                  </p>
                </div>
              </div>

              {/* Addons / Options Section */}
              <div className="bg-slate-50/50 rounded-2xl border border-slate-100 p-5 md:p-6">
                <div className="flex items-center justify-between border-b border-slate-200/60 pb-3.5 mb-4">
                  <h3 className="text-base sm:text-lg font-black text-[#171717] flex items-center gap-2">
                    <span className="glass-icon-light p-1.5 rounded-lg text-[#B88A35] inline-flex items-center justify-center">
                      <Sliders size={16} />
                    </span>
                    <span>الإضافات والأنظمة الخاصة</span>
                  </h3>
                  <span className="text-xs text-slate-400 font-bold">تكلفة إضافية</span>
                </div>

                <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                  {filteredAddons.length === 0 ? (
                    <div className="text-center py-6 px-3 text-xs font-bold text-slate-500 bg-white rounded-xl border border-dashed border-slate-200">
                      لا توجد إضافات مطابقة للبحث {trimmedQuery ? `"${trimmedQuery}"` : ''}
                    </div>
                  ) : (
                    filteredAddons.map((addon) => (
                      <div 
                        key={addon.id}
                        className="flex items-center justify-between p-3.5 bg-white rounded-xl border border-slate-150 transition-all hover:shadow-md hover:border-[#D6AD55]/50"
                      >
                        <div className="flex items-center gap-2.5">
                          <CheckCircle2 size={15} className="text-[#D6AD55] shrink-0" />
                          <h4 className="text-sm font-black text-[#171717]">{addon.name}</h4>
                        </div>
                        <div className="text-left shrink-0">
                          <span className="text-sm font-black text-[#171717] font-mono leading-none">
                            {addon.id === 'panda' ? (
                              <span className="text-xs text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100 font-bold block">
                                سعر المتر × 1.5
                              </span>
                            ) : addon.isFlat ? (
                              <span className="text-xs text-[#B88A35] bg-[#F1DDAA]/25 px-2.5 py-1 rounded-lg border border-[#D6AD55]/40 font-bold block">
                                +{formatCurrency(addon.price)} / {addon.unit || 'قطعة'}
                              </span>
                            ) : (
                              `${formatCurrency(addon.price)} / م²`
                            )}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="mt-4 flex items-start gap-2 bg-[#F1DDAA]/20 p-3 rounded-xl border border-[#D6AD55]/35">
                  <span className="text-[#B88A35] font-black text-xs shrink-0 mt-0.5">⚠️</span>
                  <p className="text-xs text-slate-600 leading-normal font-bold">
                    يتم دمج واحتساب قيمة الإضافات المختارة ضمن تكلفة البند تلقائياً في حاسبة الأسعار بالأسفل.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
