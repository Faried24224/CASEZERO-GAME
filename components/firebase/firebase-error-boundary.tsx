'use client'

import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = { children: ReactNode }
type State = { hasError: boolean; message: string | null }

export class FirebaseErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: null }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message ?? 'Unexpected application error.',
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Case Zero UI Boundary caught error:', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-6 text-center text-foreground">
          <div className="max-w-md rounded-sm border border-accent/60 bg-card p-6">
            <p className="font-display text-xs uppercase tracking-[0.25em] text-accent">Precinct Terminal Fault</p>
            <h1 className="mt-2 font-display text-xl font-bold uppercase">Session Interrupted</h1>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              {this.state.message?.startsWith('{')
                ? 'Cloud sync permissions or configuration blocked this operation. Your local precinct progress remains intact.'
                : this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-sm bg-primary px-4 py-2 font-display text-xs font-bold uppercase tracking-widest text-primary-foreground hover:opacity-90"
            >
              Reload Desk
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
