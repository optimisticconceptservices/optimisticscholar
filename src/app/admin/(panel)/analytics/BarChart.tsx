import { formatDate } from "@/lib/format";

type Point = { day: string; views: number; visitors: number };

/** "Nice" rounded axis maximum (1, 2, 5 × 10^n). */
function niceMax(v: number) {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  const f = v / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
}

/**
 * Daily page views: one series, so no legend (the heading names it).
 * Thin bars with 4px rounded tops anchored to the baseline, recessive grid,
 * a tooltip on every bar (native SVG title, hit area = full column), and a table view.
 */
export function DailyViewsChart({ data }: { data: Point[] }) {
  const W = 720, H = 220, L = 40, R = 8, T = 10, B = 26;
  const max = niceMax(Math.max(0, ...data.map((d) => d.views)));
  const cw = (W - L - R) / Math.max(1, data.length);
  const bw = Math.max(2, Math.min(28, cw - 2));
  const y = (v: number) => T + (H - T - B) * (1 - v / max);
  const ticks = [0, max / 2, max];
  const labelIdx = new Set([0, Math.floor((data.length - 1) / 2), data.length - 1]);

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img"
        aria-label={`Daily page views over ${data.length} days, highest ${Math.max(0, ...data.map((d) => d.views))}`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className="stroke-line" strokeWidth={1} />
            <text x={L - 8} y={y(t) + 4} textAnchor="end" className="fill-ink-3 text-[11px] tabular-nums">{Math.round(t).toLocaleString()}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = L + i * cw + (cw - bw) / 2;
          const top = y(d.views);
          const h = H - B - top;
          const r = Math.min(4, bw / 2, h);
          return (
            <g key={d.day} className="chart-col">
              <title>{`${formatDate(d.day, { weekday: "short", day: "numeric", month: "short" })}: ${d.views.toLocaleString()} views, ${d.visitors.toLocaleString()} visitors`}</title>
              <rect x={L + i * cw} y={T} width={cw} height={H - T - B} className="fill-transparent" />
              {d.views > 0 && (
                <path className="chart-bar" d={`M${x},${H - B} V${top + r} Q${x},${top} ${x + r},${top} H${x + bw - r} Q${x + bw},${top} ${x + bw},${top + r} V${H - B} Z`} />
              )}
              {labelIdx.has(i) && (
                <text x={L + i * cw + cw / 2} y={H - 8} textAnchor="middle" className="fill-ink-3 text-[11px]">{formatDate(d.day, { day: "numeric", month: "short" })}</text>
              )}
            </g>
          );
        })}
      </svg>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-ink-3 hover:text-navy">Show as table</summary>
        <div className="mt-2 max-h-64 overflow-auto rounded-lg border border-line">
          <table className="w-full text-left text-sm tabular-nums">
            <thead className="bg-muted text-xs uppercase tracking-wide text-ink-3"><tr><th className="px-3 py-2">Day</th><th className="px-3 py-2 text-right">Views</th><th className="px-3 py-2 text-right">Visitors</th></tr></thead>
            <tbody className="divide-y divide-line">
              {[...data].reverse().map((d) => <tr key={d.day}><td className="px-3 py-1.5">{formatDate(d.day)}</td><td className="px-3 py-1.5 text-right">{d.views}</td><td className="px-3 py-1.5 text-right">{d.visitors}</td></tr>)}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
