import type { EventSubscription } from "expo-modules-core";

import type { CancelEvent, StartOptions, UpdateOptions } from "./ContinuedProcessing.types";
import ContinuedProcessingModule from "./ContinuedProcessingModule";

const instances = new Map<string, ContinuedProcessingTask>();

function native() {
  if (!ContinuedProcessingModule) {
    throw new Error("ContinuedProcessing is unavailable in this build");
  }
  return ContinuedProcessingModule;
}

function createId(): string {
  return `t${Date.now().toString(36)}${Math.floor(Math.random() * 1e9).toString(36)}`;
}

function forget(id: string) {
  instances.delete(id);
}

ContinuedProcessingModule?.addListener("onCancel", (event) => {
  forget(event.id);
});

export class ContinuedProcessingTask {
  constructor(readonly id: string) {}

  async update(content: UpdateOptions): Promise<void> {
    await native().update(this.id, content.completed, content.title, content.subtitle);
  }

  async complete(success = true): Promise<void> {
    forget(this.id);
    await native().complete(this.id, success);
  }

  onCancel(listener: (event: CancelEvent) => void): EventSubscription {
    return ContinuedProcessing.addCancelListener((event) => {
      if (event.id === this.id) {
        listener(event);
      }
    });
  }

  get isRunning(): boolean {
    return ContinuedProcessing.isRunning(this.id);
  }
}

export class ContinuedProcessing {
  static isAvailable(): boolean {
    return ContinuedProcessingModule?.isAvailable() ?? false;
  }

  static isRunning(id: string): boolean {
    return ContinuedProcessingModule?.isRunning(id) ?? instances.has(id);
  }

  static get(id: string): ContinuedProcessingTask | null {
    return instances.get(id) ?? null;
  }

  static activeIds(): string[] {
    return ContinuedProcessingModule?.getActiveIds() ?? [...instances.keys()];
  }

  static async start(options: StartOptions): Promise<ContinuedProcessingTask> {
    const id = options.id?.trim() || createId();
    const existing = instances.get(id);
    if (existing) {
      await existing.update({
        completed: options.completed,
        title: options.title,
        subtitle: options.subtitle,
      });
      return existing;
    }

    await native().start(id, options.title, options.subtitle ?? "", options.total ?? 100);
    if (options.completed != null) {
      await native().update(id, options.completed);
    }

    const task = new ContinuedProcessingTask(id);
    instances.set(id, task);
    return task;
  }

  static async update(id: string, content: UpdateOptions): Promise<void> {
    const task = instances.get(id) ?? new ContinuedProcessingTask(id);
    await task.update(content);
  }

  static async complete(id: string, success = true): Promise<void> {
    await (instances.get(id) ?? new ContinuedProcessingTask(id)).complete(success);
  }

  static addCancelListener(listener: (event: CancelEvent) => void): EventSubscription {
    if (!ContinuedProcessingModule) {
      return { remove() {} };
    }
    return ContinuedProcessingModule.addListener("onCancel", listener);
  }
}
