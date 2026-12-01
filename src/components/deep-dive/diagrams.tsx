/**
 * Data-driven diagrams for deep dives: describe the picture in content, get a themed SVG.
 * Keep labels short; long text is wrapped onto at most a few lines.
 */
import type { DiagramSpec } from "@/content/deep-dives";

const W = 760;
const FONT = "var(--font-inter), system-ui, sans-serif";
const MONO = "var(--font-jetbrains), ui-monospace, monospace";

/** Greedy word wrap by character count (good enough for short diagram labels). */
function wrap(text: string, max: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if ((line + " " + w).trim().length > max && line) {
      lines.push(line);
      line = w;
    } else line = (line + " " + w).trim();
  }
  if (line) lines.push(line);
  return lines;
}

function Marker({ id, color }: { id: string; color: string }) {
  return (
    <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0 0L10 5L0 10z" fill={color} />
    </marker>
  );
}

function Flow({ spec, color, uid }: { spec: Extract<DiagramSpec, { kind: "flow" }>; color: string; uid: string }) {
  const n = spec.nodes.length;
  const gap = n <= 2 ? 160 : n === 3 ? 110 : n === 4 ? 74 : 52;
  const nodeW = (W - 40 - gap * (n - 1)) / n;
  const chars = Math.max(10, Math.floor(nodeW / 7.2));
  const wrapped = spec.nodes.map((nd) => ({ title: wrap(nd.label, Math.floor(nodeW / 8)), sub: nd.sub ? wrap(nd.sub, chars) : [] }));
  const nodeH = Math.max(...wrapped.map((w) => 24 + w.title.length * 17 + w.sub.length * 15)) + 14;
  const top = 46;
  const height = top + nodeH + (spec.note ? 58 : 30);
  return (
    <svg viewBox={`0 0 ${W} ${height}`} className="w-full" role="img" aria-label={spec.nodes.map((x) => x.label).join(" → ")}>
      <defs>
        <Marker id={`${uid}-a`} color={color} />
      </defs>
      {spec.nodes.map((nd, i) => {
        const x = 20 + i * (nodeW + gap);
        const w = wrapped[i];
        const hi = nd.highlight;
        return (
          <g key={i}>
            <rect x={x} y={top} width={nodeW} height={nodeH} rx={12} fill={hi ? color : "var(--surface)"} fillOpacity={hi ? 0.13 : 1} stroke={hi ? color : "var(--border)"} strokeWidth={1.5} />
            {w.title.map((l, li) => (
              <text key={li} x={x + nodeW / 2} y={top + 26 + li * 17} textAnchor="middle" fontFamily={FONT} fontSize={13.5} fontWeight={700} fill="var(--text)">
                {l}
              </text>
            ))}
            {w.sub.map((l, li) => (
              <text key={li} x={x + nodeW / 2} y={top + 30 + w.title.length * 17 + li * 15} textAnchor="middle" fontFamily={FONT} fontSize={11.5} fill="var(--muted)">
                {l}
              </text>
            ))}
            {i < n - 1 && (
              <>
                <line x1={x + nodeW + 4} y1={top + nodeH / 2} x2={x + nodeW + gap - 4} y2={top + nodeH / 2} stroke={color} strokeWidth={2} markerEnd={`url(#${uid}-a)`} />
                {spec.edges?.[i] &&
                  wrap(spec.edges[i], Math.max(8, Math.floor(gap / 6.2))).map((l, li, arr) => (
                    <text key={li} x={x + nodeW + gap / 2} y={top - 8 - (arr.length - 1 - li) * 13} textAnchor="middle" fontFamily={MONO} fontSize={10.5} fill="var(--muted)">
                      {l}
                    </text>
                  ))}
              </>
            )}
          </g>
        );
      })}
      {spec.note && (
        <text x={W / 2} y={top + nodeH + 36} textAnchor="middle" fontFamily={FONT} fontSize={12} fill="var(--muted)">
          {spec.note}
        </text>
      )}
    </svg>
  );
}

