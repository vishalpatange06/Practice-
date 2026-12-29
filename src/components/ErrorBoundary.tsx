import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred while loading the bakery ledger.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('ErrorBoundary caught error:', error);
  }

  handleReload = (): void => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      let friendlyText = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string };
        if (parsed?.error) {
          friendlyText = 'Unable to load this bakery ledger record. Try reloading the app.';
        }
      } catch {
        // Non-JSON error message
      }

      return (
        <div className="min-h-screen bg-parchment-50 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-parchment-200 rounded-xl p-8 text-center">
            <div className="w-12 h-12 rounded-full bg-burgundy-50 text-burgundy-700 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="font-display text-2xl font-semibold text-espresso-950 mb-2">
              Ledger interrupted
            </h1>
            <p className="text-sm text-cocoa-600 mb-6 leading-relaxed">{friendlyText}</p>
            <button
              onClick={this.handleReload}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-burgundy-700 text-white text-sm font-medium hover:bg-burgundy-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Reload ledger
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
