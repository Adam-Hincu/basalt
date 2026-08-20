import type { SupportedLocale } from "./config";
import { en } from "./locales/en";
import { ja } from "./locales/ja";
import { de } from "./locales/de";
import { fr } from "./locales/fr";
import { ko } from "./locales/ko";
import { zhHans } from "./locales/zh-Hans";
import { zhHant } from "./locales/zh-Hant";
import { ptBR } from "./locales/pt-BR";
import { es } from "./locales/es";
import { it } from "./locales/it";
import { ru } from "./locales/ru";
import { nl } from "./locales/nl";
import { tr } from "./locales/tr";
import { hi } from "./locales/hi";
import { id } from "./locales/id";
import { vi } from "./locales/vi";
import { pl } from "./locales/pl";
import { th } from "./locales/th";
import { sv } from "./locales/sv";

export const resources = {
  en,
  ja,
  de,
  fr,
  ko,
  "zh-Hans": zhHans,
  "zh-Hant": zhHant,
  "pt-BR": ptBR,
  es,
  it,
  ru,
  nl,
  tr,
  hi,
  id,
  vi,
  pl,
  th,
  sv,
} satisfies Record<SupportedLocale, Record<string, object>>;
