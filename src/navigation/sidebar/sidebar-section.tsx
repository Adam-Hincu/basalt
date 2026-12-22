import { color, ellipsis, fg, fontStyle, sidebar } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Button, HStack, Image, Text, VStack } from "@expo/ui/swift-ui";
import {
  accessibilityAddTraits,
  buttonStyle,
  contentShape,
  frame,
  shapes,
} from "@expo/ui/swift-ui/modifiers";
import { useMemo, useState, type ComponentProps } from "react";

type SidebarItem = {
  id: string;
  title: string;
  date: string;
};

type SidebarSectionProps = {
  title: string;
  /** Shown in place of the rows when there are none. */
  empty: string;
  items: readonly SidebarItem[];
  /** Rows before "Show more". */
  initialCount: number;
  systemImage?: ComponentProps<typeof Image>["systemName"];
  onPressTitle: () => void;
  onPressItem: (id: string) => void;
};

const row = [
  frame({
    minWidth: 0,
    maxWidth: Infinity,
    minHeight: sidebar.row,
    alignment: "leading",
  }),
  contentShape(shapes.rectangle()),
] as const;

/** One category: a title that opens the full list, then its newest items. */
export function SidebarSection({
  title,
  empty,
  items,
  initialCount,
  systemImage,
  onPressTitle,
  onPressItem,
}: SidebarSectionProps) {
  const { t } = useTranslation();
  const [count, setCount] = useState(initialCount);
  const newest = useMemo(
    () => [...items].sort((a, b) => Date.parse(b.date) - Date.parse(a.date)),
    [items],
  );

  return (
    <VStack alignment="leading" spacing={0}>
      <Button
        onPress={onPressTitle}
        modifiers={[buttonStyle("plain"), accessibilityAddTraits(["isHeader"])]}
      >
        <Text
          modifiers={[
            fontStyle("subheadline", { weight: "semibold" }),
            fg.secondary,
            ...row,
          ]}
        >
          {title}
        </Text>
      </Button>
      {newest.length === 0 ? (
        <Text modifiers={[fontStyle("body"), fg.tertiary, ...row]}>
          {empty}
        </Text>
      ) : null}
      {newest.slice(0, count).map((item) => (
        <Button
          key={item.id}
          onPress={() => onPressItem(item.id)}
          modifiers={[buttonStyle("plain")]}
        >
          <HStack spacing={sidebar.iconGap} modifiers={[...row]}>
            {systemImage ? (
              <Image
                systemName={systemImage}
                size={sidebar.icon}
                color={color.label}
                modifiers={[frame({ width: sidebar.iconSlot })]}
              />
            ) : null}
            <Text modifiers={[fontStyle("body"), fg.primary, ...ellipsis]}>
              {item.title}
            </Text>
          </HStack>
        </Button>
      ))}
      {newest.length > count ? (
        <Button
          onPress={() => setCount((shown) => shown + sidebar.moreCount)}
          modifiers={[buttonStyle("plain")]}
        >
          <Text modifiers={[fontStyle("subheadline"), fg.secondary, ...row]}>
            {t("sidebar.showMore")}
          </Text>
        </Button>
      ) : null}
    </VStack>
  );
}
