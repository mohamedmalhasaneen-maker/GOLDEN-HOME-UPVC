import { ExhaustFanLocation, ExhaustFanPresence, QuoteItem } from '../types';

export function applyQuoteItemUpdate(
  item: QuoteItem,
  field: string,
  value: unknown
): QuoteItem {
  const updatedItem: QuoteItem = { ...item, [field]: value };

  // Logical constraints when switching item type
  if (field === 'itemType') {
    let newAddons = [...item.addons];
    if (value === 'window') {
      newAddons = newAddons.filter((id) => id !== 'skewBalcony1' && id !== 'skewBalcony2');
    } else if (value === 'balcony') {
      newAddons = newAddons.filter((id) => id !== 'skewWindow1' && id !== 'skewWindow2');
    } else if (value === 'door') {
      newAddons = newAddons.filter(
        (id) =>
          id !== 'skewWindow1' &&
          id !== 'skewWindow2' &&
          id !== 'skewBalcony1' &&
          id !== 'skewBalcony2' &&
          id !== 'doubleHandle' &&
          id !== 'pombe'
      );
    }
    updatedItem.addons = newAddons;
  }

  // Logical constraints when switching opening mechanism & sash counts (hingePanes)
  if (field === 'opening') {
    if (value !== 'مفصلي') {
      updatedItem.addons = item.addons.filter(
        (id) =>
          id !== 'skewWindow1' &&
          id !== 'skewWindow2' &&
          id !== 'skewBalcony1' &&
          id !== 'skewBalcony2'
      );
    } else {
      const currentHinge = item.hingePanes || 'ضلفة';
      if (currentHinge === 'ضلفة') {
        updatedItem.addons = item.addons.filter(
          (id) => id !== 'skewWindow2' && id !== 'skewBalcony2' && id !== 'doubleHandle'
        );
      } else if (currentHinge === 'ضلفتين') {
        updatedItem.addons = item.addons.filter(
          (id) => id !== 'skewWindow1' && id !== 'skewBalcony1'
        );
      }
    }

    // Exhaust fan rules: only valid when opening === 'قلاب'
    if (value !== 'قلاب') {
      delete updatedItem.hasExhaustFan;
      delete updatedItem.exhaustFanLocation;
    } else if (item.opening !== 'قلاب') {
      // Returning to 'قلاب' starts fresh with no exhaust fan selected
      delete updatedItem.hasExhaustFan;
      delete updatedItem.exhaustFanLocation;
    }
  }

  if (field === 'hasExhaustFan') {
    if (value !== 'with') {
      delete updatedItem.exhaustFanLocation;
    }
    if (value !== 'with' && value !== 'without') {
      delete updatedItem.hasExhaustFan;
    } else {
      updatedItem.hasExhaustFan = value as ExhaustFanPresence;
    }
  }

  if (field === 'exhaustFanLocation') {
    if (updatedItem.opening !== 'قلاب' || updatedItem.hasExhaustFan !== 'with') {
      delete updatedItem.exhaustFanLocation;
    } else if (value === 'glass' || value === 'profile') {
      updatedItem.exhaustFanLocation = value as ExhaustFanLocation;
    } else {
      delete updatedItem.exhaustFanLocation;
    }
  }

  if (field === 'hingePanes') {
    if (item.opening === 'مفصلي') {
      if (value === 'ضلفة') {
        updatedItem.addons = item.addons.filter(
          (id) => id !== 'skewWindow2' && id !== 'skewBalcony2' && id !== 'doubleHandle'
        );
      } else if (value === 'ضلفتين') {
        updatedItem.addons = item.addons.filter(
          (id) => id !== 'skewWindow1' && id !== 'skewBalcony1'
        );
      }
    }
  }

  // Logical constraints for innerType (Panel vs Glass)
  if (field === 'innerType') {
    if (value === 'panel') {
      updatedItem.addons = item.addons.filter(
        (id) => id !== 'doubleGlass' && id !== 'colorGlass' && id !== 'singleColorGlass'
      );
      updatedItem.glassType = 'بدون زجاج (بنل فقط)';
    } else if (
      (value === 'glass' || value === 'panel_glass') &&
      item.glassType === 'بدون زجاج (بنل فقط)'
    ) {
      updatedItem.glassType = 'أبيض شفاف';
    }
  }

  // Logical constraints for add-ons
  if (field === 'addons' && Array.isArray(value)) {
    const newAddons = [...value] as string[];
    if (newAddons.includes('blackout') && !item.addons.includes('blackout')) {
      const idx = newAddons.indexOf('pleated');
      if (idx > -1) newAddons.splice(idx, 1);
    }
    if (newAddons.includes('pleated') && !item.addons.includes('pleated')) {
      const idx = newAddons.indexOf('blackout');
      if (idx > -1) newAddons.splice(idx, 1);
    }
    if (newAddons.includes('doubleGlass') && !item.addons.includes('doubleGlass')) {
      const idxColor = newAddons.indexOf('colorGlass');
      if (idxColor > -1) newAddons.splice(idxColor, 1);
      const idxSingle = newAddons.indexOf('singleColorGlass');
      if (idxSingle > -1) newAddons.splice(idxSingle, 1);
    }
    if (newAddons.includes('colorGlass') && !item.addons.includes('colorGlass')) {
      const idxDouble = newAddons.indexOf('doubleGlass');
      if (idxDouble > -1) newAddons.splice(idxDouble, 1);
      const idxSingle = newAddons.indexOf('singleColorGlass');
      if (idxSingle > -1) newAddons.splice(idxSingle, 1);
    }
    if (newAddons.includes('singleColorGlass') && !item.addons.includes('singleColorGlass')) {
      const idxDouble = newAddons.indexOf('doubleGlass');
      if (idxDouble > -1) newAddons.splice(idxDouble, 1);
      const idxColor = newAddons.indexOf('colorGlass');
      if (idxColor > -1) newAddons.splice(idxColor, 1);
    }
    if (newAddons.includes('skewWindow1') && !item.addons.includes('skewWindow1')) {
      const idx = newAddons.indexOf('skewWindow2');
      if (idx > -1) newAddons.splice(idx, 1);
    }
    if (newAddons.includes('skewWindow2') && !item.addons.includes('skewWindow2')) {
      const idx = newAddons.indexOf('skewWindow1');
      if (idx > -1) newAddons.splice(idx, 1);
    }
    if (newAddons.includes('skewBalcony1') && !item.addons.includes('skewBalcony1')) {
      const idx = newAddons.indexOf('skewBalcony2');
      if (idx > -1) newAddons.splice(idx, 1);
    }
    if (newAddons.includes('skewBalcony2') && !item.addons.includes('skewBalcony2')) {
      const idx = newAddons.indexOf('skewBalcony1');
      if (idx > -1) newAddons.splice(idx, 1);
    }
    updatedItem.addons = newAddons;
  }

  return updatedItem;
}

export function formatExhaustFanText(item: Pick<QuoteItem, 'opening' | 'hasExhaustFan' | 'exhaustFanLocation'>): {
  presenceText: string | null;
  locationText: string | null;
} {
  if (item.opening !== 'قلاب' || !item.hasExhaustFan) {
    return { presenceText: null, locationText: null };
  }
  if (item.hasExhaustFan === 'without') {
    return { presenceText: 'وجود الشفاط: بدون', locationText: null };
  }
  const locationLabel =
    item.exhaustFanLocation === 'glass'
      ? 'في الزجاج'
      : item.exhaustFanLocation === 'profile'
      ? 'في القطاع'
      : 'غير محدد';
  return {
    presenceText: 'وجود الشفاط: مع',
    locationText: `مكان الشفاط: ${locationLabel}`,
  };
}
