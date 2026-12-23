"use client";

import { createCache, extractStyle, StyleProvider } from "@ant-design/cssinjs";
import { useServerInsertedHTML } from "next/navigation";
import { useState } from "react";

/**
 * Writes the component styles into the exported HTML, so the page is not
 * unstyled until scripts load.
 */
export default function StyleRegistry({
  children,
}: {
  children: React.ReactNode;
}) {
  const [cache] = useState(createCache);

  useServerInsertedHTML(() => {
    const css = extractStyle(cache, { plain: true, once: true });
    return css ? (
      <style
        data-rc-order="prepend"
        data-rc-priority="-1000"
        dangerouslySetInnerHTML={{ __html: css }}
      />
    ) : null;
  });

  return <StyleProvider cache={cache}>{children}</StyleProvider>;
}
