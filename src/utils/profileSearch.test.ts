import test from 'node:test';
import assert from 'node:assert/strict';
import { PROFILES, ADDONS } from '../constants';
import { searchProfiles, searchAddons, normalizeSearchText } from './profileSearch';

test('normalizes whitespace, case, and Arabic letters reliably', () => {
  assert.equal(normalizeSearchText('  WinTech   '), 'wintech');
  assert.equal(normalizeSearchText('  أحمد   إسلام '), 'احمد اسلام');
  assert.equal(normalizeSearchText('٣٤٠٠'), '3400');
});

test('searches profiles in Arabic and English and returns exact live prices', () => {
  const winEn = searchProfiles(PROFILES, '  wintech ');
  assert.equal(winEn.length, 1);
  assert.equal(winEn[0].id, 'wintech');
  assert.equal(winEn[0].price, PROFILES.wintech.price);

  const newlineEn = searchProfiles(PROFILES, 'New Line');
  assert.equal(newlineEn.length, 1);
  assert.equal(newlineEn[0].id, 'newline');
  assert.equal(newlineEn[0].price, PROFILES.newline.price);

  const craftAr = searchProfiles(PROFILES, 'كرافتلاين');
  assert.equal(craftAr.length, 1);
  assert.equal(craftAr[0].id, 'craftline');

  const kompenEn = searchProfiles(PROFILES, 'KOMPEN');
  assert.equal(kompenEn.length, 1);
  assert.equal(kompenEn[0].price, 5000);
});

test('supports custom/updated profiles from DevSettings live state and empty results', () => {
  const customProfiles = {
    ...PROFILES,
    wintech: { ...PROFILES.wintech, price: 4750 },
    royal_upvc: { id: 'royal_upvc', name: 'رويال Royal UPVC', price: 5400 },
  };

  const updatedWintech = searchProfiles(customProfiles, 'وينتك');
  assert.equal(updatedWintech.length, 1);
  assert.equal(updatedWintech[0].price, 4750);

  const customRoyal = searchProfiles(customProfiles, 'royal');
  assert.equal(customRoyal.length, 1);
  assert.equal(customRoyal[0].price, 5400);

  const noResults = searchProfiles(customProfiles, 'غير موجود تماما');
  assert.equal(noResults.length, 0);
});

test('searches addons in Arabic and English accurately', () => {
  const pleated = searchAddons(ADDONS, 'بليسيه');
  assert.ok(pleated.some((a) => a.id === 'pleated'));
  assert.ok(pleated.some((a) => a.id === 'blackout'));

  const panda = searchAddons(ADDONS, 'PANDA');
  assert.equal(panda.length, 1);
  assert.equal(panda[0].id, 'panda');
});
