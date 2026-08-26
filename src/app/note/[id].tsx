import { subscribeNoteCatalog, touchNoteOpened } from "@/api/audio";
import { stackTitle } from "@/constants/tokens";
import { NoteToolbar } from "@/pages/note/components/toolbar";
import { NoteLoading, NoteNotFound } from "@/pages/note/loading";
import { loadNoteAsync } from "@/pages/note/notes";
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

export default function NoteScreen() {
  const { id: rawId, emoji: rawEmoji } = useLocalSearchParams<{
    id: string;
    emoji?: string;
  }>();
  const id = firstParam(rawId);
  const emojiParam = firstParam(rawEmoji);
  const navigation = useNavigation();

  const [note, setNote] = useState<NoteModel | undefined>();
  const [NoteView, setNoteView] = useState<NoteView | null>(null);
  const [missing, setMissing] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const appearedRef = useRef(false);

  useEffect(() => {
    setNote(undefined);
    setNoteView(null);
    setMissing(!id);
    appearedRef.current = false;

    if (!id) {
      return;
    }

    let cancelled = false;

    requestAnimationFrame(() => {
      if (cancelled) {
        return;
      }

      void Promise.all([loadNoteAsync(id), import("@/pages/note/note")]).then(
        ([loaded, mod]) => {
          if (cancelled) {
            return;
          }

          if (!loaded) {
            setNote(undefined);
            setNoteView(null);
            setMissing(true);
            return;
          }

          setNoteView(() => mod.Note);
          setNote(loaded);
          setMissing(false);
        },
      );
    });

    return () => {
      cancelled = true;
    };
  }, [id]);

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
        });
      });
    }, [id]),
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
