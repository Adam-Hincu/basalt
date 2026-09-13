import { NativeModule, requireOptionalNativeModule } from "expo";

import type { ContinuedProcessingEvents } from "./ContinuedProcessing.types";

declare class ContinuedProcessingModule extends NativeModule<ContinuedProcessingEvents> {
  isAvailable(): boolean;
  isRunning(id: string): boolean;
  getActiveIds(): string[];
  start(id: string, title: string, subtitle: string, total: number): Promise<void>;
  update(id: string, completed?: number, title?: string, subtitle?: string): Promise<void>;
  complete(id: string, success: boolean): Promise<void>;
}

export default requireOptionalNativeModule<ContinuedProcessingModule>("ContinuedProcessing");
