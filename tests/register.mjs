import { registerHooks } from "node:module";

/** Lets Node find files without their extension, and "@/", like Metro does. */
registerHooks({
  resolve(specifier, context, next) {
    const path = specifier.startsWith("@/")
      ? new URL(`../src/${specifier.slice(2)}`, import.meta.url).href
      : specifier;
    if (!/^(\.|file:)/.test(path) || /\.\w+$/.test(path)) return next(path, context);
    try {
      return next(`${path}.ts`, context);
    } catch {
      return next(`${path}/index.ts`, context);
    }
  },
});
