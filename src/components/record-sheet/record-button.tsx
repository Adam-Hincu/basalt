import { color, recordButton } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { useTabBarInset } from "@/navigation/sliding-tabs";
import { Button, Host, Image } from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  background,
  buttonStyle,
  contentShape,
  frame,
  shapes,
} from "@expo/ui/swift-ui/modifiers";
import { useState } from "react";
import { StyleSheet } from "react-native";

import { RecordSheet } from "./record-sheet";

/** Floating record button. Place it last in a list screen. */
export function RecordButton() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { height } = useTabBarInset();

  return (
    <>
      <Host style={[styles.host, { bottom: height + recordButton.inset }]}>
        <Button
          onPress={() => setOpen(true)}
          modifiers={[
            buttonStyle("plain"),
            accessibilityLabel(t("compose.title")),
          ]}
        >
          <Image
            systemName="mic"
            size={recordButton.icon}
            color={color.onTint}
            modifiers={[
              frame({ width: recordButton.size, height: recordButton.size }),
              background(color.tint, shapes.circle()),
              contentShape(shapes.circle()),
            ]}
          />
        </Button>
      </Host>
      <RecordSheet isPresented={open} onIsPresentedChange={setOpen} />
    </>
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
