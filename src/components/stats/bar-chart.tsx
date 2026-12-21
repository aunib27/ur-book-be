"use client";

import { useSyncExternalStore } from "react";
import { Bar, BarChart as RechartsBarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Point = { label: string; value: number };

// Touch screens have no hover. A tooltip opened by a tap stays open, and its
// highlight box stays too, so on touch we skip the tooltip and write each
// bar's number on the bar instead. With a mouse the hover tooltip stays.
const HOVER_QUERY = "(hover: hover) and (pointer: fine)";
function subscribeToHover(onChange: () => void) {
  const query = window.matchMedia(HOVER_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
function useCanHover() {
  return useSyncExternalStore(
    subscribeToHover,
    () => window.matchMedia(HOVER_QUERY).matches,
    () => true,
  );
}

const LABEL_WIDTH = 116; // room for category names on horizontal charts
const MAX_LINE = 15; // characters per line before a name wraps

/** Splits a name into at most two lines (the second ends in "…" when it still doesn't fit). */
function wrapLabel(text: string): string[] {
  const lines: string[] = [];
  let current = "";
  for (const word of text.split(" ")) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= MAX_LINE || !current) current = next;
    else {
      lines.push(current);
      current = word;
    }
  }
  lines.push(current);
  const clip = (line: string) => (line.length > MAX_LINE ? `${line.slice(0, MAX_LINE - 1)}…` : line);
  if (lines.length <= 2) return lines.map(clip);
  return [clip(lines[0]), clip(`${lines.slice(1).join(" ")}`)];
}

// A category tick that wraps onto two lines instead of being cut off.
function WrappedTick({ x = 0, y = 0, payload }: { x?: number | string; y?: number | string; payload?: { value?: string | number } }) {
  const lines = wrapLabel(String(payload?.value ?? ""));
  const px = Number(x) - 6;
  return (
    <text x={px} y={Number(y)} textAnchor="end" fill="#2E2A25">
      {lines.map((line, index) => (
        <tspan key={index} x={px} dy={index === 0 ? (lines.length > 1 ? "-0.2em" : "0.35em") : "1.15em"}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

// A simple bar chart in the app's colours (Recharts is used for charts only).
// The drawing is hidden from screen readers and replaced by a plain table with
// the same numbers, which is also easier to read with assistive technology.
export function BarChart({
  data,
  caption,
  unit,
  horizontal = false,
  height = 260,
}: {
  data: Point[];
  caption: string;
  /** Singular noun for tooltips and the table, e.g. "book". */
  unit: string;
  horizontal?: boolean;
  height?: number;
}) {
  const noun = (n: number) => (n === 1 ? unit : `${unit}s`);
  const canHover = useCanHover();

  return (
    <figure>
      <div aria-hidden="true" style={{ height }} className="w-full text-sm [-webkit-tap-highlight-color:transparent] [&_svg]:outline-none">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height }}>
          <RechartsBarChart accessibilityLayer={false} data={data} layout={horizontal ? "vertical" : "horizontal"} margin={{ top: canHover ? 8 : 20, right: horizontal && !canHover ? 30 : 16, bottom: 0, left: horizontal ? 0 : -16 }}>
            <CartesianGrid stroke="#E7DFD1" strokeDasharray="3 3" vertical={horizontal} horizontal={!horizontal} />
            {horizontal ? (
              <>
                <XAxis type="number" allowDecimals={false} tick={{ fill: "#6B645B" }} stroke="#E7DFD1" />
                <YAxis type="category" dataKey="label" width={LABEL_WIDTH} interval={0} tick={<WrappedTick />} stroke="#E7DFD1" />
              </>
            ) : (
              <>
                <XAxis dataKey="label" tick={{ fill: "#6B645B" }} stroke="#E7DFD1" />
                <YAxis allowDecimals={false} tick={{ fill: "#6B645B" }} stroke="#E7DFD1" />
              </>
            )}
            {canHover && (
              <Tooltip
                cursor={{ fill: "#E8EFE9" }}
                formatter={(value) => [`${value} ${noun(Number(value))}`, ""]}
                separator=""
                contentStyle={{ border: "1px solid #E7DFD1", borderRadius: 8, background: "#FFFDF8" }}
              />
            )}
            <Bar dataKey="value" fill="#7C9A82" radius={horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]} isAnimationActive={false}>
              {!canHover && (
                <LabelList
                  dataKey="value"
                  position={horizontal ? "right" : "top"}
                  fill="#2E2A25"
                  formatter={(value: unknown) => (Number(value) === 0 ? "" : String(value))}
                />
              )}
            </Bar>
          </RechartsBarChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Period</th>
            <th scope="col">Count</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <th scope="row">{d.label}</th>
              <td>
                {d.value} {noun(d.value)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
