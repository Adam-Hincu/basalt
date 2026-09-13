export type CancelEvent = {
  id: string;
};

export type ContinuedProcessingEvents = {
  onCancel: (event: CancelEvent) => void;
};

export type StartOptions = {
  id?: string;
  title: string;
  subtitle?: string;
  completed?: number;
  total?: number;
};

export type UpdateOptions = {
  completed?: number;
  title?: string;
  subtitle?: string;
};
