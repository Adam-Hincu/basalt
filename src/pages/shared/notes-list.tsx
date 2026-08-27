import { color, hostStyle } from "@/constants/tokens";
import { NoteItem } from "@/pages/shared/note-item";
import {
  ContentUnavailableView,
  Form,
  Host,
  Section,
  type ContentUnavailableViewProps,
} from "@expo/ui/swift-ui";

export type NoteListItem = {
  id: string;
  title: string;
  description?: string;
  date: string | Date;
};

export type NotesListEmpty = {
  title: string;
  description: string;
  systemImage: NonNullable<ContentUnavailableViewProps["systemImage"]>;
};

type NotesListProps = {
  items: readonly NoteListItem[];
  empty: NotesListEmpty;
};

export function NotesList({ items, empty }: NotesListProps) {
  return (
    <Host style={hostStyle.screen} seedColor={color.tint}>
      {items.length === 0 ? (
        <ContentUnavailableView
          title={empty.title}
          systemImage={empty.systemImage}
          description={empty.description}
        />
      ) : (
        <Form>
          <Section>
            {items.map((item) => (
              <NoteItem
                key={item.id}
                title={item.title}
                description={item.description}
                date={item.date instanceof Date ? item.date : new Date(item.date)}
              />
            ))}
          </Section>
        </Form>
      )}
    </Host>
  );
}
