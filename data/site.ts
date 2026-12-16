export interface SiteEntry {
  title: string;
  href: string;
  description: string;
  kind: 'writing' | 'project' | 'walkthrough' | 'about';
  writtenDate?: string;
}

export const writingEntries: SiteEntry[] = [
  {
    title: 'Designing a bug process that closes the loop',
    href: '/blog/designing-a-bug-process',
    description:
      'A bug process that connects reporting, prioritisation, and the people waiting for a fix.',
    kind: 'writing',
    writtenDate: '2026-04-01',
  },
  {
    title: 'Estimates and deadlines',
    href: '/blog/estimates-and-deadlines',
    description: 'Using estimates to plan and communicate software work.',
    kind: 'writing',
    writtenDate: '2025-12-30',
  },
  {
    title: "Little's Law",
    href: '/blog/littles-law',
    description: 'Estimating delivery with work in progress, throughput, and cycle time.',
    kind: 'writing',
    writtenDate: '2025-12-30',
  },
  {
    title: 'Technical project ownership',
    href: '/blog/technical-project-ownership',
    description: 'What taking responsibility for a technical project means in practice.',
    kind: 'writing',
    writtenDate: '2024-05-14',
  },
  {
    title: 'Learning Elm',
    href: '/blog/learning-elm',
    description: 'Learning a functional language by building a Pokédex.',
    kind: 'writing',
    writtenDate: '2019-05-30',
  },
];

export const projectEntries: SiteEntry[] = [
  {
    title: 'PokElm',
    href: '/projects/pokelm',
    description: 'A Pokédex written in Elm, built as an exercise in learning the language.',
    kind: 'project',
  },
  {
    title: 'Future projects',
    href: '/projects/future-projects',
    description: 'A notebook of things I might build next.',
    kind: 'project',
  },
];

export const walkthroughEntries: SiteEntry[] = [
  {
    title: 'Skyrim',
    href: '/walkthroughs/skyrim',
    description: 'A completionist route through quests, guilds, DLC, and collectibles.',
    kind: 'walkthrough',
  },
  {
    title: 'FM24 Chelsea 1998/99',
    href: '/walkthroughs/fm24-chelsea-1998',
    description: 'A season-by-season Football Manager guide, starting with Chelsea in 1998.',
    kind: 'walkthrough',
  },
];

const writingIndex: SiteEntry = {
  title: 'Writing',
  href: '/blog',
  description: 'Notes on software, delivery, and the people doing the work.',
  kind: 'writing',
};
const aboutEntry: SiteEntry = {
  title: 'About Andy',
  href: '/about',
  description: 'Software engineer and engineering manager at Second Nature.',
  kind: 'about',
};

export const workEntries: SiteEntry[] = [writingIndex, projectEntries[0]!, aboutEntry];
export const lifeEntries: SiteEntry[] = [...walkthroughEntries, projectEntries[0]!];

export const siteEntries: SiteEntry[] = [
  {
    title: 'Andy Cumine',
    href: '/',
    description:
      'Software, teams, and side quests. Professional writing and personal interests from Andy Cumine.',
    kind: 'about',
  },
  {
    title: 'Work & ideas',
    href: '/work',
    description: 'Writing about software, leading teams, and learning by building.',
    kind: 'writing',
  },
  {
    title: 'Life & side quests',
    href: '/life',
    description: 'Games, walkthroughs, and projects made for the fun of learning.',
    kind: 'walkthrough',
  },
  writingIndex,
  {
    title: 'Projects',
    href: '/projects',
    description: 'Things I have made and things I might build next.',
    kind: 'project',
  },
  {
    title: 'Walkthroughs',
    href: '/walkthroughs',
    description: 'Interactive game guides with progress saved in your browser.',
    kind: 'walkthrough',
  },
  aboutEntry,
  {
    title: 'About this site',
    href: '/colophon',
    description: 'How to switch themes, adjust reading options and save walkthrough progress.',
    kind: 'about',
  },
  ...writingEntries,
  ...projectEntries,
  ...walkthroughEntries,
];

export const getEntryForPath = (path: string): SiteEntry | undefined => {
  const cleanPath = path.split(/[?#]/)[0]?.replace(/\/$/, '') || '/';
  return siteEntries.find((entry) => entry.href === cleanPath);
};
