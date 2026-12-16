import React from 'react';

// The persistent shell lives above the router so it can keep the same
// specimen through an article journey. Pages own only the document.
export function Page({ title, children }: React.PropsWithChildren<{ title?: string }>) {
  return (
    <>
      {title && <h1>{title}</h1>}
      {children}
    </>
  );
}
