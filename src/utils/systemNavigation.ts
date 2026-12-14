import {
  ActiveMainTab,
  CustomerInfo,
  QuoteItem,
  QuoteSystem,
  SavedQuote,
  SystemStep,
  WpcDoorItem,
} from '../types';

export interface SystemNavigationState {
  activeSystem: QuoteSystem;
  upvcStep: SystemStep;
  wpcStep: SystemStep;
}

export interface SystemStepDefinition {
  id: SystemStep;
  number: 1 | 2;
  title: string;
  shortTitle: string;
}

export const SYSTEM_TABS: ReadonlyArray<{
  id: QuoteSystem;
  label: string;
  shortLabel: string;
}> = [
  {
    id: 'upvc',
    label: 'نظام عروض أسعار UPVC',
    shortLabel: 'عروض أسعار UPVC',
  },
  {
    id: 'wpc',
    label: 'نظام عروض أسعار WPC',
    shortLabel: 'عروض أسعار WPC',
  },
];

export const UPVC_STEPS: ReadonlyArray<SystemStepDefinition> = [
  {
    id: 'calc',
    number: 1,
    title: '1. حساب بنود UPVC',
    shortTitle: '1. حساب بنود UPVC',
  },
  {
    id: 'preview',
    number: 2,
    title: '2. معاينة عرض سعر (PDF)',
    shortTitle: '2. معاينة PDF',
  },
];

export const WPC_STEPS: ReadonlyArray<SystemStepDefinition> = [
  {
    id: 'calc',
    number: 1,
    title: '1. تصميم وتعديل أبواب WPC',
    shortTitle: '1. تصميم أبواب WPC',
  },
  {
    id: 'preview',
    number: 2,
    title: '2. معاينة عرض سعر WPC (PDF)',
    shortTitle: '2. معاينة WPC PDF',
  },
];

export function createDefaultCustomerInfo(dateStr?: string): CustomerInfo {
  return {
    name: '',
    phone: '',
    address: '',
    date: dateStr || new Date().toISOString().split('T')[0],
    deliveryDate: '',
    discountType: 'cash',
    discountValue: 0,
    notes: '',
    notesAmount: 0,
    additionalNotes: [],
  };
}

export function sanitizeQuoteSystem(val: unknown): QuoteSystem {
  return val === 'wpc' ? 'wpc' : 'upvc';
}

export function sanitizeSystemStep(val: unknown): SystemStep {
  return val === 'preview' ? 'preview' : 'calc';
}

export function getStepsForSystem(system: QuoteSystem): ReadonlyArray<SystemStepDefinition> {
  return system === 'wpc' ? WPC_STEPS : UPVC_STEPS;
}

export function getActiveStep(state: SystemNavigationState): SystemStep {
  return state.activeSystem === 'wpc' ? state.wpcStep : state.upvcStep;
}

export function toActiveMainTab(state: SystemNavigationState): ActiveMainTab {
  if (state.activeSystem === 'wpc') {
    return state.wpcStep === 'preview' ? 'wpc_quote' : 'wpc';
  }
  return state.upvcStep === 'preview' ? 'quote' : 'input';
}

export function fromActiveMainTab(
  tab: ActiveMainTab,
  prev: SystemNavigationState = { activeSystem: 'upvc', upvcStep: 'calc', wpcStep: 'calc' }
): SystemNavigationState {
  switch (tab) {
    case 'wpc':
      return { ...prev, activeSystem: 'wpc', wpcStep: 'calc' };
    case 'wpc_quote':
      return { ...prev, activeSystem: 'wpc', wpcStep: 'preview' };
    case 'quote':
      return { ...prev, activeSystem: 'upvc', upvcStep: 'preview' };
    case 'input':
    default:
      return { ...prev, activeSystem: 'upvc', upvcStep: 'calc' };
  }
}

export function switchQuoteSystem(
  state: SystemNavigationState,
  nextSystem: QuoteSystem
): SystemNavigationState {
  if (state.activeSystem === nextSystem) return state;
  return {
    ...state,
    activeSystem: nextSystem,
  };
}

export function setActiveSystemStep(
  state: SystemNavigationState,
  nextStep: SystemStep
): SystemNavigationState {
  if (state.activeSystem === 'wpc') {
    return { ...state, wpcStep: nextStep };
  }
  return { ...state, upvcStep: nextStep };
}

export function detectSavedQuoteSystem(quote: Pick<SavedQuote, 'system' | 'items' | 'wpcDoors'>): QuoteSystem {
  if (quote.system === 'wpc') return 'wpc';
  if (quote.system === 'upvc') return 'upvc';
  const hasUpvc = Array.isArray(quote.items) && quote.items.length > 0;
  const hasWpc = Array.isArray(quote.wpcDoors) && quote.wpcDoors.length > 0;
  if (!hasUpvc && hasWpc) return 'wpc';
  return 'upvc';
}

export function buildScopedSavedQuote(params: {
  id: string;
  name: string;
  quoteNumber?: string;
  system: QuoteSystem;
  customer: CustomerInfo;
  items: QuoteItem[];
  wpcDoors: WpcDoorItem[];
  totalPrice: number;
  date: string;
}): SavedQuote {
  if (params.system === 'wpc') {
    return {
      id: params.id,
      name: params.name,
      ...(params.quoteNumber ? { quoteNumber: params.quoteNumber } : {}),
      system: 'wpc',
      customer: params.customer,
      items: [],
      wpcDoors: params.wpcDoors,
      date: params.date,
      totalPrice: params.totalPrice,
    };
  }
  return {
    id: params.id,
    name: params.name,
    ...(params.quoteNumber ? { quoteNumber: params.quoteNumber } : {}),
    system: 'upvc',
    customer: params.customer,
    items: params.items,
    date: params.date,
    totalPrice: params.totalPrice,
  };
}
