import React, { ReactNode, ErrorInfo } from 'react';
import { logError } from '../utils/errorLogger';
import { AlertTriangle, RefreshCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
  context?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = {
    hasError: false,
    error: null,
  };

  constructor(props: Props) {
    super(props);
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const context = this.props.context || 'ErrorBoundary';
    logError(error, `${context} - ComponentStack: ${errorInfo.componentStack}`);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      const title = this.props.fallbackTitle || 'حدث خطأ غير متوقع في هذا القسم';
      return (
        <div className="p-8 my-6 bg-[#F1DDAA]/20 dark:bg-[#171717] border-2 border-[#D6AD55]/60 dark:border-[#D6AD55]/40 rounded-3xl text-center shadow-lg max-w-xl mx-auto" dir="rtl">
          <div className="inline-flex items-center justify-center w-16 h-16 glass-icon-light dark:bg-white/10 text-[#B88A35] dark:text-[#D6AD55] rounded-2xl mb-4 shadow-inner">
            <AlertTriangle size={32} />
          </div>
          <h3 className="text-xl font-black text-[#171717] dark:text-white mb-2">{title}</h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 mb-6 leading-relaxed">
            {this.state.error?.message || 'عذراً، حدث خطأ تقني مؤقت أثناء تحميل أو عرض المحتوى.'}
          </p>
          <button
            onClick={this.handleReset}
            className="inline-flex items-center gap-2 bg-[#171717] hover:bg-black text-[#D6AD55] border border-[#D6AD55]/50 px-6 py-3 rounded-xl font-black text-sm shadow-md transition-all cursor-pointer"
          >
            <RefreshCcw size={16} />
            <span>إعادة تحميل الصفحة</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
