import React from 'react';

import { ContentIndex } from '../../components/ContentIndex';
import { Page } from '../../components/Page';
import { projectEntries } from '../../data/site';

const Projects = () => (
  <Page>
    <ContentIndex
      collection="projects"
      title="Projects"
      eyebrow="Learning by building"
      description="Things I have made, and a notebook of things I might build next."
      entries={projectEntries}
    />
  </Page>
);

export default Projects;
