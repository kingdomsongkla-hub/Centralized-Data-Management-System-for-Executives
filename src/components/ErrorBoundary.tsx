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
      message: error?.message || 'เกิดข้อผิดพลาดที่ไม่คาดคิดในการเชื่อมต่อระบบ',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Portal ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed && typeof parsed.error === 'string') {
          friendly = `${parsed.operationType || 'operation'} · ${parsed.path || 'database'}: ${parsed.error}`;
        }
      } catch {
        // non-JSON message
      }

      return (
        <div className="min-h-screen mesh-bg text-on-surface flex items-center justify-center p-6">
          <div className="glass-panel-lg rounded-lg max-w-lg w-full p-8 flex flex-col items-center text-center gap-5">
            <div className="w-14 h-14 rounded-full bg-status-rejected-bg text-on-status-rejected flex items-center justify-center">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <div className="flex flex-col gap-2">
              <h1 className="text-xl font-semibold text-on-surface">
                ไม่สามารถโหลดข้อมูลได้ชั่วคราว
              </h1>
              <p className="text-sm text-on-surface-variant break-words">{friendly}</p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-sm font-medium transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              <span>โหลดหน้าใหม่</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
