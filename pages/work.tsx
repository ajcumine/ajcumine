import React from 'react';

import { ContentIndex } from '../components/ContentIndex';
import { Page } from '../components/Page';
import { workEntries } from '../data/site';

const Work = () => (
  <Page>
    <ContentIndex
      collection="work"
      title="Work & ideas"
      eyebrow="Engineering / leadership / making"
      description="Notes from building software, leading teams, and learning new ways to do both."
      entries={workEntries}
    />
  </Page>
);

export default Work;
