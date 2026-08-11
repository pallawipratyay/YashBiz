import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="card mx-auto max-w-2xl p-8">
          <h2 className="mb-4 text-xl font-bold text-slate-800 dark:text-slate-100">
            Something went wrong
          </h2>
          <p className="mb-4 text-slate-600 dark:text-slate-400">
            An error occurred while rendering this page. Please try refreshing the page.
          </p>
          {this.state.error && (
            <details className="mt-4">
              <summary className="cursor-pointer text-sm font-semibold text-slate-500 dark:text-slate-400">
                Error details
              </summary>
              <pre className="mt-2 overflow-auto rounded-lg bg-slate-100 p-4 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {this.state.error.toString()}
              </pre>
            </details>
          )}
          <button
            onClick={() => window.location.reload()}
            className="mt-6 button"
          >
            Refresh Page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
