"use client";
import {
  CartesianGrid,
  ComposedChart,
  Area,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceLine,
} from "recharts";
import type { Frame } from "@/lib/types";
const colors = ["#395ef6", "#0cad91", "#eb7a37", "#9755e8", "#dd4084", "#269fea"];
export function Curves({ frame, shade }: { frame: Frame; shade?: [number, number] }) {
  const count = frame.samples[0]?.values.length ?? 0;
  const data = frame.samples.map((s) => ({
    ...s,
    area: shade && s.x >= shade[0] && s.x <= shade[1] ? s.values[0] : null,
  }));
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={data} margin={{ top: 15, bottom: 0, right: 16, left: 0 }}>
        <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" />
        <XAxis
          type="number"
          dataKey="x"
          domain={["dataMin", "dataMax"]}
          tickCount={7}
          tick={{ fontSize: 11, fill: "var(--muted)" }}
          tickFormatter={(v) => String(+Number(v).toPrecision(3))}
          tickLine={false}
        />
        <YAxis
          width={47}
          domain={["auto", "auto"]}
          tick={{ fontSize: 11, fill: "var(--muted)" }}
          tickFormatter={(v) => String(+Number(v).toPrecision(3))}
          tickLine={false}
        />
        <ReferenceLine y={0} stroke="var(--muted)" />
        <ReferenceLine x={0} stroke="var(--muted)" />
        <Tooltip
          contentStyle={{
            background: "var(--paper)",
            border: "1px solid var(--line)",
            borderRadius: 10,
          }}
          labelFormatter={(v) => "x = " + Number(v).toPrecision(5)}
          formatter={(v) => Number(v).toPrecision(6)}
        />
        {shade && (
          <Area
            dataKey="area"
            stroke="none"
            fill="#5277ff"
            fillOpacity={0.25}
            isAnimationActive={false}
            tooltipType="none"
          />
        )}
        {Array.from({ length: count }, (_, i) => (
          <Line
            key={i}
            name={i === 0 ? "f(x)" : "f" + (i + 1) + "(x)"}
            type="linear"
            dataKey={"values[" + i + "]"}
            stroke={colors[i]}
            strokeWidth={2.6}
            dot={false}
            isAnimationActive={false}
          />
        ))}
      </ComposedChart>
    </ResponsiveContainer>
  );
}
