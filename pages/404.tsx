import React from 'react';

import Link from 'next/link';

import { Page } from '../components/Page';

export default function NotFound() {
  return (
    <Page>
      <section className="missing-page">
        <span className="exp-eyebrow">Error 404</span>
        <h1 className="w98-document-title">Page not found</h1>
        <p className="exp-index-description">
          The address may have changed, or this side quest does not exist yet.
        </p>
        <nav className="recovery-links" aria-label="Find a page">
          <Link href="/">← Back home</Link>
          <Link href="/blog">All writing →</Link>
          <Link href="/projects">Projects →</Link>
          <Link href="/walkthroughs">Walkthroughs →</Link>
        </nav>
      </section>
    </Page>
  );
}
