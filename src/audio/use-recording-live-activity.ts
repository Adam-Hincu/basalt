import { addUserInteractionListener, type LiveActivity } from "expo-widgets";
import * as Linking from "expo-linking";
import { useEffect, useRef } from "react";

import { color } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import RecordingActivity, {
  RECORDING_ACTIVITY_STOP_TARGET,
  type RecordingActivityProps,
} from "@/widgets/recording-activity";

async function endAllRecordingActivities() {
  try {
    await Promise.all(
      RecordingActivity.getInstances().map((instance) =>
        instance.end("immediate"),
      ),
    );
  } catch {
    // Live Activities are unavailable, disabled, or already dismissed.
  }
}

export function useRecordingLiveActivity(options: {
  isRecording: boolean;
  onStopFromIsland: () => void;
}) {
  const { t } = useTranslation();
  const activityRef = useRef<LiveActivity<RecordingActivityProps> | null>(null);
  const onStopFromIsland = useRef(options.onStopFromIsland);
  const labels = useRef({
    title: t("record.liveActivityTitle"),
    stopLabel: t("record.stop"),
  });

  onStopFromIsland.current = options.onStopFromIsland;
  labels.current = {
    title: t("record.liveActivityTitle"),
    stopLabel: t("record.stop"),
  };

  useEffect(() => {
    const subscription = addUserInteractionListener((event) => {
      if (event.target !== RECORDING_ACTIVITY_STOP_TARGET) {
        return;
      }

      onStopFromIsland.current();
    });

    return () => {
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (!options.isRecording) {
      const instance = activityRef.current;
      activityRef.current = null;
      if (instance) {
        void instance.end("immediate").catch(() => undefined);
      } else {
        void endAllRecordingActivities();
      }
      return;
    }

    try {
      activityRef.current = RecordingActivity.start(
        {
          startedAt: Date.now(),
          title: labels.current.title,
          stopLabel: labels.current.stopLabel,
          accent: color.liveActivityAccent,
          reducedAccent: color.liveActivityOnIsland,
        },
        Linking.createURL("/record"),
      );
    } catch {
      activityRef.current = null;
    }

    return () => {
      const instance = activityRef.current;
      activityRef.current = null;
      if (instance) {
        void instance.end("immediate").catch(() => undefined);
      }
    };
  }, [options.isRecording]);
}
