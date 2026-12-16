import '../styles/globals.css';
import '../styles/experience.css';
import '../components/experience/windows.css';

import React from 'react';

import { AppProps } from 'next/app';

import { PairApp } from '../components/pair/PairApp';

export default function MyApp({ Component, pageProps }: AppProps) {
  return (
    <PairApp content={pageProps.content}>
      <Component {...pageProps} />
    </PairApp>
  );
}
