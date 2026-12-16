import React from 'react';

import { ContentIndex } from '../../components/ContentIndex';
import { Page } from '../../components/Page';
import { writingEntries } from '../../data/site';

const Blog = () => (
  <Page>
    <ContentIndex
      collection="writing"
      title="Writing"
      eyebrow="From the notebook"
      description="Software, delivery, and the people doing the work."
      entries={writingEntries}
    />
  </Page>
);

export default Blog;
