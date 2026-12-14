/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface NoteItem {
  id: string;
  text: string;
  amount: number;
}

export interface CustomerInfo {
  name: string;
  phone: string;
  address: string;
  date: string;
  deliveryDate?: string;
  discountType?: 'percentage' | 'cash';
  discountValue?: number;
  notes?: string;
  notesAmount?: number;
  additionalNotes?: NoteItem[];
}

export interface Profile {
  id: string;
  name: string;
  price: number;
}

export interface Addon {
  id: string;
  name: string;
  price: number;
  isFlat?: boolean;
  unit?: string;
}

export type ExhaustFanPresence = 'with' | 'without';
export type ExhaustFanLocation = 'glass' | 'profile';

export type QuoteSystem = 'upvc' | 'wpc';
export type SystemStep = 'calc' | 'preview';
export type ActiveMainTab = 'input' | 'wpc' | 'quote' | 'wpc_quote';

export type WpcDoorSizePreset = '70x215' | '80x215' | '90x215' | 'custom';
export type WpcPackageType = 'inclusive' | 'supply_only';
export type WpcAddonId =
  | 'accessories'
  | 'carving'
  | 'printing'
  | 'customSize'
  | 'casingSingle'
  | 'casingDouble';

export interface WpcPricingConfig {
  inclusivePackage: number;
  supplyOnlyPackage: number;
  standardSize70: number;
  standardSize80: number;
  standardSize90: number;
  accessories: number;
  carving: number;
  printing: number;
  customSize: number;
  casingSingle: number;
  casingDouble: number;
}

export interface WpcDoorItem {
  id: number;
  title: string;
  sizePreset: WpcDoorSizePreset;
  customWidth?: number;
  customHeight?: number;
  packageType: WpcPackageType;
  addons: WpcAddonId[];
  quantity: number;
  isCollapsed?: boolean;
}

export interface WpcDoorCalculated extends WpcDoorItem {
  displayWidth: number;
  displayHeight: number;
  sizeLabel: string;
  basePackagePrice: number;
  standardSizePrice: number;
  addonsTotal: number;
  unitTotal: number;
  lineTotal: number;
  isCustomSizeValid: boolean;
  effectiveAddons: WpcAddonId[];
}

export interface WpcCalculationSummary {
  doorsCalculated: WpcDoorCalculated[];
  totalDoorsCount: number;
  totalPrice: number;
}

export interface QuoteItem {
  id: number;
  title: string;
  itemType: 'window' | 'door' | 'balcony' | 'armored_door';
  width: number;
  height: number;
  profile: string;
  opening: string;
  innerType?: 'glass' | 'panel' | 'panel_glass';
  glassType: string;
  hingePanes?: string;
  hasExhaustFan?: ExhaustFanPresence;
  exhaustFanLocation?: ExhaustFanLocation;
  addons: string[];
  quantity?: number;
  fixedPrice?: number;
  isCollapsed?: boolean;
}

export interface CalculatedItem extends QuoteItem {
  area: number;
  itemTotal: number;
  profilePrice: number;
  addonsPrice: number;
  flatAddonsPrice?: number;
}

export interface SavedQuote {
  id: string;
  name: string;
  quoteNumber?: string;
  system?: QuoteSystem;
  customer: CustomerInfo;
  items: QuoteItem[];
  wpcDoors?: WpcDoorItem[];
  date: string;
  totalPrice: number;
}

export interface SavedCustomer {
  id: string;
  name: string;
  phone: string;
  address?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CalculationResult {
  itemsCalculated: CalculatedItem[];
  totalArea: number;
  totalPrice: number;
}

