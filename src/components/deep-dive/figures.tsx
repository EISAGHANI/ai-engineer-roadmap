/**
 * Diagrams for deep dives. Plain SVG that uses the theme tokens, so they work in light
 * and dark mode and on the server. Keys are referenced from content as `figure: "<Key>"`.
 */
import type { ComponentType } from "react";

const C = "var(--area-backend)";
const T = { fill: "var(--text)", fontSize: 13, fontFamily: "var(--font-inter), system-ui, sans-serif" } as const;
const M = { ...T, fill: "var(--muted)", fontSize: 11.5 } as const;
const MONO = { ...T, fontFamily: "var(--font-jetbrains), ui-monospace, monospace", fontSize: 12 } as const;

function Arrow({ id, color = "var(--muted)" }: { id: string; color?: string }) {
  return (
    <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0 0L10 5L0 10z" fill={color} />
    </marker>
  );
}

function Box({ x, y, w, h, title, lines, accent }: { x: number; y: number; w: number; h: number; title: string; lines?: string[]; accent?: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={12} fill={accent ? C : "var(--surface)"} fillOpacity={accent ? 0.12 : 1} stroke={accent ? C : "var(--border)"} strokeWidth={1.5} />
      <text x={x + w / 2} y={y + 26} textAnchor="middle" {...T} fontWeight={700} fontSize={14}>{title}</text>
      {lines?.map((l, i) => (
        <text key={l} x={x + w / 2} y={y + 48 + i * 18} textAnchor="middle" {...M}>{l}</text>
      ))}
    </g>
  );
}

export function RestRequestFlow() {
  return (
    <svg viewBox="0 0 760 300" className="w-full" role="img" aria-label="A client sends an HTTP request to the REST API, which reads the database and returns a status code and JSON">
      <defs><Arrow id="rf-a" color={C} /><Arrow id="rf-b" /></defs>
      <Box x={20} y={90} w={170} h={110} title="Client" lines={["browser, app,", "service or agent"]} />
      <Box x={295} y={90} w={170} h={110} title="REST API" lines={["auth, validation,", "business logic"]} accent />
      <Box x={570} y={90} w={170} h={110} title="Database" lines={["documents, users,", "chats, messages"]} />
      <line x1={192} y1={118} x2={292} y2={118} stroke={C} strokeWidth={2} markerEnd="url(#rf-a)" />
      <text x={242} y={60} textAnchor="middle" {...T} fontWeight={600}>HTTP request</text>
      <text x={242} y={78} textAnchor="middle" {...MONO} fontSize={11}>GET /v1/documents/42</text>
      <line x1={292} y1={172} x2={192} y2={172} stroke="var(--muted)" strokeWidth={2} markerEnd="url(#rf-b)" />
      <text x={242} y={222} textAnchor="middle" {...T} fontWeight={600}>HTTP response</text>
      <text x={242} y={240} textAnchor="middle" {...MONO} fontSize={11}>200 OK + JSON</text>
      <line x1={467} y1={132} x2={567} y2={132} stroke="var(--muted)" strokeWidth={1.5} strokeDasharray="5 4" markerEnd="url(#rf-b)" />
      <line x1={567} y1={160} x2={467} y2={160} stroke="var(--muted)" strokeWidth={1.5} strokeDasharray="5 4" markerEnd="url(#rf-b)" />
      <text x={517} y={122} textAnchor="middle" {...M}>query</text>
      <text x={517} y={180} textAnchor="middle" {...M}>rows</text>
      <text x={380} y={280} textAnchor="middle" {...M}>The client only ever talks HTTP. It never sees the database.</text>
    </svg>
  );
}

export function UrlAnatomy() {
  const parts = [
    { text: "https://", label: "scheme", w: 72 },
    { text: "api.example.com", label: "host", w: 150 },
    { text: "/v1", label: "version", w: 42 },
    { text: "/documents", label: "collection", w: 104 },
    { text: "/42", label: "item id", w: 42 },
    { text: "?status=ready&limit=20", label: "query: filter & shape", w: 214 },
  ];
  let x = 40;
  const laid = parts.map((p) => {
    const item = { ...p, x };
    x += p.w + 6;
    return item;
  });
  return (
    <svg viewBox="0 0 760 190" className="w-full" role="img" aria-label="URL anatomy: scheme, host, version, collection, item id and query string">
      {laid.map((p, i) => {
        const strong = i >= 2 && i <= 4;
        return (
          <g key={p.label}>
            <rect x={p.x} y={50} width={p.w} height={42} rx={8} fill={strong ? C : "var(--surface)"} fillOpacity={strong ? 0.16 : 1} stroke={strong ? C : "var(--border)"} strokeWidth={1.5} />
            <text x={p.x + p.w / 2} y={76} textAnchor="middle" {...MONO} fontSize={12.5}>{p.text}</text>
            <line x1={p.x + p.w / 2} y1={98} x2={p.x + p.w / 2} y2={i % 2 ? 140 : 118} stroke="var(--border)" />
            <text x={p.x + p.w / 2} y={i % 2 ? 156 : 134} textAnchor="middle" {...M} fill={strong ? "var(--text)" : "var(--muted)"} fontWeight={strong ? 600 : 400}>{p.label}</text>
          </g>
        );
      })}
      <text x={40} y={30} {...T} fontWeight={600}>GET</text>
      <text x={80} y={30} {...M}>the method sits outside the URL, in the request line</text>
      <text x={380} y={182} textAnchor="middle" {...M}>The path (highlighted) names the resource. The query string only filters or shapes it.</text>
    </svg>
  );
}

