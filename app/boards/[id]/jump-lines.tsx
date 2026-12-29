import { pathColumns, placeOnPath } from "@/lib/path";
import type { Jump } from "./tile-grid";

/** Chutes and ladders drawn over the path. One unit is one tile. */
export function JumpLines({ jumps, length }: { jumps: Jump[]; length: number }) {
  const columns = pathColumns(length);
  const centre = (position: number) => {
    const { column, row } = placeOnPath(position, length);
    return { x: column + 0.5, y: row + 0.5 };
  };
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${columns} ${Math.ceil(length / columns)}`}
      className="pointer-events-none absolute inset-0 size-full"
      fill="none"
      strokeLinecap="round"
    >
      {jumps.map(({ id, from_position, to_position }) => {
        const from = centre(from_position);
        const to = centre(to_position);
        const span = Math.hypot(to.x - from.x, to.y - from.y);
        // Drawn along the x axis, then turned to point at the other tile.
        const angle =
          (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
        const ladder = to_position > from_position;
        const rungs = Math.max(1, Math.round(span / 0.28) - 1);
        return (
          <g
            key={id}
            transform={`translate(${from.x} ${from.y}) rotate(${angle})`}
            opacity={0.6}
          >
            {ladder ? (
              <g className="stroke-emerald-400" strokeWidth={0.045}>
                <path d={`M0 -0.1H${span}M0 0.1H${span}`} />
                {Array.from({ length: rungs }, (_, i) => {
                  const x = (span * (i + 1)) / (rungs + 1);
                  return <path key={i} d={`M${x} -0.1V0.1`} />;
                })}
              </g>
            ) : (
              <path
                className="stroke-red-500"
                strokeWidth={0.14}
                d={`M0 0C${span / 3} -0.45 ${(span * 2) / 3} 0.45 ${span} 0`}
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}
