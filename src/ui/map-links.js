// A map link can arrive while the catalogue, a campus or a route is loading.
// Only one restoration may change the map at a time. Keep just the newest
// pending destination, independently of interim URL updates by the renderer.
export function createMapLinks(restore, onError, cancelLoading) {
  let ready = false;
  let running = false;
  let pending = null;

  async function drain() {
    if (!ready || running) return;
    running = true;
    try {
      while (pending) {
        const request = pending;
        pending = null;
        try {
          await restore(request, () => pending !== null);
        } catch (error) {
          if (!pending) onError(error);
        }
      }
    } finally {
      running = false;
    }
  }

  return {
    start(hash, resumeMainEntrance) {
      ready = true;
      pending ??= { hash, resumeMainEntrance };
      return drain();
    },
    open(hash, sameView) {
      if (sameView && !running && !pending) return;
      pending = { hash, resumeMainEntrance: false };
      if (running) cancelLoading?.();
      return drain();
    },
  };
}
