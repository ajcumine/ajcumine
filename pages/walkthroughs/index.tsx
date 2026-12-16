import React from 'react';

import { ContentIndex } from '../../components/ContentIndex';
import { Page } from '../../components/Page';
import { walkthroughEntries } from '../../data/site';

const Walkthroughs = () => (
  <Page>
    <ContentIndex
      collection="walkthroughs"
      title="Walkthroughs"
      eyebrow="Games / routes / long saves"
      description="Detailed game plans with checklists that remember your progress in this browser."
      entries={walkthroughEntries}
    />
  </Page>
);

export default Walkthroughs;
