import { color, hostStyle, maskFill, sidebar } from "@/constants/tokens";
import {
  ConcentricRectangle,
  Host,
  Mask,
  Rectangle,
  ZStack,
} from "@expo/ui/swift-ui";
import {
  foregroundStyle,
  luminanceToAlpha,
  padding,
} from "@expo/ui/swift-ui/modifiers";
import { StyleSheet } from "react-native";

const shown = foregroundStyle(maskFill.shown);
const hidden = foregroundStyle(maskFill.hidden);

/**
 * Both views below fill the display, so `ConcentricRectangle` takes its corners
 * from the physical screen: the system knows that radius, and there is no value
 * to keep per device. They have to be laid out over the whole display, and need
 * iOS 26.
 */

/** Covers what lies outside the display's round corners with the background. */
export function DisplayCorners() {
  return (
    <Host style={hostStyle.screen} ignoreSafeArea="all" pointerEvents="none">
      <Mask>
        <Rectangle modifiers={[foregroundStyle(sidebar.background)]} />
        <Mask.Content>
          <ZStack modifiers={[luminanceToAlpha()]}>
            <Rectangle modifiers={[shown]} />
            <ConcentricRectangle modifiers={[hidden]} />
          </ZStack>
        </Mask.Content>
      </Mask>
    </Host>
  );
}

/** Hairline along the edge of the display, around the same corners. */
export function DisplayEdge() {
  return (
    <Host style={hostStyle.screen} ignoreSafeArea="all" pointerEvents="none">
      <Mask>
        <Rectangle modifiers={[foregroundStyle(color.separator)]} />
        <Mask.Content>
          <ZStack modifiers={[luminanceToAlpha()]}>
            <Rectangle modifiers={[hidden]} />
            <ConcentricRectangle modifiers={[shown]} />
            <ConcentricRectangle
              modifiers={[hidden, padding({ all: StyleSheet.hairlineWidth })]}
            />
          </ZStack>
        </Mask.Content>
      </Mask>
    </Host>
  );
}
