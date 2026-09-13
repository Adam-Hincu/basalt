import { useCallback, useEffect, useRef, useState } from "react";

import { ContinuedProcessing, ContinuedProcessingTask } from "./ContinuedProcessing";
import type { CancelEvent, StartOptions, UpdateOptions } from "./ContinuedProcessing.types";

export function useContinuedProcessing(options?: {
  onCancel?: (event: CancelEvent) => void;
}) {
  const [task, setTask] = useState<ContinuedProcessingTask | null>(null);
  const onCancel = useRef(options?.onCancel);
  onCancel.current = options?.onCancel;

  useEffect(() => {
    const subscription = ContinuedProcessing.addCancelListener((event) => {
      setTask((current) => (current?.id === event.id ? null : current));
      onCancel.current?.(event);
    });
    return () => subscription.remove();
  }, []);

  const start = useCallback(async (content: StartOptions) => {
    const next = await ContinuedProcessing.start(content);
    setTask(next);
    return next;
  }, []);

  const update = useCallback(
    async (content: UpdateOptions) => {
      await task?.update(content);
    },
    [task],
  );

  const present = useCallback(
    async (content: StartOptions) => {
      if (task) {
        await task.update(content);
        return task;
      }
      return start(content);
    },
    [start, task],
  );

  const complete = useCallback(async (success = true) => {
    const current = task;
    setTask(null);
    await current?.complete(success);
  }, [task]);

  return {
    isAvailable: ContinuedProcessing.isAvailable(),
    task,
    start,
    update,
    present,
    complete,
  };
}
