import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const UI_LOCALES_DIR = path.join(ROOT, "src", "i18n", "locales");
const NATIVE_LOCALES_DIR = path.join(ROOT, "locales");

const LOCALES = [
  {
    code: "en",
    exportName: "en",
    placeholder:
      "Edit src/app/index.tsx to edit this screen.",
  },
  {
    code: "ja",
    exportName: "ja",
    placeholder: "src/app/index.tsx を編集してこの画面を変更してください。",
  },
  {
    code: "de",
    exportName: "de",
    placeholder:
      "Bearbeiten Sie src/app/index.tsx, um diesen Bildschirm anzupassen.",
  },
  {
    code: "fr",
    exportName: "fr",
    placeholder: "Modifiez src/app/index.tsx pour modifier cet écran.",
  },
  {
    code: "ko",
    exportName: "ko",
    placeholder: "src/app/index.tsx를 편집하여 이 화면을 수정하세요.",
  },
  {
    code: "zh-Hans",
    exportName: "zhHans",
    placeholder: "编辑 src/app/index.tsx 以修改此屏幕。",
  },
  {
    code: "zh-Hant",
    exportName: "zhHant",
    placeholder: "編輯 src/app/index.tsx 以修改此畫面。",
  },
  {
    code: "pt-BR",
    exportName: "ptBR",
    placeholder: "Edite src/app/index.tsx para modificar esta tela.",
  },
  {
    code: "es",
    exportName: "es",
    placeholder: "Edita src/app/index.tsx para modificar esta pantalla.",
  },
  {
    code: "it",
    exportName: "it",
    placeholder: "Modifica src/app/index.tsx per modificare questa schermata.",
  },
  {
    code: "ru",
    exportName: "ru",
    placeholder: "Отредактируйте src/app/index.tsx, чтобы изменить этот экран.",
  },
  {
    code: "nl",
    exportName: "nl",
    placeholder: "Bewerk src/app/index.tsx om dit scherm te wijzigen.",
  },
  {
    code: "tr",
    exportName: "tr",
    placeholder:
      "Bu ekranı düzenlemek için src/app/index.tsx dosyasını düzenleyin.",
  },
  {
    code: "hi",
    exportName: "hi",
    placeholder:
      "इस स्क्रीन को संपादित करने के लिए src/app/index.tsx को संपादित करें।",
  },
  {
    code: "id",
    exportName: "id",
    placeholder: "Edit src/app/index.tsx untuk mengubah layar ini.",
  },
  {
    code: "vi",
    exportName: "vi",
    placeholder: "Chỉnh sửa src/app/index.tsx để thay đổi màn hình này.",
  },
  {
    code: "pl",
    exportName: "pl",
    placeholder: "Edytuj src/app/index.tsx, aby zmienić ten ekran.",
  },
  {
    code: "th",
    exportName: "th",
    placeholder: "แก้ไข src/app/index.tsx เพื่อแก้ไขหน้าจอนี้",
  },
  {
    code: "sv",
    exportName: "sv",
    placeholder: "Redigera src/app/index.tsx för att ändra den här skärmen.",
  },
];

function writeUiLocale({ code, exportName, placeholder }) {
  const localeDir = path.join(UI_LOCALES_DIR, code);

  fs.mkdirSync(localeDir, { recursive: true });

  fs.writeFileSync(
    path.join(localeDir, "common.json"),
    `${JSON.stringify({ home: { placeholder } }, null, 2)}\n`,
  );

  fs.writeFileSync(
    path.join(localeDir, "index.ts"),
    `import common from "./common.json";\n\nexport const ${exportName} = {\n  common,\n} as const;\n`,
  );
}

function writeNativeLocale(code) {
  fs.mkdirSync(NATIVE_LOCALES_DIR, { recursive: true });

  fs.writeFileSync(
    path.join(NATIVE_LOCALES_DIR, `${code}.json`),
    `${JSON.stringify({ ios: { CFBundleDisplayName: "Basalt" } }, null, 2)}\n`,
  );
}

if (fs.existsSync(UI_LOCALES_DIR)) {
  fs.rmSync(UI_LOCALES_DIR, { recursive: true, force: true });
}

if (fs.existsSync(NATIVE_LOCALES_DIR)) {
  fs.rmSync(NATIVE_LOCALES_DIR, { recursive: true, force: true });
}

for (const locale of LOCALES) {
  writeUiLocale(locale);
  writeNativeLocale(locale.code);
}

