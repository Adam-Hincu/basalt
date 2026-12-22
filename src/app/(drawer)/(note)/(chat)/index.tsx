import { ContentUnavailable } from "@/components/ui/empty-state";
import { color, hostStyle } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { useActiveItem } from "@/library";
import { ChatPage } from "@/pages/chat/chat";
import { Host } from "@expo/ui/swift-ui";

export default function ChatScreen() {
  const { t } = useTranslation();
  const active = useActiveItem();

  if (!active) {
    return (
      <Host style={hostStyle.screen} seedColor={color.tint}>
        <ContentUnavailable
          title={t("note.empty.title")}
          description={t("note.empty.description")}
          systemImage="note.text"
        />
      </Host>
    );
  }
  return active.kind === "note" ? (
    <ChatPage key={active.id} noteId={active.id} title={active.title} />
  ) : null;
}
