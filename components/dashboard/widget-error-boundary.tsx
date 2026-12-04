'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { ErrorState } from '@/components/ui/error-state';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface Props {
  children: React.ReactNode;
  isWide?: boolean;
  className?: string;
}

interface InnerProps extends Props {
  errorTitle: string;
  errorMessage: string;
  retryLabel: string;
}

interface State {
  hasError: boolean;
  error?: Error;
}

class WidgetErrorBoundaryInner extends React.Component<InnerProps, State> {
  constructor(props: InnerProps) {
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
            title={this.props.errorTitle}
            message={this.props.errorMessage}
            retryLabel={this.props.retryLabel}
            onRetry={this.handleRetry}
            className="w-full bg-transparent border-none p-0"
          />
        </Card>
      );
    }

    return this.props.children;
  }
}

export function WidgetErrorBoundary({ children, isWide, className }: Props) {
  const t = useTranslations('states');

  return (
    <WidgetErrorBoundaryInner
      isWide={isWide}
      className={className}
      errorTitle={t('widgetErrorTitle')}
      errorMessage={t('widgetErrorMessage')}
      retryLabel={t('retry')}
    >
      {children}
    </WidgetErrorBoundaryInner>
  );
}
