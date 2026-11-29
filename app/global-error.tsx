'use client';

import React, { useEffect } from 'react';
import './globals.css';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="fr" dir="ltr">
      <body className="flex min-h-screen flex-col items-center justify-center p-6 text-center bg-background text-foreground font-sans">
        <div className="max-w-md space-y-4 rounded-lg border border-destructive/20 bg-card p-8 shadow-sm">
          <h2 className="text-xl font-bold tracking-tight text-destructive">
            Une erreur critique est survenue
          </h2>
          <p className="text-sm text-muted-foreground">
            {error.message || 'Une défaillance inattendue a empêché le chargement de l’application.'}
          </p>
          <div className="pt-2">
            <button
              onClick={() => reset()}
              className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 focus-visible:outline-none"
            >
              Réessayer
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
