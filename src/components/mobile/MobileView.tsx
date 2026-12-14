import React from 'react';
import { AnimatePresence } from 'motion/react';
import { ArrowLeft, FileText, Plus } from 'lucide-react';
import {
  QuoteItem,
  CalculatedItem,
  CalculationResult,
  CustomerInfo,
  Profile,
  Addon,
  SavedQuote,
  SavedCustomer,
  WpcDoorItem,
  WpcCalculationSummary,
  WpcPricingConfig,
  WpcDoorSizePreset,
  WpcPackageType,
  WpcAddonId,
  QuoteSystem,
  SystemStep,
} from '../../types';

import { MobileHeader } from './MobileHeader';
import { MobileBottomBar } from './MobileBottomBar';
import { MobileItemCard } from './MobileItemCard';
import { MobileCustomerForm } from './MobileCustomerForm';
import { MobileSummaryBox } from './MobileSummaryBox';
import { SystemNavigationBar } from '../SystemNavigationBar';
import DetailedQuoteView from '../DetailedQuoteView';
import { WpcCalculatorView } from '../wpc/WpcCalculatorView';
import { WpcPreviewView } from '../wpc/WpcPreviewView';
import PricingTable from '../PricingTable';
import Features from '../Features';
import { SyncStatusSnapshot } from '../../pwa/syncEngine';

interface MobileViewProps {
  customer: CustomerInfo;
  wpcCustomer: CustomerInfo;
  items: QuoteItem[];
  calculations: CalculationResult;
  profiles: Record<string, Profile>;
  addons: Record<string, Addon>;
  savedQuotes: SavedQuote[];
  savedCustomers: SavedCustomer[];
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  handleCustomerChange: (field: keyof CustomerInfo, value: any) => void;
  handleWpcCustomerChange: (field: keyof CustomerInfo, value: any) => void;
  updateItem: (id: number, field: string, value: any) => void;
  removeItem: (id: number) => void;
  addNewItem: () => void;
  toggleAddon: (itemId: number, addonId: string) => void;
  handleSaveQuoteAuto: () => void;
  onOpenDevSettings: () => void;
  onOpenSavedQuotes: () => void;
  onOpenCustomers: () => void;
  onOpenQr: () => void;
  handlePrint: () => void;
  activeSystem: QuoteSystem;
  activeStep: SystemStep;
  onSelectSystem: (system: QuoteSystem) => void;
  onSelectStep: (step: SystemStep) => void;
  formatCurrency: (value: number) => string;
  handleSelectCustomer: (c: SavedCustomer) => void;
  handleSelectWpcCustomer: (c: SavedCustomer) => void;
  handleSaveCustomerFromForm: () => Promise<void>;
  handleSaveWpcCustomerFromForm: () => Promise<void>;
  onDuplicateItem?: (item: CalculatedItem) => void;
  syncStatus?: SyncStatusSnapshot;
  onSyncNow?: () => void;
  wpcDoors: WpcDoorItem[];
  wpcSummary: WpcCalculationSummary;
  wpcPricing: WpcPricingConfig;
  upvcQuoteNumber: string;
  wpcQuoteNumber: string;
  onOpenNewUpvcQuote: () => void;
  onOpenNewWpcQuote: () => void;
  onAddWpcDoor: () => void;
  onRemoveWpcDoor: (id: number) => void;
  onUpdateWpcDoorField: (id: number, field: keyof WpcDoorItem, value: unknown) => void;
  onSelectWpcSizePreset: (id: number, preset: WpcDoorSizePreset) => void;
  onSelectWpcPackage: (id: number, pkg: WpcPackageType) => void;
  onToggleWpcAddon: (id: number, addonId: WpcAddonId) => void;
}

