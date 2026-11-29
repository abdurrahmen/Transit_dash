'use client';

import * as React from 'react';
import { Direction } from 'radix-ui';

export type DirectionType = 'ltr' | 'rtl';

interface DirectionProviderProps {
  children: React.ReactNode;
  dir?: DirectionType;
}

const DirectionContext = React.createContext<DirectionType | undefined>(undefined);

export function DirectionProvider({ children, dir = 'ltr' }: DirectionProviderProps) {
  return (
    <Direction.DirectionProvider dir={dir}>
      <DirectionContext.Provider value={dir}>
        <div dir={dir} style={{ display: 'contents', direction: dir }}>
          {children}
        </div>
      </DirectionContext.Provider>
    </Direction.DirectionProvider>
  );
}

export function useDirection(): DirectionType {
  const context = React.useContext(DirectionContext);
  return context || 'ltr';
}
