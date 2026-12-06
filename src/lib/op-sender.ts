import { flush, type PendingOp } from "./pending-sync";

/**
 * Sends a store's pending changes to its API, one PATCH per change, in order.
 * Learns whether the learner is signed in from the API's `synced` flag.
 */
export function createOpSender<T>(api: string, getPending: () => PendingOp<T>[], removeConfirmed: (ids: Set<string>) => void) {
  let signedIn = false;
  let flushing = false;
  let timer: ReturnType<typeof setTimeout> | null = null;

  async function send(op: PendingOp<T>): Promise<boolean> {
    try {
      const res = await fetch(api, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ op }),
      });
      // A change the server rejects as invalid would block the queue forever: drop it.
      if (res.status === 400) return true;
      if (!res.ok) return false;
      const data = (await res.json()) as { synced?: boolean };
      if (!data.synced) signedIn = false;
      return Boolean(data.synced);
    } catch {
      return false;
    }
  }

  function schedule(delay = 300) {
    if (!signedIn) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void flushPending(), delay);
  }

  async function flushPending(): Promise<void> {
    if (!signedIn || flushing || getPending().length === 0) return;
    flushing = true;
    let failed = false;
    try {
      const batch = getPending();
      const confirmed = await flush(batch, send);
      failed = confirmed.length < batch.length;
      removeConfirmed(new Set(confirmed));
    } finally {
      flushing = false;
    }
    // Changes queued while this flush ran, or that failed, go out on their own (failures after a pause).
    if (getPending().length > 0) schedule(failed ? 10_000 : 300);
  }

  return {
    setSignedIn: (value: boolean) => {
      signedIn = value;
      if (!value && timer) clearTimeout(timer);
    },
    flushPending,
    schedule: () => schedule(),
  };
}
