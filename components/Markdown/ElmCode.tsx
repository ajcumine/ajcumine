import React from 'react';

import type { SyntaxHighlighterProps } from 'react-syntax-highlighter';
import elm from 'react-syntax-highlighter/dist/esm/languages/prism/elm';
import SyntaxHighlighter from 'react-syntax-highlighter/dist/esm/prism-light';
import a11yDark from 'react-syntax-highlighter/dist/esm/styles/prism/a11y-dark';
import oneLight from 'react-syntax-highlighter/dist/esm/styles/prism/one-light';
import vs from 'react-syntax-highlighter/dist/esm/styles/prism/vs';
import { useTheme } from 'styled-components';

SyntaxHighlighter.registerLanguage('elm', elm);

const ElmCode = ({ source }: { source: string }) => {
  const theme = useTheme();
  const style: SyntaxHighlighterProps['style'] =
    theme.meta.codeTheme === 'oneLight' ? oneLight : theme.meta.codeTheme === 'vs' ? vs : a11yDark;
  return (
    <SyntaxHighlighter
      language="elm"
      style={style}
      PreTag="pre"
      CodeTag="code"
      customStyle={{
        background: theme.background.code,
        margin: '2.2rem 0',
        fontFamily: "'Space Mono', monospace",
        fontSize: '1.35rem',
        lineHeight: '1.7',
        padding: '1.6rem',
      }}
    >
      {source}
    </SyntaxHighlighter>
  );
};

export default ElmCode;
