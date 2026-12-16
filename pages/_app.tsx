import '../styles/globals.css';
import '../styles/experience.css';
import '../components/experience/windows.css';

import React from 'react';

import { AppProps } from 'next/app';

import { PairApp } from '../components/pair/PairApp';
import { PairShell } from '../components/pair/PairShell';

export default function MyApp({ Component, pageProps }: AppProps) {
  return (
    <PairApp content={pageProps.content}>
      <PairShell>
        <Component {...pageProps} />
      </PairShell>
    </PairApp>
  );
}
