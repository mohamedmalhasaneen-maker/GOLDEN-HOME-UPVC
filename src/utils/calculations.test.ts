import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateQuoteTotals, calculateFinalQuoteSummary } from './calculations';
import { PROFILES, ADDONS } from '../constants';
import { QuoteItem } from '../types';

test('calculates area and enforces 1.0 m2 minimum area per item', () => {
  const items: QuoteItem[] = [
    {
      id: 1,
      title: 'شباك صغير',
      itemType: 'window',
      width: 60,
      height: 80, // 0.48 m2 -> clamped to 1.0 m2
      profile: 'newline',
      opening: 'جرار',
      innerType: 'glass',
      glassType: 'أبيض شفاف',
      addons: [],
      quantity: 2,
    },
  ];

  const result = calculateQuoteTotals(items, PROFILES, ADDONS);
  assert.equal(result.itemsCalculated[0].area, 1.0);
  assert.equal(result.totalArea, 2.0);
  assert.equal(result.itemsCalculated[0].itemTotal, 3400 * 2);
  assert.equal(result.totalPrice, 6800);
});

test('applies panda 1.5x profile price multiplier alongside per-m2 and flat addons', () => {
  const items: QuoteItem[] = [
    {
      id: 2,
      title: 'شباك صالة',
      itemType: 'window',
      width: 200,
      height: 150, // 3.0 m2
      profile: 'wintech', // 4500 * 1.5 = 6750
      opening: 'مفصلي',
      innerType: 'glass',
      glassType: 'أبيض شفاف',
      addons: ['panda', 'pleated', 'skewWindow1'], // pleated: +850/m2, skewWindow1: +700 flat
      quantity: 1,
    },
  ];

  const result = calculateQuoteTotals(items, PROFILES, ADDONS);
  const calc = result.itemsCalculated[0];
  assert.equal(calc.area, 3.0);
  assert.equal(calc.profilePrice, 6750);
  assert.equal(calc.addonsPrice, 850);
  assert.equal(calc.flatAddonsPrice, 700);
  assert.equal(calc.itemTotal, 3.0 * (6750 + 850) + 700);
});

test('computes percentage and cash discounts with additional notes accurately', () => {
  const pctSummary = calculateFinalQuoteSummary(10000, {
    discountType: 'percentage',
    discountValue: 10,
    notesAmount: 500,
    additionalNotes: [{ id: 'a1', text: 'نقل', amount: 250 }],
  });

  assert.equal(pctSummary.discountAmount, 1000);
  assert.equal(pctSummary.totalNotesAmount, 750);
  assert.equal(pctSummary.finalPrice, 9750);

  const clampedCashSummary = calculateFinalQuoteSummary(2000, {
    discountType: 'cash',
    discountValue: 5000,
    notesAmount: 0,
    additionalNotes: [],
  });
  assert.equal(clampedCashSummary.discountAmount, 2000);
  assert.equal(clampedCashSummary.finalPrice, 0);
});

test('includes collapsed items identically in total area and price calculations', () => {
  const expandedItems: QuoteItem[] = [
    {
      id: 10,
      title: 'شباك 1',
      itemType: 'window',
      width: 150,
      height: 120,
      profile: 'premier',
      opening: 'جرار',
      innerType: 'glass',
      glassType: 'أبيض شفاف',
      addons: ['pleated'],
      quantity: 2,
      isCollapsed: false,
    },
  ];
  const collapsedItems: QuoteItem[] = expandedItems.map((it) => ({ ...it, isCollapsed: true }));

  const expandedResult = calculateQuoteTotals(expandedItems, PROFILES, ADDONS);
  const collapsedResult = calculateQuoteTotals(collapsedItems, PROFILES, ADDONS);

  assert.equal(collapsedResult.totalArea, expandedResult.totalArea);
  assert.equal(collapsedResult.totalPrice, expandedResult.totalPrice);
  assert.equal(collapsedResult.itemsCalculated[0].itemTotal, expandedResult.itemsCalculated[0].itemTotal);
});
