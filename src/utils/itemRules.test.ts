import test from 'node:test';
import assert from 'node:assert/strict';
import { applyQuoteItemUpdate, formatExhaustFanText } from './itemRules';
import { calculateQuoteTotals } from './calculations';
import { PROFILES, ADDONS } from '../constants';
import { QuoteItem } from '../types';

function makeBaseItem(overrides: Partial<QuoteItem> = {}): QuoteItem {
  return {
    id: 1,
    title: 'شباك الحمام',
    itemType: 'window',
    width: 100,
    height: 100,
    profile: 'newline',
    opening: 'جرار',
    innerType: 'glass',
    glassType: 'أبيض شفاف',
    addons: [],
    quantity: 1,
    ...overrides,
  };
}

test('switching opening to قلاب starts with unset exhaust fan fields', () => {
  const base = makeBaseItem({ opening: 'جرار' });
  const qalab = applyQuoteItemUpdate(base, 'opening', 'قلاب');
  assert.equal(qalab.opening, 'قلاب');
  assert.equal(qalab.hasExhaustFan, undefined);
  assert.equal(qalab.exhaustFanLocation, undefined);
});

test('selecting with and location works only for قلاب and clearing without wipes location', () => {
  let item = makeBaseItem({ opening: 'قلاب' });
  item = applyQuoteItemUpdate(item, 'hasExhaustFan', 'with');
  item = applyQuoteItemUpdate(item, 'exhaustFanLocation', 'glass');
  assert.equal(item.hasExhaustFan, 'with');
  assert.equal(item.exhaustFanLocation, 'glass');

  const textWith = formatExhaustFanText(item);
  assert.equal(textWith.presenceText, 'وجود الشفاط: مع');
  assert.equal(textWith.locationText, 'مكان الشفاط: في الزجاج');

  // Switch to without -> location cleared
  item = applyQuoteItemUpdate(item, 'hasExhaustFan', 'without');
  assert.equal(item.hasExhaustFan, 'without');
  assert.equal(item.exhaustFanLocation, undefined);

  const textWithout = formatExhaustFanText(item);
  assert.equal(textWithout.presenceText, 'وجود الشفاط: بدون');
  assert.equal(textWithout.locationText, null);
});

test('switching opening away from قلاب clears exhaust fan state and resets on return', () => {
  let item = makeBaseItem({
    opening: 'قلاب',
    hasExhaustFan: 'with',
    exhaustFanLocation: 'profile',
  });

  item = applyQuoteItemUpdate(item, 'opening', 'مفصلي');
  assert.equal(item.hasExhaustFan, undefined);
  assert.equal(item.exhaustFanLocation, undefined);

  item = applyQuoteItemUpdate(item, 'opening', 'قلاب');
  assert.equal(item.hasExhaustFan, undefined);
  assert.equal(item.exhaustFanLocation, undefined);
});

test('exhaust fan adds zero cost to UPVC item pricing calculations', () => {
  const plain = makeBaseItem({ opening: 'قلاب' });
  const withFan = makeBaseItem({
    opening: 'قلاب',
    hasExhaustFan: 'with',
    exhaustFanLocation: 'profile',
  });

  const resPlain = calculateQuoteTotals([plain], PROFILES, ADDONS);
  const resWithFan = calculateQuoteTotals([withFan], PROFILES, ADDONS);
  assert.equal(resPlain.totalPrice, resWithFan.totalPrice);
  assert.equal(resPlain.totalArea, resWithFan.totalArea);
});
