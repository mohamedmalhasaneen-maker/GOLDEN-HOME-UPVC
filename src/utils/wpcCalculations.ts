import {
  WpcAddonId,
  WpcCalculationSummary,
  WpcDoorCalculated,
  WpcDoorItem,
  WpcDoorSizePreset,
  WpcPackageType,
  WpcPricingConfig,
} from '../types';
import { DEFAULT_WPC_PRICING, WPC_STANDARD_SIZES } from '../constants';

export function normalizeWpcPricing(
  raw?: Partial<WpcPricingConfig> | null
): WpcPricingConfig {
  const num = (val: unknown, fallback: number): number => {
    const n = Number(val);
    return Number.isFinite(n) && n >= 0 ? n : fallback;
  };
  return {
    inclusivePackage: num(raw?.inclusivePackage, DEFAULT_WPC_PRICING.inclusivePackage),
    supplyOnlyPackage: num(raw?.supplyOnlyPackage, DEFAULT_WPC_PRICING.supplyOnlyPackage),
    standardSize70: num(raw?.standardSize70, DEFAULT_WPC_PRICING.standardSize70),
    standardSize80: num(raw?.standardSize80, DEFAULT_WPC_PRICING.standardSize80),
    standardSize90: num(raw?.standardSize90, DEFAULT_WPC_PRICING.standardSize90),
    accessories: num(raw?.accessories, DEFAULT_WPC_PRICING.accessories),
    carving: num(raw?.carving, DEFAULT_WPC_PRICING.carving),
    printing: num(raw?.printing, DEFAULT_WPC_PRICING.printing),
    customSize: num(raw?.customSize, DEFAULT_WPC_PRICING.customSize),
    casingSingle: num(raw?.casingSingle, DEFAULT_WPC_PRICING.casingSingle),
    casingDouble: num(raw?.casingDouble, DEFAULT_WPC_PRICING.casingDouble),
  };
}

export function createDefaultWpcDoor(index = 1, id = Date.now()): WpcDoorItem {
  return {
    id,
    title: `باب WPC رقم ${index}`,
    sizePreset: '80x215',
    packageType: 'inclusive',
    addons: [],
    quantity: 1,
    isCollapsed: false,
  };
}

export function sanitizeWpcAddons(
  door: Pick<WpcDoorItem, 'sizePreset' | 'packageType' | 'addons'>
): WpcAddonId[] {
  const seen = new Set<WpcAddonId>();
  for (const addon of door.addons) {
    seen.add(addon);
  }

  // Rule: accessories is mandatory and auto-enabled when packageType === 'inclusive' (9000)
  if (door.packageType === 'inclusive') {
    seen.add('accessories');
  }

  // Rule: customSize is mandatory and auto-enabled ONLY when sizePreset === 'custom'
  if (door.sizePreset === 'custom') {
    seen.add('customSize');
  } else {
    seen.delete('customSize');
  }

  // Rule: casingSingle and casingDouble are mutually exclusive
  if (seen.has('casingSingle') && seen.has('casingDouble')) {
    seen.delete('casingSingle');
  }

  return Array.from(seen);
}

export function setWpcDoorSizePreset(
  door: WpcDoorItem,
  sizePreset: WpcDoorSizePreset
): WpcDoorItem {
  const next: WpcDoorItem = {
    ...door,
    sizePreset,
  };
  if (sizePreset !== 'custom') {
    delete next.customWidth;
    delete next.customHeight;
  }
  next.addons = sanitizeWpcAddons(next);
  return next;
}

export function setWpcDoorPackage(
  door: WpcDoorItem,
  packageType: WpcPackageType
): WpcDoorItem {
  const baseAddons =
    packageType === 'supply_only'
      ? door.addons.filter((a) => a !== 'accessories')
      : [...door.addons];

  const next: WpcDoorItem = {
    ...door,
    packageType,
    addons: baseAddons,
  };
  next.addons = sanitizeWpcAddons(next);
  return next;
}