export function ResourceTree() {
  const nodes = [
    { x: 30, y: 40, path: "/v1/users", note: "collection" },
    { x: 200, y: 110, path: "/v1/users/7", note: "one user" },
    { x: 370, y: 180, path: "/v1/users/7/chats", note: "that user's chats" },
    { x: 540, y: 250, path: "/v1/chats/3/messages", note: "messages in chat 3" },
  ];
  return (
    <svg viewBox="0 0 760 330" className="w-full" role="img" aria-label="Resource hierarchy from users to a user, their chats and the messages of a chat">
      <defs><Arrow id="rt-a" /></defs>
      {nodes.map((n, i) => (
        <g key={n.path}>
          <rect x={n.x} y={n.y} width={200} height={52} rx={10} fill={i % 2 ? C : "var(--surface)"} fillOpacity={i % 2 ? 0.12 : 1} stroke={i % 2 ? C : "var(--border)"} strokeWidth={1.5} />
          <text x={n.x + 100} y={n.y + 23} textAnchor="middle" {...MONO}>{n.path}</text>
          <text x={n.x + 100} y={n.y + 41} textAnchor="middle" {...M}>{n.note}</text>
          {i < nodes.length - 1 && (
            <path d={`M${n.x + 40} ${n.y + 52} V${nodes[i + 1].y + 26} H${nodes[i + 1].x - 4}`} fill="none" stroke="var(--muted)" strokeWidth={1.5} markerEnd="url(#rt-a)" />
          )}
        </g>
      ))}
      <g>
        <text x={470} y={60} {...T} fontWeight={600}>Same URL, different methods</text>
        {[
          ["GET", "/v1/users/7", "read"],
          ["PATCH", "/v1/users/7", "change fields"],
          ["DELETE", "/v1/users/7", "remove"],
        ].map(([m, p, d], i) => (
          <text key={m} x={470} y={84 + i * 20} {...MONO} fontSize={11.5}>
            <tspan fill={C} fontWeight={700}>{m.padEnd(7, " ")}</tspan>
            <tspan>{p}</tspan>
            <tspan fill="var(--muted)">{`  ${d}`}</tspan>
          </text>
        ))}
      </g>
    </svg>
  );
}

export function StatelessRequests() {
  const servers = [70, 150, 230];
  return (
    <svg viewBox="0 0 760 310" className="w-full" role="img" aria-label="Three requests with their own token go through a load balancer to three different servers">
      <defs><Arrow id="sr-a" color={C} /></defs>
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={20} y={servers[i] - 24} width={200} height={48} rx={10} fill="var(--surface)" stroke="var(--border)" strokeWidth={1.5} />
          <text x={120} y={servers[i] - 4} textAnchor="middle" {...MONO} fontSize={11.5}>{["GET /v1/chats/7", "POST /v1/chats/7/messages", "GET /v1/chats/7/messages"][i]}</text>
          <text x={120} y={servers[i] + 14} textAnchor="middle" {...M} fontSize={10.5}>Authorization: Bearer …</text>
          <line x1={222} y1={servers[i]} x2={318} y2={150} stroke={C} strokeWidth={1.5} markerEnd="url(#sr-a)" />
          <line x1={442} y1={150} x2={538} y2={servers[i]} stroke={C} strokeWidth={1.5} markerEnd="url(#sr-a)" />
          <rect x={540} y={servers[i] - 22} width={190} height={44} rx={10} fill={C} fillOpacity={0.12} stroke={C} strokeWidth={1.5} />
          <text x={635} y={servers[i] + 5} textAnchor="middle" {...T} fontWeight={600}>{`API server ${i + 1}`}</text>
        </g>
      ))}
      <rect x={320} y={118} width={120} height={64} rx={12} fill="var(--surface)" stroke="var(--border)" strokeWidth={1.5} />
      <text x={380} y={146} textAnchor="middle" {...T} fontWeight={700}>Load</text>
      <text x={380} y={164} textAnchor="middle" {...T} fontWeight={700}>balancer</text>
      <text x={380} y={290} textAnchor="middle" {...M}>Each request is complete on its own, so any server can answer it.</text>
    </svg>
  );
}

export const deepDiveFigures: Record<string, ComponentType> = {
  RestRequestFlow,
  UrlAnatomy,
  ResourceTree,
  StatelessRequests,
};
