import React from "react";
import { type PluginCtx } from "@ensera/plugin-frontend";
import Sheet from "./components/Sheet";
function App({ ctx }: { ctx: PluginCtx }) {
  return (
    <div style={{ fontFamily: "ui-sans-serif" }}>
      <Sheet ctx={ctx} />
    </div>
  );
}

export default App;