export function toggleWpcDoorAddon(
  door: WpcDoorItem,
  addonId: WpcAddonId
): WpcDoorItem {
  // Custom size and accessories (under inclusive package) cannot be manually unchecked
  if (addonId === 'customSize' || (addonId === 'accessories' && door.packageType === 'inclusive')) {
    return { ...door, addons: sanitizeWpcAddons(door) };
  }

  const nextSet = new Set<WpcAddonId>(door.addons);
  if (nextSet.has(addonId)) {
    nextSet.delete(addonId);
  } else {
    if (addonId === 'casingSingle') {
      nextSet.delete('casingDouble');
    } else if (addonId === 'casingDouble') {
      nextSet.delete('casingSingle');
    }
    nextSet.add(addonId);
  }

  const next: WpcDoorItem = {
    ...door,
    addons: Array.from(nextSet),
  };
  next.addons = sanitizeWpcAddons(next);
  return next;
}

export function getWpcAddonPrice(
  addonId: WpcAddonId,
  pricing: WpcPricingConfig
): number {
  switch (addonId) {
    case 'accessories':
      return pricing.accessories;
    case 'carving':
      return pricing.carving;
    case 'printing':
      return pricing.printing;
    case 'customSize':
      return pricing.customSize;
    case 'casingSingle':
      return pricing.casingSingle;
    case 'casingDouble':
      return pricing.casingDouble;
  }
}

export function calculateWpcDoor(
  door: WpcDoorItem,
  pricingInput?: Partial<WpcPricingConfig>
): WpcDoorCalculated {
  const pricing = normalizeWpcPricing(pricingInput);
  const effectiveAddons = sanitizeWpcAddons(door);

  const stdSpec = WPC_STANDARD_SIZES.find((s) => s.id === door.sizePreset);
  const displayWidth = stdSpec ? stdSpec.width : Number(door.customWidth || 0);
  const displayHeight = stdSpec ? stdSpec.height : Number(door.customHeight || 0);
  const isCustomSizeValid =
    door.sizePreset !== 'custom' || (displayWidth > 0 && displayHeight > 0);

  const sizeLabel = stdSpec
    ? stdSpec.label
    : displayWidth > 0 && displayHeight > 0
    ? `مقاس خاص (${displayWidth} × ${displayHeight} سم)`
    : 'مقاس خاص (غير مكتمل)';

  const basePackagePrice =
    door.packageType === 'inclusive'
      ? pricing.inclusivePackage
      : pricing.supplyOnlyPackage;

  const standardSizePrice = stdSpec ? pricing[stdSpec.pricingKey] : 0;

  const addonsTotal = effectiveAddons.reduce((sum, id) => {
    if (id === 'accessories' && door.packageType === 'inclusive') {
      return sum; // accessories price is included in base inclusivePackage (9000)
    }
    return sum + getWpcAddonPrice(id, pricing);
  }, 0);

  const quantity = Math.max(1, Math.floor(Number(door.quantity) || 1));
  const unitTotal = basePackagePrice + standardSizePrice + addonsTotal;
  const lineTotal = unitTotal * quantity;

  return {
    ...door,
    quantity,
    displayWidth,
    displayHeight,
    sizeLabel,
    basePackagePrice,
    standardSizePrice,
    addonsTotal,
    unitTotal,
    lineTotal,
    isCustomSizeValid,
    effectiveAddons,
  };
}

export function calculateWpcSummary(
  doors: WpcDoorItem[],
  pricingInput?: Partial<WpcPricingConfig>
): WpcCalculationSummary {
  const pricing = normalizeWpcPricing(pricingInput);
  const doorsCalculated = doors.map((d) => calculateWpcDoor(d, pricing));
  const totalDoorsCount = doorsCalculated.reduce((sum, d) => sum + d.quantity, 0);
  const totalPrice = doorsCalculated.reduce((sum, d) => sum + d.lineTotal, 0);

  return {
    doorsCalculated,
    totalDoorsCount,
    totalPrice,
  };
}
