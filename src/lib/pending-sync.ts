/**
 * Changes made in the browser that the server has not confirmed yet. When signed in, a store
 * loads the server copy and re-applies these on top (server wins, unsent changes survive), so a
 * stale second browser cannot bring back what was unticked or reset elsewhere.
 */
export type PendingOp<T> =
  | { id: string; kind: "set"; key: string; value: T }
  | { id: string; kind: "delete"; key: string }
  | { id: string; kind: "clear" };

export const PENDING_CAP = 1000;

export function newOpId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function enqueue<T>(pending: PendingOp<T>[], op: PendingOp<T>, cap = PENDING_CAP): PendingOp<T>[] {
  const next = op.kind === "clear" ? [op] : [...pending, op];
  return next.length > cap ? next.slice(next.length - cap) : next;
}

export function applyOps<T>(base: Record<string, T>, ops: PendingOp<T>[]): Record<string, T> {
  let out: Record<string, T> = { ...base };
  for (const op of ops) {
    if (op.kind === "clear") out = {};
    else if (op.kind === "set") out[op.key] = op.value;
    else delete out[op.key];
  }
  return out;
}

/** Sends ops in order; returns the ids the server confirmed, stopping at the first failure. */
export async function flush<T>(
  pending: PendingOp<T>[],
  send: (op: PendingOp<T>) => Promise<boolean>,
): Promise<string[]> {
  const done: string[] = [];
  for (const op of pending) {
    if (!(await send(op))) break;
    done.push(op.id);
  }
  return done;
}
