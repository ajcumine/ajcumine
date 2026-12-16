import React, { useCallback, useLayoutEffect, useState } from 'react';

import Head from 'next/head';
import { useRouter } from 'next/router';

import { getEntryForPath } from '../../data/site';
import { EditionHeader, EditionPages } from '../edition/Edition';
import { SignalHeader, SignalHome, SignalReader } from '../signal/Signal';
import { Plot } from '../solar/Plot';
import { Reader } from '../solar/Reader';
import { Workspace } from '../solar/Workspace';
import { SheetBar, SheetHome, SheetReader } from '../swap/Sheet';
import { FieldNotes, Station, Strings } from '../synth/Strings';

import { Chooser } from './Chooser';
import { Explorer, Taskbar } from './Desktop';
import { bauhaus, cyberpunk, simple, solar, swap, synth, windows } from './registry';
import { Covers, Footer, Mast, PrintIndex } from './Side';
import { rememberFocus, switchTo, useVisit } from './visit';

export function PairShell({ title, children }: React.PropsWithChildren<{ title?: string }>) {
  const router = useRouter();
  const path = router.asPath.split(/[?#]/)[0] || '/';
  useLayoutEffect(() => {
    const mast = document.querySelector<HTMLElement>('.masthead')!;
    const observer = new ResizeObserver(() =>
      document.documentElement.style.setProperty('--mast', mast.offsetHeight + 16 + 'px'),
    );
    observer.observe(mast);
    return () => observer.disconnect();
  }, []);
  const home = path === '/';
  const editorPath = router.pathname === '/404' ? '/404' : path;
  const entry = getEntryForPath(path),
    name = title || entry?.title || (router.pathname === '/404' ? 'Page not found' : 'Andy Cumine');
  const description =
    entry?.description ||
    'Software, teams, and side quests. Writing, projects, and personal interests from Andy Cumine.';
  const { world, message, settings, id } = useVisit();
  const [modal, setModal] = useState('');
  const [page, setPage] = useState(path);
  if (page !== path) {
    setPage(path);
    setModal('');
  }
  const close = useCallback(() => setModal(''), []);
  const show = (reading = false) => {
    rememberFocus();
    setModal(reading ? 'reading' : 'themes');
  };
  return (
    <>
      <Head>
        <title>
          {home ? 'Andy Cumine · Software, teams & side quests' : name + ' · Andy Cumine'}
        </title>
        <meta name="description" content={description} />
        <link rel="canonical" href={'https://ajcumine.com' + path} />
        <meta property="og:url" content={'https://ajcumine.com' + path} />
        <meta property="og:title" content={name + ' · Andy Cumine'} />
        <meta property="og:description" content={description} />
        <meta property="og:type" content={path.startsWith('/blog/') ? 'article' : 'website'} />
        <meta name="twitter:card" content="summary" />
        <meta
          name="theme-color"
          content={
            world === synth
              ? '#09091c'
              : world === solar
                ? '#002b36'
                : world === swap
                  ? '#fff2cd'
                  : world === cyberpunk
                    ? '#f5fb26'
                    : world === bauhaus
                      ? '#eee9dd'
                      : world === windows
                        ? '#008080'
                        : '#fffdf6'
          }
        />
        {router.pathname === '/404' && <meta name="robots" content="noindex" />}
      </Head>
      <div id="win98-root" className={home ? 'home' : 'reader'} data-monitor={settings.monitor}>
        <a
          className="skip"
          href="#main-content"
          onClick={(e) => {
            if (world === windows) {
              e.preventDefault();
              document
                .querySelector<HTMLElement>(home ? '.w98-file-row' : '.w98-document-scroll')
                ?.focus({ preventScroll: true });
            }
          }}
        >
          Skip to content
        </a>
        <button className="skip win" onClick={() => switchTo(simple)}>
          Use simple view
        </button>
        <button className="skip win" onClick={() => show()}>
          Themes
        </button>
        <Station home={home} show={show} />
        <Workspace key={editorPath} path={editorPath} show={show} />
        <SheetBar path={path} show={show} />
        <SignalHeader show={show} />
        <EditionHeader path={path} show={show} />
        <Mast home={home} show={show} />
        <main id="main-content" tabIndex={-1} className="w98-desktop">
          <Explorer home={home} show={show} />
          {home && <Covers show={show} />}
          {home && <SignalHome />}
          {home && <SheetHome />}
          {home && <Plot />}
          {home && <Strings />}
          <FieldNotes path={editorPath}>
            <Reader path={editorPath}>
              <SheetReader path={path} paused={!!modal}>
                <SignalReader path={path}>
                  <EditionPages path={path} show={show}>
                    {children}
                  </EditionPages>
                </SignalReader>
              </SheetReader>
            </Reader>
          </FieldNotes>
        </main>
        <Taskbar home={home} show={show} />
        <Footer />
        {home && <PrintIndex />}
        {modal && <Chooser key={id} piece={name} reading={modal === 'reading'} close={close} />}
        <div role="status" className="visually-hidden" aria-atomic="true">
          {!modal && message}
        </div>
      </div>
    </>
  );
}
