export type MicrophonePermissionStatus =
  | "undetermined"
  | "denied"
  | "granted";

export type MicrophonePermission = {
  granted: boolean;
  status: MicrophonePermissionStatus;
};

export type RecordedFile = {
  uri: string;
  seconds: number;
};

export type RecordErrorCode =
  | "permission"
  | "unavailable"
  | "interrupted"
  | "io";

export type RecordError = {
  code: RecordErrorCode;
  message: string;
  status?: MicrophonePermissionStatus;
  /** NSCocoaErrorDomain / OSStatus code when the native error carries one. */
  cocoa?: number;
  /** Expo exception name or native error code string. */
  native?: string;
  cause?: unknown;
};

export type RecordResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: RecordError };