const localeExports = LOCALES.map(({ code, exportName }) => {
  return `export { ${exportName} } from "./${code}";`;
}).join("\n");

fs.writeFileSync(path.join(UI_LOCALES_DIR, "index.ts"), `${localeExports}\n`);

const resourceImports = LOCALES.map(({ code, exportName }) => {
  return `import { ${exportName} } from "./locales/${code}";`;
}).join("\n");

const resourceEntries = LOCALES.map(({ code, exportName }) => {
  if (code === exportName) {
    return `  ${code},`;
  }

  return `  "${code}": ${exportName},`;
}).join("\n");

const supportedLocales = LOCALES.map(({ code }) => `"${code}"`).join(",\n  ");

const configContents = `export const DEFAULT_LOCALE = "en" as const;

export const SUPPORTED_LOCALES = [
  ${supportedLocales},
] as const;

export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export const defaultNS = "common" as const;

export const NAMESPACES = [defaultNS] as const;

export type Namespace = (typeof NAMESPACES)[number];
`;

const resourcesContents = `import type { SupportedLocale } from "./config";
${resourceImports}

export const resources = {
${resourceEntries}
} satisfies Record<SupportedLocale, Record<string, object>>;
`;

const resolveLocaleContents = `import { getLocales } from "expo-localization";

import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  type SupportedLocale,
} from "./config";

const supportedLocales = new Set<string>(SUPPORTED_LOCALES);

export function isSupportedLocale(value: string): value is SupportedLocale {
  return supportedLocales.has(value);
}

function resolveChineseLocale(locale: {
  languageScriptCode?: string | null;
  regionCode?: string | null;
}): SupportedLocale | null {
  if (locale.languageScriptCode === "Hans") {
    return isSupportedLocale("zh-Hans") ? "zh-Hans" : null;
  }

  if (locale.languageScriptCode === "Hant") {
    return isSupportedLocale("zh-Hant") ? "zh-Hant" : null;
  }

  if (locale.regionCode === "CN") {
    return isSupportedLocale("zh-Hans") ? "zh-Hans" : null;
  }

  if (locale.regionCode && ["TW", "HK", "MO"].includes(locale.regionCode)) {
    return isSupportedLocale("zh-Hant") ? "zh-Hant" : null;
  }

  return isSupportedLocale("zh-Hans") ? "zh-Hans" : null;
}

function resolvePortugueseLocale(): SupportedLocale | null {
  return isSupportedLocale("pt-BR") ? "pt-BR" : null;
}

export function resolveLocale(): SupportedLocale {
  for (const locale of getLocales()) {
    const languageTag = locale.languageTag?.replaceAll("_", "-");

    if (languageTag && isSupportedLocale(languageTag)) {
      return languageTag;
    }

    if (locale.languageCode === "zh") {
      const chineseLocale = resolveChineseLocale(locale);

      if (chineseLocale) {
        return chineseLocale;
      }
    }

    if (locale.languageCode === "pt") {
      const portugueseLocale = resolvePortugueseLocale();

      if (portugueseLocale) {
        return portugueseLocale;
      }
    }

    const languageCode = locale.languageCode;

    if (languageCode && isSupportedLocale(languageCode)) {
      return languageCode;
    }
  }

  return DEFAULT_LOCALE;
}
`;

fs.writeFileSync(path.join(ROOT, "src", "i18n", "config.ts"), configContents);
fs.writeFileSync(
  path.join(ROOT, "src", "i18n", "resources.ts"),
  resourcesContents,
);
fs.writeFileSync(
  path.join(ROOT, "src", "i18n", "resolve-locale.ts"),
  resolveLocaleContents,
);

const appJsonPath = path.join(ROOT, "app.json");
const appJson = JSON.parse(fs.readFileSync(appJsonPath, "utf8"));

appJson.expo.locales = Object.fromEntries(
  LOCALES.map(({ code }) => [code, `./locales/${code}.json`]),
);

appJson.expo.plugins = appJson.expo.plugins.map((plugin) => {
  if (Array.isArray(plugin) && plugin[0] === "expo-localization") {
    return [
      "expo-localization",
      {
        supportedLocales: {
          ios: LOCALES.map(({ code }) => code),
        },
      },
    ];
  }

  return plugin;
});

fs.writeFileSync(appJsonPath, `${JSON.stringify(appJson, null, 2)}\n`);

console.log(`Generated ${LOCALES.length} locales.`);
