import React from 'react';

import Link from 'next/link';

import { Page } from '../components/Page';

export default function Colophon() {
  return (
    <Page>
      <article className="exp-prose exp-colophon">
        <span className="exp-eyebrow">Colophon</span>
        <h1>About this place.</h1>
        <p>
          This is Andy Cumine&apos;s personal website. Professional writing, projects and personal
          interests share a home here.
        </p>
        <h2>Seven ways to read</h2>
        <p>
          Side by side opens straight into my writing and projects. Windows 98 puts them on a
          desktop where you can open a document in WordPad. Bauhaus lays out my writing like a
          magazine, with a chapter index for each article. Cyberpunk puts the stories on a city
          street. The Swap Sheet has a wooden stamp on the bug-process article and PokElm. You can
          keep a PNG or collect both marks in this tab. Choose Themes to switch while reading.
          Solarized opens a workspace where you can draw and read. In Synthwave, play the road like
          a keyboard and replay your music. Sound starts off. Your phrase stays in this tab.
        </p>
        <p>
          Your browser remembers the theme you choose. A link to a particular theme opens it for
          that visit. Choose Use as my usual theme to keep it.
        </p>
        <h2>Reading and motion</h2>
        <p>
          In Side by side, open Reading options to change the text size, spacing, line length or
          colours. In WordPad, use the font and size controls above the document. Choose Use simple
          view to return to Side by side.
        </p>
        <p>
          The site follows your system&apos;s reduced motion preference. You can also reduce motion
          in Reading options, in Display Properties on the desktop or with Reduce motion in Bauhaus.
          In Cyberpunk, The Swap Sheet, Solarized or Synthwave, open Themes and select Reduce
          motion.
        </p>
        <h2>Walkthrough progress</h2>
        <p>
          Your checkmarks stay in this browser when you switch themes. They don&apos;t sync between
          devices. If storage is unavailable, a message explains when progress will be lost.
        </p>
        <h2>Credits</h2>
        <p>
          The text uses <a href="https://github.com/googlefonts/dm-fonts">DM Sans</a>. Bauhaus also
          uses Space Mono for labels. Cyberpunk uses Barlow Condensed and Space Mono. The desktop
          uses{' '}
          <a href="https://fontstruct.com/fontstructions/show/1384746/ms-sans-serif">
            MS Sans Serif by lou
          </a>
          , distributed by <a href="https://jdan.github.io/98.css/">98.css</a> under{' '}
          <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>. The desktop is
          a personal homage to Microsoft Windows 98. The original Windows icons belong to Microsoft.
          The images come from the{' '}
          <a href="https://github.com/trapd00r/win95-winxp_icons">Windows icon archive</a> and the
          WordPad screenshot at{' '}
          <a href="https://guidebookgallery.org/screenshots/win98">GUIdebook</a>.
        </p>
        <p>
          The Solarized palette is by{' '}
          <a href="https://ethanschoonover.com/solarized/">Ethan Schoonover</a>.
        </p>
        <p>
          <Link href="/">Return to the homepage →</Link>
        </p>
      </article>
    </Page>
  );
}
