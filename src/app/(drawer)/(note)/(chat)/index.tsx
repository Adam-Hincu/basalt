import { startRecording } from "@/api/record";
import { ContentUnavailable } from "@/components/ui/empty-state";
import { Spinner } from "@/components/ui/spinner";
import { color, hostStyle } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { loadLibrary, useActiveItem, useLibraryStatus } from "@/library";
import { ChatPage } from "@/pages/chat/chat";
import { Host } from "@expo/ui/swift-ui";

export default function ChatScreen() {
  const { t } = useTranslation();
  const active = useActiveItem();
  const status = useLibraryStatus();

  if (!active) {
    return (
      <Host style={hostStyle.screen} seedColor={color.tint}>
        {status === "loading" ? (
          <Spinner label={t("library.loading")} />
        ) : status === "failed" ? (
          <ContentUnavailable
            title={t("library.failed.title")}
            description={t("library.failed.description")}
            systemImage="exclamationmark.triangle"
            action={{
              label: t("actions.tryAgain"),
              onPress: () => void loadLibrary(),
            }}
          />
        ) : (
          <ContentUnavailable
            title={t("note.empty.title")}
            description={t("note.empty.description")}
            systemImage="note.text"
            action={{
              label: t("note.empty.action"),
              onPress: () => startRecording("header"),
            }}
          />
        )}
      </Host>
    );
  }
  return active.kind === "note" ? (
    <ChatPage key={active.id} noteId={active.id} />
  ) : null;
}
