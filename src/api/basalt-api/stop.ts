import { dismissActivity } from "./activity";
import { haltWork } from "./cancel-state";
import { ok } from "./error";
import { cancelJob } from "./jobs";
import { jobChanged } from "./notify";
import { clearPersisted } from "./persist";
import { currentJobId, dropActive } from "./process";
import type { BasaltResult } from "./types";

/** Stop the in-flight job locally at once, then cancel it on the server. */
export async function stop(reason = "user-stop"): Promise<BasaltResult<null>> {
  const id = currentJobId();
  haltWork();
  dropActive();
  void dismissActivity();
  const cleared = clearPersisted();
  jobChanged();
  if (id) {
    void cancelJob(id, reason);
  }
  return cleared.ok ? ok(null) : cleared;
}
