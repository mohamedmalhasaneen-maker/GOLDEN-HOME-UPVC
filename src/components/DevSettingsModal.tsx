/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Lock, ShieldAlert, Check, Coins, RefreshCw, Layers, Sliders, WifiOff, DoorClosed } from 'lucide-react';
import { Profile, Addon, WpcPricingConfig } from '../types';
import { DEFAULT_WPC_PRICING, WPC_STANDARD_SIZES, WPC_PACKAGE_DEFS, WPC_ADDON_DEFS } from '../constants';
import { verifyAppPasscode } from '../utils/auth';

interface DevSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  profiles: Record<string, Profile>;
  addons: Record<string, Addon>;
  wpcPricing: WpcPricingConfig;
  onSavePrices: (
    updatedProfiles: Record<string, Profile>,
    updatedAddons: Record<string, Addon>,
    updatedWpcPricing: WpcPricingConfig
  ) => void;
  onResetPrices: () => void;
  isOnline?: boolean;
}

export const DevSettingsModal: React.FC<DevSettingsModalProps> = ({
  isOpen,
  onClose,
  profiles,
  addons,
  wpcPricing,
  onSavePrices,
  onResetPrices,
  isOnline = true,
}) => {
  const [password, setPassword] = useState('');
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [noticeMsg, setNoticeMsg] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [activeTab, setActiveTab] = useState<'profiles' | 'addons' | 'wpc'>('profiles');

  const [tempProfiles, setTempProfiles] = useState<Record<string, Profile>>({});
  const [tempAddons, setTempAddons] = useState<Record<string, Addon>>({});
  const [tempWpcPricing, setTempWpcPricing] = useState<WpcPricingConfig>(DEFAULT_WPC_PRICING);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Sync temporary state with actual active prices
  useEffect(() => {
    if (isOpen) {
      setTempProfiles(JSON.parse(JSON.stringify(profiles)));
      setTempAddons(JSON.parse(JSON.stringify(addons)));
      setTempWpcPricing({ ...DEFAULT_WPC_PRICING, ...wpcPricing });
      setIsAuthorized(false); // Always prompt for password on opening
      setPassword('');
      setErrorMsg('');
      setNoticeMsg('');
      setConfirmReset(false);
      setSaveSuccess(false);
      localStorage.removeItem('goldenhome_dev_authorized');
    }
  }, [isOpen, profiles, addons, wpcPricing]);

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyAppPasscode(password)) {
      setIsAuthorized(true);
      setErrorMsg('');
    } else {
      setErrorMsg('الرمز السري غير صحيح! يرجى المحاولة مرة أخرى.');
      setPassword('');
    }
  };

  const handleClose = () => {
    setIsAuthorized(false);
    localStorage.removeItem('goldenhome_dev_authorized');
    onClose();
  };

  const handleLogout = () => {
    handleClose();
  };

  const handleProfilePriceChange = (id: string, price: number) => {
    setTempProfiles((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        price,
      },
    }));
  };

  const handleAddonPriceChange = (id: string, price: number) => {
    setTempAddons((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        price,
      },
    }));
  };

  const handleWpcPriceChange = (key: keyof WpcPricingConfig, price: number) => {
    setTempWpcPricing((prev) => ({
      ...prev,
      [key]: Math.max(0, price),
    }));
  };

  const handleSave = () => {
    onSavePrices(tempProfiles, tempAddons, tempWpcPricing);
    setSaveSuccess(true);
    setNoticeMsg(!isOnline ? 'تم حفظ جميع الأسعار محلياً على هذا الجهاز بنجاح!' : 'تم حفظ جميع الأسعار بنجاح!');
    setTimeout(() => {
      handleClose();
    }, 600);
  };

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    onResetPrices();
    setConfirmReset(false);
    handleClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={handleClose}
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
      />

      {/* Modal Box */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative bg-white rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl border-2 border-slate-250 flex flex-col max-h-[85vh] z-10"
        dir="rtl"
      >
        {/* Header Header */}
        <div className="bg-[#171717] text-white p-6 flex justify-between items-center border-b-4 border-[#D6AD55]">
          <div className="flex items-center gap-3">
            <span className="glass-icon-dark p-2 rounded-xl text-[#D6AD55] inline-flex items-center justify-center">
              <Coins size={20} />
            </span>
            <div>
              <h2 className="text-xl font-display font-black">إعدادات المطور والمشرف</h2>
              <p className="text-[10px] text-slate-400 font-bold mt-0.5">تعديل لائحة الأسعار للقطاعات والخيارات الإضافية</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-full hover:bg-white/10 text-slate-400 hover:text-white transition cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1 bg-slate-50/50">
          <AnimatePresence mode="wait">
            {!isAuthorized ? (
              /* Passcode Screen */
              <motion.form
                key="lock"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                onSubmit={handlePasswordSubmit}
                className="flex flex-col items-center py-8 px-4 text-center max-w-sm mx-auto space-y-6"
              >
                <div className="w-16 h-16 glass-icon-light border-[#D6AD55]/45 rounded-2xl flex items-center justify-center text-[#B88A35]">
                  <Lock size={28} />
                </div>

                <div className="space-y-2">
                  <h3 className="text-lg font-black text-[#171717]">مطلوب كلمة المرور للمشرف</h3>
                  <p className="text-xs text-slate-500 font-bold leading-normal">
                    هذه المنطقة مخصصة لإدارة أسعار القطاعات ومصنع GOLDEN HOME. يرجى إدخال الرمز المكون من 6 أرقام.
                  </p>
                </div>

                <div className="w-full space-y-3">
                  <input
                    type="password"
                    maxLength={6}
                    pattern="[0-9]*"
                    inputMode="numeric"
                    value={password}
                    onChange={(e) => setPassword(e.target.value.replace(/\D/g, ''))}
                    placeholder="••••••"
                    className="w-full text-center p-3.5 bg-white border-2 border-slate-200 focus:border-[#D6AD55] focus:ring-2 focus:ring-[#D6AD55]/35 rounded-xl outline-none transition-all font-black text-2xl tracking-widest text-[#171717]"
                    autoFocus
                  />

                  {errorMsg && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-xs text-red-500 font-bold flex items-center gap-1.5 justify-center bg-red-50 p-2 rounded-xl border border-red-100"
                    >
                      <ShieldAlert size={14} />
                      <span>{errorMsg}</span>
                    </motion.div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={password.length < 6}
                  className="w-full py-3 px-6 bg-[#171717] hover:bg-black disabled:bg-slate-300 disabled:cursor-not-allowed text-[#D6AD55] border border-[#D6AD55]/40 font-black rounded-xl transition shadow-md hover:shadow-lg text-sm cursor-pointer"
                >
                  تأكيد ودخول
                </button>
              </motion.form>
            ) : (
              /* Pricing Panel */
              <motion.div
                key="panel"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-6"
              >
                {/* Info and logout */}
                <div className="bg-emerald-50 border border-emerald-200/60 p-4 rounded-2xl flex justify-between items-center">
                  <div className="space-y-0.5">
                    <p className="text-xs text-emerald-800 font-black flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                      <span>تم تسجيل الدخول بنجاح كمطور/مشرف</span>
                    </p>
                    <p className="text-[10px] text-emerald-600 font-bold">يمكنك الآن تعديل وتغيير قيم تسعير القطاعات والإضافات مباشرة.</p>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="text-xs font-black text-red-650 hover:text-red-700 hover:bg-red-50 px-3 py-1.5 rounded-lg border border-red-200 transition cursor-pointer"
                  >
                    إلغاء الترخيص والخروج
                  </button>
                </div>

                {/* Tabs */}
                <div className="flex border-b-2 border-slate-200 overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => setActiveTab('profiles')}
                    className={`flex-1 py-3 px-2 text-center font-black text-xs sm:text-sm transition-all border-b-4 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      activeTab === 'profiles'
                        ? 'border-[#D6AD55] text-[#171717] bg-white rounded-t-xl'
                        : 'border-transparent text-slate-500 hover:text-[#171717]'
                    }`}
                  >
                    <Layers size={15} className={activeTab === 'profiles' ? 'text-[#B88A35]' : ''} />
                    <span>قطاعات UPVC</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('addons')}
                    className={`flex-1 py-3 px-2 text-center font-black text-xs sm:text-sm transition-all border-b-4 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      activeTab === 'addons'
                        ? 'border-[#D6AD55] text-[#171717] bg-white rounded-t-xl'
                        : 'border-transparent text-slate-500 hover:text-[#171717]'
                    }`}
                  >
                    <Sliders size={15} className={activeTab === 'addons' ? 'text-[#B88A35]' : ''} />
                    <span>إضافات UPVC</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('wpc')}
                    data-testid="dev-tab-wpc"
                    className={`flex-1 py-3 px-2 text-center font-black text-xs sm:text-sm transition-all border-b-4 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      activeTab === 'wpc'
                        ? 'border-[#D6AD55] text-[#171717] bg-white rounded-t-xl'
                        : 'border-transparent text-slate-500 hover:text-[#171717]'
                    }`}
                  >
                    <DoorClosed size={15} className={activeTab === 'wpc' ? 'text-[#B88A35]' : ''} />
                    <span>أسعار أبواب WPC</span>
                  </button>
                </div>

                {/* Form fields */}
                <div className="space-y-6">
                  {activeTab !== 'wpc' && (
                    <div className="bg-[#F1DDAA]/20 border-2 border-[#D6AD55]/45 p-4 rounded-2xl space-y-3">
                      <h4 className="text-xs font-black text-[#171717] flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#D6AD55]"></span>
                        <span>إضافة قطاع جديد أو إضافة اختيارية جديدة</span>
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <select
                          id="custom-item-type-select"
                          className="p-2.5 bg-white border border-[#D6AD55]/40 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-[#D6AD55]"
                          defaultValue="profile"
                        >
                          <option value="profile">قطاع جديد (Profile)</option>
                          <option value="addon">إضافة اختيارية جديدة (Addon)</option>
                        </select>
                        <input
                          type="text"
                          id="custom-item-name-input"
                          placeholder="اسم القطاع أو الإضافية"
                          className="p-2.5 bg-white border border-[#D6AD55]/40 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-[#D6AD55]"
                        />
                        <div className="flex gap-2">
                          <input
                            type="number"
                            id="custom-item-price-input"
                            placeholder="السعر (ج.م)"
                            className="w-full p-2.5 bg-white border border-[#D6AD55]/40 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-[#D6AD55]"
                            min="0"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const typeSelect = document.getElementById('custom-item-type-select') as HTMLSelectElement;
                              const nameInput = document.getElementById('custom-item-name-input') as HTMLInputElement;
                              const priceInput = document.getElementById('custom-item-price-input') as HTMLInputElement;

                              const name = nameInput?.value?.trim();
                              const price = Number(priceInput?.value || 0);
                              const itemType = typeSelect?.value;

                              if (!name) {
                                setNoticeMsg('يرجى إدخال اسم صحيح للقطاع أو الإضافة.');
                                return;
                              }

                              const customId = `custom_${Date.now()}`;
                              if (itemType === 'profile') {
                                setTempProfiles(prev => ({
                                  ...prev,
                                  [customId]: { id: customId, name, price }
                                }));
                              } else {
                                setTempAddons(prev => ({
                                  ...prev,
                                  [customId]: { id: customId, name, price, isFlat: true, unit: 'للقطعة' }
                                }));
                              }
                              nameInput.value = '';
                              priceInput.value = '';
                              setNoticeMsg(`تمت إضافة "${name}"! اضغط على "حفظ جميع الأسعار" في الأسفل لتثبيتها.`);
                            }}
                            className="bg-[#171717] hover:bg-black text-[#D6AD55] border border-[#D6AD55]/40 px-4 py-2.5 rounded-xl font-black text-xs shrink-0 cursor-pointer shadow-sm"
                          >
                            إضافة
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'profiles' ? (
                    <div className="space-y-3">
                      <p className="text-xs text-slate-400 font-bold mb-1">قم بتعديل سعر المتر المربع الأساسي للقطاعات التالية (بما يشمل الإكسسوارات والتركيب):</p>
                      {(Object.values(tempProfiles) as Profile[]).map((p) => (
                        <div key={p.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 bg-white rounded-2xl border border-slate-200 gap-3">
                          <span className="font-black text-sm text-slate-800 flex items-center gap-2">
                            <span>{p.name}</span>
                            {p.id.startsWith('custom_') && (
                              <button
                                type="button"
                                onClick={() => {
                                  setTempProfiles(prev => {
                                    const copy = { ...prev };
                                    delete copy[p.id];
                                    return copy;
                                  });
                                  setNoticeMsg(`تمت إزالة القطاع "${p.name}". اضغط حفظ لتثبيت التعديل.`);
                                }}
                                className="text-[10px] text-red-500 hover:text-red-700 bg-red-50 hover:bg-red-100 px-2 py-0.5 rounded-lg border border-red-200 cursor-pointer"
                              >
                                حذف
                              </button>
                            )}
                          </span>
                          <div className="flex items-center gap-2 self-start sm:self-auto">
                            <input
                              type="number"
                              min="0"
                              value={p.price === 0 ? '' : p.price}
                              onChange={(e) => handleProfilePriceChange(p.id, e.target.value === '' ? 0 : Number(e.target.value))}
                              className="w-28 p-2 text-left bg-slate-50 border-2 border-slate-150 rounded-xl font-bold font-mono focus:border-[#D6AD55] focus:bg-white outline-none tabular-nums"
                            />
                            <span className="text-xs text-slate-400 font-extrabold font-mono">L.E / m²</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : activeTab === 'addons' ? (
                    <div className="space-y-3">
                      <p className="text-xs text-slate-400 font-bold mb-1">قم بتعديل تسعير الخيارات الإضافية المتنوعة لكل متر مربع أو لكل قطعة:</p>
                      {(Object.values(tempAddons) as Addon[])
                        .map((a) => (
                          <div key={a.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 bg-white rounded-2xl border border-slate-200 gap-3">
                            <span className="font-black text-sm text-slate-850 flex items-center gap-1.5 flex-wrap">
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                              <span>{a.name}</span>
                              {a.id === 'panda' && (
                                <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-bold">
                                  يعمل أيضاً كمضاعف × 1.5 لسعر القطاع الأساسي
                                </span>
                              )}
                              {a.id.startsWith('custom_') && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTempAddons(prev => {
                                      const copy = { ...prev };
                                      delete copy[a.id];
                                      return copy;
                                    });
                                    setNoticeMsg(`تمت إزالة الإضافة "${a.name}". اضغط حفظ لتثبيت التعديل.`);
                                  }}
                                  className="text-[10px] text-red-500 hover:text-red-700 bg-red-50 hover:bg-red-100 px-2 py-0.5 rounded-lg border border-red-200 cursor-pointer"
                                >
                                  حذف
                                </button>
                              )}
                            </span>
                            <div className="flex items-center gap-2 self-start sm:self-auto">
                              <input
                                type="number"
                                min="0"
                                value={a.price === 0 ? '' : a.price}
                                onChange={(e) => handleAddonPriceChange(a.id, e.target.value === '' ? 0 : Number(e.target.value))}
                                className="w-28 p-2 text-left bg-slate-50 border-2 border-slate-150 rounded-xl font-bold font-mono focus:border-[#D6AD55] focus:bg-white outline-none tabular-nums"
                              />
                              <span className="text-xs text-slate-400 font-extrabold font-mono">
                                {a.id === 'panda' ? 'L.E / m²' : a.isFlat ? `L.E ${a.unit || 'قطعة'}` : 'L.E / m²'}
                              </span>
                            </div>
                          </div>
                        ))}
                    </div>
                  ) : (
                    <div className="space-y-5" data-testid="dev-wpc-settings-panel">
                      {/* 1. Base Packages */}
                      <div className="space-y-2.5">
                        <h4 className="text-xs font-black text-[#171717]">أسعار الباقات الأساسية لأبواب WPC</h4>
                        {WPC_PACKAGE_DEFS.map((pkg) => (
                          <div key={pkg.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 bg-white rounded-2xl border border-slate-200 gap-3">
                            <div className="space-y-0.5">
                              <label htmlFor={`wpc-price-${pkg.pricingKey}`} className="font-black text-sm text-slate-800 block">
                                {pkg.title}
                              </label>
                              <p className="text-[11px] text-slate-500 font-bold">{pkg.subtitle}</p>
                            </div>
                            <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                              <input
                                id={`wpc-price-${pkg.pricingKey}`}
                                data-testid={`wpc-price-input-${pkg.pricingKey}`}
                                type="number"
                                min="0"
                                value={tempWpcPricing[pkg.pricingKey] === 0 ? '' : tempWpcPricing[pkg.pricingKey]}
                                onChange={(e) =>
                                  handleWpcPriceChange(pkg.pricingKey, e.target.value === '' ? 0 : Number(e.target.value))
                                }
                                className="w-28 p-2 text-left bg-slate-50 border-2 border-slate-150 rounded-xl font-bold font-mono focus:border-[#D6AD55] focus:bg-white outline-none tabular-nums"
                              />
                              <span className="text-xs text-slate-400 font-extrabold font-mono">ج.م / باب</span>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* 2. Standard Sizes Price Adjustment */}
                      <div className="space-y-2.5">
                        <div>
                          <h4 className="text-xs font-black text-[#171717]">أسعار المقاسات القياسية (تعديل / فرق سعر للمقاس)</h4>
                          <p className="text-[11px] text-slate-500 font-bold mt-0.5">
                            الافتراضي 0 ج.م للمقاسات القياسية الثلاثة (يُضاف إلى سعر الباقة المختارة عند التعديل).
                          </p>
                        </div>
                        {WPC_STANDARD_SIZES.map((sz) => (
                          <div key={sz.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 bg-white rounded-2xl border border-slate-200 gap-3">
                            <label htmlFor={`wpc-price-${sz.pricingKey}`} className="font-black text-sm text-slate-800">
                              مقاس {sz.label}
                            </label>
                            <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                              <input
                                id={`wpc-price-${sz.pricingKey}`}
                                data-testid={`wpc-price-input-${sz.pricingKey}`}
                                type="number"
                                min="0"
                                value={tempWpcPricing[sz.pricingKey]}
                                onChange={(e) =>
                                  handleWpcPriceChange(sz.pricingKey, e.target.value === '' ? 0 : Number(e.target.value))
                                }
                                className="w-28 p-2 text-left bg-slate-50 border-2 border-slate-150 rounded-xl font-bold font-mono focus:border-[#D6AD55] focus:bg-white outline-none tabular-nums"
                              />
                              <span className="text-xs text-slate-400 font-extrabold font-mono">ج.م</span>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* 3. WPC Addons & Custom Size Fee */}
                      <div className="space-y-2.5">
                        <h4 className="text-xs font-black text-[#171717]">أسعار إضافات WPC والمقاس الخاص</h4>
                        {WPC_ADDON_DEFS.map((addon) => (
                          <div key={addon.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 bg-white rounded-2xl border border-slate-200 gap-3">
                            <div className="space-y-0.5">
                              <label htmlFor={`wpc-price-${addon.pricingKey}`} className="font-black text-sm text-slate-800 block">
                                {addon.name}
                              </label>
                              <p className="text-[11px] text-slate-500 font-bold">{addon.description}</p>
                            </div>
                            <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                              <input
                                id={`wpc-price-${addon.pricingKey}`}
                                data-testid={`wpc-price-input-${addon.pricingKey}`}
                                type="number"
                                min="0"
                                value={tempWpcPricing[addon.pricingKey] === 0 ? '' : tempWpcPricing[addon.pricingKey]}
                                onChange={(e) =>
                                  handleWpcPriceChange(addon.pricingKey, e.target.value === '' ? 0 : Number(e.target.value))
                                }
                                className="w-28 p-2 text-left bg-slate-50 border-2 border-slate-150 rounded-xl font-bold font-mono focus:border-[#D6AD55] focus:bg-white outline-none tabular-nums"
                              />
                              <span className="text-xs text-slate-400 font-extrabold font-mono">ج.م / باب</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer actions */}
        {isAuthorized && (
          <div className="p-5 bg-slate-100 border-t border-slate-200 flex flex-col gap-3">
            {(!isOnline || noticeMsg) && (
              <div className={`text-xs font-black px-3 py-2 rounded-xl border flex items-center gap-2 ${
                !isOnline ? 'bg-amber-50 text-amber-900 border-amber-200' : 'bg-emerald-50 text-emerald-800 border-emerald-200'
              }`}>
                {!isOnline && <WifiOff size={14} className="shrink-0" />}
                <span>{noticeMsg || 'وضع عدم الاتصال: يتم حفظ تعديلات الأسعار محلياً في قاعدة بيانات الجهاز.'}</span>
              </div>
            )}
            <div className="flex flex-col sm:flex-row justify-between items-center gap-3">
              <button
                onClick={handleReset}
                className="w-full sm:w-auto text-xs font-black text-slate-600 hover:text-[#171717] hover:bg-white px-4 py-3 rounded-xl border border-slate-200 hover:border-[#D6AD55]/50 transition flex items-center gap-2 justify-center cursor-pointer"
              >
                <RefreshCw size={14} />
                <span>{confirmReset ? 'اضغط مجدداً لتأكيد إعادة التعيين' : 'إعادة تعيين للإعدادات الافتراضية'}</span>
              </button>

            <div className="flex gap-2 w-full sm:w-auto">
              <button
                onClick={handleClose}
                className="flex-1 sm:flex-none text-xs font-black text-slate-500 bg-white hover:bg-slate-50 px-4 py-3 rounded-xl border border-slate-200 text-center cursor-pointer whitespace-nowrap"
              >
                إغلاق النافذة
              </button>
              <button
                onClick={handleSave}
                className="flex-1 sm:flex-none text-xs font-black bg-[#D6AD55] hover:bg-[#B88A35] text-[#171717] px-6 py-3 rounded-xl shadow transition duration-150 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                {saveSuccess ? (
                  <>
                    <Check size={14} className="text-[#171717]" />
                    <span>تم حفظ التعديلات!</span>
                  </>
                ) : (
                  <span>حفظ جميع الأسعار</span>
                )}
              </button>
            </div>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};
