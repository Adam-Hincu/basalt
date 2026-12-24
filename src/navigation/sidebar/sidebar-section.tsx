import { color, fg, fontStyle, sidebar } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import type { LibraryItem } from "@/library";
import { Button, HStack, Image, Text, VStack } from "@expo/ui/swift-ui";
import {
  accessibilityAddTraits,
  accessibilityElement,
  buttonStyle,
  contentShape,
  frame,
  padding,
  shapes,
} from "@expo/ui/swift-ui/modifiers";
import { useState, type ComponentProps } from "react";

import { SidebarPlaceholder } from "./sidebar-placeholder";
import { SidebarRow } from "./sidebar-row";

type SidebarSectionProps = {
  title: string;
  systemImage: ComponentProps<typeof Image>["systemName"];
  items: readonly LibraryItem[];
  /** Shown in place of the rows when there are none. */
  empty?: string;
  /** Bars of these widths take the place of the rows while they load. */
  loading?: readonly number[];
  /** Rows before "Show more". All of them if left out. */
  initialCount?: number;
  activeId: string | null;
  onOpen: (id: string) => void;
};

const line = [
  padding({ horizontal: sidebar.rowInset }),
  frame({
    minWidth: 0,
    maxWidth: Infinity,
    minHeight: sidebar.row,
    alignment: "leading",
  }),
  contentShape(shapes.rectangle()),
] as const;

/** One category: its icon and title, then its items. */
export function SidebarSection({
  title,
  systemImage,
  items,
  empty,
  loading,
  initialCount = Infinity,
  activeId,
  onOpen,
}: SidebarSectionProps) {
  const { t } = useTranslation();
  const [count, setCount] = useState(initialCount);

  return (
    <VStack alignment="leading" spacing={0}>
      <HStack
        spacing={sidebar.sectionIconGap}
        modifiers={[
          ...line,
          accessibilityElement("combine"),
          accessibilityAddTraits(["isHeader"]),
        ]}
      >
        <Image
          systemName={systemImage}
          color={color.secondaryLabel}
          modifiers={[fontStyle("subheadline", { weight: "semibold" })]}
        />
        <Text
          modifiers={[
            fontStyle("subheadline", { weight: "semibold" }),
            fg.secondary,
          ]}
        >
          {title}
        </Text>
      </HStack>
      {loading ? <SidebarPlaceholder widths={loading} /> : null}
      {items.length === 0 && empty && !loading ? (
        <Text modifiers={[fontStyle("body"), fg.tertiary, ...line]}>
          {empty}
        </Text>
      ) : null}
      {items.slice(0, count).map((item) => (
        <SidebarRow
          key={item.id}
          item={item}
          active={item.id === activeId}
          onOpen={onOpen}
        />
      ))}
      {items.length > count ? (
        <Button
          onPress={() => setCount((shown) => shown + sidebar.moreCount)}
          modifiers={[buttonStyle("plain")]}
        >
          <Text modifiers={[fontStyle("subheadline"), fg.secondary, ...line]}>
            {t("sidebar.showMore")}
          </Text>
        </Button>
      ) : null}
    </VStack>
  );
}
