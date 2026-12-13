/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Profile, Addon, WpcPricingConfig, WpcDoorSizePreset, WpcPackageType, WpcAddonId } from './types';

export const PROFILES: Record<string, Profile> = {
  newline: { id: 'newline', name: 'نيولاين (مصري اقتصادي)', price: 3400 },
  premier: { id: 'premier', name: 'بريمير (أوروبي – تقفيل مصري)', price: 3800 },
  craftline: { id: 'craftline', name: 'كرافت لاين (تركي – تقفيل مصري)', price: 4000 },
  wintech: { id: 'wintech', name: 'وينتك Wintech (تركي – تقفيل تركي)', price: 4500 },
  proline: { id: 'proline', name: 'برو لاين (تركي – تقفيل تركي)', price: 4500 },
  kompen: { id: 'kompen', name: 'كومبن (تركي – تقفيل تركي)', price: 5000 }
};

export const ADDONS: Record<string, Addon> = {
  pleated: { id: 'pleated', name: 'سلك بليسيه للحشرات', price: 850 },
  blackout: { id: 'blackout', name: 'بلاك أوت + سلك بليسيه', price: 1600 },
  doubleGlass: { id: 'doubleGlass', name: 'زجاج دبل جلاس (عادي)', price: 850 },
  colorGlass: { id: 'colorGlass', name: 'زجاج دبل ألوان خاصة', price: 1000 },
  specialColor: { id: 'specialColor', name: 'ألوان قطاعات خاصة (خشبي - أرو - رمادي - أسود)', price: 1800 },
  panda: { id: 'panda', name: 'نظام باندا (ضلفة على ضلفة)', price: 0 },
  pombe: { id: 'pombe', name: 'نظام البومبي', price: 4000, isFlat: true, unit: 'للقطعة' },
  dawr: { id: 'dawr', name: 'نظام الدوران', price: 700, isFlat: true, unit: 'للقطعة' },
  doubleHandle: { id: 'doubleHandle', name: 'نظام اتنين مقبض', price: 650, isFlat: true, unit: 'للفتحة' },
  skewWindow1: { id: 'skewWindow1', name: 'مفصلي قلاب شبابيك (ضلفة واحدة)', price: 700, isFlat: true, unit: 'للضلفة' },
  skewWindow2: { id: 'skewWindow2', name: 'مفصلي قلاب شبابيك (ضلفتين)', price: 1400, isFlat: true, unit: 'للضلفتين' },
  skewBalcony1: { id: 'skewBalcony1', name: 'مفصلي قلاب بلكونات (ضلفة واحدة)', price: 850, isFlat: true, unit: 'للضلفة' },
  skewBalcony2: { id: 'skewBalcony2', name: 'مفصلي قلاب بلكونات (ضلفتين)', price: 1400, isFlat: true, unit: 'للضلفتين' },
  singleColorGlass: { id: 'singleColorGlass', name: 'زجاج سنجل ألوان خاصة', price: 200 }
};

export const GLASS_TYPES = [
  'أبيض شفاف', 'مصنفر', 'بني عاكس', 'أبيض عاكس', 'بني سن دبوس',
  'أزرق عاكس', 'أخضر عاكس', 'أسود عاكس'
];

export const OPENING_TYPES = [
  'مفصلي', 'جرار', 'قلاب', 'ثابت'
];

export const DEFAULT_WPC_PRICING: WpcPricingConfig = {
  inclusivePackage: 9000,
  supplyOnlyPackage: 7000,
  standardSize70: 0,
  standardSize80: 0,
  standardSize90: 0,
  accessories: 950,
  carving: 650,
  printing: 500,
  customSize: 600,
  casingSingle: 900,
  casingDouble: 1800,
};

