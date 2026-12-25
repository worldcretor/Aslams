import React from 'react';
import { RefreshCw, Radio } from 'lucide-react';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false
    };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Uncaught error in application:', error, errorInfo);
  }

  handleReload = () => {
    try {
      localStorage.removeItem('madh_radio_theme');
      localStorage.removeItem('madh_radio_visual_theme');
    } catch {}
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full flex items-center justify-center bg-[#152317] text-[#FCFAF2] p-4 font-['Noto_Sans_Malayalam',_sans-serif]">
          <div className="w-full max-w-md p-6 sm:p-8 rounded-3xl bg-[#1E2E20] border border-[#2D4A2D] shadow-2xl text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-[#D4AF37]/20 border border-[#D4AF37]/40 flex items-center justify-center mx-auto text-[#D4AF37]">
              <Radio className="w-8 h-8 animate-pulse" />
            </div>
            
            <h1 className="text-xl font-extrabold text-[#D4AF37]">
              മദ്ഹ് ലൈവ് റേഡിയോ
            </h1>
            
            <p className="text-sm text-[#A3B899] leading-relaxed">
              ആപ്പ് പ്രവർത്തിപ്പിക്കുന്നതിൽ ചെറിയൊരു തടസ്സം നേരിട്ടു. താഴെയുള്ള ബട്ടണിൽ ക്ലിക്ക് ചെയ്ത് റീലോഡ് ചെയ്യുക.
            </p>

            <button
              onClick={this.handleReload}
              className="w-full py-3.5 px-6 rounded-2xl bg-[#D4AF37] hover:bg-[#c49f28] text-[#152317] font-bold text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-all active:scale-95"
            >
              <RefreshCw className="w-4 h-4" />
              <span>ആപ്പ് റീലോഡ് ചെയ്യുക (Reload App)</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
