import React from 'react';

import Link from 'next/link';

import { Page } from '../components/Page';

export default function Colophon() {
  return (
    <Page>
      <article className="exp-prose exp-colophon">
        <span className="exp-eyebrow">Colophon</span>
        <h1 className="w98-document-title">About this place.</h1>
        <p>
          This is Andy Cumine&apos;s personal website. Professional writing, projects and personal
          interests share a home here.
        </p>
        <h2>Seven ways to read</h2>
        <p>
          Open <strong>Themes</strong> to change the view without losing your place. Your browser
          remembers your choice. A themed link lasts for that visit unless you choose{' '}
          <strong>Use as my usual theme</strong>.
        </p>
        <dl className="theme-directory">
          <div>
            <dt>Side by side</dt>
            <dd>
              Start with <Link href="/blog">writing</Link> or <Link href="/projects">projects</Link>
              . Reading options let you adjust the type, colours, spacing and line length.
            </dd>
          </div>
          <div>
            <dt>Windows 98</dt>
            <dd>
              Browse files in Explorer. Open a document in WordPad and change the font or size above
              the page.
            </dd>
          </div>
          <div>
            <dt>Bauhaus</dt>
            <dd>Read a magazine edition. Use the chapter index to jump between sections.</dd>
          </div>
          <div>
            <dt>Cyberpunk</dt>
            <dd>Follow the two signs on the street to a story about work or a personal project.</dd>
          </div>
          <div>
            <dt>The Swap Sheet</dt>
            <dd>
              Collect wooden stamps on{' '}
              <Link href="/blog/designing-a-bug-process">the bug process</Link> and{' '}
              <Link href="/projects/pokelm">PokElm</Link>. Both marks stay in this tab. Download a
              PNG to keep one.
            </dd>
          </div>
          <div>
            <dt>Solarized</dt>
            <dd>
              Draw in my editor colours. Open Files to read something and return to My drawing to
              pick up the pen again.
            </dd>
          </div>
          <div>
            <dt>Synthwave</dt>
            <dd>
              Play the strings on the road. Sound starts off and your phrase stays in this tab.
            </dd>
          </div>
        </dl>
        <h2>Reading and motion</h2>
        <p>
          Choose <strong>Use simple view</strong> to return to Side by side.
        </p>
        <p>
          The site follows your system&apos;s reduced motion preference. You can also reduce motion
          in Reading options, in Display Properties on the desktop or with Reduce motion in Bauhaus.
          In Cyberpunk, The Swap Sheet, Solarized or Synthwave, open Themes and select Reduce
          motion.
        </p>
        <h2>Walkthrough progress</h2>
        <p>
          Your <Link href="/walkthroughs">walkthrough</Link> checkmarks stay in this browser when
          you switch themes. They don&apos;t sync between devices. If storage is unavailable, a
          message explains when progress will be lost.
        </p>
        <h2 id="credits">Credits</h2>
        <p>
          The text uses <a href="https://github.com/googlefonts/dm-fonts">DM Sans</a>. Bauhaus also
          uses Space Mono for labels. Cyberpunk uses Barlow Condensed and Space Mono. The desktop
          uses{' '}
          <a href="https://fontstruct.com/fontstructions/show/1384746/ms-sans-serif">
            MS Sans Serif by lou
          </a>
          , distributed by <a href="https://jdan.github.io/98.css/">98.css</a> under{' '}
          <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>.{' '}
        </p>
        <p>
          The desktop is a personal homage to Microsoft Windows 98. The original Windows icons
          belong to Microsoft. The images come from the{' '}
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
