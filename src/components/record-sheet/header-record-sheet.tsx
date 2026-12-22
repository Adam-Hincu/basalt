import { color, hostStyle } from "@/constants/tokens";
import { Host } from "@expo/ui/swift-ui";

import { RecordSheet } from "./record-sheet";

/**
 * The sheet for the record button in the navigation bar. The bar is UIKit's, so
 * there is nothing in SwiftUI for it to grow out of: it slides up instead.
 */
export function HeaderRecordSheet() {
  return (
    <Host seedColor={color.tint} style={hostStyle.presentation}>
      <RecordSheet source="header" />
    </Host>
  );
}
