import React from 'react';
import { AnimatePresence } from 'motion/react';
import { 
  QuoteItem, 
  CalculatedItem, 
  CalculationResult, 
  CustomerInfo, 
  Profile, 
  Addon, 
  SavedQuote, 
  SavedCustomer 
} from '../../types';

import { MobileHeader } from './MobileHeader';
import { MobileBottomBar } from './MobileBottomBar';
import { MobileItemCard } from './MobileItemCard';
import { MobileCustomerForm } from './MobileCustomerForm';
import { MobileSummaryBox } from './MobileSummaryBox';
import DetailedQuoteView from '../DetailedQuoteView';
import PricingTable from '../PricingTable';
import Features from '../Features';
import { SyncStatusSnapshot } from '../../pwa/syncEngine';

interface MobileViewProps {
  customer: CustomerInfo;
  items: QuoteItem[];
  calculations: CalculationResult;
  profiles: Record<string, Profile>;
  addons: Record<string, Addon>;
  savedQuotes: SavedQuote[];
  savedCustomers: SavedCustomer[];
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  handleCustomerChange: (field: keyof CustomerInfo, value: any) => void;
  updateItem: (id: number, field: string, value: any) => void;
  removeItem: (id: number) => void;
  addNewItem: () => void;
  toggleAddon: (itemId: number, addonId: string) => void;
  handleSaveQuoteAuto: () => void;
  handleSaveCurrentQuote: (name: string) => void;
  onOpenDevSettings: () => void;
  onOpenSavedQuotes: () => void;
  onOpenCustomers: () => void;
  onOpenQr: () => void;
  handlePrint: () => void;
  activeMainTab: 'input' | 'quote';
  setActiveMainTab: (tab: 'input' | 'quote') => void;
  formatCurrency: (value: number) => string;
  handleSelectCustomer: (c: SavedCustomer) => void;
  handleSaveCustomerFromForm: () => Promise<void>;
  onDuplicateItem?: (item: CalculatedItem) => void;
  syncStatus?: SyncStatusSnapshot;
  onSyncNow?: () => void;
}

export const MobileView: React.FC<MobileViewProps> = ({
  customer,
  items,
  calculations,
  profiles,
  addons,
  savedQuotes,
  savedCustomers,
  theme,
  onToggleTheme,
  handleCustomerChange,
  updateItem,
  removeItem,
  addNewItem,
  toggleAddon,
  handleSaveQuoteAuto,
  handleSaveCurrentQuote,
  onOpenDevSettings,
  onOpenSavedQuotes,
  onOpenCustomers,
  onOpenQr,
  handlePrint,
  activeMainTab,
  setActiveMainTab,
  formatCurrency,
  handleSelectCustomer,
  handleSaveCustomerFromForm,
  onDuplicateItem,
  syncStatus,
  onSyncNow,
}) => {
  if (activeMainTab === 'quote') {
    return (
      <div
        className="block md:hidden min-h-[100dvh] w-full max-w-full box-border bg-white text-[#1A1A1A] pb-20 font-sans print:hidden"
        dir="rtl"
      >
        <DetailedQuoteView
          customer={customer}
          calculations={calculations}
          formatCurrency={formatCurrency}
          profiles={profiles}
          addons={addons}
          onBack={() => {
            setActiveMainTab('input');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />

        <MobileBottomBar
          activeMainTab={activeMainTab}
          setActiveMainTab={(tab) => {
            setActiveMainTab(tab);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          savedQuotesCount={savedQuotes.length}
          customersCount={savedCustomers.length}
          onOpenSavedQuotes={onOpenSavedQuotes}
          onOpenCustomers={onOpenCustomers}
          onAddNewItem={addNewItem}
        />
      </div>
    );
  }

  return (
    <div className="block md:hidden min-h-screen w-full max-w-full box-border bg-[#F8F9FA] text-[#1A1A1A] pb-24 font-sans print:hidden select-none" dir="rtl">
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

      {/* Main Container */}
      <main className="px-3 py-4 space-y-4 w-full max-w-full box-border">
        <div className="space-y-4">
          {/* Guide Accordion Table */}
          <PricingTable profiles={profiles} addons={addons} />

          {/* Customer Details Form */}
          <MobileCustomerForm
            customer={customer}
            onChange={handleCustomerChange}
            savedCustomers={savedCustomers}
            onOpenCustomersModal={onOpenCustomers}
            onSaveCustomerToDirectory={handleSaveCustomerFromForm}
            onSelectCustomer={handleSelectCustomer}
          />

          {/* Items Header */}
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2">
              <span className="bg-[#171717] text-[#D6AD55] border border-[#D6AD55]/45 text-xs font-black px-2.5 py-1 rounded-xl shadow-sm">
                {calculations.itemsCalculated.length} بنود
              </span>
              <span className="font-black text-sm text-[#171717]">بنود الشباك والأبواب</span>
            </div>
          </div>

          {/* Items List */}
          <div className="space-y-3">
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
          </div>

          {/* Summary Box */}
          <MobileSummaryBox
            calculations={calculations}
            customer={customer}
            onChange={handleCustomerChange}
            formatCurrency={formatCurrency}
            handlePrint={handlePrint}
            onSaveQuoteAuto={handleSaveQuoteAuto}
          />

          {/* Features Info */}
          <div className="pt-2">
            <Features />
          </div>
        </div>
      </main>

      {/* Sticky Bottom Thumb Navigation Bar */}
      <MobileBottomBar
        activeMainTab={activeMainTab}
        setActiveMainTab={(tab) => {
          setActiveMainTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        savedQuotesCount={savedQuotes.length}
        customersCount={savedCustomers.length}
        onOpenSavedQuotes={onOpenSavedQuotes}
        onOpenCustomers={onOpenCustomers}
        onAddNewItem={addNewItem}
      />
    </div>
  );
};
