import type { Occasion } from "@/lib/season";

/** Drawings at the top of the greeting cards. Drawn in code: sharp on any screen and nothing to download. */

const NIGHT_STARS = [[30, 34], [74, 70], [112, 26], [150, 88], [52, 118], [330, 30], [372, 84], [410, 38], [446, 104], [348, 122], [300, 62], [190, 40]];

function Gift({ x, y, w, h, box, ribbon }: { x: number; y: number; w: number; h: number; box: string; ribbon: string }) {
  const c = x + w / 2;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="3" fill={box} />
      <rect x={c - w * 0.08} y={y} width={w * 0.16} height={h} fill={ribbon} />
      <rect x={x - 3} y={y - h * 0.18} width={w + 6} height={h * 0.26} rx="3" fill={box} />
      <rect x={x - 3} y={y - h * 0.18} width={w + 6} height={h * 0.26} rx="3" fill="#000" opacity="0.12" />
      <rect x={c - w * 0.08} y={y - h * 0.18} width={w * 0.16} height={h * 0.26} fill={ribbon} />
      <path d={`M${c} ${y - h * 0.18}c-${w * 0.32}-${h * 0.42}-${w * 0.42} 0 0 0c${w * 0.32}-${h * 0.42} ${w * 0.42} 0 0 0`} fill="none" stroke={ribbon} strokeWidth="4" strokeLinejoin="round" />
    </g>
  );
}

/** A Christmas tree made of books. */
function BookTree({ gifts }: { gifts?: boolean }) {
  const rows = [[34, "#e9b949"], [60, "#d8323a"], [86, "#2f8f63"], [112, "#f3ead6"], [138, "#d8323a"], [164, "#2f8f63"], [190, "#e9b949"]] as const;
  const lights = [[232, 78], [254, 97], [220, 116], [262, 135], [206, 135], [240, 154], [288, 154], [190, 173], [226, 173], [272, 173]];
  return (
    <>
      <rect width="480" height="220" fill={gifts ? "#5a0f1c" : "#0b2f2a"} />
      <circle cx="240" cy="96" r="130" fill="#ffdf8c" opacity="0.1" />
      <circle cx="240" cy="96" r="84" fill="#ffdf8c" opacity="0.1" />
      {NIGHT_STARS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 1.4 : 2.2} fill="#fff6dc" opacity="0.8" />)}
      <path d="M0 196c70-22 140-14 240-8s170-14 240-2v34H0z" fill="#f6f3ea" />
      <rect x="230" y="182" width="20" height="18" rx="2" fill="#7a4a24" />
      {rows.map(([w, fill], i) => (
        <g key={i} transform={`translate(${240 - w / 2 + (i % 2 ? 4 : -4)} ${52 + i * 19})`}>
          <rect width={w} height="17" rx="3" fill={fill} />
          <rect x="7" width="3" height="17" fill="#000" opacity="0.16" />
          <rect x={w - 12} width="3" height="17" fill="#000" opacity="0.16" />
          <rect x="16" y="7" width={Math.max(4, w - 36)} height="2.5" rx="1" fill="#fff" opacity="0.35" />
        </g>
      ))}
      {lights.map(([x, y], i) => <circle key={i} className="greet-twinkle" style={{ animationDelay: `${(i % 5) * 0.45}s` }} cx={x} cy={y} r="3.6" fill={["#fff3b0", "#ffd1d4", "#c9f3dc"][i % 3]} />)}
      <path className="greet-twinkle" d="M240 18l6.2 12.6 13.9 2-10 9.8 2.4 13.800L240 49.700l-12.5 6.5 2.4-13.8-10-9.8 13.9-2z" fill="#ffd45e" />
      {gifts && <>
        <Gift x={94} y={158} w={50} h={40} box="#1f7a55" ribbon="#ffd45e" />
        <Gift x={342} y={152} w={58} h={46} box="#d8323a" ribbon="#fff3d6" />
      </>}
    </>
  );
}

