import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildScopedSavedQuote,
  createDefaultCustomerInfo,
  detectSavedQuoteSystem,
  fromActiveMainTab,
  getActiveStep,
  getStepsForSystem,
  setActiveSystemStep,
  switchQuoteSystem,
  toActiveMainTab,
  type SystemNavigationState,
} from './systemNavigation';
import { createDefaultWpcDoor } from './wpcCalculations';
import type { QuoteItem } from '../types';

const SAMPLE_ITEM: QuoteItem = {
  id: 1,
  title: 'شباك صالة',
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

test('each system exposes exactly 2 ordered steps with expected titles', () => {
  const upvcSteps = getStepsForSystem('upvc');
  assert.equal(upvcSteps.length, 2);
  assert.equal(upvcSteps[0].title, '1. حساب بنود UPVC');
  assert.equal(upvcSteps[1].title, '2. معاينة عرض سعر (PDF)');

  const wpcSteps = getStepsForSystem('wpc');
  assert.equal(wpcSteps.length, 2);
  assert.equal(wpcSteps[0].title, '1. تصميم وتعديل أبواب WPC');
  assert.equal(wpcSteps[1].title, '2. معاينة عرض سعر WPC (PDF)');
});

test('switching between UPVC and WPC preserves each system independent step state', () => {
  let nav: SystemNavigationState = {
    activeSystem: 'upvc',
    upvcStep: 'calc',
    wpcStep: 'calc',
  };

  // Move UPVC to preview step
  nav = setActiveSystemStep(nav, 'preview');
  assert.equal(toActiveMainTab(nav), 'quote');
  assert.equal(getActiveStep(nav), 'preview');

  // Switch to WPC -> starts at WPC calc step without overwriting upvcStep
  nav = switchQuoteSystem(nav, 'wpc');
  assert.equal(nav.activeSystem, 'wpc');
  assert.equal(nav.upvcStep, 'preview');
  assert.equal(nav.wpcStep, 'calc');
  assert.equal(toActiveMainTab(nav), 'wpc');

  // Advance WPC to preview step
  nav = setActiveSystemStep(nav, 'preview');
  assert.equal(toActiveMainTab(nav), 'wpc_quote');

  // Switch back to UPVC -> remembers UPVC was on preview step
  nav = switchQuoteSystem(nav, 'upvc');
  assert.equal(nav.activeSystem, 'upvc');
  assert.equal(getActiveStep(nav), 'preview');
  assert.equal(nav.wpcStep, 'preview');
  assert.equal(toActiveMainTab(nav), 'quote');
});

test('fromActiveMainTab maps legacy tab identifiers cleanly while preserving sibling step', () => {
  const initial: SystemNavigationState = {
    activeSystem: 'upvc',
    upvcStep: 'preview',
    wpcStep: 'calc',
  };

  const onWpcPreview = fromActiveMainTab('wpc_quote', initial);
  assert.equal(onWpcPreview.activeSystem, 'wpc');
  assert.equal(onWpcPreview.wpcStep, 'preview');
  assert.equal(onWpcPreview.upvcStep, 'preview');
});

test('saved quotes strictly isolate UPVC items and WPC doors per system', () => {
  const upvcCustomer = { ...createDefaultCustomerInfo('2026-12-13'), name: 'عميل UPVC' };
  const wpcCustomer = { ...createDefaultCustomerInfo('2026-12-13'), name: 'عميل WPC' };
  const wpcDoor = createDefaultWpcDoor(1, 500);

  const upvcQuote = buildScopedSavedQuote({
    id: 'q1',
    name: 'عرض UPVC',
    system: 'upvc',
    customer: upvcCustomer,
    items: [SAMPLE_ITEM],
    wpcDoors: [wpcDoor],
    totalPrice: 5000,
    date: '2026-12-13',
  });

  assert.equal(upvcQuote.system, 'upvc');
  assert.equal(upvcQuote.items.length, 1);
  assert.equal(upvcQuote.wpcDoors, undefined);
  assert.equal(detectSavedQuoteSystem(upvcQuote), 'upvc');

  const wpcQuote = buildScopedSavedQuote({
    id: 'q2',
    name: 'عرض WPC',
    system: 'wpc',
    customer: wpcCustomer,
    items: [SAMPLE_ITEM],
    wpcDoors: [wpcDoor],
    totalPrice: 9000,
    date: '2026-12-13',
  });

  assert.equal(wpcQuote.system, 'wpc');
  assert.equal(wpcQuote.items.length, 0);
  assert.equal(wpcQuote.wpcDoors?.length, 1);
  assert.equal(wpcQuote.customer.name, 'عميل WPC');
  assert.equal(detectSavedQuoteSystem(wpcQuote), 'wpc');
});
