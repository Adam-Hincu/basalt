import {
  loadNoteAsync,
  loadNoteMarkdownAsync,
  loadNoteShellAsync,
  peekNote,
  subscribeNoteCatalog,
  touchNoteOpened,
} from "@/api/audio";
import { useErrorDialog } from "@/components/ui/error-dialog";
import { stackTitle } from "@/constants/tokens";
import { NoteToolbar } from "@/pages/note/components/toolbar";
import { NoteLoading, NoteNotFound } from "@/pages/note/loading";
import type { Note as NoteModel } from "@/pages/note/types";
import {
  Stack,
  useFocusEffect,
  useLocalSearchParams,
  useNavigation,
} from "expo-router";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentType,
} from "react";

type NoteView = ComponentType<{ note: NoteModel }>;

const PUSH_FALLBACK_MS = 350;

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

function applyMarkdown(
  current: NoteModel | undefined,
  id: string,
  markdown: string | null,
): NoteModel | undefined {
  if (!current || current.id !== id) {
    return current;
  }

  return {
    ...current,
    markdown,
    hasMarkdown: Boolean(markdown?.trim()),
  };
}

export default function NoteScreen() {
  const { id: rawId, emoji: rawEmoji } = useLocalSearchParams<{
    id: string;
    emoji?: string;
  }>();
  const id = firstParam(rawId);
  const emojiParam = firstParam(rawEmoji);
  const navigation = useNavigation();
  const { present } = useErrorDialog();

  const [note, setNote] = useState<NoteModel | undefined>(() => peekNote(id));
  const [NoteView, setNoteView] = useState<NoteView | null>(null);
  const [missing, setMissing] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const appearedRef = useRef(false);

  useEffect(() => {
    setNote(peekNote(id));
    setNoteView(null);
    setMissing(!id);
    appearedRef.current = false;

    if (!id) {
      return;
    }

    let cancelled = false;

    void import("@/pages/note/note").then((mod) => {
      if (!cancelled) {
        setNoteView(() => mod.Note);
      }
    }).catch(() => {
      if (!cancelled) {
        present({
          title: "note.loadFailedTitle",
          message: "note.loadFailed",
        });
      }
    });

    void loadNoteShellAsync(id).then((loaded) => {
      if (cancelled) {
        return;
      }

      if (!loaded) {
        setNote(undefined);
        setMissing(true);
        return;
      }

      setNote(loaded);
      setMissing(false);

      if (!loaded.hasMarkdown) {
        return;
      }

      void loadNoteMarkdownAsync(id).then((markdown) => {
        if (cancelled) {
          return;
        }

        setNote((current) => applyMarkdown(current, loaded.id, markdown));
      }).catch(() => {
        if (!cancelled) {
          present({
            title: "note.loadFailedTitle",
            message: "note.loadFailed",
          });
        }
      });
    }).catch(() => {
      if (!cancelled) {
        present({
          title: "note.loadFailedTitle",
          message: "note.loadFailed",
        });
        setMissing(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [id, present]);

  useEffect(() => {
    setRevealed(false);
    appearedRef.current = false;

    let fallback: ReturnType<typeof setTimeout> | undefined;

    const reveal = () => {
      if (appearedRef.current) {
        return;
      }

      appearedRef.current = true;
      setRevealed(true);
      if (id) {
        touchNoteOpened(id);
      }
    };

    const unsubscribe = navigation.addListener("transitionEnd", (event) => {
      if ((event as { data?: { closing?: boolean } }).data?.closing) {
        return;
      }
      reveal();
    });

    fallback = setTimeout(reveal, PUSH_FALLBACK_MS);

    return () => {
      unsubscribe();
      if (fallback != null) {
        clearTimeout(fallback);
      }
    };
  }, [id, navigation]);

  useFocusEffect(
    useCallback(() => {
      if (!id) {
        return;
      }

      if (appearedRef.current) {
        touchNoteOpened(id);
      }

      return subscribeNoteCatalog(() => {
        if (!appearedRef.current) {
          return;
        }

        void loadNoteAsync(id).then((loaded) => {
          if (loaded) {
            setNote(loaded);
            setMissing(false);
          }
        }).catch(() => {
          present({
            title: "note.loadFailedTitle",
            message: "note.loadFailed",
          });
        });
      });
    }, [id, present]),
  );

  if (missing && !note) {
    return <NoteNotFound />;
  }

  const emoji = note?.emoji?.trim() || emojiParam?.trim() || " ";

  return (
    <>
      {revealed && note && NoteView ? (
        <NoteView note={note} />
      ) : (
        <NoteLoading />
      )}
      <Stack.Title style={stackTitle.style}>{emoji}</Stack.Title>
      <NoteToolbar note={note} />
    </>
  );
}
