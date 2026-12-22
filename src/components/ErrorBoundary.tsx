import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error?.message || 'Unexpected rendering error.' };
  }

  componentDidCatch(error: Error) {
    console.error('Cric-Arena ErrorBoundary caught:', error);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    let displayMsg = this.state.errorMessage;
    try {
      const parsed = JSON.parse(this.state.errorMessage);
      if (parsed?.error) displayMsg = `Database access error (${parsed.operationType || 'request'}): ${parsed.error}`;
    } catch {
      // plain error message
    }
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F9FC] p-6 text-slate-900 dark:bg-[#070E1A] dark:text-slate-100">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-lg dark:border-white/10 dark:bg-[#0F1A2E]">
          <AlertTriangle className="mx-auto h-10 w-10 text-rose-600 dark:text-rose-400" />
          <h2 className="mt-4 font-display text-xl font-bold">Something went wrong</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 break-words">{displayMsg}</p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, errorMessage: '' });
              window.location.reload();
            }}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <RotateCcw className="h-4 w-4" />
            Reload Cric-Arena
          </button>
        </div>
      </div>
    );
  }
}
