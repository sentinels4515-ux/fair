import React from 'react';

export class ErrorBoundary extends React.Component<{children: React.ReactNode}, {hasError: boolean, error: any}> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return <div className="text-red-500 bg-red-900/20 p-4 rounded-xl border border-red-500">
         <h1 className="font-bold text-xl mb-4">Something went wrong.</h1>
         <pre className="text-xs whitespace-pre-wrap">{this.state.error?.toString()}</pre>
         <pre className="text-xs whitespace-pre-wrap">{this.state.error?.stack}</pre>
        </div>;
    }
    return this.props.children;
  }
}
