"use client";

import { Bar, BarChart as RechartsBarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Point = { label: string; value: number };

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

  return (
    <figure>
      <div aria-hidden="true" style={{ height }} className="w-full text-sm">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height }}>
          <RechartsBarChart accessibilityLayer={false} data={data} layout={horizontal ? "vertical" : "horizontal"} margin={{ top: 8, right: 16, bottom: 0, left: horizontal ? 8 : -16 }}>
            <CartesianGrid stroke="#E7DFD1" strokeDasharray="3 3" vertical={horizontal} horizontal={!horizontal} />
            {horizontal ? (
              <>
                <XAxis type="number" allowDecimals={false} tick={{ fill: "#6B645B" }} stroke="#E7DFD1" />
                <YAxis type="category" dataKey="label" width={120} tick={{ fill: "#2E2A25" }} stroke="#E7DFD1" />
              </>
            ) : (
              <>
                <XAxis dataKey="label" tick={{ fill: "#6B645B" }} stroke="#E7DFD1" />
                <YAxis allowDecimals={false} tick={{ fill: "#6B645B" }} stroke="#E7DFD1" />
              </>
            )}
            <Tooltip
              cursor={{ fill: "#E8EFE9" }}
              formatter={(value) => [`${value} ${noun(Number(value))}`, ""]}
              separator=""
              contentStyle={{ border: "1px solid #E7DFD1", borderRadius: 8, background: "#FFFDF8" }}
            />
            <Bar dataKey="value" fill="#7C9A82" radius={horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]} isAnimationActive={false} />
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
