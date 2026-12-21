import { color, glassCircle, recordButton } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { useTabBarInset } from "@/navigation/sliding-tabs";
import { Button, Host, Image } from "@expo/ui/swift-ui";
import { accessibilityLabel, buttonStyle } from "@expo/ui/swift-ui/modifiers";
import { useId, useState } from "react";
import { StyleSheet } from "react-native";

import {
  ZoomTransitionScope,
  zoomTransitionSource,
} from "../../../modules/swiftui-extras";
import { RecordSheet } from "./record-sheet";

/**
 * Floating record button. Place it last in a list screen. The sheet lives in
 * the same SwiftUI tree, so it can grow out of the button.
 */
export function RecordButton() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const zoomScope = useId();
  const { height } = useTabBarInset();

  return (
    <Host
      seedColor={color.tint}
      style={[styles.host, { bottom: height + recordButton.inset }]}
    >
      <ZoomTransitionScope id={zoomScope}>
        <RecordSheet
          isPresented={open}
          onIsPresentedChange={setOpen}
          zoomScope={zoomScope}
          anchor={
            <Button
              onPress={() => setOpen(true)}
              modifiers={[
                buttonStyle("plain"),
                accessibilityLabel(t("compose.title")),
                zoomTransitionSource(zoomScope),
              ]}
            >
              <Image
                systemName="mic"
                size={recordButton.icon}
                color={color.onTint}
                modifiers={glassCircle(recordButton.size, { tinted: true })}
              />
            </Button>
          }
        />
      </ZoomTransitionScope>
    </Host>
  );
}

const styles = StyleSheet.create({
  host: {
    position: "absolute",
    right: recordButton.inset,
    width: recordButton.size,
    height: recordButton.size,
  },
});
