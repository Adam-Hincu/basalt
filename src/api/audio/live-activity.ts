import RecordingLiveActivity, {
  type RecordingLiveActivityProps,
} from "@/widgets/recording-live-activity";

export type { RecordingLiveActivityProps };

export const RECORDING_STOP_TARGET = "basalt-recording.stop";

const RECORDING_ACTIVITY_URL = "basalt://record";
const HOUR_MS = 60 * 60 * 1000;

/**
 * Fake a recording near the one-hour mark so widen can be watched live.
 * Starts at 59:50; ~10s later it crosses 1:00:00 and widens. Set `false` before shipping.
 */
const DEBUG_FAKE_HOURS = true;
const DEBUG_FAKE_ELAPSED_MS = (59 * 60 + 50) * 1000;

let activeProps: RecordingLiveActivityProps | null = null;
let presenting = false;
let hourWidenTimer: ReturnType<typeof setTimeout> | null = null;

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
  RecordingLiveActivity.start(props, RECORDING_ACTIVITY_URL);
}

function clearHourWidenTimer(): void {
  if (hourWidenTimer == null) {
    return;
  }

  clearTimeout(hourWidenTimer);
  hourWidenTimer = null;
}

async function applyLiveActivityProps(
  props: RecordingLiveActivityProps,
): Promise<void> {
  activeProps = props;
  await Promise.all(
    listLiveActivities().map((instance) =>
      instance.update(props).catch((error) => {
        console.warn("[recording] Failed to update Live Activity", error);
      }),
    ),
  );
}

async function widenTimerForHours(): Promise<void> {
  if (activeProps == null || activeProps.showHours) {
    return;
  }

  await applyLiveActivityProps({
    ...activeProps,
    showHours: true,
  });
}

function scheduleHourWiden(startedAt: number): void {
  clearHourWidenTimer();

  const delay = startedAt + HOUR_MS - Date.now();
  if (delay <= 0) {
    void widenTimerForHours();
    return;
  }

  hourWidenTimer = setTimeout(() => {
    hourWidenTimer = null;
    void widenTimerForHours();
  }, delay);
}

function withHourState(
  props: RecordingLiveActivityProps,
): RecordingLiveActivityProps {
  const startedAt = DEBUG_FAKE_HOURS
    ? Date.now() - DEBUG_FAKE_ELAPSED_MS
    : props.startedAt;

  return {
    ...props,
    startedAt,
    showHours: Date.now() - startedAt >= HOUR_MS,
  };
}

export async function dismissRecordingLiveActivities(): Promise<void> {
  clearHourWidenTimer();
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
    const props = withHourState(activeProps);
    activeProps = props;
    startLiveActivity(props);
    scheduleHourWiden(props.startedAt);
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
    const next = withHourState(props);
    activeProps = next;
    startLiveActivity(next);
    scheduleHourWiden(next.startedAt);
  } catch (error) {
    clearHourWidenTimer();
    activeProps = null;
    throw error;
  } finally {
    presenting = false;
  }
}
