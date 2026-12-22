import { useEffect, useState } from "react";
import { useWindowDimensions } from "react-native";

import { getDisplayCornerRadius } from "../../../modules/native-window";

/**
 * Corner radius of iPhone displays by screen size, in points. Only for systems
 * that do not tell it themselves, before iOS 26. Any other size has square
 * corners.
 */
const RADIUS_BY_SIZE: Record<string, number> = {
  "360x780": 44,
  "375x812": 39,
  "390x844": 47.33,
  "393x852": 55,
  "402x874": 62,
  "414x896": 41.5,
  "420x912": 62,
  "428x926": 53.33,
  "430x932": 55,
  "440x956": 62,
};

/** The display does not change while the app runs. */
let known: number | null = null;

/** Radius of the physical display's corners. */
export function useDisplayCornerRadius() {
  const { width, height } = useWindowDimensions();
  const [radius, setRadius] = useState(known);

  useEffect(() => {
    if (known !== null) return;
    let mounted = true;
    void getDisplayCornerRadius()
      .then((next) => {
        if (next === null) return;
        known = next;
        if (mounted) setRadius(next);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  return radius ?? RADIUS_BY_SIZE[`${width}x${height}`] ?? 0;
}
