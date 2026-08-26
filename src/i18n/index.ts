import { defaultLocale, useSetting } from "@/api/settings";
import en from "./locales/en/common.json";

export { defaultLocale };

type Messages = typeof en;

type NestedKeyOf<T, Prefix extends string = ""> = T extends object
  ? {
      [K in keyof T & string]: NestedKeyOf<
        T[K],
        Prefix extends "" ? K : `${Prefix}.${K}`
      >;
    }[keyof T & string]
  : Prefix;

export type TxKey = NestedKeyOf<Messages>;

type LocaleModule = Messages | { default: Messages };

const localeContext = require.context("./locales", true, /\/common\.json$/);

const catalogs: Record<string, Messages> = { [defaultLocale]: en };

for (const key of localeContext.keys()) {
  const match = /^\.\/([^/]+)\/common\.json$/.exec(key);
  if (!match) {
    continue;
  }

  const mod = localeContext(key) as LocaleModule;
  catalogs[match[1]] = "default" in mod ? mod.default : mod;
}

function lookup(messages: Messages, key: TxKey): string {
  const value = key.split(".").reduce<unknown>((node, part) => {
    if (node && typeof node === "object" && part in node) {
      return (node as Record<string, unknown>)[part];
    }
    return undefined;
  }, messages);

  return typeof value === "string" ? value : key;
}

function resolveLocale(tag: string | undefined): string {
  if (tag && catalogs[tag]) {
    return tag;
  }

  if (!tag) {
    return defaultLocale;
  }

  const language = tag.split("-")[0];
  const languageMatch = Object.keys(catalogs).find(
    (code) => code === language || code.startsWith(`${language}-`),
  );

  return languageMatch ?? defaultLocale;
}

export function useTranslation() {
  const appLanguage = useSetting("appLanguage");
  const locale = resolveLocale(appLanguage);
  const messages = catalogs[locale] ?? catalogs[defaultLocale];

  return {
    t: (key: TxKey) => lookup(messages, key),
    locale,
  };
}
