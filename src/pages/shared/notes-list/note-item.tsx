import { color, fg, flexLeading, fontStyle, formRow, space } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Button, HStack, Image, ProgressView, SwipeActions, Text, VStack } from "@expo/ui/swift-ui";
import {
  controlSize,
  lineLimit,
  progressViewStyle,
  onTapGesture,
  tag,
  tint,
  truncationMode,
} from "@expo/ui/swift-ui/modifiers";

const ellipsis = [flexLeading, lineLimit(1), truncationMode("tail")] as const;

function formatNoteDate(date: Date, locale: string) {
  const isCurrentYear = date.getFullYear() === new Date().getFullYear();
  const datePart = new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    ...(isCurrentYear ? {} : { year: "numeric" }),
  }).format(date);
  const timePart = new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);

  return `${datePart} ${timePart}`;
}

/** "4:05" or "1:02:09". */
export function formatDuration(ms: number) {
  const total = Math.max(0, Math.round(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const ss = String(seconds).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${ss}` : `${minutes}:${ss}`;
}

type NoteItemProps = {
  id: string;
  title: string;
  description?: string;
  date: Date;
  pinned?: boolean;
  trashed?: boolean;
  showDescription?: boolean;
  durationMs?: number;
  status?: "generating" | "failed";
  onPress?: () => void;
  onPin?: () => void;
  onRecover?: () => void;
  onDelete?: () => void;
};

export function NoteItem({
  id,
  title,
  description,
  date,
  pinned = false,
  trashed = false,
  showDescription = true,
  durationMs,
  status,
  onPress,
  onPin,
  onRecover,
  onDelete,
}: NoteItemProps) {
  const { t, i18n } = useTranslation();
  const preview = description?.trim() || t("noteItem.emptyDescription");

  return (
    <SwipeActions modifiers={[tag(id)]}>
      <VStack
        alignment="leading"
        spacing={space.xxs}
        modifiers={[
          ...formRow,
          ...(onPress ? [onTapGesture(onPress)] : []),
        ]}
      >
        <Text modifiers={[fontStyle("headline"), fg.primary, ...ellipsis]}>
          {title}
        </Text>
        {showDescription ? (
          <Text modifiers={[fontStyle("subheadline"), fg.secondary, ...ellipsis]}>
            {preview}
          </Text>
        ) : null}
        <HStack spacing={space.xs} alignment="center" modifiers={[flexLeading]}>
          <Image
            systemName="clock"
            color={color.secondaryLabel}
            modifiers={[fontStyle("footnote")]}
          />
          <Text modifiers={[fontStyle("footnote"), fg.secondary, lineLimit(1)]}>
            {formatNoteDate(date, i18n.language)}
          </Text>
          {durationMs != null && !showDescription ? (
            <>
              <Image
                systemName="waveform"
                color={color.secondaryLabel}
                modifiers={[fontStyle("footnote")]}
              />
              <Text modifiers={[fontStyle("footnote"), fg.secondary, lineLimit(1)]}>
                {formatDuration(durationMs)}
              </Text>
            </>
          ) : null}
        </HStack>
        {status === "generating" ? (
          <HStack spacing={space.xs} alignment="center" modifiers={[flexLeading]}>
            <ProgressView modifiers={[progressViewStyle("circular"), controlSize("mini")]} />
            <Text modifiers={[fontStyle("footnote"), fg.tint, ...ellipsis]}>
              {t("noteItem.generating")}
            </Text>
          </HStack>
        ) : status === "failed" ? (
          <HStack spacing={space.xs} alignment="center" modifiers={[flexLeading]}>
            <Image
              systemName="exclamationmark.circle.fill"
              color={color.warning}
              modifiers={[fontStyle("footnote")]}
            />
            <Text modifiers={[fontStyle("footnote"), fg.secondary, ...ellipsis]}>
              {t("noteItem.failed")}
            </Text>
          </HStack>
        ) : null}
      </VStack>
      <SwipeActions.Actions edge="leading">
        {trashed ? (
          <Button
            label={t("actions.recover")}
            systemImage="arrow.uturn.backward"
            modifiers={[tint(color.success)]}
            onPress={() => onRecover?.()}
          />
        ) : (
          <Button
            label={pinned ? t("actions.unpin") : t("actions.pin")}
            systemImage={pinned ? "pin.slash" : "pin"}
            onPress={() => onPin?.()}
          />
        )}
      </SwipeActions.Actions>
      <SwipeActions.Actions
        edge="trailing"
        allowsFullSwipe={!trashed}
      >
        <Button
          label={t("actions.delete")}
          systemImage="trash"
          role="destructive"
          modifiers={[tint(color.destructive)]}
          onPress={() => onDelete?.()}
        />
      </SwipeActions.Actions>
    </SwipeActions>
  );
}
