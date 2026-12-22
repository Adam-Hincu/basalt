import { startRecording } from "@/api/record";
import { color, glassSurface, sidebar } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Button, Image } from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  buttonStyle,
  contentShape,
  frame,
  shapes,
} from "@expo/ui/swift-ui/modifiers";
import { useId } from "react";

import {
  ZoomTransitionScope,
  zoomTransitionSource,
} from "../../../modules/zoom-transition";
import { RecordSheet } from "./record-sheet";

/**
 * Round record button, and the sheet it turns into. Both are in the same
 * SwiftUI tree, which the system's zoom transition between them needs.
 */
export function RecordButton() {
  const { t } = useTranslation();
  const zoomScope = useId();

  return (
    <ZoomTransitionScope id={zoomScope}>
      <RecordSheet
        source="sidebar"
        zoomScope={zoomScope}
        anchor={
          <Button
            onPress={() => startRecording("sidebar")}
            modifiers={[
              buttonStyle("plain"),
              accessibilityLabel(t("sidebar.record")),
              zoomTransitionSource(zoomScope),
            ]}
          >
            <Image
              systemName="mic.fill"
              size={sidebar.icon}
              color={color.background}
              modifiers={[
                frame({ width: sidebar.control, height: sidebar.control }),
                contentShape(shapes.circle()),
                glassSurface("circle", { tint: color.label }),
              ]}
            />
          </Button>
        }
      />
    </ZoomTransitionScope>
  );
}