export const MobileView: React.FC<MobileViewProps> = ({
  customer,
  wpcCustomer,
  calculations,
  profiles,
  addons,
  savedQuotes,
  savedCustomers,
  theme,
  onToggleTheme,
  handleCustomerChange,
  handleWpcCustomerChange,
  updateItem,
  removeItem,
  addNewItem,
  toggleAddon,
  handleSaveQuoteAuto,
  onOpenDevSettings,
  onOpenSavedQuotes,
  onOpenCustomers,
  onOpenQr,
  handlePrint,
  activeSystem,
  activeStep,
  onSelectSystem,
  onSelectStep,
  formatCurrency,
  handleSelectCustomer,
  handleSelectWpcCustomer,
  handleSaveCustomerFromForm,
  handleSaveWpcCustomerFromForm,
  onDuplicateItem,
  syncStatus,
  onSyncNow,
  wpcDoors,
  wpcSummary,
  wpcPricing,
  upvcQuoteNumber,
  wpcQuoteNumber,
  onOpenNewUpvcQuote,
  onOpenNewWpcQuote,
  onAddWpcDoor,
  onRemoveWpcDoor,
  onUpdateWpcDoorField,
  onSelectWpcSizePreset,
  onSelectWpcPackage,
  onToggleWpcAddon,
}) => {
  const selectStepAndScroll = (step: SystemStep) => {
    onSelectStep(step);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectSystemAndScroll = (system: QuoteSystem) => {
    onSelectSystem(system);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isPreview = activeStep === 'preview';

  return (
    <div
      className={`block md:hidden min-h-[100dvh] w-full max-w-full box-border ${
        isPreview ? 'bg-white text-[#1A1A1A] pb-20' : 'bg-[#F8F9FA] text-[#1A1A1A] pb-24 select-none'
      } font-sans print:hidden`}
      dir="rtl"
    >
      {/* Mobile Header Top App Bar */}
      <MobileHeader
        theme={theme}
        onToggleTheme={onToggleTheme}
        savedQuotesCount={savedQuotes.length}
        customersCount={savedCustomers.length}
        onOpenSavedQuotes={onOpenSavedQuotes}
        onOpenCustomers={onOpenCustomers}
        onOpenDevSettings={onOpenDevSettings}
        onOpenQr={onOpenQr}
        onSaveQuoteAuto={handleSaveQuoteAuto}
        syncStatus={syncStatus}
        onSyncNow={onSyncNow}
      />

      {/* Top Workspace Bar: 2 Main Systems + 2 Steps for Active System */}
      <div className="px-3 pt-3 bg-[#F8F9FA] border-b border-slate-200/70">
        <SystemNavigationBar
          activeSystem={activeSystem}
          activeStep={activeStep}
          onSelectSystem={selectSystemAndScroll}
          onSelectStep={selectStepAndScroll}
          compact
        />
      </div>

      {/* UPVC SYSTEM */}
      {activeSystem === 'upvc' && activeStep === 'calc' && (
        <main className="px-3 py-4 space-y-4 w-full max-w-full box-border">
          <div className="space-y-4">
            {/* Top Mobile Quote Number Bar for UPVC Calc Page */}
            <div className="bg-white rounded-2xl border-2 border-slate-200 border-r-4 border-r-[#D6AD55] px-3.5 py-2.5 shadow-xs flex items-center justify-between gap-2.5">
              <span className="text-[11px] font-bold text-slate-500">رقم العرض الحالي (UPVC)</span>
              <span
                data-testid="mobile-upvc-quote-number"
                className="font-mono font-black text-xs text-[#171717] tabular-nums"
              >
                {upvcQuoteNumber}
              </span>
            </div>

            <PricingTable profiles={profiles} addons={addons} />

            <MobileCustomerForm
              customer={customer}
              onChange={handleCustomerChange}
              savedCustomers={savedCustomers}
              onOpenCustomersModal={onOpenCustomers}
              onSaveCustomerToDirectory={handleSaveCustomerFromForm}
              onSelectCustomer={handleSelectCustomer}
              onOpenNewQuote={onOpenNewUpvcQuote}
            />

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2">
                <span className="bg-[#171717] text-[#D6AD55] border border-[#D6AD55]/45 text-xs font-black px-2.5 py-1 rounded-xl shadow-sm">
                  {calculations.itemsCalculated.length} بنود
                </span>
                <span className="font-black text-sm text-[#171717]">بنود الشباك والأبواب</span>
              </div>
            </div>

            <div className="space-y-3">
              {calculations.itemsCalculated.length === 0 ? (
                <div
                  data-testid="mobile-upvc-empty-items-state"
                  className="bg-white rounded-2xl border-2 border-dashed border-slate-300 p-6 text-center space-y-3"
                >
                  <p className="text-xs font-black text-[#171717]">
                    لا توجد بنود مضافة في العرض الجديد حالياً
                  </p>
                  <button
                    type="button"
                    onClick={addNewItem}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#171717] text-[#D6AD55] border border-[#D6AD55]/50 text-xs font-black cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>إضافة بند جديد (شباك / باب)</span>
                  </button>
                </div>
              ) : (
                <AnimatePresence mode="popLayout">
                  {calculations.itemsCalculated.map((item, index) => (
                    <MobileItemCard
                      key={item.id}
                      item={item}
                      index={index}
                      updateItem={updateItem}
                      removeItem={removeItem}
                      toggleAddon={toggleAddon}
                      formatCurrency={formatCurrency}
                      profiles={profiles}
                      addons={addons}
                      onDuplicateItem={onDuplicateItem}
                    />
                  ))}
                </AnimatePresence>
              )}
            </div>

            <MobileSummaryBox
              calculations={calculations}
              customer={customer}
              onChange={handleCustomerChange}
              formatCurrency={formatCurrency}
              handlePrint={handlePrint}
              onSaveQuoteAuto={handleSaveQuoteAuto}
            />

            {/* Next Step CTA: UPVC Step 2 (PDF Preview) */}
            <button
              type="button"
              data-testid="mobile-upvc-next-preview-btn"
              onClick={() => selectStepAndScroll('preview')}
              className="w-full py-3.5 px-4 rounded-2xl bg-[#171717] hover:bg-black text-[#D6AD55] border-2 border-[#D6AD55]/60 font-black text-sm flex items-center justify-between shadow-md transition active:scale-[0.99] cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <FileText size={18} />
                <span>التالي: معاينة عرض سعر (PDF)</span>
              </span>
              <ArrowLeft size={18} />
            </button>

            <div className="pt-2">
              <Features />
            </div>
          </div>
        </main>
      )}

      {activeSystem === 'upvc' && activeStep === 'preview' && (
        <DetailedQuoteView
          customer={customer}
          calculations={calculations}
          formatCurrency={formatCurrency}
          profiles={profiles}
          addons={addons}
          quoteNumber={upvcQuoteNumber}
          onBack={() => selectStepAndScroll('calc')}
        />
      )}

      {/* WPC SYSTEM */}
      {activeSystem === 'wpc' && activeStep === 'calc' && (
        <main className="px-3 py-4 w-full max-w-full box-border">
          <WpcCalculatorView
            customer={wpcCustomer}
            doors={wpcDoors}
            summary={wpcSummary}
            pricing={wpcPricing}
            quoteNumber={wpcQuoteNumber}
            formatCurrency={formatCurrency}
            onAddDoor={onAddWpcDoor}
            onRemoveDoor={onRemoveWpcDoor}
            onUpdateDoorField={onUpdateWpcDoorField}
            onSelectSizePreset={onSelectWpcSizePreset}
            onSelectPackage={onSelectWpcPackage}
            onToggleAddon={onToggleWpcAddon}
            onGoToWpcPreview={() => selectStepAndScroll('preview')}
            onOpenNewQuote={onOpenNewWpcQuote}
            customerFormSlot={
              <MobileCustomerForm
                customer={wpcCustomer}
                onChange={handleWpcCustomerChange}
                savedCustomers={savedCustomers}
                onOpenCustomersModal={onOpenCustomers}
                onSaveCustomerToDirectory={handleSaveWpcCustomerFromForm}
                onSelectCustomer={handleSelectWpcCustomer}
                onOpenNewQuote={onOpenNewWpcQuote}
              />
            }
          />
        </main>
      )}

      {activeSystem === 'wpc' && activeStep === 'preview' && (
        <WpcPreviewView
          customer={wpcCustomer}
          summary={wpcSummary}
          pricing={wpcPricing}
          quoteNumber={wpcQuoteNumber}
          formatCurrency={formatCurrency}
          onBackToWpc={() => selectStepAndScroll('calc')}
        />
      )}

      {/* Sticky Bottom Thumb Navigation Bar (Strictly scoped to active system's 2 steps) */}
      <MobileBottomBar
        activeSystem={activeSystem}
        activeStep={activeStep}
        onSelectStep={selectStepAndScroll}
        onAddNewItem={addNewItem}
        onAddWpcDoor={onAddWpcDoor}
      />
    </div>
  );
};
