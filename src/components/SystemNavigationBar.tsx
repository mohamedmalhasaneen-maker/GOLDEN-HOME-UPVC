import React from 'react';
import { Calculator, DoorClosed, FileText } from 'lucide-react';
import { QuoteSystem, SystemStep } from '../types';
import { SYSTEM_TABS, getStepsForSystem } from '../utils/systemNavigation';

interface SystemNavigationBarProps {
  activeSystem: QuoteSystem;
  activeStep: SystemStep;
  onSelectSystem: (system: QuoteSystem) => void;
  onSelectStep: (step: SystemStep) => void;
  compact?: boolean;
}

export const SystemNavigationBar: React.FC<SystemNavigationBarProps> = ({
  activeSystem,
  activeStep,
  onSelectSystem,
  onSelectStep,
  compact = false,
}) => {
  const steps = getStepsForSystem(activeSystem);

  return (
    <div
      data-testid={compact ? 'mobile-system-nav-wrapper' : 'desktop-system-nav-wrapper'}
      className={`w-full max-w-5xl mx-auto print:hidden ${compact ? 'mb-3' : 'mb-6'}`}
    >
      {/* 1. Main Systems Bar: UPVC vs WPC */}
      <nav
        aria-label="أنظمة عروض الأسعار الرئيسية"
        data-testid={compact ? 'mobile-systems-bar' : 'desktop-systems-bar'}
        className="grid grid-cols-2 bg-[#141414] p-1.5 rounded-2xl border border-[#D6AD55]/40 shadow-md gap-1.5"
      >
        {SYSTEM_TABS.map((sys) => {
          const isActive = activeSystem === sys.id;
          const Icon = sys.id === 'wpc' ? DoorClosed : Calculator;
          return (
            <button
              key={sys.id}
              type="button"
              data-testid={`${compact ? 'mobile' : 'desktop'}-system-tab-${sys.id}`}
              aria-pressed={isActive}
              onClick={() => onSelectSystem(sys.id)}
              className={`py-2.5 px-2.5 sm:px-4 rounded-xl font-black text-xs sm:text-sm transition-all duration-200 flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer select-none whitespace-nowrap ${
                isActive
                  ? 'bg-[#D6AD55] text-[#171717] shadow-md shadow-[#D6AD55]/20'
                  : 'bg-[#1f1f1f] text-slate-200 hover:bg-[#2a2a2a] hover:text-[#F1DDAA]'
              }`}
            >
              <Icon size={compact ? 15 : 17} className="shrink-0" />
              <span className="truncate">{compact ? sys.shortLabel : sys.label}</span>
            </button>
          );
        })}
      </nav>

      {/* 2. Sub-Steps Bar: Strictly 2 steps for the active system */}
      <nav
        aria-label={
          activeSystem === 'wpc'
            ? 'خطوات نظام عروض أسعار WPC'
            : 'خطوات نظام عروض أسعار UPVC'
        }
        data-testid={compact ? 'mobile-step-nav' : 'desktop-step-nav'}
        className="mt-2 grid grid-cols-2 bg-slate-200/80 p-1.5 rounded-2xl border border-slate-200 shadow-inner gap-1.5"
      >
        {steps.map((step) => {
          const isCurrent = activeStep === step.id;
          const StepIcon =
            step.id === 'preview'
              ? FileText
              : activeSystem === 'wpc'
              ? DoorClosed
              : Calculator;

          return (
            <button
              key={`${activeSystem}-${step.id}`}
              type="button"
              data-testid={`${compact ? 'mobile' : 'desktop'}-step-${step.id}`}
              aria-current={isCurrent ? 'step' : undefined}
              onClick={() => onSelectStep(step.id)}
              className={`py-2 px-2 sm:px-4 rounded-xl font-black text-[11px] sm:text-xs transition-colors duration-100 flex items-center justify-center gap-1.5 cursor-pointer select-none whitespace-nowrap ${
                isCurrent
                  ? 'bg-[#171717] text-[#D6AD55] border border-[#D6AD55]/60 shadow-sm shadow-black/15'
                  : 'bg-white/75 text-slate-700 border border-transparent hover:text-[#171717] hover:bg-white'
              }`}
            >
              <StepIcon size={compact ? 14 : 15} className="shrink-0" />
              <span className={compact ? 'leading-tight' : 'truncate'}>
                {compact ? step.shortTitle : step.title}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