/** An open gift box: books, a graduation cap and a letter rising out of it. */
function OpenBox() {
  return (
    <>
      <rect width="480" height="220" fill="#f9e3b4" />
      {Array.from({ length: 16 }, (_, i) => <path key={i} d="M240 128L214-190h52z" fill="#f4cd7c" opacity="0.55" transform={`rotate(${i * 22.5} 240 128)`} />)}
      <circle cx="240" cy="118" r="74" fill="#fff6df" opacity="0.75" />
      <g className="greet-float">
        <g transform="rotate(-13 196 110)"><rect x="176" y="72" width="36" height="78" rx="3" fill="#1f7a55" /><rect x="182" y="82" width="24" height="4" fill="#fff" opacity=".6" /></g>
        <g transform="rotate(11 286 110)"><rect x="268" y="76" width="34" height="74" rx="3" fill="#13348f" /><rect x="274" y="86" width="22" height="4" fill="#fff" opacity=".6" /></g>
        <rect x="217" y="82" width="46" height="60" rx="2" fill="#fff" stroke="#e3d6b8" /><path d="M225 96h30M225 105h30M225 114h20" stroke="#b9c1d6" strokeWidth="3" strokeLinecap="round" />
        <path d="M240 30l50 20-50 20-50-20z" fill="#071b67" /><path d="M213 61v14c0 10 54 10 54 0V61l-27 11z" fill="#0c2788" /><path d="M285 52v22" stroke="#e51b23" strokeWidth="3" /><circle cx="285" cy="77" r="4" fill="#e51b23" />
      </g>
      <path d="M150 128h180l-9 80H159z" fill="#c8141b" /><path d="M150 128h180l-2 14H152z" fill="#8f0c12" />
      <rect x="228" y="128" width="24" height="80" fill="#ffe7ad" />
      <path d="M150 128l-34 20 6 8 40-18zM330 128l34 20-6 8-40-18z" fill="#e2343b" />
      <rect y="206" width="480" height="14" fill="#e8bd66" />
      {[[70, 60, "#e51b23"], [104, 110, "#1f7a55"], [396, 58, "#13348f"], [420, 116, "#e51b23"], [60, 158, "#13348f"], [380, 24, "#1f7a55"], [112, 26, "#13348f"]].map(([x, y, c], i) =>
        <rect key={i} x={x as number} y={y as number} width="10" height="5" rx="1.5" fill={c as string} transform={`rotate(${i * 47} ${x} ${y})`} />)}
    </>
  );
}

/** Fireworks over a skyline, with the year in gold. */
function YearSky({ year }: { year: number }) {
  const bursts = [[86, 62, 36, "#ff6b72"], [398, 54, 40, "#ffd45e"], [334, 26, 20, "#8fb3ff"], [150, 30, 20, "#ffd45e"], [444, 120, 22, "#ff6b72"], [34, 124, 22, "#8fb3ff"]] as const;
  return (
    <>
      <rect width="480" height="220" fill="#050d2e" />
      <ellipse cx="240" cy="220" rx="300" ry="110" fill="#1b2f86" opacity="0.6" />
      {bursts.map(([x, y, r, c], i) => (
        <g key={i} className="greet-twinkle" style={{ animationDelay: `${i * 0.5}s` }} stroke={c} strokeWidth="2.4" strokeLinecap="round">
          {Array.from({ length: 12 }, (_, k) => {
            const a = (k * Math.PI) / 6, p = (f: number) => `${(x + Math.cos(a) * r * f).toFixed(1)} ${(y + Math.sin(a) * r * f).toFixed(1)}`;
            return <path key={k} d={`M${p(0.35)}L${p(k % 2 ? 0.78 : 1)}`} />;
          })}
        </g>
      ))}
      <text x="240" y="154" textAnchor="middle" fontSize="96" fontWeight="700" fill="#ffd45e" style={{ fontFamily: "var(--font-playfair), Georgia, serif", letterSpacing: "2px", fontVariantNumeric: "lining-nums" }}>{year}</text>
      <path d="M0 220v-26h30v-14h26v20h22v-32h12v-10h8v10h12v36h34v-18h40v14h28v-10h36v16h30v-24h24v14h26v-30h34v26h22v-12h30v20h28v-16h38v36z" fill="#02071c" />
      {[[40, 190], [86, 180], [104, 192], [168, 196], [286, 192], [334, 178], [352, 188], [396, 192], [452, 200]].map(([x, y], i) => <rect key={i} x={x} y={y} width="4" height="5" fill="#ffd45e" opacity="0.8" />)}
    </>
  );
}

export function SeasonalArt({ occasion, year }: { occasion: Occasion; year: number }) {
  return (
    <svg viewBox="0 0 480 220" aria-hidden className="block h-auto w-full" preserveAspectRatio="xMidYMid slice">
      {occasion === "christmas" && <BookTree />}
      {occasion === "both" && <BookTree gifts />}
      {occasion === "boxing" && <OpenBox />}
      {occasion === "newyear" && <YearSky year={year} />}
    </svg>
  );
}
