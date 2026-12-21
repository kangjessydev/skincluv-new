import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, Home, RefreshCw } from 'lucide-react'
import { Button } from './Button'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[Skincluv ErrorBoundary] Uncaught exception:', error, errorInfo)
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null })
    window.location.href = '/'
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-dvh w-full items-center justify-center bg-background p-5">
          <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-2xl border border-border bg-card p-6 text-center shadow-sm sm:p-8">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-danger-soft text-destructive">
              <AlertTriangle className="h-7 w-7" aria-hidden="true" />
            </div>

            <div className="space-y-1.5">
              <h2 className="font-display text-lg font-extrabold text-foreground">
                Terjadi Kesalahan Tampilan
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Maaf, aplikasi mengalami kendala saat memuat halaman ini. Silakan muat ulang
                halaman.
              </p>
            </div>

            {import.meta.env.DEV && this.state.error && (
              <pre className="w-full overflow-x-auto rounded-xl border border-border bg-muted/60 p-3 text-left font-mono text-xs text-destructive">
                {this.state.error.toString()}
              </pre>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <Button
                variant="outline"
                size="sm"
                iconLeft={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
                onClick={() => window.location.reload()}
              >
                Muat Ulang Halaman
              </Button>
              <Button
                variant="primary"
                size="sm"
                iconLeft={<Home className="h-3.5 w-3.5" aria-hidden="true" />}
                onClick={this.handleReset}
              >
                Kembali ke Beranda
              </Button>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
