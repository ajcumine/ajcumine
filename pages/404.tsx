import React from 'react';

import Link from 'next/link';

import { Page } from '../components/Page';

export default function NotFound() {
  return (
    <Page title="This page has wandered off.">
      <p className="exp-index-description">
        The address may have changed, or this side quest does not exist yet.
      </p>
      <div className="exp-reading-end">
        <Link href="/">← Back home</Link>
        <Link href="/work">Work & ideas ↗</Link>
        <Link href="/life">Life & side quests ↗</Link>
      </div>
    </Page>
  );
}
