import { useState, useMemo, useEffect, useRef } from 'react';
import { Plus, Calculator, QrCode, FileText, ArrowLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

import {
  ActiveMainTab,
  QuoteSystem,
  SystemStep,
  QuoteItem,
  CalculationResult,
  CustomerInfo,
  Profile,
  Addon,
  SavedQuote,
  SavedCustomer,
  WpcPricingConfig,
  WpcDoorItem,
  WpcDoorSizePreset,
  WpcPackageType,
  WpcAddonId,
} from './types';
import { PROFILES, ADDONS, DEFAULT_WPC_PRICING, BRAND_LOGO_URL } from './constants';
import { DevSettingsModal } from './components/DevSettingsModal';
import { 
  fetchQuotesFromCloud, 
  subscribeToQuotes,
  fetchCustomersFromCloud,
  subscribeToCustomers,
  normalizePhoneNumber
} from './firebase';
import {
  initializeAndMigrateStorage,
  saveDraftQuoteState,
  seedCatalogToDb,
  saveWpcPricingToDb,
  loadWpcPricingFromDb,
  upsertQuoteInDb,
  deleteQuoteInDb,
  replaceAllQuotesInDb,
  upsertCustomerInDb,
  deleteCustomerInDb,
  replaceAllCustomersInDb,
  setSetting,
  warmCoreBrandAssets,
  getOfflineQueue,
} from './pwa/offlineDb';
import {
  useOfflineSyncState,
  queueQuoteUpsert,
  queueQuoteDelete,
  queueCustomerUpsert,
  queueCustomerDelete,
  buildDeterministicCustomerRecord,
} from './pwa/syncEngine';
import { calculateQuoteTotals, calculateFinalQuoteSummary } from './utils/calculations';
import { applyQuoteItemUpdate } from './utils/itemRules';
import {
  calculateWpcSummary,
  createDefaultWpcDoor,
  normalizeWpcPricing,
  setWpcDoorPackage,
  setWpcDoorSizePreset,
  toggleWpcDoorAddon,
} from './utils/wpcCalculations';

import {
  SystemNavigationState,
  buildScopedSavedQuote,
  createDefaultCustomerInfo,
  detectSavedQuoteSystem,
  fromActiveMainTab,
  getActiveStep,
  sanitizeQuoteSystem,
  sanitizeSystemStep,
  setActiveSystemStep,
  switchQuoteSystem,
  toActiveMainTab,
} from './utils/systemNavigation';
import {
  INITIAL_WPC_STARTER_DOOR_ID,
  buildAutoSaveQuoteName,
  createInitialStarterUpvcItem,
  formatSystemQuoteNumber,
  generateNumericQuoteId,
  hasUpvcQuoteData,
  hasWpcQuoteData,
  sanitizeQuoteSequence,
} from './utils/newQuote';

import Header from './components/Header';
import { SystemNavigationBar } from './components/SystemNavigationBar';
import ItemCard from './components/ItemCard';
import CustomerForm from './components/CustomerForm';
import DetailedQuoteView from './components/DetailedQuoteView';
import SummaryBox from './components/SummaryBox';
import PricingTable from './components/PricingTable';
import Features from './components/Features';
import QrModal from './components/QrModal';
import SavedQuotesModal from './components/SavedQuotesModal';
import CustomersModal from './components/CustomersModal';
import PasswordModal from './components/PasswordModal';
import { NewQuoteConfirmModal } from './components/NewQuoteConfirmModal';
import AiMekawyChat from './components/AiMekawyChat';
import { MobileView } from './components/mobile/MobileView';
import { WpcCalculatorView } from './components/wpc/WpcCalculatorView';
import { WpcPreviewView } from './components/wpc/WpcPreviewView';
import { ErrorBoundary } from './components/ErrorBoundary';

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('en-US', { 
    maximumFractionDigits: 0 
  }).format(value) + ' ج.م';
};

const DRAFT_STORAGE_KEY = 'goldenhome_draft_state';
const WPC_PRICING_STORAGE_KEY = 'goldenhome_wpc_pricing';

const VALID_MAIN_TABS: readonly ActiveMainTab[] = ['input', 'wpc', 'quote', 'wpc_quote'];

function sanitizeMainTab(tab: unknown): ActiveMainTab {
  return typeof tab === 'string' && (VALID_MAIN_TABS as readonly string[]).includes(tab)
    ? (tab as ActiveMainTab)
    : 'input';
}