function Sequence({ spec, color, uid }: { spec: Extract<DiagramSpec, { kind: "sequence" }>; color: string; uid: string }) {
  const k = spec.actors.length;
  const colW = (W - 40) / k;
  const xs = spec.actors.map((_, i) => 20 + colW * i + colW / 2);
  const headH = 40;
  const step = 50;
  const start = 20 + headH + 34;
  const height = start + spec.steps.length * step + 20;
  return (
    <svg viewBox={`0 0 ${W} ${height}`} className="w-full" role="img" aria-label={`Sequence between ${spec.actors.join(", ")}`}>
      <defs>
        <Marker id={`${uid}-a`} color={color} />
        <Marker id={`${uid}-b`} color="var(--muted)" />
      </defs>
      {spec.actors.map((a, i) => (
        <g key={a}>
          <rect x={xs[i] - Math.min(colW - 20, 170) / 2} y={20} width={Math.min(colW - 20, 170)} height={headH} rx={10} fill={i === (spec.highlight ?? -1) ? color : "var(--surface)"} fillOpacity={i === spec.highlight ? 0.13 : 1} stroke={i === spec.highlight ? color : "var(--border)"} strokeWidth={1.5} />
          <text x={xs[i]} y={45} textAnchor="middle" fontFamily={FONT} fontSize={13.5} fontWeight={700} fill="var(--text)">
            {a}
          </text>
          <line x1={xs[i]} y1={20 + headH} x2={xs[i]} y2={height - 10} stroke="var(--border)" strokeDasharray="4 5" />
        </g>
      ))}
      {spec.steps.map((s, i) => {
        const y = start + i * step;
        if (s.from === s.to) {
          const lines = wrap(s.label, 30);
          const w = 210;
          const x = Math.min(Math.max(xs[s.from] - w / 2, 10), W - w - 10);
          return (
            <g key={i}>
              <rect x={x} y={y - 22} width={w} height={14 + lines.length * 14} rx={8} fill="var(--surface-2)" stroke="var(--border)" />
              {lines.map((l, li) => (
                <text key={li} x={x + w / 2} y={y - 10 + li * 14} textAnchor="middle" fontFamily={FONT} fontSize={11.5} fill="var(--text)">
                  {l}
                </text>
              ))}
            </g>
          );
        }
        const x1 = xs[s.from];
        const x2 = xs[s.to];
        const dir = x2 > x1 ? 1 : -1;
        return (
          <g key={i}>
            <line x1={x1 + dir * 4} y1={y} x2={x2 - dir * 4} y2={y} stroke={s.reply ? "var(--muted)" : color} strokeWidth={1.8} strokeDasharray={s.reply ? "6 4" : undefined} markerEnd={`url(#${uid}-${s.reply ? "b" : "a"})`} />
            <text x={(x1 + x2) / 2} y={y - 8} textAnchor="middle" fontFamily={MONO} fontSize={11.5} fill="var(--text)">
              {s.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function Compare({ spec, color }: { spec: Extract<DiagramSpec, { kind: "compare" }> ; color: string }) {
  const panelW = (W - 60) / 2;
  const cols = [spec.left, spec.right].map((side) => ({
    ...side,
    lines: side.items.map((it) => wrap(it, 44)),
  }));
  const rowsH = cols.map((c) => c.lines.reduce((h, l) => h + l.length * 17 + 10, 0));
  const panelH = 56 + Math.max(...rowsH) + 10;
  const height = panelH + 40 + (spec.note ? 28 : 0);
  return (
    <svg viewBox={`0 0 ${W} ${height}`} className="w-full" role="img" aria-label={`${spec.left.title} compared with ${spec.right.title}`}>
      {cols.map((c, ci) => {
        const x = 20 + ci * (panelW + 20);
        let y = 76;
        const hi = ci === 0 ? spec.left.highlight : spec.right.highlight;
        return (
          <g key={ci}>
            <rect x={x} y={20} width={panelW} height={panelH} rx={12} fill={hi ? color : "var(--surface)"} fillOpacity={hi ? 0.1 : 1} stroke={hi ? color : "var(--border)"} strokeWidth={1.5} />
            <text x={x + 18} y={48} fontFamily={FONT} fontSize={15} fontWeight={700} fill={hi ? color : "var(--text)"}>
              {c.title}
            </text>
            {c.lines.map((lines, li) => {
              const yy = y;
              y += lines.length * 17 + 10;
              return (
                <g key={li}>
                  <circle cx={x + 22} cy={yy - 4} r={3} fill={hi ? color : "var(--muted)"} />
                  {lines.map((l, i) => (
                    <text key={i} x={x + 34} y={yy + i * 17} fontFamily={FONT} fontSize={13} fill="var(--text)">
                      {l}
                    </text>
                  ))}
                </g>
              );
            })}
          </g>
        );
      })}
      {spec.note && (
        <text x={W / 2} y={height - 14} textAnchor="middle" fontFamily={FONT} fontSize={12} fill="var(--muted)">
          {spec.note}
        </text>
      )}
    </svg>
  );
}

export function Diagram({ spec, color, uid }: { spec: DiagramSpec; color: string; uid: string }) {
  if (spec.kind === "flow") return <Flow spec={spec} color={color} uid={uid} />;
  if (spec.kind === "sequence") return <Sequence spec={spec} color={color} uid={uid} />;
  return <Compare spec={spec} color={color} />;
}
