import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateWpcDoor,
  calculateWpcSummary,
  createDefaultWpcDoor,
  setWpcDoorPackage,
  setWpcDoorSizePreset,
  toggleWpcDoorAddon,
} from './wpcCalculations';
import { DEFAULT_WPC_PRICING } from '../constants';
import { verifyAppPasscode } from './auth';

test('calculates flat per-door package pricing accurately (no m2 multiplication)', () => {
  const door9000 = createDefaultWpcDoor(1, 101);
  const calc9000 = calculateWpcDoor(door9000, DEFAULT_WPC_PRICING);
  assert.equal(calc9000.unitTotal, 9000);
  assert.equal(calc9000.lineTotal, 9000);

  const door7000 = setWpcDoorPackage(door9000, 'supply_only');
  const calc7000 = calculateWpcDoor({ ...door7000, quantity: 3 }, DEFAULT_WPC_PRICING);
  assert.equal(calc7000.unitTotal, 7000);
  assert.equal(calc7000.lineTotal, 21000);
});

test('custom size enables customSize addon automatically and disables it on standard size return', () => {
  let door = createDefaultWpcDoor(1, 102);
  door = setWpcDoorSizePreset(door, 'custom');
  assert.ok(door.addons.includes('customSize'));

  // Trying to toggle customSize off while preset is custom keeps it enabled
  door = toggleWpcDoorAddon(door, 'customSize');
  assert.ok(door.addons.includes('customSize'));

  let calc = calculateWpcDoor(door, DEFAULT_WPC_PRICING);
  assert.equal(calc.isCustomSizeValid, false);
  assert.equal(calc.unitTotal, 9600); // 9000 + 600, never double-counted

  door = { ...door, customWidth: 95, customHeight: 220 };
  calc = calculateWpcDoor(door, DEFAULT_WPC_PRICING);
  assert.equal(calc.isCustomSizeValid, true);
  assert.equal(calc.displayWidth, 95);
  assert.equal(calc.displayHeight, 220);

  // Returning to standard size removes customSize automatically
  door = setWpcDoorSizePreset(door, '70x215');
  assert.equal(door.addons.includes('customSize'), false);
  calc = calculateWpcDoor(door, DEFAULT_WPC_PRICING);
  assert.equal(calc.unitTotal, 9000);
});

test('casingSingle and casingDouble are mutually exclusive and switching to inclusive clears accessories', () => {
  let door = setWpcDoorPackage(createDefaultWpcDoor(1, 103), 'supply_only');
  door = toggleWpcDoorAddon(door, 'accessories'); // +950
  door = toggleWpcDoorAddon(door, 'casingSingle'); // +900
  assert.equal(calculateWpcDoor(door, DEFAULT_WPC_PRICING).unitTotal, 7000 + 950 + 900);

  // Switching to casingDouble removes casingSingle
  door = toggleWpcDoorAddon(door, 'casingDouble');
  assert.equal(door.addons.includes('casingSingle'), false);
  assert.equal(door.addons.includes('casingDouble'), true);
  assert.equal(calculateWpcDoor(door, DEFAULT_WPC_PRICING).unitTotal, 7000 + 950 + 1800);

  // Switching to inclusive automatically includes accessories without double charging
  door = setWpcDoorPackage(door, 'inclusive');
  assert.equal(door.addons.includes('accessories'), true);
  assert.equal(calculateWpcDoor(door, DEFAULT_WPC_PRICING).unitTotal, 9000 + 1800);
});

test('developer settings price edits immediately update standard size and addon totals', () => {
  let door = setWpcDoorSizePreset(createDefaultWpcDoor(1, 104), '90x215');
  door = toggleWpcDoorAddon(door, 'carving');
  door = { ...door, quantity: 2 };

  const customPricing = {
    ...DEFAULT_WPC_PRICING,
    inclusivePackage: 9500,
    standardSize90: 400,
    carving: 800,
  };

  const summary = calculateWpcSummary([door], customPricing);
  assert.equal(summary.totalDoorsCount, 2);
  assert.equal(summary.doorsCalculated[0].unitTotal, 9500 + 400 + 800);
  assert.equal(summary.totalPrice, (9500 + 400 + 800) * 2);
});

test('unified passcode verifies 272007 and rejects old 000000', () => {
  assert.equal(verifyAppPasscode('272007'), true);
  assert.equal(verifyAppPasscode('000000'), false);
  assert.equal(verifyAppPasscode('123456'), false);
});
