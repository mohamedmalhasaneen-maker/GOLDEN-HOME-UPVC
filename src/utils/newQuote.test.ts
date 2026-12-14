import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAutoSaveQuoteName,
  createInitialStarterUpvcItem,
  formatSystemQuoteNumber,
  generateNumericQuoteId,
  hasUpvcQuoteData,
  hasWpcQuoteData,
  INITIAL_WPC_STARTER_DOOR_ID,
  sanitizeQuoteSequence,
} from './newQuote';
import { createDefaultCustomerInfo } from './systemNavigation';
import { createDefaultWpcDoor } from './wpcCalculations';

test('UPVC and WPC generate independent sequential quote numbers', () => {
  const refDate = new Date('2026-12-14T10:00:00Z');
  assert.equal(formatSystemQuoteNumber('upvc', 1, refDate), 'QUOTE-202612-001');
  assert.equal(formatSystemQuoteNumber('upvc', 2, refDate), 'QUOTE-202612-002');
  assert.equal(formatSystemQuoteNumber('wpc', 1, refDate), 'WPC-202612-001');
  assert.equal(formatSystemQuoteNumber('wpc', 2, refDate), 'WPC-202612-002');
  assert.equal(sanitizeQuoteSequence(undefined, 1), 1);
  assert.equal(sanitizeQuoteSequence(-3, 1), 1);
  assert.equal(sanitizeQuoteSequence('7', 1), 7);
});

test('generateNumericQuoteId avoids collisions even within identical millisecond timestamps', () => {
  const t = 1734200000000;
  const firstId = generateNumericQuoteId([], t);
  assert.equal(firstId, '1734200000000');

  const secondId = generateNumericQuoteId([{ id: firstId }], t);
  assert.equal(secondId, '1734200000001');
  assert.notEqual(secondId, firstId);
});

test('hasUpvcQuoteData distinguishes untouched/empty quotes from modified quotes', () => {
  const blankCust = createDefaultCustomerInfo();
  const starterItem = createInitialStarterUpvcItem();

  assert.equal(hasUpvcQuoteData(blankCust, []), false);
  assert.equal(hasUpvcQuoteData(blankCust, [starterItem]), false);

  assert.equal(hasUpvcQuoteData({ ...blankCust, name: 'عميل 1' }, []), true);
  assert.equal(hasUpvcQuoteData({ ...blankCust, discountValue: 500 }, []), true);
  assert.equal(
    hasUpvcQuoteData(blankCust, [{ ...starterItem, width: 150 }]),
    true
  );
  assert.equal(
    hasUpvcQuoteData(blankCust, [{ ...starterItem, addons: ['wire'] }]),
    true
  );
  assert.equal(
    hasUpvcQuoteData(blankCust, [starterItem, { ...starterItem, id: 2, title: 'بند 2' }]),
    true
  );
});

test('hasWpcQuoteData distinguishes untouched/empty WPC quotes from modified quotes', () => {
  const blankCust = createDefaultCustomerInfo();
  const starterDoor = createDefaultWpcDoor(1, INITIAL_WPC_STARTER_DOOR_ID);

  assert.equal(hasWpcQuoteData(blankCust, []), false);
  assert.equal(hasWpcQuoteData(blankCust, [starterDoor]), false);

  // User-added door after opening a blank new quote must trigger confirmation
  const userAddedDoor = createDefaultWpcDoor(1, 1734200001234);
  assert.equal(hasWpcQuoteData(blankCust, [userAddedDoor]), true);

  assert.equal(hasWpcQuoteData({ ...blankCust, phone: '01000000000' }, []), true);
  assert.equal(
    hasWpcQuoteData(blankCust, [{ ...starterDoor, packageType: 'supply_only' }]),
    true
  );
  assert.equal(
    hasWpcQuoteData(blankCust, [{ ...starterDoor, addons: ['accessories', 'carving'] }]),
    true
  );
});

test('buildAutoSaveQuoteName formats clear system-specific saved quote titles', () => {
  assert.equal(
    buildAutoSaveQuoteName({ system: 'upvc', quoteNumber: 'QUOTE-202612-001', customerName: 'أحمد' }),
    'عرض سعر UPVC (QUOTE-202612-001) - أحمد'
  );
  assert.equal(
    buildAutoSaveQuoteName({ system: 'wpc', quoteNumber: 'WPC-202612-002', customerName: '' }),
    'عرض سعر أبواب WPC (WPC-202612-002)'
  );
});
