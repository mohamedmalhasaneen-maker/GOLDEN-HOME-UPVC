import { Addon, CalculationResult, CustomerInfo, Profile, QuoteItem } from '../types';

export function calculateQuoteTotals(
  items: QuoteItem[],
  profiles: Record<string, Profile>,
  addons: Record<string, Addon>
): CalculationResult {
  let totalArea = 0;
  let totalPrice = 0;

  const itemsCalculated = items.map((item) => {
    const qty = item.quantity || 1;
    const w = item.width || 0;
    const h = item.height || 0;
    let area = (w * h) / 10000;

    // Industrial norm: minimum 1m² for both windows and doors
    const minArea = 1.0;
    if (area > 0 && area < minArea) area = minArea;

    totalArea += area * qty;

    let profilePrice = profiles[item.profile]?.price || 0;
    if (item.addons.includes('panda')) {
      profilePrice = profilePrice * 1.5;
    }

    let addonsPrice = 0;
    let flatAddonsPrice = 0;

    item.addons.forEach((id) => {
      const addon = addons[id];
      if (addon) {
        if (addon.isFlat) {
          flatAddonsPrice += addon.price;
        } else {
          addonsPrice += addon.price;
        }
      }
    });

    let singleItemTotal = area * (profilePrice + addonsPrice) + flatAddonsPrice;
    if (item.fixedPrice && item.fixedPrice > 0) {
      singleItemTotal = item.fixedPrice;
    }
    const itemTotal = singleItemTotal * qty;
    totalPrice += itemTotal;

    return { ...item, area, itemTotal, profilePrice, addonsPrice, flatAddonsPrice };
  });

  return { itemsCalculated, totalArea, totalPrice };
}

export function calculateFinalQuoteSummary(
  totalPrice: number,
  customer: Pick<CustomerInfo, 'discountType' | 'discountValue' | 'notesAmount' | 'additionalNotes'>
): {
  discountAmount: number;
  totalNotesAmount: number;
  finalPrice: number;
} {
  const discountType = customer.discountType || 'cash';
  const discountValue = customer.discountValue || 0;

  let discountAmount =
    discountType === 'percentage' ? (totalPrice * discountValue) / 100 : discountValue;
  if (discountAmount > totalPrice) {
    discountAmount = totalPrice;
  }

  const notesAmount = customer.notesAmount || 0;
  const additionalNotesSum =
    customer.additionalNotes?.reduce((sum, n) => sum + (n.amount || 0), 0) || 0;
  const totalNotesAmount = notesAmount + additionalNotesSum;

  const finalPrice = Math.max(0, totalPrice - discountAmount + totalNotesAmount);
  return { discountAmount, totalNotesAmount, finalPrice };
}
