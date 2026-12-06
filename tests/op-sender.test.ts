import { afterEach, describe, expect, it, vi } from "vitest";
import { createOpSender } from "@/lib/op-sender";
import type { PendingOp } from "@/lib/pending-sync";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("createOpSender", () => {
  it("sends a change queued while another was in flight, without a new trigger", async () => {
    vi.useFakeTimers();
    let pending: PendingOp<true>[] = [{ id: "a", kind: "set", key: "a", value: true }];
    const sent: string[] = [];
    let releaseFirst: () => void = () => {};
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init: RequestInit) => {
        const op = JSON.parse(init.body as string).op as PendingOp<true>;
        if (op.id === "a") await new Promise<void>((r) => (releaseFirst = r));
        sent.push(op.id);
        return new Response(JSON.stringify({ ok: true, synced: true }));
      }),
    );
    const sender = createOpSender<true>("/x", () => pending, (ids) => (pending = pending.filter((o) => !ids.has(o.id))));
    sender.setSignedIn(true);
    const first = sender.flushPending();
    pending = [...pending, { id: "b", kind: "set", key: "b", value: true }];
    sender.schedule();
    await vi.advanceTimersByTimeAsync(400); // b's timer fires while a is in flight
    releaseFirst();
    await first;
    await vi.advanceTimersByTimeAsync(400);
    expect(sent).toEqual(["a", "b"]);
    expect(pending).toEqual([]);
  });
});