export const WPC_STANDARD_SIZES: Array<{
  id: Exclude<WpcDoorSizePreset, 'custom'>;
  label: string;
  width: number;
  height: number;
  pricingKey: keyof Pick<WpcPricingConfig, 'standardSize70' | 'standardSize80' | 'standardSize90'>;
}> = [
  { id: '70x215', label: '70 × 215 سم', width: 70, height: 215, pricingKey: 'standardSize70' },
  { id: '80x215', label: '80 × 215 سم', width: 80, height: 215, pricingKey: 'standardSize80' },
  { id: '90x215', label: '90 × 215 سم', width: 90, height: 215, pricingKey: 'standardSize90' },
];

export const WPC_PACKAGE_DEFS: Array<{
  id: WpcPackageType;
  title: string;
  subtitle: string;
  pricingKey: keyof Pick<WpcPricingConfig, 'inclusivePackage' | 'supplyOnlyPackage'>;
}> = [
  {
    id: 'inclusive',
    title: 'شامل النقل والتركيب والإكسسوارات',
    subtitle: 'السعر الأساسي شامل التوصيل والتركيب ومجموعة الإكسسوارات الأساسية',
    pricingKey: 'inclusivePackage',
  },
  {
    id: 'supply_only',
    title: 'بدون نقل أو تركيب أو إكسسوارات',
    subtitle: 'توريد الباب فقط (يمكنك اختيار الإكسسوارات والإضافات بشكل مستقل)',
    pricingKey: 'supplyOnlyPackage',
  },
];

export const WPC_ADDON_DEFS: Array<{
  id: WpcAddonId;
  name: string;
  description: string;
  pricingKey: keyof WpcPricingConfig;
}> = [
  {
    id: 'accessories',
    name: 'إكسسوارات',
    description: 'طقم الإكسسوارات والمفصلات والكالون',
    pricingKey: 'accessories',
  },
  {
    id: 'carving',
    name: 'حفر',
    description: 'حفر CNC حسب التصميم المختار',
    pricingKey: 'carving',
  },
  {
    id: 'printing',
    name: 'طباعة',
    description: 'طباعة ديكورية عالية الجودة على ضلفة الباب',
    pricingKey: 'printing',
  },
  {
    id: 'customSize',
    name: 'مقاس خاص',
    description: 'تُفعّل تلقائياً وإلزامياً عند اختيار «مقاس آخر»',
    pricingKey: 'customSize',
  },
  {
    id: 'casingSingle',
    name: 'تجليدة سنجل',
    description: 'تجليدة برواز من جهة واحدة (لا تجتمع مع التجليدة الدبل)',
    pricingKey: 'casingSingle',
  },
  {
    id: 'casingDouble',
    name: 'تجليدة دبل داخلي وخارجي',
    description: 'تجليدة برواز كاملة من الجهتين (لا تجتمع مع التجليدة السنجل)',
    pricingKey: 'casingDouble',
  },
];

export const BRAND_LOGO_URL = '/assets/aistudio/WhatsApp_Image_2026-12-11_at_6.32.18_PM_25958a61.jpeg';

export const GOLDEN_HOME_PHONES = [
  {
    id: 'primary',
    label: 'الفرع الرئيسي والمبيعات',
    badge: 'الرقم الأول',
    display: '01096692130',
    telLink: 'tel:+201096692130',
    waPhone: '201096692130',
    waLink: 'https://wa.me/201096692130',
  },
  {
    id: 'secondary',
    label: 'المبيعات والدعم الفني',
    badge: 'الرقم الثاني',
    display: '01010892690',
    telLink: 'tel:+201010892690',
    waPhone: '201010892690',
    waLink: 'https://wa.me/201010892690',
  },
] as const;

export const GOLDEN_HOME_SOCIALS = {
  facebook: 'https://www.facebook.com/share/14vQiracRx4/',
  instagram: 'https://www.instagram.com/goldenhome.pvc?dmpr=M291bTZzMmt3N2Rx',
  instagramHandle: '@goldenhome.pvc',
} as const;


