import { color, hostStyle } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { NoteItem } from "@/pages/shared/note-item";
import placeholderItems from "@/pages/shared/place-holder-item-data.json";
import { Toolbar } from "@/pages/shared/toolbar";
import {
  ContentUnavailableView,
  Form,
  Host,
  Section,
} from "@expo/ui/swift-ui";

export function DraftsPage() {
  const { t } = useTranslation();
  const drafts = placeholderItems;

  return (
    <>
      <Toolbar />
      <Host style={hostStyle.screen} seedColor={color.tint} collapsable={false}>
        {drafts.length === 0 ? (
          <ContentUnavailableView
            title={t("drafts.empty.title")}
            systemImage="square.and.pencil"
            description={t("drafts.empty.description")}
          />
        ) : (
          <Form>
            <Section>
              {drafts.map((item) => (
                <NoteItem
                  key={item.id}
                  title={item.title}
                  description={item.description}
                  date={new Date(item.date)}
                />
              ))}
            </Section>
          </Form>
        )}
      </Host>
    </>
  );
}
