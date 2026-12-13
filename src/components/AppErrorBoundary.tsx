import React from 'react';

interface AppErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  AppErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Beklenmeyen bir uygulama hatası oluştu.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('AppErrorBoundary caught error:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      const isPermissionError =
        this.state.message.includes('permission') ||
        this.state.message.includes('Missing or insufficient');

      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#07111f] px-4">
          <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-6 shadow-lg text-center space-y-4">
            <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              AeroVise — Beklenmeyen Hata
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {isPermissionError
                ? 'Bulut veritabanı erişim yetkisi doğrulanamadı. Oturumunuzu yenileyip tekrar deneyebilirsiniz.'
                : 'Arayüzde geçici bir hata meydana geldi. Sayfayı yenileyerek kaldığınız yerden devam edebilirsiniz.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl bg-[#08829c] hover:bg-[#066b80] text-white text-xs font-semibold cursor-pointer"
            >
              Sayfayı Yenile / Reload
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
