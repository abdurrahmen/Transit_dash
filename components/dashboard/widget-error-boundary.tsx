'use client';

import * as React from 'react';
import { ErrorState } from '@/components/ui/error-state';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface Props {
  children: React.ReactNode;
  isWide?: boolean;
  className?: string;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class WidgetErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Widget render failure caught:', error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: undefined });
  };

  render() {
    if (this.state.hasError) {
      return (
        <Card
          className={cn(
            'flex flex-col justify-center items-center border-border p-6 shadow-xs',
            this.props.isWide && 'md:col-span-2',
            this.props.className
          )}
        >
          <ErrorState
            title="Erreur du composant"
            message="Ce widget n'a pas pu se charger. Les autres sections restent disponibles."
            retryLabel="Réessayer"
            onRetry={this.handleRetry}
            className="w-full bg-transparent border-none p-0"
          />
        </Card>
      );
    }

    return this.props.children;
  }
}
