import React from 'react';
import {
  Calculator,
  DoorClosed,
  FileText,
  Plus,
} from 'lucide-react';
import { QuoteSystem, SystemStep } from '../../types';
import { getStepsForSystem } from '../../utils/systemNavigation';

interface MobileBottomBarProps {
  activeSystem: QuoteSystem;
  activeStep: SystemStep;
  onSelectStep: (step: SystemStep) => void;
  onAddNewItem: () => void;
  onAddWpcDoor?: () => void;
}

export const MobileBottomBar: React.FC<MobileBottomBarProps> = ({
  activeSystem,
  activeStep,
  onSelectStep,
  onAddNewItem,
  onAddWpcDoor,
}) => {
  const isWpc = activeSystem === 'wpc';
  const steps = getStepsForSystem(activeSystem);
  const calcStep = steps[0];
  const previewStep = steps[1];

  const handlePrimaryAdd = () => {
    if (isWpc && onAddWpcDoor) {
      onAddWpcDoor();
    } else {
      onAddNewItem();
    }
  };

  const CalcIcon = isWpc ? DoorClosed : Calculator;

  return (
    <nav
      aria-label="تنقل خطوات النظام النشط"
      data-testid="mobile-bottom-bar"
      className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 px-2 py-1 shadow-[0_-8px_25px_rgba(0,0,0,0.08)] print:hidden"
    >
      <div className="max-w-md mx-auto flex items-center justify-between gap-2 text-center">
        {/* Step 1: Calculator */}
        <button
          type="button"
          data-testid="mobile-bottom-step-calc"
          aria-current={activeStep === 'calc' ? 'step' : undefined}
          onClick={() => onSelectStep('calc')}
          className={`flex-1 min-w-0 flex flex-col items-center py-1.5 px-2 rounded-xl transition-all cursor-pointer ${
            activeStep === 'calc'
              ? 'text-[#171717] font-black bg-[#F1DDAA]/35 border border-[#D6AD55]/45'
              : 'text-slate-500 font-bold hover:text-slate-800'
          }`}
        >
          <CalcIcon size={17} className={activeStep === 'calc' ? 'text-[#B88A35]' : 'text-slate-400'} />
          <span className="text-[10.5px] mt-0.5 leading-tight whitespace-nowrap truncate">
            {calcStep.shortTitle}
          </span>
        </button>

        {/* Primary Action Button: Context-aware Add */}
        <div className="-mt-4 shrink-0 px-1">
          <button
            type="button"
            data-testid="mobile-primary-add"
            onClick={handlePrimaryAdd}
            className="w-11 h-11 bg-[#171717] hover:bg-black text-[#D6AD55] rounded-2xl flex items-center justify-center shadow-lg shadow-black/30 active:scale-90 transition-all cursor-pointer border-2 border-[#D6AD55]"
            title={isWpc ? 'إضافة باب WPC جديد' : 'إضافة بند UPVC جديد'}
            aria-label={isWpc ? 'إضافة باب WPC جديد' : 'إضافة بند UPVC جديد'}
          >
            <Plus size={22} strokeWidth={2.5} />
          </button>
        </div>

        {/* Step 2: PDF Preview */}
        <button
          type="button"
          data-testid="mobile-bottom-step-preview"
          aria-current={activeStep === 'preview' ? 'step' : undefined}
          onClick={() => onSelectStep('preview')}
          className={`flex-1 min-w-0 flex flex-col items-center py-1.5 px-2 rounded-xl transition-all cursor-pointer ${
            activeStep === 'preview'
              ? 'text-[#171717] font-black bg-[#F1DDAA]/35 border border-[#D6AD55]/45'
              : 'text-slate-500 font-bold hover:text-slate-800'
          }`}
        >
          <FileText size={17} className={activeStep === 'preview' ? 'text-[#B88A35]' : 'text-slate-400'} />
          <span className="text-[10.5px] mt-0.5 leading-tight whitespace-nowrap truncate">
            {previewStep.shortTitle}
          </span>
        </button>
      </div>
    </nav>
  );
};
