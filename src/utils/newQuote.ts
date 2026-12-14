import { CustomerInfo, QuoteItem, QuoteSystem, SavedQuote, WpcDoorItem } from '../types';

export const INITIAL_UPVC_STARTER_ITEM_TITLE = 'بند رقم 1 (مثال: شباك غرفه)';
export const INITIAL_WPC_STARTER_DOOR_ID = 1;

export function createInitialStarterUpvcItem(): QuoteItem {
  return {
    id: 1,
    title: INITIAL_UPVC_STARTER_ITEM_TITLE,
    itemType: 'window',
    width: 120,
    height: 120,
    profile: 'newline',
    opening: 'جرار',
    innerType: 'glass',
    glassType: 'أبيض شفاف',
    addons: [],
    quantity: 1,
  };
}

export function formatSystemQuoteNumber(
  system: QuoteSystem,
  sequence: number,
  date: Date = new Date()
): string {
  const safeSeq = Math.max(1, Math.floor(Number.isFinite(sequence) ? sequence : 1));
  const prefix = system === 'wpc' ? 'WPC' : 'QUOTE';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const seqStr = String(safeSeq).padStart(3, '0');
  return `${prefix}-${year}${month}-${seqStr}`;
}

export function sanitizeQuoteSequence(value: unknown, fallback = 1): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : fallback;
}

export function generateNumericQuoteId(
  existingQuotes: ReadonlyArray<Pick<SavedQuote, 'id'>> = [],
  nowMs: number = Date.now()
): string {
  let maxExisting = 0;
  for (const q of existingQuotes) {
    const num = Number(q.id);
    if (Number.isFinite(num) && num > maxExisting) {
      maxExisting = num;
    }
  }
  return String(Math.max(nowMs, maxExisting + 1));
}

export function hasCustomerEnteredData(customer?: Partial<CustomerInfo> | null): boolean {
  if (!customer) return false;
  if (customer.name?.trim()) return true;
  if (customer.phone?.trim()) return true;
  if (customer.address?.trim()) return true;
  if (customer.deliveryDate?.trim()) return true;
  if (customer.notes?.trim()) return true;
  if ((customer.discountValue || 0) > 0) return true;
  if ((customer.notesAmount || 0) !== 0) return true;
  if (Array.isArray(customer.additionalNotes) && customer.additionalNotes.length > 0) return true;
  return false;
}

export function isUntouchedStarterUpvcItem(item: QuoteItem): boolean {
  return (
    item.title === INITIAL_UPVC_STARTER_ITEM_TITLE &&
    item.itemType === 'window' &&
    item.width === 120 &&
    item.height === 120 &&
    item.profile === 'newline' &&
    item.opening === 'جرار' &&
    (item.innerType || 'glass') === 'glass' &&
    item.glassType === 'أبيض شفاف' &&
    Array.isArray(item.addons) &&
    item.addons.length === 0 &&
    (item.quantity || 1) === 1 &&
    !item.fixedPrice &&
    !item.hasExhaustFan &&
    !item.hingePanes
  );
}

export function isUntouchedStarterWpcDoor(door: WpcDoorItem): boolean {
  const nonIncludedAddons = Array.isArray(door.addons)
    ? door.addons.filter((a) => a !== 'accessories')
    : [];
  return (
    door.id === INITIAL_WPC_STARTER_DOOR_ID &&
    door.title === 'باب WPC رقم 1' &&
    door.sizePreset === '80x215' &&
    door.packageType === 'inclusive' &&
    nonIncludedAddons.length === 0 &&
    (door.quantity || 1) === 1 &&
    !door.customWidth &&
    !door.customHeight
  );
}

export function hasUpvcQuoteData(
  customer: Partial<CustomerInfo> | null | undefined,
  items: ReadonlyArray<QuoteItem>
): boolean {
  if (hasCustomerEnteredData(customer)) return true;
  if (items.length === 0) return false;
  if (items.length > 1) return true;
  return !isUntouchedStarterUpvcItem(items[0]);
}

export function hasWpcQuoteData(
  customer: Partial<CustomerInfo> | null | undefined,
  doors: ReadonlyArray<WpcDoorItem>
): boolean {
  if (hasCustomerEnteredData(customer)) return true;
  if (doors.length === 0) return false;
  if (doors.length > 1) return true;
  return !isUntouchedStarterWpcDoor(doors[0]);
}

export function buildAutoSaveQuoteName(params: {
  system: QuoteSystem;
  quoteNumber: string;
  customerName?: string;
}): string {
  const prefix = params.system === 'wpc' ? 'عرض سعر أبواب WPC' : 'عرض سعر UPVC';
  const trimmedName = params.customerName?.trim();
  if (trimmedName) {
    return `${prefix} (${params.quoteNumber}) - ${trimmedName}`;
  }
  return `${prefix} (${params.quoteNumber})`;
}