function readLocalDraft(): {
  customer?: CustomerInfo;
  wpcCustomer?: CustomerInfo;
  items?: QuoteItem[];
  wpcDoors?: WpcDoorItem[];
  upvcQuoteNumber?: string;
  wpcQuoteNumber?: string;
  upvcQuoteSeq?: number;
  wpcQuoteSeq?: number;
  activeSystem?: QuoteSystem;
  upvcStep?: SystemStep;
  wpcStep?: SystemStep;
  activeMainTab?: ActiveMainTab;
  updatedAt?: number;
} | null {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function resolveInitialNavState(
  draft: ReturnType<typeof readLocalDraft>
): SystemNavigationState {
  if (draft?.activeSystem || draft?.upvcStep || draft?.wpcStep) {
    return {
      activeSystem: sanitizeQuoteSystem(draft.activeSystem),
      upvcStep: sanitizeSystemStep(draft.upvcStep),
      wpcStep: sanitizeSystemStep(draft.wpcStep),
    };
  }
  if (draft?.activeMainTab) {
    return fromActiveMainTab(sanitizeMainTab(draft.activeMainTab));
  }
  return {
    activeSystem: 'upvc',
    upvcStep: 'calc',
    wpcStep: 'calc',
  };
}

export default function App() {
  const syncStatus = useOfflineSyncState();
  const isDbHydratedRef = useRef(false);
  const initialDraftRef = useRef(readLocalDraft());

  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isDevModalOpen, setIsDevModalOpen] = useState(false);
  const [isSavedQuotesModalOpen, setIsSavedQuotesModalOpen] = useState(false);
  const [isCustomersModalOpen, setIsCustomersModalOpen] = useState(false);
  const [passwordTarget, setPasswordTarget] = useState<'quotes' | 'customers' | null>(null);
  const [pendingNewQuoteSystem, setPendingNewQuoteSystem] = useState<QuoteSystem | null>(null);
  const [navState, setNavState] = useState<SystemNavigationState>(
    () => resolveInitialNavState(initialDraftRef.current)
  );
  const activeSystem = navState.activeSystem;
  const activeStep = getActiveStep(navState);
  const activeMainTab = toActiveMainTab(navState);

  const [upvcQuoteSeq, setUpvcQuoteSeq] = useState<number>(() =>
    sanitizeQuoteSequence(initialDraftRef.current?.upvcQuoteSeq, 1)
  );
  const [wpcQuoteSeq, setWpcQuoteSeq] = useState<number>(() =>
    sanitizeQuoteSequence(initialDraftRef.current?.wpcQuoteSeq, 1)
  );
  const [upvcQuoteNumber, setUpvcQuoteNumber] = useState<string>(
    () =>
      initialDraftRef.current?.upvcQuoteNumber ||
      formatSystemQuoteNumber('upvc', sanitizeQuoteSequence(initialDraftRef.current?.upvcQuoteSeq, 1))
  );
  const [wpcQuoteNumber, setWpcQuoteNumber] = useState<string>(
    () =>
      initialDraftRef.current?.wpcQuoteNumber ||
      formatSystemQuoteNumber('wpc', sanitizeQuoteSequence(initialDraftRef.current?.wpcQuoteSeq, 1))
  );

  const [savedCustomers, setSavedCustomers] = useState<SavedCustomer[]>(() => {
    try {
      const saved = localStorage.getItem('goldenhome_saved_customers');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const [savedQuotes, setSavedQuotes] = useState<SavedQuote[]>(() => {
    try {
      const saved = localStorage.getItem('goldenhome_saved_quotes');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const mergeQuotesWithPendingQueue = async (incomingQuotes: SavedQuote[]): Promise<SavedQuote[]> => {
    const queue = await getOfflineQueue();
    const pendingUpserts = queue.filter((op) => op.entity === 'quote' && op.action === 'upsert');
    const pendingDeletes = new Set(
      queue.filter((op) => op.entity === 'quote' && op.action === 'delete').map((op) => op.entityId)
    );

    const map = new Map<string, SavedQuote>();
    for (const q of incomingQuotes) {
      if (!pendingDeletes.has(q.id)) {
        map.set(q.id, q);
      }
    }
    for (const op of pendingUpserts) {
      map.set(op.entityId, op.payload as SavedQuote);
    }
    return Array.from(map.values()).sort((a, b) => Number(b.id || 0) - Number(a.id || 0));
  };

  const mergeCustomersWithPendingQueue = async (incomingCustomers: SavedCustomer[]): Promise<SavedCustomer[]> => {
    const queue = await getOfflineQueue();
    const pendingUpserts = queue.filter((op) => op.entity === 'customer' && op.action === 'upsert');
    const pendingDeletes = new Set(
      queue.filter((op) => op.entity === 'customer' && op.action === 'delete').map((op) => op.entityId)
    );

    const map = new Map<string, SavedCustomer>();
    for (const c of incomingCustomers) {
      if (!pendingDeletes.has(c.id)) {
        map.set(c.id, c);
      }
    }
    for (const op of pendingUpserts) {
      map.set(op.entityId, op.payload as SavedCustomer);
    }
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime()
    );
  };

  const fetchCustomersFromAllSources = async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    try {
      const cloudCust = await fetchCustomersFromCloud();
      if (cloudCust && cloudCust.length > 0) {
        const merged = await mergeCustomersWithPendingQueue(cloudCust);
        setSavedCustomers(merged);
        void replaceAllCustomersInDb(merged);
        try {
          localStorage.setItem('goldenhome_saved_customers', JSON.stringify(merged));
        } catch (e) {}
        return;
      }
    } catch (err) {
      console.warn("Cloud customers fetch fallback:", err);
    }

    fetch('/api/customers')
      .then(async (res) => {
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) return null;
        return res.json();
      })
      .then(async (data) => {
        if (Array.isArray(data) && data.length > 0) {
          const merged = await mergeCustomersWithPendingQueue(data);
          setSavedCustomers(merged);
          void replaceAllCustomersInDb(merged);
          try {
            localStorage.setItem('goldenhome_saved_customers', JSON.stringify(merged));
          } catch (e) {}
        }
      })
      .catch(err => {
        console.warn("Error loading customers from backend:", err);
      });
  };

  const syncCustomersFromQuotesList = (quotes: SavedQuote[], currentCustList?: SavedCustomer[]) => {
    if (!Array.isArray(quotes) || quotes.length === 0) return;
    const existingList = currentCustList || savedCustomers;
    const knownKeys = new Set(
      existingList.map(c => {
        const cleanDigits = normalizePhoneNumber(c.phone);
        return cleanDigits.length >= 7 ? `phone_${cleanDigits}` : `name_${c.name.trim().toLowerCase()}`;
      })
    );

    for (const q of quotes) {
      if (q.customer && q.customer.name && q.customer.name.trim()) {
        const custName = q.customer.name.trim();
        const custPhone = (q.customer.phone || '').trim();
        const custAddress = (q.customer.address || '').trim();
        const cleanDigits = normalizePhoneNumber(custPhone);
        const key = cleanDigits.length >= 7 ? `phone_${cleanDigits}` : `name_${custName.toLowerCase()}`;
        
        if (!knownKeys.has(key)) {
          knownKeys.add(key);
          const customerRecord = buildDeterministicCustomerRecord({
            name: custName,
            phone: custPhone,
            address: custAddress,
          });
          void upsertCustomerInDb(customerRecord);
          void queueCustomerUpsert(customerRecord);
        }
      }
    }
  };

  const fetchQuotesFromAllSources = async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    try {
      const cloudQuotes = await fetchQuotesFromCloud();
      if (cloudQuotes && cloudQuotes.length > 0) {
        const merged = await mergeQuotesWithPendingQueue(cloudQuotes);
        setSavedQuotes(merged);
        void replaceAllQuotesInDb(merged);
        syncCustomersFromQuotesList(merged);
        try {
          localStorage.setItem('goldenhome_saved_quotes', JSON.stringify(merged));
        } catch (e) {}
        return;
      }
    } catch (err) {
      console.warn("Cloud quotes fetch fallback:", err);
    }

    // Fallback to local server API if cloud is empty or during offline transitions
    fetch('/api/quotes')
      .then(async (res) => {
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) return null;
        return res.json();
      })
      .then(async (data) => {
        if (Array.isArray(data) && data.length > 0) {
          const merged = await mergeQuotesWithPendingQueue(data);
          setSavedQuotes(merged);
          void replaceAllQuotesInDb(merged);
          syncCustomersFromQuotesList(merged);
          try {
            localStorage.setItem('goldenhome_saved_quotes', JSON.stringify(merged));
          } catch (e) {}
        }
      })
      .catch(err => {
        console.warn("Error loading quotes from server:", err);
      });
  };

  useEffect(() => {
    let active = true;
    let unsubscribeQuotes: (() => void) | null = null;
    let unsubscribeCustomers: (() => void) | null = null;

    // 1. Fast local hydration from IndexedDB (works 100% offline)
    initializeAndMigrateStorage()
      .then(async (hydrated) => {
        if (!active) return;
        if (hydrated.quotes.length > 0) setSavedQuotes(hydrated.quotes);
        if (hydrated.customers.length > 0) setSavedCustomers(hydrated.customers);
        setProfiles(hydrated.profiles);
        setAddons(hydrated.addons);
        setTheme(hydrated.theme);

        try {
          const dbWpcPricing = await loadWpcPricingFromDb();
          if (active && dbWpcPricing) {
            setWpcPricing(normalizeWpcPricing(dbWpcPricing));
          }
        } catch {
          // Ignore DB WPC pricing fallback error
        }

        const localDraftUpdatedAt = initialDraftRef.current?.updatedAt || 0;
        if (hydrated.draft && (!initialDraftRef.current || (hydrated.draft.updatedAt || 0) >= localDraftUpdatedAt)) {
          if (hydrated.draft.customer) setCustomer(hydrated.draft.customer);
          if (hydrated.draft.wpcCustomer) setWpcCustomer(hydrated.draft.wpcCustomer);
          if (Array.isArray(hydrated.draft.items)) {
            setItems(hydrated.draft.items);
          }
          if (Array.isArray(hydrated.draft.wpcDoors)) {
            setWpcDoors(hydrated.draft.wpcDoors);
          }
          if (hydrated.draft.upvcQuoteSeq) {
            setUpvcQuoteSeq(sanitizeQuoteSequence(hydrated.draft.upvcQuoteSeq, 1));
          }
          if (hydrated.draft.wpcQuoteSeq) {
            setWpcQuoteSeq(sanitizeQuoteSequence(hydrated.draft.wpcQuoteSeq, 1));
          }
          if (hydrated.draft.upvcQuoteNumber) {
            setUpvcQuoteNumber(hydrated.draft.upvcQuoteNumber);
          }
          if (hydrated.draft.wpcQuoteNumber) {
            setWpcQuoteNumber(hydrated.draft.wpcQuoteNumber);
          }
          if (hydrated.draft.activeSystem || hydrated.draft.upvcStep || hydrated.draft.wpcStep) {
            setNavState({
              activeSystem: sanitizeQuoteSystem(hydrated.draft.activeSystem),
              upvcStep: sanitizeSystemStep(hydrated.draft.upvcStep),
              wpcStep: sanitizeSystemStep(hydrated.draft.wpcStep),
            });
          } else if (hydrated.draft.activeMainTab) {
            setNavState((prev) => fromActiveMainTab(sanitizeMainTab(hydrated.draft!.activeMainTab), prev));
          }
        }
        isDbHydratedRef.current = true;
      })
      .catch(() => {
        isDbHydratedRef.current = true;
      });

    // 2. Warm brand logo image inside IndexedDB asset cache
    void warmCoreBrandAssets(BRAND_LOGO_URL);

    // 3. Online cloud hydration & real-time Firestore listeners (only attach when online)
    const startCloudSyncListeners = () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      fetchQuotesFromAllSources();
      fetchCustomersFromAllSources();

      if (!unsubscribeQuotes) {
        unsubscribeQuotes = subscribeToQuotes((liveQuotes) => {
          if (liveQuotes && liveQuotes.length > 0) {
            void mergeQuotesWithPendingQueue(liveQuotes).then((merged) => {
              if (!active) return;
              setSavedQuotes(merged);
              void replaceAllQuotesInDb(merged);
              syncCustomersFromQuotesList(merged);
              try {
                localStorage.setItem('goldenhome_saved_quotes', JSON.stringify(merged));
              } catch (e) {}
            });
          }
        });
      }

      if (!unsubscribeCustomers) {
        unsubscribeCustomers = subscribeToCustomers((liveCustomers) => {
          if (liveCustomers && liveCustomers.length > 0) {
            void mergeCustomersWithPendingQueue(liveCustomers).then((merged) => {
              if (!active) return;
              setSavedCustomers(merged);
              void replaceAllCustomersInDb(merged);
              try {
                localStorage.setItem('goldenhome_saved_customers', JSON.stringify(merged));
              } catch (e) {}
            });
          }
        });
      }
    };

    startCloudSyncListeners();
    window.addEventListener('online', startCloudSyncListeners);

    return () => {
      active = false;
      window.removeEventListener('online', startCloudSyncListeners);
      if (typeof unsubscribeQuotes === 'function') unsubscribeQuotes();
      if (typeof unsubscribeCustomers === 'function') unsubscribeCustomers();
    };
  }, []);

  useEffect(() => {
    if (isSavedQuotesModalOpen) {
      fetchQuotesFromAllSources();
    }
  }, [isSavedQuotesModalOpen]);

  useEffect(() => {
    if (isCustomersModalOpen) {
      fetchCustomersFromAllSources();
    }
  }, [isCustomersModalOpen]);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('goldenhome_theme');
      return saved === 'dark' ? 'dark' : 'light';
    } catch (e) {
      return 'light';
    }
  });

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    void setSetting('theme', newTheme);
    try {
      localStorage.setItem('goldenhome_theme', newTheme);
    } catch (e) {}
  };

  const [profiles, setProfiles] = useState<Record<string, Profile>>(() => {
    try {
      const saved = localStorage.getItem('goldenhome_custom_profiles');
      return saved ? JSON.parse(saved) : PROFILES;
    } catch (e) {
      return PROFILES;
    }
  });

  const [addons, setAddons] = useState<Record<string, Addon>>(() => {
    try {
      const saved = localStorage.getItem('goldenhome_custom_addons');
      if (saved) {
        const parsed = JSON.parse(saved);
        return { ...ADDONS, ...parsed };
      }
      return ADDONS;
    } catch (e) {
      return ADDONS;
    }
  });

  const [wpcPricing, setWpcPricing] = useState<WpcPricingConfig>(() => {
    try {
      const saved = localStorage.getItem(WPC_PRICING_STORAGE_KEY);
      return saved ? normalizeWpcPricing(JSON.parse(saved)) : DEFAULT_WPC_PRICING;
    } catch {
      return DEFAULT_WPC_PRICING;
    }
  });

  const handleSavePrices = (
    updatedProfiles: Record<string, Profile>,
    updatedAddons: Record<string, Addon>,
    updatedWpcPricing: WpcPricingConfig
  ) => {
    const normalizedWpc = normalizeWpcPricing(updatedWpcPricing);
    setProfiles(updatedProfiles);
    setAddons(updatedAddons);
    setWpcPricing(normalizedWpc);
    void seedCatalogToDb(updatedProfiles, updatedAddons);
    void saveWpcPricingToDb(normalizedWpc);
    try {
      localStorage.setItem('goldenhome_custom_profiles', JSON.stringify(updatedProfiles));
      localStorage.setItem('goldenhome_custom_addons', JSON.stringify(updatedAddons));
      localStorage.setItem(WPC_PRICING_STORAGE_KEY, JSON.stringify(normalizedWpc));
    } catch {
      // Ignore storage errors
    }
  };

  const handleResetPrices = () => {
    setProfiles(PROFILES);
    setAddons(ADDONS);
    setWpcPricing(DEFAULT_WPC_PRICING);
    void seedCatalogToDb(PROFILES, ADDONS);
    void saveWpcPricingToDb(DEFAULT_WPC_PRICING);
    try {
      localStorage.removeItem('goldenhome_custom_profiles');
      localStorage.removeItem('goldenhome_custom_addons');
      localStorage.removeItem(WPC_PRICING_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const [customer, setCustomer] = useState<CustomerInfo>(() => (
    initialDraftRef.current?.customer || createDefaultCustomerInfo()
  ));

  const [wpcCustomer, setWpcCustomer] = useState<CustomerInfo>(() => (
    initialDraftRef.current?.wpcCustomer || createDefaultCustomerInfo()
  ));

  const [items, setItems] = useState<QuoteItem[]>(() => (
    Array.isArray(initialDraftRef.current?.items)
      ? initialDraftRef.current.items
      : [createInitialStarterUpvcItem()]
  ));

  const [wpcDoors, setWpcDoors] = useState<WpcDoorItem[]>(() => (
    Array.isArray(initialDraftRef.current?.wpcDoors)
      ? initialDraftRef.current.wpcDoors
      : [createDefaultWpcDoor(1, INITIAL_WPC_STARTER_DOOR_ID)]
  ));

  // Persist user's active quote draft & selections synchronously to localStorage + IndexedDB (works 100% offline & survives instant reload)
  useEffect(() => {
    const draftPayload = {
      customer,
      wpcCustomer,
      items,
      wpcDoors,
      upvcQuoteNumber,
      wpcQuoteNumber,
      upvcQuoteSeq,
      wpcQuoteSeq,
      activeSystem: navState.activeSystem,
      upvcStep: navState.upvcStep,
      wpcStep: navState.wpcStep,
      activeMainTab,
      updatedAt: Date.now(),
    };
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draftPayload));
    } catch {
      // Ignore quota errors on synchronous backup
    }
    if (!isDbHydratedRef.current) return;
    const timer = setTimeout(() => {
      void saveDraftQuoteState(draftPayload);
    }, 80);
    const flushNow = () => {
      void saveDraftQuoteState({ ...draftPayload, updatedAt: Date.now() });
    };
    window.addEventListener('pagehide', flushNow);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pagehide', flushNow);
    };
  }, [customer, wpcCustomer, items, wpcDoors, upvcQuoteNumber, wpcQuoteNumber, upvcQuoteSeq, wpcQuoteSeq, navState, activeMainTab]);

  const handleSelectSystem = (nextSystem: QuoteSystem) => {
    setNavState((prev) => switchQuoteSystem(prev, nextSystem));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectStep = (nextStep: SystemStep) => {
    setNavState((prev) => setActiveSystemStep(prev, nextStep));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const addNewItem = () => {
    setNavState((prev) => ({ ...prev, activeSystem: 'upvc', upvcStep: 'calc' }));
    setItems((prev) => {
      const nextId = Math.max(Date.now(), prev.reduce((m, i) => Math.max(m, i.id || 0), 0) + 1);
      return [
        ...prev,
        {
          id: nextId,
          title: `بند رقم ${prev.length + 1}`,
          itemType: 'window',
          width: 100,
          height: 100,
          profile: 'newline',
          opening: 'جرار',
          innerType: 'glass',
          glassType: 'أبيض شفاف',
          addons: [],
          quantity: 1,
          isCollapsed: false,
        },
      ];
    });
  };

  const handleDuplicateItem = (itemToDuplicate: QuoteItem) => {
    setNavState((prev) => ({ ...prev, activeSystem: 'upvc', upvcStep: 'calc' }));
    setItems((prev) => {
      const newId = Math.max(Date.now(), prev.reduce((m, i) => Math.max(m, i.id || 0), 0) + 1);
      const newItem: QuoteItem = {
        ...itemToDuplicate,
        id: newId,
        title: `${itemToDuplicate.title} (نسخة)`,
        isCollapsed: false,
      };
      return [...prev, newItem];
    });
  };

  const removeItem = (id: number) => {
    setItems(prev => {
      const remaining = prev.filter(item => item.id !== id);
      if (remaining.length === 0) {
        // If all items removed, reset with 1 default window item
        return [{
          id: Date.now(),
          title: 'شباك 1',
          itemType: 'window',
          width: 100,
          height: 100,
          profile: 'newline',
          opening: 'جرار',
          innerType: 'glass',
          glassType: 'أبيض شفاف',
          addons: [],
          quantity: 1,
          isCollapsed: false,
        }];
      }
      return remaining;
    });
  };

  const updateItem = (id: number, field: string, value: any) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? applyQuoteItemUpdate(item, field, value) : item))
    );
  };

  const toggleAddon = (itemId: number, addonId: string) => {
    const item = items.find(i => i.id === itemId);
    if (!item) return;
    
    let newAddons = [...item.addons];
    if (newAddons.includes(addonId)) {
      newAddons = newAddons.filter(a => a !== addonId);
    } else {
      newAddons.push(addonId);
    }
    updateItem(itemId, 'addons', newAddons);
  };

  // Independent WPC Door CRUD handlers (never mixed with UPVC items)
  const addNewWpcDoor = () => {
    setNavState((prev) => ({ ...prev, activeSystem: 'wpc', wpcStep: 'calc' }));
    setWpcDoors((prev) => {
      const nextId = Math.max(Date.now(), prev.reduce((m, d) => Math.max(m, d.id || 0), 0) + 1);
      return [...prev, createDefaultWpcDoor(prev.length + 1, nextId)];
    });
  };

  const removeWpcDoor = (id: number) => {
    setWpcDoors((prev) => {
      const remaining = prev.filter((d) => d.id !== id);
      return remaining.length === 0 ? [createDefaultWpcDoor(1)] : remaining;
    });
  };

  const updateWpcDoorField = (id: number, field: keyof WpcDoorItem, value: unknown) => {
    setWpcDoors((prev) =>
      prev.map((door) => {
        if (door.id !== id) return door;
        if (field === 'quantity') {
          const parsed = Number(value);
          return { ...door, quantity: Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : 1 };
        }
        return { ...door, [field]: value };
      })
    );
  };

  const handleSelectWpcSizePreset = (id: number, preset: WpcDoorSizePreset) => {
    setWpcDoors((prev) => prev.map((d) => (d.id === id ? setWpcDoorSizePreset(d, preset) : d)));
  };

  const handleSelectWpcPackage = (id: number, pkg: WpcPackageType) => {
    setWpcDoors((prev) => prev.map((d) => (d.id === id ? setWpcDoorPackage(d, pkg) : d)));
  };

  const handleToggleWpcAddon = (id: number, addonId: WpcAddonId) => {
    setWpcDoors((prev) => prev.map((d) => (d.id === id ? toggleWpcDoorAddon(d, addonId) : d)));
  };

  const calculations = useMemo<CalculationResult>(() => {
    return calculateQuoteTotals(items, profiles, addons);
  }, [items, profiles, addons]);

  const wpcSummary = useMemo(() => {
    return calculateWpcSummary(wpcDoors, wpcPricing);
  }, [wpcDoors, wpcPricing]);

  const handleCustomerChange = (field: keyof CustomerInfo, value: any) => {
    setCustomer(prev => ({ ...prev, [field]: value }));
  };

  const handleWpcCustomerChange = (field: keyof CustomerInfo, value: any) => {
    setWpcCustomer(prev => ({ ...prev, [field]: value }));
  };

  const handleSaveCurrentQuote = (
    name: string,
    options?: { systemOverride?: QuoteSystem; quoteNumberOverride?: string }
  ) => {
    const targetSystem = options?.systemOverride || activeSystem;
    const isWpcActive = targetSystem === 'wpc';
    const targetCustomer = isWpcActive ? wpcCustomer : customer;
    const targetQuoteNumber =
      options?.quoteNumberOverride || (isWpcActive ? wpcQuoteNumber : upvcQuoteNumber);
    const { finalPrice: upvcFinalPrice } = calculateFinalQuoteSummary(calculations.totalPrice, customer);

    const newQuote = buildScopedSavedQuote({
      id: generateNumericQuoteId(savedQuotes),
      name,
      quoteNumber: targetQuoteNumber,
      system: targetSystem,
      customer: targetCustomer,
      items,
      wpcDoors,
      date: new Date().toLocaleDateString('ar-EG'),
      totalPrice: isWpcActive ? wpcSummary.totalPrice : upvcFinalPrice,
    });
    const updated = [newQuote, ...savedQuotes];
    setSavedQuotes(updated);
    void upsertQuoteInDb(newQuote);
    try {
      localStorage.setItem('goldenhome_saved_quotes', JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }

    // Enqueue in IndexedDB Offline Sync Queue (syncs immediately if online, or queued safely until reconnect)
    void queueQuoteUpsert(newQuote);

    // Also automatically register or update customer in local + offline queue
    if (targetCustomer.name?.trim()) {
      void handleSaveCustomer({
        name: targetCustomer.name.trim(),
        phone: (targetCustomer.phone || '').trim(),
        address: (targetCustomer.address || '').trim(),
      });
    }
  };

  const executeOpenNewQuote = (targetSystem: QuoteSystem, shouldSaveCurrent: boolean) => {
    if (shouldSaveCurrent) {
      const targetCustomer = targetSystem === 'wpc' ? wpcCustomer : customer;
      const targetNumber = targetSystem === 'wpc' ? wpcQuoteNumber : upvcQuoteNumber;
      const autoName = buildAutoSaveQuoteName({
        system: targetSystem,
        quoteNumber: targetNumber,
        customerName: targetCustomer.name,
      });
      handleSaveCurrentQuote(autoName, {
        systemOverride: targetSystem,
        quoteNumberOverride: targetNumber,
      });
    }

    if (targetSystem === 'wpc') {
      const nextSeq = wpcQuoteSeq + 1;
      const nextNumber = formatSystemQuoteNumber('wpc', nextSeq);
      setWpcQuoteSeq(nextSeq);
      setWpcQuoteNumber(nextNumber);
      setWpcCustomer(createDefaultCustomerInfo());
      setWpcDoors([]);
      setNavState((prev) => ({ ...prev, activeSystem: 'wpc', wpcStep: 'calc' }));
    } else {
      const nextSeq = upvcQuoteSeq + 1;
      const nextNumber = formatSystemQuoteNumber('upvc', nextSeq);
      setUpvcQuoteSeq(nextSeq);
      setUpvcQuoteNumber(nextNumber);
      setCustomer(createDefaultCustomerInfo());
      setItems([]);
      setNavState((prev) => ({ ...prev, activeSystem: 'upvc', upvcStep: 'calc' }));
    }

    setPendingNewQuoteSystem(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRequestNewQuote = (targetSystem: QuoteSystem) => {
    const hasData =
      targetSystem === 'wpc'
        ? hasWpcQuoteData(wpcCustomer, wpcDoors)
        : hasUpvcQuoteData(customer, items);

    if (hasData) {
      setPendingNewQuoteSystem(targetSystem);
      return;
    }
    executeOpenNewQuote(targetSystem, false);
  };

  const handleSaveCustomer = async (data: { name: string; phone: string; address?: string; notes?: string }) => {
    const saved = buildDeterministicCustomerRecord(data);
    setSavedCustomers(prev => {
      const cleanTarget = normalizePhoneNumber(saved.phone);
      const filtered = prev.filter(c => {
        const cClean = normalizePhoneNumber(c.phone);
        const samePhone = cleanTarget.length >= 7 && cClean.length >= 7 && cleanTarget === cClean;
        const sameId = c.id === saved.id;
        return !samePhone && !sameId;
      });
      const updated = [saved, ...filtered];
      try {
        localStorage.setItem('goldenhome_saved_customers', JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });

    await upsertCustomerInDb(saved);
    await queueCustomerUpsert(saved);
  };

  const handleDeleteCustomer = async (id: string) => {
    setSavedCustomers(prev => {
      const updated = prev.filter(c => c.id !== id);
      try {
        localStorage.setItem('goldenhome_saved_customers', JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });

    await deleteCustomerInDb(id);
    await queueCustomerDelete(id);
  };

  const handleSelectCustomer = (selected: SavedCustomer) => {
    setCustomer(prev => ({
      ...prev,
      name: selected.name,
      phone: selected.phone,
      address: selected.address || prev.address,
    }));
  };

  const handleSelectWpcCustomer = (selected: SavedCustomer) => {
    setWpcCustomer(prev => ({
      ...prev,
      name: selected.name,
      phone: selected.phone,
      address: selected.address || prev.address,
    }));
  };

  const handleSelectCustomerFromModal = (selected: SavedCustomer) => {
    if (activeSystem === 'wpc') {
      handleSelectWpcCustomer(selected);
    } else {
      handleSelectCustomer(selected);
    }
  };

  const handleSaveCustomerFromForm = async () => {
    if (!customer.name?.trim() || !customer.phone?.trim()) return;
    await handleSaveCustomer({
      name: customer.name.trim(),
      phone: customer.phone.trim(),
      address: customer.address?.trim() || '',
    });
  };

  const handleSaveWpcCustomerFromForm = async () => {
    if (!wpcCustomer.name?.trim() || !wpcCustomer.phone?.trim()) return;
    await handleSaveCustomer({
      name: wpcCustomer.name.trim(),
      phone: wpcCustomer.phone.trim(),
      address: wpcCustomer.address?.trim() || '',
    });
  };

  const handleLoadQuote = (quote: SavedQuote) => {
    const quoteSystem = detectSavedQuoteSystem(quote);
    if (quoteSystem === 'wpc') {
      setWpcCustomer(quote.customer);
      setWpcDoors(Array.isArray(quote.wpcDoors) ? quote.wpcDoors : []);
      if (quote.quoteNumber) {
        setWpcQuoteNumber(quote.quoteNumber);
      }
      setNavState((prev) => ({ ...prev, activeSystem: 'wpc', wpcStep: 'calc' }));
      return;
    }

    setCustomer(quote.customer);
    setItems(Array.isArray(quote.items) ? quote.items : []);
    if (quote.quoteNumber) {
      setUpvcQuoteNumber(quote.quoteNumber);
    }
    setNavState((prev) => ({ ...prev, activeSystem: 'upvc', upvcStep: 'calc' }));
  };

  const handleDeleteQuote = (id: string) => {
    const updated = savedQuotes.filter(q => q.id !== id);
    setSavedQuotes(updated);
    void deleteQuoteInDb(id);
    try {
      localStorage.setItem('goldenhome_saved_quotes', JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }

    void queueQuoteDelete(id);
  };

  const handleSaveQuoteAuto = () => {
    const activeCust = activeSystem === 'wpc' ? wpcCustomer : customer;
    const prefix = activeSystem === 'wpc' ? 'عرض سعر أبواب WPC' : 'عرض سعر UPVC';
    const defaultName = activeCust.name?.trim() 
      ? `${prefix} - ${activeCust.name.trim()}`
      : `${prefix} تلقائي - ${new Date().toLocaleDateString('ar-EG')} ${new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}`;
    handleSaveCurrentQuote(defaultName);
  };

  const handlePrint = () => {
    setNavState((prev) => setActiveSystemStep(prev, 'preview'));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'dark-mode' : ''} bg-[#F8F9FA] text-[#171717] font-sans selection:bg-[#F1DDAA] selection:text-[#171717] transition-colors duration-300`} dir="rtl">
      {/* 1. Ground-up Mobile-Dedicated View (Mobile Only < md) */}
      <MobileView
        customer={customer}
        wpcCustomer={wpcCustomer}
        items={items}
        calculations={calculations}
        profiles={profiles}
        addons={addons}
        savedQuotes={savedQuotes}
        savedCustomers={savedCustomers}
        theme={theme}
        onToggleTheme={toggleTheme}
        handleCustomerChange={handleCustomerChange}
        handleWpcCustomerChange={handleWpcCustomerChange}
        updateItem={updateItem}
        removeItem={removeItem}
        addNewItem={addNewItem}
        toggleAddon={toggleAddon}
        handleSaveQuoteAuto={handleSaveQuoteAuto}
        onOpenDevSettings={() => setIsDevModalOpen(true)}
        onOpenSavedQuotes={() => setPasswordTarget('quotes')}
        onOpenCustomers={() => setPasswordTarget('customers')}
        onOpenQr={() => setIsQrModalOpen(true)}
        handlePrint={handlePrint}
        activeSystem={activeSystem}
        activeStep={activeStep}
        onSelectSystem={handleSelectSystem}
        onSelectStep={handleSelectStep}
        formatCurrency={formatCurrency}
        handleSelectCustomer={handleSelectCustomer}
        handleSelectWpcCustomer={handleSelectWpcCustomer}
        handleSaveCustomerFromForm={handleSaveCustomerFromForm}
        handleSaveWpcCustomerFromForm={handleSaveWpcCustomerFromForm}
        onDuplicateItem={handleDuplicateItem}
        syncStatus={syncStatus}
        onSyncNow={syncStatus.triggerManualSync}
        wpcDoors={wpcDoors}
        wpcSummary={wpcSummary}
        wpcPricing={wpcPricing}
        upvcQuoteNumber={upvcQuoteNumber}
        wpcQuoteNumber={wpcQuoteNumber}
        onOpenNewUpvcQuote={() => handleRequestNewQuote('upvc')}
        onOpenNewWpcQuote={() => handleRequestNewQuote('wpc')}
        onAddWpcDoor={addNewWpcDoor}
        onRemoveWpcDoor={removeWpcDoor}
        onUpdateWpcDoorField={updateWpcDoorField}
        onSelectWpcSizePreset={handleSelectWpcSizePreset}
        onSelectWpcPackage={handleSelectWpcPackage}
        onToggleWpcAddon={handleToggleWpcAddon}
      />

      {/* 2. Desktop-Dedicated View (Desktop & Tablet Layout >= md, also active for @media print across all viewports) */}
      <div className="hidden md:block print:block pb-24 md:pb-0">
        <Header 
          onOpenDevSettings={() => setIsDevModalOpen(true)} 
          theme={theme}
          onToggleTheme={toggleTheme}
          savedQuotesCount={savedQuotes.length}
          onOpenSavedQuotes={() => setPasswordTarget('quotes')}
          onSaveQuoteAuto={handleSaveQuoteAuto}
          customersCount={savedCustomers.length}
          onOpenCustomers={() => setPasswordTarget('customers')}
          syncStatus={syncStatus}
          onSyncNow={syncStatus.triggerManualSync}
        />

        <main className={activeStep === 'preview' ? 'w-full max-w-full mx-auto px-0 py-4' : 'max-w-5xl mx-auto px-4 py-10'}>
          {/* Top Workspace Navigation: 2 Main Systems Bar + 2 Steps Bar */}
          <div className={activeStep === 'preview' ? 'px-4 print:hidden' : 'print:hidden'}>
            <SystemNavigationBar
              activeSystem={activeSystem}
              activeStep={activeStep}
              onSelectSystem={handleSelectSystem}
              onSelectStep={handleSelectStep}
            />
          </div>

          {/* UPVC Step 1: حساب بنود UPVC */}
          <div className={activeSystem === 'upvc' && activeStep === 'calc' ? 'block' : 'hidden print:hidden'}>
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-3xl border-2 border-slate-200 border-r-8 border-r-[#D6AD55] p-6 sm:p-8 mb-10 print:hidden overflow-hidden relative shadow-sm space-y-4"
            >
              <div className="space-y-2">
                <h2 className="text-2xl font-display font-black text-[#171717] flex items-center gap-3">
                  <span className="glass-icon-light p-2 rounded-xl text-[#B88A35] inline-flex items-center justify-center shrink-0">
                    <Calculator size={24} />
                  </span>
                  بوابة GOLDEN HOME للتسعير التفاعلي
                </h2>
                <p className="text-slate-500 leading-relaxed text-sm sm:text-base max-w-3xl">
                  أدخل مقاسات الفتحات لديك (العرض والارتفاع بالسنتيمتر)، ثم اختر نوع القطاع والإضافات التي ترغب بها لكل بند. سيقوم النظام تلقائياً بحساب المساحات (المتر المربع) وعرض التكلفة الإجمالية بدقة وبشفافية تامة.
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-bold text-slate-500">
                <span className="tabular-nums">
                  رقم العرض:{' '}
                  <strong data-testid="desktop-upvc-quote-number" className="text-[#171717] font-mono font-black">
                    {upvcQuoteNumber}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  العميل:{' '}
                  <strong className="text-[#171717] font-black">
                    {customer.name?.trim() || 'عميل GOLDEN HOME'}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  عدد البنود: <strong className="text-[#171717] font-black">{calculations.itemsCalculated.length}</strong>
                </span>
              </div>
            </motion.div>

            <PricingTable profiles={profiles} addons={addons} />

            <div id="customer-form-section">
              <CustomerForm 
                customer={customer} 
                onChange={handleCustomerChange} 
                savedCustomers={savedCustomers}
                onOpenCustomersModal={() => setPasswordTarget('customers')}
                onSaveCustomerToDirectory={handleSaveCustomerFromForm}
                onSelectCustomer={handleSelectCustomer}
                onOpenNewQuote={() => handleRequestNewQuote('upvc')}
              />
            </div>

            <div id="upvc-items-section" className="space-y-8 print:hidden">
              {calculations.itemsCalculated.length === 0 ? (
                <div
                  data-testid="desktop-upvc-empty-items-state"
                  className="bg-white rounded-3xl border-2 border-dashed border-slate-300 p-8 text-center space-y-2"
                >
                  <Calculator size={34} className="mx-auto text-[#B88A35]" />
                  <h3 className="text-base font-black text-[#171717]">
                    لا توجد بنود مضافة في العرض الجديد حالياً
                  </h3>
                  <p className="text-xs font-bold text-slate-500">
                    أدخل بيانات العميل الجديد ثم اضغط على «إضافة بند جديد (شباك / باب)» بالأسفل لبدء التسعير.
                  </p>
                </div>
              ) : (
                <AnimatePresence mode="popLayout" initial={false}>
                  {calculations.itemsCalculated.map((item, index) => (
                    <ItemCard 
                      key={item.id}
                      item={item}
                      index={index}
                      updateItem={updateItem}
                      removeItem={removeItem}
                      toggleAddon={toggleAddon}
                      formatCurrency={formatCurrency}
                      profiles={profiles}
                      addons={addons}
                    />
                  ))}
                </AnimatePresence>
              )}
            </div>

            <div className="mt-10 flex justify-center print:hidden">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={addNewItem}
                className="hidden md:flex items-center gap-3 bg-[#171717] hover:bg-black text-[#D6AD55] border border-[#D6AD55]/60 px-10 py-5 rounded-2xl font-black text-xl shadow-lg transition-all w-full md:w-auto justify-center cursor-pointer"
              >
                <span className="glass-icon-dark p-1.5 rounded-xl text-[#F1DDAA] inline-flex items-center justify-center">
                  <Plus size={24} />
                </span>
                إضافة بند جديد (شباك / باب)
              </motion.button>
            </div>

            <SummaryBox 
              calculations={calculations}
              customer={customer}
              onChange={handleCustomerChange}
              formatCurrency={formatCurrency}
              handlePrint={handlePrint}
            />

            {/* Direct Step 1 -> Step 2 Navigation CTA for UPVC */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 bg-white border-2 border-slate-200 rounded-2xl p-4 sm:p-5 print:hidden shadow-xs">
              <div className="text-right">
                <h4 className="font-black text-sm text-[#171717]">الخطوة الثانية في نظام عروض أسعار UPVC</h4>
                <p className="text-xs font-bold text-slate-500 mt-0.5">
                  انتقل لمعاينة عرض سعر UPVC بالتفاصيل والإجماليات وتنزيل ملف PDF أو الطباعة.
                </p>
              </div>
              <button
                type="button"
                data-testid="desktop-go-to-upvc-preview-btn"
                onClick={() => handleSelectStep('preview')}
                className="px-5 py-2.5 rounded-xl bg-[#171717] hover:bg-black text-[#D6AD55] border border-[#D6AD55]/60 text-xs font-black flex items-center gap-2 shadow-sm transition cursor-pointer whitespace-nowrap"
              >
                <FileText size={15} />
                <span>التالي: معاينة عرض سعر (PDF)</span>
                <ArrowLeft size={15} />
              </button>
            </div>
          </div>

          {/* WPC Step 1: تصميم وتعديل أبواب WPC (Isolated Customer & Doors) */}
          <div className={activeSystem === 'wpc' && activeStep === 'calc' ? 'block print:hidden' : 'hidden print:hidden'}>
            <WpcCalculatorView
              customer={wpcCustomer}
              doors={wpcDoors}
              summary={wpcSummary}
              pricing={wpcPricing}
              quoteNumber={wpcQuoteNumber}
              formatCurrency={formatCurrency}
              onAddDoor={addNewWpcDoor}
              onRemoveDoor={removeWpcDoor}
              onUpdateDoorField={updateWpcDoorField}
              onSelectSizePreset={handleSelectWpcSizePreset}
              onSelectPackage={handleSelectWpcPackage}
              onToggleAddon={handleToggleWpcAddon}
              onGoToWpcPreview={() => handleSelectStep('preview')}
              onOpenNewQuote={() => handleRequestNewQuote('wpc')}
              customerFormSlot={
                <CustomerForm
                  customer={wpcCustomer}
                  onChange={handleWpcCustomerChange}
                  savedCustomers={savedCustomers}
                  onOpenCustomersModal={() => setPasswordTarget('customers')}
                  onSaveCustomerToDirectory={handleSaveWpcCustomerFromForm}
                  onSelectCustomer={handleSelectWpcCustomer}
                  onOpenNewQuote={() => handleRequestNewQuote('wpc')}
                />
              }
            />
          </div>

          {/* UPVC Step 2: معاينة عرض سعر (PDF) */}
          <div className={activeSystem === 'upvc' ? (activeStep === 'preview' ? 'block print:block' : 'hidden print:block') : 'hidden print:hidden'}>
            <ErrorBoundary context="DetailedQuoteView" fallbackTitle="تعذر عرض معاينة عرض السعر">
              <DetailedQuoteView 
                customer={customer}
                calculations={calculations}
                formatCurrency={formatCurrency}
                profiles={profiles}
                addons={addons}
                quoteNumber={upvcQuoteNumber}
                onBack={() => handleSelectStep('calc')}
              />
            </ErrorBoundary>
          </div>

          {/* WPC Step 2: معاينة عرض سعر WPC (PDF) */}
          <div className={activeSystem === 'wpc' ? (activeStep === 'preview' ? 'block print:block' : 'hidden print:block') : 'hidden print:hidden'}>
            <ErrorBoundary context="WpcPreviewView" fallbackTitle="تعذر عرض معاينة عرض سعر أبواب WPC">
              <WpcPreviewView
                customer={wpcCustomer}
                summary={wpcSummary}
                pricing={wpcPricing}
                quoteNumber={wpcQuoteNumber}
                formatCurrency={formatCurrency}
                onBackToWpc={() => handleSelectStep('calc')}
              />
            </ErrorBoundary>
          </div>

          {activeSystem === 'upvc' && activeStep === 'calc' && (
            <div className="print:hidden">
              <Features />
            </div>
          )}

          <footer className="max-w-5xl mx-auto px-4 mt-20 text-center text-slate-400 text-sm print:hidden border-t border-slate-200/65 pt-10 pb-8 flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex flex-col md:flex-row items-center gap-4">
              <p className="font-extrabold tracking-wide text-xs text-slate-400">© {new Date().getFullYear()} GOLDEN HOME • ALL RIGHTS RESERVED</p>
              <button
                type="button"
                onClick={() => setIsQrModalOpen(true)}
                className="px-3.5 py-1.5 bg-[#171717]/5 hover:bg-[#D6AD55] hover:text-[#171717] text-[#171717] border border-slate-200 hover:border-[#D6AD55] transition-all duration-200 rounded-xl text-xs font-black flex items-center gap-1.5 shadow-sm hover:shadow active:scale-95 cursor-pointer"
              >
                <span className="glass-icon-light p-1 rounded-md text-[#B88A35] inline-flex items-center justify-center">
                  <QrCode size={12} />
                </span>
                <span>رمز الاستجابة السريعة (QR)</span>
              </button>
            </div>
            <div className="flex gap-4 text-xs font-black uppercase text-[#171717]">
              <span>خامات معتمدة</span>
              <span className="text-[#D6AD55]">•</span>
              <span>تركيب احترافي</span>
              <span className="text-[#D6AD55]">•</span>
              <span>معاينة مجانية</span>
            </div>
          </footer>
        </main>
      </div>

      {/* Shared Dialog Modals across Mobile and Desktop */}
      <AnimatePresence>
        {isQrModalOpen && (
          <QrModal isOpen={isQrModalOpen} onClose={() => setIsQrModalOpen(false)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isDevModalOpen && (
          <DevSettingsModal
            isOpen={isDevModalOpen}
            onClose={() => setIsDevModalOpen(false)}
            profiles={profiles}
            addons={addons}
            wpcPricing={wpcPricing}
            onSavePrices={handleSavePrices}
            onResetPrices={handleResetPrices}
            isOnline={syncStatus.isOnline}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isSavedQuotesModalOpen && (
          <SavedQuotesModal
            isOpen={isSavedQuotesModalOpen}
            onClose={() => setIsSavedQuotesModalOpen(false)}
            savedQuotes={savedQuotes}
            onSaveCurrent={handleSaveCurrentQuote}
            onLoadQuote={handleLoadQuote}
            onDeleteQuote={handleDeleteQuote}
            currentCustomerName={activeSystem === 'wpc' ? wpcCustomer.name : customer.name}
            formatCurrency={formatCurrency}
            onRefresh={fetchQuotesFromAllSources}
            isOnline={syncStatus.isOnline}
            queuedEntityIds={syncStatus.queuedEntityIds}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isCustomersModalOpen && (
          <CustomersModal
            isOpen={isCustomersModalOpen}
            onClose={() => setIsCustomersModalOpen(false)}
            customers={savedCustomers}
            onSelectCustomer={handleSelectCustomerFromModal}
            onSaveCustomer={handleSaveCustomer}
            onDeleteCustomer={handleDeleteCustomer}
            onRefresh={fetchCustomersFromAllSources}
            isOnline={syncStatus.isOnline}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {passwordTarget && (
          <PasswordModal
            isOpen={Boolean(passwordTarget)}
            onClose={() => setPasswordTarget(null)}
            onSuccess={() => {
              const target = passwordTarget;
              setPasswordTarget(null);
              if (target === 'quotes') {
                fetchQuotesFromAllSources();
                setIsSavedQuotesModalOpen(true);
              } else if (target === 'customers') {
                fetchCustomersFromAllSources();
                setIsCustomersModalOpen(true);
              }
            }}
          />
        )}
      </AnimatePresence>

      <NewQuoteConfirmModal
        isOpen={Boolean(pendingNewQuoteSystem)}
        systemName={pendingNewQuoteSystem === 'wpc' ? 'أبواب WPC' : 'UPVC'}
        onCancel={() => setPendingNewQuoteSystem(null)}
        onConfirm={() => {
          if (pendingNewQuoteSystem) {
            executeOpenNewQuote(pendingNewQuoteSystem, true);
          }
        }}
      />

      {activeSystem === 'upvc' && activeStep === 'calc' && (
        <AiMekawyChat
          isOnline={syncStatus.isOnline}
          profiles={profiles}
          addons={addons}
        />
      )}

      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          body { background-color: white !important; }
          .print\\:hidden { display: none !important; }
          input[type="number"], input[type="text"], select {
            -webkit-appearance: none;
            -moz-appearance: none;
            appearance: none;
            background: transparent;
          }
        }
      `}} />
    </div>
  );
}
