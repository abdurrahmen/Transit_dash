'use client';

import * as React from 'react';

type Direction = 'ltr' | 'rtl';

interface DirectionProviderProps {
  children: React.ReactNode;
  dir?: Direction;
}

const DirectionContext = React.createContext<Direction | undefined>(undefined);

export function DirectionProvider({ children, dir = 'ltr' }: DirectionProviderProps) {
  return (
    <DirectionContext.Provider value={dir}>
      <div dir={dir} style={{ display: 'contents' }}>
        {children}
      </div>
    </DirectionContext.Provider>
  );
}

export function useDirection() {
  const context = React.useContext(DirectionContext);
  if (context === undefined) {
    throw new Error('useDirection must be used within a DirectionProvider');
  }
  return context;
}
