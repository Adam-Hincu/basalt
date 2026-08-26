import { capsule, color, fontStyle, hostStyle, pad, space } from "@/constants/tokens";
import { Button, ContentUnavailableView, Host, HStack, Image, Text, VStack } from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  buttonStyle,
  containerRelativeFrame,
  contentShape,
  fixedSize,
  foregroundStyle,
  frame,
  glassEffect,
} from "@expo/ui/swift-ui/modifiers";
import { Color } from "expo-router";
import type { ComponentProps } from "react";

/** Fill a scroll viewport (catalog empty). Not for sheets with chrome. */
const embeddedFill = [
  frame({ maxWidth: Infinity }),
  containerRelativeFrame({
    axes: "vertical" as const,
    count: 1,
    span: 1,
    alignment: "center" as const,
  }),
];

export type EmptyStateButton = {
  label: string;
  onPress: () => void;
  systemImage?: ComponentProps<typeof Button>["systemImage"];
};

export type EmptyStateProps = {
  title: string;
  description: string;
  systemImage: NonNullable<
    ComponentProps<typeof ContentUnavailableView>["systemImage"]
  >;
  /** When true, omits the screen Host — for use inside a scroll view with pull-to-refresh. */
  embedded?: boolean;
  /** Optional action shown under the empty copy. */
  button?: EmptyStateButton;
};

/** Native iOS empty state via SwiftUI `ContentUnavailableView`. */
export function EmptyState({
  title,
  description,
  systemImage,
  embedded = false,
  button,
}: EmptyStateProps) {
  const empty = (
    <ContentUnavailableView
      title={title}
      description={description}
      systemImage={systemImage}
      modifiers={
        button
          ? [fixedSize()]
          : embedded
            ? embeddedFill
            : undefined
      }
    />
  );

  const view =
    button != null ? (
      <VStack
        spacing={space.lg}
        alignment="center"
        modifiers={[frame({ maxWidth: Infinity })]}
      >
        {empty}
        <Button
          onPress={button.onPress}
          modifiers={[
            buttonStyle("plain"),
            contentShape(capsule),
            accessibilityLabel(button.label),
          ]}
        >
          <HStack
            spacing={space.sm}
            alignment="center"
            modifiers={[
              pad.x("lg"),
              pad.y("md"),
              glassEffect({
                glass: {
                  variant: "regular",
                  interactive: true,
                  tint: color.tint,
                },
                shape: "capsule",
              }),
            ]}
          >
            {button.systemImage != null ? (
              <Image
                systemName={button.systemImage}
                color={Color.ios.white}
                modifiers={[
                  fontStyle("body"),
                  frame({ width: space.lg, height: space.lg }),
                ]}
              />
            ) : null}
            <Text
              modifiers={[
                fontStyle("body", { weight: "semibold" }),
                foregroundStyle({ type: "color", color: Color.ios.white }),
              ]}
            >
              {button.label}
            </Text>
          </HStack>
        </Button>
      </VStack>
    ) : (
      empty
    );

  if (embedded) {
    return view;
  }

  return (
    <Host style={hostStyle.screen} useViewportSizeMeasurement>
      {view}
    </Host>
  );
}
