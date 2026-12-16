import fs from 'fs/promises';

import React from 'react';

import Link from 'next/link';

import { Markdown } from '../components/Markdown';
import { Page } from '../components/Page';

export async function getStaticProps() {
  const content = await fs.readFile('public/docs/about.md', { encoding: 'utf8' });

  return {
    props: { content },
  };
}

const About = ({ content }: { content: string }) => {
  return (
    <Page>
      <Markdown content={content} />
      <section className="exp-about-paths">
        <h2>Explore a little.</h2>
        <p>
          This site brings my professional writing and personal interests together. Pick a
          direction, or find me on GitHub.
        </p>
        <div>
          <Link href="/work">Work & ideas ↗</Link>
          <Link href="/life">Life & side quests ↗</Link>
          <a href="https://github.com/ajcumine">GitHub ↗</a>
        </div>
      </section>
    </Page>
  );
};

export default About;
