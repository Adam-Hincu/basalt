import { jobChanged } from "./notify";

let online = true;

/** Whether the last request got through. There is no other sign of it. */
export const isOnline = () => online;

export function setOnline(next: boolean) {
  if (next === online) {
    return;
  }
  online = next;
  jobChanged();
}
