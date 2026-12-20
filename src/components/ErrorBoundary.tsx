import React from 'react';
import { BRAND_LOGO_URL } from '../constants.ts';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let displayMessage = 'Terjadi kendala saat memuat tampilan.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed.error && parsed.error.toLowerCase().includes('permission')) {
        displayMessage = 'Akses ke data ditolak. Pastikan akun Anda memiliki izin yang sesuai.';
      }
    } catch {
      if (error.message && error.message.length < 180) {
        displayMessage = error.message;
      }
    }
    return { hasError: true, message: displayMessage };
  }

  componentDidCatch(error: Error): void {
    console.error('Application ErrorBoundary:', error);
  }

  handleReload = (): void => {
    this.setState({ hasError: false, message: '' });
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-bamboo-weave flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-[#FFFDF6] border border-[#DDD1BC] rounded-2xl p-8 text-center shadow-lg">
            <img
              src={BRAND_LOGO_URL}
              alt="Kedai Wulan Merindu"
              className="w-16 h-16 mx-auto rounded-full object-contain bg-[#FFFDF6] border border-[#C5A46D]/60"
            />
            <h1 className="mt-5 font-display text-2xl font-semibold text-[#292A24]">
              Kedai Wulan Merindu
            </h1>
            <p className="mt-2 text-sm text-[#5A5C50] leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-6 inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium text-[#FFFDF6] bg-[#234D35] rounded-lg hover:bg-[#183B2B] transition-colors whitespace-nowrap"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
