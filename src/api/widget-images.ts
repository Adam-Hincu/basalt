import { Asset } from "expo-asset";
import { File } from "expo-file-system";
import { widgetsDirectory } from "expo-widgets";

export type WidgetImages = {
  /** The app icon. */
  icon: string | null;
  /** The white logo, for the small Dynamic Island. */
  logo: string | null;
};

let images: WidgetImages | null = null;
let preparing: Promise<WidgetImages> | null = null;

/**
 * Copies the images of the Live Activities to where their process can read them.
 * Without one a Live Activity still shows, only without that image.
 */
export function prepareWidgetImages(): Promise<WidgetImages> {
  preparing ??= Promise.all([
    copyImage(
      "app-icon-light.png",
      require("@/assets/images/app-icon/app-icon-light-activity.png"),
    ),
    copyImage(
      "logo-light-activity.png",
      require("@/assets/images/app-icon/logo-light-activity.png"),
    ),
  ]).then(([icon, logo]) => {
    images = { icon, logo };
    return images;
  });
  return preparing;
}

/** Null until they are ready. */
export const widgetImages = () => images;

async function copyImage(name: string, moduleId: number): Promise<string | null> {
  if (!widgetsDirectory) {
    return null;
  }

  try {
    const dest = new File(widgetsDirectory, name);
    if (!dest.parentDirectory.exists) {
      dest.parentDirectory.create({ intermediates: true, idempotent: true });
    }
    const asset = Asset.fromModule(moduleId);
    await asset.downloadAsync();
    if (!asset.localUri) {
      return dest.exists ? dest.uri : null;
    }

    const source = new File(asset.localUri);
    if (!source.exists) {
      return dest.exists ? dest.uri : null;
    }

    if (dest.exists) {
      dest.delete();
    }
    source.copySync(dest);
    return dest.uri;
  } catch {
    return null;
  }
}
