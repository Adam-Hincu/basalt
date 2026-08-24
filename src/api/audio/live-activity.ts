import RecordingLiveActivity, {
  type RecordingLiveActivityProps,
} from "@/widgets/recording-live-activity";

export type { RecordingLiveActivityProps };

export const RECORDING_STOP_TARGET = "basalt-recording.stop";

// Must match an Expo Router path. `/record` does not exist — home is `/`.
const RECORDING_ACTIVITY_URL = "basalt://";

let activeProps: RecordingLiveActivityProps | null = null;
let presenting = false;

function listLiveActivities() {
  try {
    return RecordingLiveActivity.getInstances();
  } catch (error) {
    console.warn("[recording] Failed to list Live Activities", error);
    return [];
  }
}

async function endLiveActivities(
  instances: ReturnType<typeof RecordingLiveActivity.getInstances>,
): Promise<void> {
  await Promise.all(
    instances.map((instance) =>
      instance.end("immediate").catch((error) => {
        console.warn("[recording] Failed to end a Live Activity", error);
      }),
    ),
  );
}

function startLiveActivity(props: RecordingLiveActivityProps): void {
  // JS `start(props, url, staleDate)` always forwards 3 args, but the native
  // module currently accepts only `(props, url?)`.
  const factory = RecordingLiveActivity as unknown as {
    nativeLiveActivityFactory: {
      start: (serializedProps: string, url?: string) => unknown;
    };
  };

  factory.nativeLiveActivityFactory.start(
    JSON.stringify(props),
    RECORDING_ACTIVITY_URL,
  );
}

export async function dismissRecordingLiveActivities(): Promise<void> {
  activeProps = null;
  await endLiveActivities(listLiveActivities());
}

export async function recoverIdleLiveActivities(): Promise<void> {
  if (activeProps != null) {
    return;
  }

  await endLiveActivities(listLiveActivities());
}

/**
 * Restarts the Live Activity if the user (or system) dismissed it while
 * recording is still the source of truth.
 */
export async function ensureRecordingLiveActivity(): Promise<void> {
  if (activeProps == null || presenting) {
    return;
  }

  if (listLiveActivities().length > 0) {
    return;
  }

  presenting = true;
  try {
    startLiveActivity(activeProps);
  } catch (error) {
    console.warn("[recording] Failed to restore Live Activity", error);
  } finally {
    presenting = false;
  }
}

export async function presentRecordingLiveActivity(
  props: RecordingLiveActivityProps,
): Promise<void> {
  presenting = true;
  try {
    await endLiveActivities(listLiveActivities());
    activeProps = props;
    startLiveActivity(props);
  } catch (error) {
    activeProps = null;
    throw error;
  } finally {
    presenting = false;
  }
}
