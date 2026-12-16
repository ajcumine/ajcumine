import React, { createContext, useLayoutEffect } from 'react';

import { useRouter } from 'next/router';
import { ThemeProvider } from 'styled-components';

import { windows98 } from '../../styles/themes/windows-98';

import { start } from './visit';

export const Source = createContext('');
export function PairApp({ children, content = '' }: React.PropsWithChildren<{ content?: string }>) {
  const router = useRouter();
  const events = router.events;
  useLayoutEffect(() => start(router), [events]); // eslint-disable-line react-hooks/exhaustive-deps -- one subscription for the lifetime of the Pages Router
  return (
    <ThemeProvider theme={windows98}>
      <Source.Provider value={content}>{children}</Source.Provider>
    </ThemeProvider>
  );
}
