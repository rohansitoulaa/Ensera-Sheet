import { Univer } from "@univerjs/core";
import { UniverUIPlugin } from "@univerjs/ui";

export function mountUniverWorkbench(container: HTMLElement) {
  const univer = new Univer({
    // theme: ,
  });

  univer.registerPlugin(UniverUIPlugin, {
    container,
  });

  return univer;
}
