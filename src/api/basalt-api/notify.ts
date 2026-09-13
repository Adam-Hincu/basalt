type Listener = () => void;

const listeners = new Set<Listener>();

export function onJobChange(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function jobChanged() {
  for (const listener of listeners) {
    listener();
  }
}
