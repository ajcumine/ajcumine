import React, { useEffect, useState } from 'react';

let highlighter: Promise<typeof import('./ElmCode')> | undefined;

export const ElmBlock = ({ source }: { source: string }) => {
  const [Highlighted, setHighlighted] = useState<React.ComponentType<{ source: string }> | null>(
    null,
  );
  useEffect(() => {
    let mounted = true;
    highlighter ??= import('./ElmCode');
    void highlighter
      .then((module) => {
        if (mounted) setHighlighted(() => module.default);
      })
      .catch(() => {
        // The complete source remains readable if the optional highlighter cannot load.
      });
    return () => {
      mounted = false;
    };
  }, []);
  return Highlighted ? (
    <Highlighted source={source} />
  ) : (
    <pre>
      <code className="language-elm">{source}</code>
    </pre>
  );
};
