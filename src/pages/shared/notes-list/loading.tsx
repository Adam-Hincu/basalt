import { useTranslation } from "@/i18n";
import { ProgressView } from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  frame,
  progressViewStyle,
} from "@expo/ui/swift-ui/modifiers";

export type NotesListLoadingProps = {
  label?: string;
};

/** Centered list loading chrome — initial fetch and offscreen remount. */
export function NotesListLoading({ label }: NotesListLoadingProps) {
  const { t } = useTranslation();

  return (
    <ProgressView
      modifiers={[
        progressViewStyle("circular"),
        frame({
          maxWidth: Infinity,
          maxHeight: Infinity,
          alignment: "center",
        }),
        accessibilityLabel(label ?? t("list.loading")),
      ]}
    />
  );
}
