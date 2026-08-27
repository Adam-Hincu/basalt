import { useRecording } from "@/api/audio";
import { subscribeNoteCatalog } from "@/api/audio/note-catalog-events";
import {
  recordingFailureMessageKey,
  recordingFailureTitleKey,
} from "@/api/audio/types";
import { generationErrorMessageKey } from "@/api/gemini/errors";
import {
  consumeGenerationFailure,
  listGenerationFailures,
} from "@/api/gemini/generation-failures";
import { useTranslation, type TxKey } from "@/i18n";
import { Alert, Button, Group, Host, Text } from "@expo/ui/swift-ui";
import * as Haptics from "expo-haptics";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { StyleSheet, View } from "react-native";

export type ErrorDialogProps = {
  title: string;
  message: string;
  isPresented: boolean;
  onDismiss: () => void;
  children: ReactNode;
};

/**
 * Native SwiftUI alert with error-dialog defaults: warning haptic, message
 * body, and a single OK action. Wrap the presenting SwiftUI tree as `children`.
 */
export function ErrorDialog({
  title,
  message,
  isPresented,
  onDismiss,
  children,
}: ErrorDialogProps) {
  const { t } = useTranslation();
  const wasPresented = useRef(false);

  useEffect(() => {
    if (isPresented && !wasPresented.current) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }
    wasPresented.current = isPresented;
  }, [isPresented]);

  return (
    <Alert
      title={title}
      isPresented={isPresented}
      onIsPresentedChange={(presented) => {
        if (!presented) {
          onDismiss();
        }
      }}
    >
      <Alert.Trigger>{children}</Alert.Trigger>
      <Alert.Actions>
        <Button label={t("common.ok")} role="cancel" />
      </Alert.Actions>
      <Alert.Message>
        <Text>{message}</Text>
      </Alert.Message>
    </Alert>
  );
}

export type PresentErrorInput = {
  /** Stable id; duplicates already in the queue are ignored. */
  id?: string;
  title: TxKey;
  message: TxKey;
  onDismiss?: () => void;
};

type QueuedError = {
  id: string;
  title: TxKey;
  message: TxKey;
  onDismiss?: () => void;
};

type ErrorDialogContextValue = {
  present: (error: PresentErrorInput) => void;
};

const ErrorDialogContext = createContext<ErrorDialogContextValue | null>(null);

let nextErrorId = 0;

function generationErrorId(noteId: string) {
  return `generation:${noteId}`;
}

function recordingErrorId(code: string) {
  return `recording:${code}`;
}

function GenerationErrorSource() {
  const { present } = useErrorDialog();

  useEffect(() => {
    const sync = () => {
      for (const { noteId, failure } of listGenerationFailures()) {
        present({
          id: generationErrorId(noteId),
          title: "generate.failedTitle",
          message: generationErrorMessageKey(failure.code),
          onDismiss: () => consumeGenerationFailure(noteId),
        });
      }
    };

    sync();
    return subscribeNoteCatalog(sync);
  }, [present]);

  return null;
}

function RecordingErrorSource() {
  const { present } = useErrorDialog();
  const recording = useRecording();
  const recordingErrorRef = useRef(recording.status.error);

  useEffect(() => {
    const code = recording.status.error;
    const previous = recordingErrorRef.current;
    recordingErrorRef.current = code;

    if (code == null || code === previous) {
      return;
    }

    present({
      id: recordingErrorId(code),
      title: recordingFailureTitleKey[code],
      message: recordingFailureMessageKey[code],
      onDismiss: recording.clearError,
    });
  }, [present, recording.clearError, recording.status.error]);

  return null;
}

export function ErrorDialogProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [queue, setQueue] = useState<QueuedError[]>([]);
  const current = queue[0] ?? null;
  const currentRef = useRef(current);
  currentRef.current = current;

  const present = useCallback((error: PresentErrorInput) => {
    const id = error.id ?? `error:${++nextErrorId}`;
    setQueue((currentQueue) => {
      if (currentQueue.some((item) => item.id === id)) {
        return currentQueue;
      }
      return [
        ...currentQueue,
        {
          id,
          title: error.title,
          message: error.message,
          onDismiss: error.onDismiss,
        },
      ];
    });
  }, []);

  const dismiss = useCallback(() => {
    const dismissed = currentRef.current;
    dismissed?.onDismiss?.();
    setQueue((currentQueue) =>
      currentQueue.filter((item) => item.id !== dismissed?.id),
    );
  }, []);

  const value = useMemo(() => ({ present }), [present]);

  return (
    <ErrorDialogContext.Provider value={value}>
      <View style={styles.root}>
        {children}
        <GenerationErrorSource />
        <RecordingErrorSource />
        <View pointerEvents="box-none" style={styles.overlay}>
          <Host style={styles.host}>
            <ErrorDialog
              title={current ? t(current.title) : ""}
              message={current ? t(current.message) : ""}
              isPresented={current != null}
              onDismiss={dismiss}
            >
              <Group />
            </ErrorDialog>
          </Host>
        </View>
      </View>
    </ErrorDialogContext.Provider>
  );
}

export function useErrorDialog(): ErrorDialogContextValue {
  const value = useContext(ErrorDialogContext);
  if (!value) {
    throw new Error("useErrorDialog must be used within ErrorDialogProvider");
  }
  return value;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  overlay: {
    position: "absolute",
    left: 0,
    top: 0,
    width: 1,
    height: 1,
  },
  host: {
    width: 1,
    height: 1,
  },
});
