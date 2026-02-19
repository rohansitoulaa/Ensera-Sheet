import React from "react";
import { createRoot, type Root } from "react-dom/client";
import { type PluginCtx } from "@ensera/plugin-frontend";
import "../index.css";
import App from "./App";

import "@univerjs/design/lib/index.css";
import "@univerjs/ui/lib/index.css";
import "@univerjs/sheets-ui/lib/index.css";
import "@univerjs/sheets-formula-ui/lib/index.css";
import "@univerjs/sheets-numfmt-ui/lib/index.css";
import "@univerjs/preset-sheets-core/lib/index.css";

let reactRoot: Root | null = null;
let cleanup: (() => void) | null = null;

function RootApp({ ctx }: { ctx: PluginCtx }) {
  return <App ctx={ctx} />;
}

function mount(container: HTMLElement, ctx: PluginCtx) {
  cleanup?.();
  cleanup = null;

  container.innerHTML = "";
  const host = document.createElement("div");
  container.appendChild(host);

  reactRoot = createRoot(host);
  reactRoot.render(<RootApp ctx={ctx} />);

  cleanup = () => {
    try {
      reactRoot?.unmount();
    } finally {
      reactRoot = null;
      container.innerHTML = "";
    }
  };

  return cleanup;
}

function unmount() {
  cleanup?.();
  cleanup = null;
}

export { mount, unmount };
