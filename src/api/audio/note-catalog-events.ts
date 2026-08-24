type NoteCatalogListener = () => void;

const listeners = new Set<NoteCatalogListener>();

/** Subscribe to note sidecar writes (title, markdown, etc.). */
export function subscribeNoteCatalog(listener: NoteCatalogListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function notifyNoteCatalogChanged(): void {
  for (const listener of listeners) {
    try {
      listener();
    } catch (error) {
      console.warn("[notes] Catalog listener failed", error);
    }
  }
}
