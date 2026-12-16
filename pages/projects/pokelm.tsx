import fs from 'fs/promises';

import React from 'react';

import { Markdown } from '../../components/Markdown';
import { Page } from '../../components/Page';

export async function getStaticProps() {
  const content = await fs.readFile('public/docs/projects/pokelm.md', { encoding: 'utf8' });

  const notes = await fs.readFile('public/docs/blog/learning-elm.md', 'utf8');
  return {
    props: { content, notes },
  };
}
const PokElm = ({ content, notes }: { content: string; notes: string }) => (
  <Page>
    <Markdown content={content} notes={notes} />
  </Page>
);

export default PokElm;
