import { describe, expect, it } from "vitest";
import { applyOps, enqueue, flush, type PendingOp } from "@/lib/pending-sync";

let n = 0;
const set = (key: string): PendingOp<true> => ({ id: `o${n++}`, kind: "set", key, value: true });
const del = (key: string): PendingOp<true> => ({ id: `o${n++}`, kind: "delete", key });
const clear = (): PendingOp<true> => ({ id: `o${n++}`, kind: "clear" });

describe("pending-sync", () => {
  it("enqueue keeps order and caps at 1000 dropping oldest", () => {
    let q: PendingOp<true>[] = [];
    for (let i = 0; i < 1005; i++) q = enqueue(q, set(`k${i}`));
    expect(q).toHaveLength(1000);
    expect(q[0]).toMatchObject({ key: "k5" });
    expect(q[999]).toMatchObject({ key: "k1004" });
  });

  it("clear drops earlier ops", () => {
    const q = enqueue(enqueue([set("a"), del("b")], clear()), set("c"));
    expect(q.map((o) => o.kind)).toEqual(["clear", "set"]);
  });

  it("applyOps handles set, delete and clear", () => {
    expect(applyOps({ a: true, b: true }, [del("a"), set("c")])).toEqual({ b: true, c: true });
    expect(applyOps({ a: true }, [clear(), set("z")])).toEqual({ z: true });
  });

  it("replays only pending ops over server state", () => {
    expect(applyOps({ a: true, b: true }, [del("b")])).toEqual({ a: true });
    // A stale browser (local a,b,c) with nothing pending ends up with exactly the server copy.
    expect(applyOps({ a: true }, [])).toEqual({ a: true });
  });

  it("does not mutate the base object", () => {
    const base = { a: true as const };
    applyOps(base, [del("a")]);
    expect(base).toEqual({ a: true });
  });

  it("flush stops at the first failed send and returns earlier ids", async () => {
    const q = [set("a"), set("b"), set("c")];
    const sent: string[] = [];
    const ok = await flush(q, async (op) => {
      sent.push(op.id);
      return op !== q[1];
    });
    expect(ok).toEqual([q[0].id]);
    expect(sent).toEqual([q[0].id, q[1].id]);
  });
});
