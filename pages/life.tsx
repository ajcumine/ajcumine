import React from 'react';

import { ContentIndex } from '../components/ContentIndex';
import { Page } from '../components/Page';
import { lifeEntries } from '../data/site';

const Life = () => (
  <Page>
    <ContentIndex
      collection="life"
      title="Life & side quests"
      eyebrow="Outside the day job"
      description="Other worlds to explore. Detailed plans to get lost in. Small projects made to learn something new."
      entries={lifeEntries}
    />
  </Page>
);

export default Life;
