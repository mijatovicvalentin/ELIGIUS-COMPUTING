"use client";
import { useEffect, useRef, useState, useMemo, useId } from "react";
import { Maximize2, Pause, Play, RotateCcw, ZoomIn, ZoomOut, Box, Move3d } from "lucide-react";
import type { Graph, Frame } from "@/lib/types";
import { trajectory } from "@/lib/physics/trajectory";
import { compute } from "@/lib/client";
import { Modal, Tabs, Select } from "./ui";
import { Recorder } from "./recording";
import { Curves } from "./curves";

type Ballistic = Extract<Graph, { kind: "projectile" }>;
const fixed = (n: number) => String(Number(n.toPrecision(3)));
function scale(max: number, n: number) {
  const p = 10 ** Math.floor(Math.log10(max / n));
  const step = ([1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((v) => v * p >= max / n) ?? 10) * p;
  return { max: step * n, labels: Array.from({ length: n + 1 }, (_, i) => fixed(i * step)) };
}
function Projectile({
  graph: g,
  t,
  onSeek,
}: {
  graph: Ballistic;
  t: number;
  onSeek: (n: number) => void;
}) {
  const { range, peak, duration, vy } = trajectory(g.speed, g.angle, g.gravity, g.height);
  const xScale = scale(Math.max(0.1, range), 5),
    yScale = scale(Math.max(0.1, peak), 4);
  const id = useId();
  const x = (s: number) => 43 + (296 * range * s) / xScale.max;
  const y = (s: number) =>
    198 - (178 * (g.height + vy * s * duration - (g.gravity * (s * duration) ** 2) / 2)) / yScale.max;
  const path =
    "M" +
    x(0) +
    " " +
    y(0) +
    " Q" +
    x(0.5) +
    " " +
    (2 * y(0.5) - (y(0) + y(1)) / 2) +
    " " +
    x(1) +
    " " +
    y(1);
  const [hover, setHover] = useState<number>();
  const p = hover ?? t;
  function point(e: React.PointerEvent<SVGSVGElement>) {
    const c = e.currentTarget.getScreenCTM();
    if (!c) return 0;
    const pos = new DOMPoint(e.clientX, e.clientY).matrixTransform(c.inverse());
    return Math.max(0, Math.min(1, (pos.x - 43) / (x(1) - 43 || 1)));
  }
  return (
    <svg
      className="projectile"
      viewBox="0 0 360 245"
      role="img"
      aria-label="Height by horizontal distance. Click the trajectory to seek."
      onPointerMove={(e) => setHover(point(e))}
      onPointerLeave={() => setHover(undefined)}
      onPointerDown={(e) => onSeek(point(e))}
    >
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#4672ff" stopOpacity=".24" />
          <stop offset="1" stopColor="#4672ff" stopOpacity=".04" />
        </linearGradient>
      </defs>
      {xScale.labels.map((v, i) => (
        <g key={v}>
          <path
            d={"M" + (43 + (i * 296) / 5) + " 20v178"}
            stroke="var(--grid)"
            strokeDasharray={i ? "3 3" : ""}
          />
          <text x={43 + (i * 296) / 5} y="215">
            {v}
          </text>
        </g>
      ))}
      {yScale.labels.map((v, i) => (
        <g key={v}>
          <path
            d={"M43 " + (198 - (i * 178) / 4) + "h296"}
            stroke="var(--grid)"
            strokeDasharray={i ? "3 3" : ""}
          />
          <text x="34" y={202 - (i * 178) / 4} style={{ textAnchor: "end" }}>
            {v}
          </text>
        </g>
      ))}
      <text x="191" y="238" className="axis-label">
        Distance (m)
      </text>
      <text transform="translate(10 109) rotate(-90)" className="axis-label">
        Height (m)
      </text>
      <path d={path + " V198 H43 Z"} fill={"url(#" + id + ")"} />
      <path d={path} fill="none" stroke="var(--blue)" strokeWidth={2.8} strokeLinecap="round" />
      <path
        d={"M" + x(p) + " " + y(p) + "V198"}
        stroke="var(--blue)"
        strokeDasharray="4 4"
        opacity=".65"
      />
      {[0, 1].map((n) => (
        <circle key={n} cx={x(n)} cy={y(n)} r="3.5" fill="var(--blue)" />
      ))}
      <circle cx={x(p)} cy={y(p)} r={11} fill="var(--blue)" opacity=".15" />
      <circle cx={x(p)} cy={y(p)} r={6} fill="var(--blue)" stroke="white" strokeWidth="2" />
      {hover !== undefined && (
        <g
          transform={
            "translate(" + Math.min(290, Math.max(80, x(p))) + " " + Math.max(13, y(p) - 20) + ")"
          }
        >
          <rect x="-55" y="-13" width="110" height="22" rx="6" fill="var(--ink)" />
          <text style={{ fill: "var(--paper)" }} y={2}>
            {fixed(p * range)} m, {fixed(((198 - y(p)) * yScale.max) / 178)} m
          </text>
        </g>
      )}
    </svg>
  );
}

type P = [number, number];
function CanvasPlot({
  frame,
  ball,
  t,
  kind,
  domain,
  startPlayback,
}: {
  startPlayback?: () => void;
  frame?: Frame;
  ball?: Ballistic;
  t: number;
  kind: string;
  domain: number[];
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    [view, setView] = useState({ yaw: -0.58, tilt: 0.51, zoom: 1 });
  const drag = useRef<P | null>(null);
  const zBounds = useRef<P | null>(null);
  const [min, max] = domain;
  const [redraw, resize] = useState(0);
  useEffect(() => {
    const canvas = ref.current!;
    const observer = new ResizeObserver(() => resize((v) => v + 1));
    observer.observe(canvas);
    const theme = new MutationObserver(() => resize((v) => v + 1));
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      observer.disconnect();
      theme.disconnect();
    };
  }, []);
  useEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext("2d")!;
    const draw = () => {
      const w = canvas.clientWidth,
        h = canvas.clientHeight,
        ratio = Math.min(2, window.devicePixelRatio);
      if (canvas.width !== Math.floor(w * ratio) || canvas.height !== Math.floor(h * ratio)) {
        canvas.width = w * ratio;
        canvas.height = h * ratio;
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.fillStyle = getComputedStyle(canvas).getPropertyValue("--paper");
      ctx.fillRect(0, 0, w, h);
      const muted = getComputedStyle(canvas).getPropertyValue("--muted"),
        grid = getComputedStyle(canvas).getPropertyValue("--grid");
      function line(points: P[], stroke: string, width = 1, fill = "") {
        ctx.beginPath();
        points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.strokeStyle = stroke;
        ctx.lineWidth = width;
        if (fill) {
          ctx.closePath();
          ctx.fillStyle = fill;
          ctx.fill();
        }
        ctx.stroke();
      }

      if (kind === "field" || kind === "phase") {
        if (!frame) return;
        const s = (Math.min(w, h) * 0.92) / (max - min),
          center = (max + min) / 2;
        const xy = (x: number, y: number): P => [w / 2 + (x - center) * s, h / 2 - (y - center) * s];
        line([xy(min, 0), xy(max, 0)], grid);
        line([xy(0, min), xy(0, max)], grid);
        frame.vectors.forEach(([x, y, u, v]) => {
          const m = Math.hypot(u, v);
          if (!m || !Number.isFinite(m)) return;
          const [a, b] = xy(x, y),
            l = Math.min(w, h) / 49,
            dx = (l * u) / m,
            dy = (-l * v) / m;
          line(
            [
              [a - dx, b - dy],
              [a + dx, b + dy],
              [a + dx * 0.42 + dy * 0.36, b + dy * 0.42 - dx * 0.36],
              [a + dx, b + dy],
              [a + dx * 0.42 - dy * 0.36, b + dy * 0.42 + dx * 0.36],
            ],
            "hsl(" + (225 - Math.atan(m) * 38) + " 75% 53%)",
            1.45,
          );
        });
        if (kind === "phase")
          line(
            frame.samples
              .slice(0, Math.max(2, Math.floor(t * frame.samples.length)))
              .map((p) => xy(p.x, p.values[0]!)),
            "#ef8153",
            2.4,
          );
        return;
      }
      const { yaw, tilt, zoom } = view;
      const s = Math.min(w * 0.325, h * 0.372) * zoom;
      const project = (x: number, y: number, z: number): P => [
        w / 2 + s * (x * Math.cos(yaw) - y * Math.sin(yaw)),
        h * 0.53 + s * ((x * Math.sin(yaw) + y * Math.cos(yaw)) * Math.sin(tilt) - z * Math.cos(tilt)),
      ];
      const base = -0.53;
      for (let i = -1; i <= 1.01; i += 0.2) {
        line([project(i, -1, base), project(i, 1, base)], grid);
        line([project(-1, i, base), project(1, i, base)], grid);
      }
      ctx.fillStyle = muted;
      ctx.font = "12px Inter Variable, sans-serif";
      ctx.fillText(ball ? "x (m)" : "x", ...project(1.13, 0, base));
      ctx.fillText("y", ...project(0, 1.13, base));
      ctx.fillText(ball ? "h (m)" : "z", ...project(-1, -1, 0.88));
      line([project(-1, -1, base), project(-1, -1, 0.8)], muted);
      if (ball) {
        const { peak, duration, vy } = trajectory(ball.speed, ball.angle, ball.gravity, ball.height);
        const point = (p: number) =>
          project(
            p * 2 - 1,
            0,
            base +
              (1.25 * (ball.height + vy * p * duration - (ball.gravity * (p * duration) ** 2) / 2)) /
                Math.max(0.00001, peak),
          );
        const trail = Array.from({ length: 100 }, (_, i) => point(i / 99));
        line([...trail, project(-1, 0, base)], "#4769fb", 2, "#4368ff17");
        line([point(t), project(t * 2 - 1, 0, base)], muted);
        ctx.fillStyle = "#4265f1";
        ctx.beginPath();
        ctx.arc(...point(t), 7, 0, Math.PI * 2);
        ctx.fill();
      } else if (frame) {
        const layers = frame.layers ?? [frame.mesh],
          values = layers.flat(2).filter(Number.isFinite),
          n = frame.mesh.length - 1;
        const low = Math.min(0, ...values),
          high = Math.max(0, ...values);
        const lo = Math.min(low, zBounds.current?.[0] ?? 0),
          hi = Math.max(high, zBounds.current?.[1] ?? 0);
        zBounds.current = [lo, hi];
        layers.forEach((z, layer) => {
          const height = (i: number, j: number) => (z[i][j] - lo) / (hi - lo || 1);
          const p = (i: number, j: number) =>
            project((2 * j) / n - 1, (2 * i) / n - 1, base + height(i, j) * 1.24);
          for (let a = 0; a < n; a++)
            for (let b = 0; b < n; b++) {
              const i = Math.cos(yaw) > 0 ? a : n - 1 - a,
                j = Math.sin(yaw) > 0 ? b : n - 1 - b;
              const points = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)];
              if (!points.flat().every(Number.isFinite)) continue;
              const v = Math.round(height(i, j) * 64) / 64;
              line(
                points,
                "rgba(24,56,143,.47)",
                0.55,
                "hsl(" +
                  (252 - 79 * v + layer * 110) +
                  " 84% " +
                  (58 - 8 * v) +
                  "% / " +
                  (layers.length > 1 ? 0.68 : 1) +
                  ")",
              );
            }
        });
        ctx.fillStyle = muted;
        ctx.fillText("z   " + fixed(lo) + "  …  " + fixed(hi), 14, h - 14);
      }
    };
    draw();
  }, [ball, min, max, frame, view, kind, t, redraw]);
  const rotate = ["surface", "projectile"].includes(kind);
  return (
    <>
      <canvas
        ref={ref}
        aria-label={rotate ? "3D plot, drag to rotate" : "Vector field"}
        style={{ cursor: rotate ? "grab" : "auto", touchAction: rotate ? "none" : "auto" }}
        onPointerDown={(e) => {
          drag.current = [e.clientX, e.clientY];
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        onPointerMove={(e) => {
          if (!drag.current || !rotate) return;
          const [x, y] = drag.current;
          drag.current = [e.clientX, e.clientY];
          setView((v) => ({
            ...v,
            yaw: v.yaw + (e.clientX - x) * 0.01,
            tilt: Math.max(0.05, Math.min(1.5, v.tilt + (e.clientY - y) * 0.01)),
          }));
        }}
      />
      {startPlayback && <Recorder canvas={ref} startPlayback={startPlayback} />}
      {rotate && (
        <div className="camera">
          <button
            aria-label="Zoom in"
            onClick={() => setView((v) => ({ ...v, zoom: Math.min(3, v.zoom * 1.15) }))}
          >
            <ZoomIn />
          </button>
          <button
            aria-label="Zoom out"
            onClick={() => setView((v) => ({ ...v, zoom: Math.max(0.45, v.zoom / 1.15) }))}
          >
            <ZoomOut />
          </button>
          <button aria-label="Reset camera" onClick={() => setView({ yaw: -0.58, tilt: 0.51, zoom: 1 })}>
            <Move3d />
          </button>
        </div>
      )}
    </>
  );
}

export function Plot({
  graph,
  large = false,
  full = false,
  initialDimension = "2D",
  initialTime,
}: {
  graph: Graph;
  large?: boolean;
  full?: boolean;
  initialDimension?: "2D" | "3D";
  initialTime?: number;
}) {
  const ball = graph.kind === "projectile" ? graph : undefined;
  const [t, setT] = useState(initialTime ?? (ball ? 0.36 : graph.kind === "phase" ? 1 : 0)),
    [playing, play] = useState(false),
    [rate, speed] = useState("1×"),
    [expand, setExpand] = useState(false);
  const [dimension, dimensionSet] = useState<"2D" | "3D">(initialDimension);
  const modelKey =
    graph.kind === "projectile"
      ? "projectile"
      : JSON.stringify([graph.kind, graph.expressions, graph.min, graph.max]);
  const [sampled, setFrame] = useState<{ model: string; frame?: Frame }>(),
    [error, setError] = useState("");
  const frame = sampled?.model === modelKey ? sampled.frame : undefined;
  const dynamic = !ball && graph.kind !== "projectile" && graph.expressions.some((s) => /\bt\b/.test(s));
  const duration = ball
    ? trajectory(ball.speed, ball.angle, ball.gravity, ball.height).duration
    : graph.kind === "phase"
      ? 14.4
      : 10;
  const time = dynamic ? Math.floor(t * duration * 24) / 24 : 0;
  const key = JSON.stringify(graph);
  const animationTime = useRef(time);
  useEffect(() => {
    animationTime.current = time;
  }, [time]);
  const stable = useMemo(() => JSON.parse(key) as Graph, [key]);
  useEffect(() => {
    if (stable.kind === "projectile") return;
    let active = true;
    let requested: number | undefined,
      id = 0;
    async function render() {
      if (!active || stable.kind === "projectile") return;
      if (requested !== animationTime.current) {
        requested = animationTime.current;
        const result = await compute({ type: "sample", graph: stable, time: requested });
        if (!active) return;
        setFrame({ model: modelKey, frame: result.frame });
        setError(result.issue?.message || "");
      }
      if (dynamic) id = requestAnimationFrame(render);
    }
    void render();
    return () => {
      active = false;
      cancelAnimationFrame(id);
    };
  }, [stable, dynamic, modelKey]);
  useEffect(() => {
    if (!playing || expand) return;
    let last = performance.now();
    const id = setInterval(
      () => {
        const now = performance.now(),
          dt = (now - last) / 1000;
        last = now;
        setT((p) => (p + (dt * parseFloat(rate)) / Math.max(0.01, duration)) % 1);
      },
      1000 / (dynamic ? 24 : 40),
    );
    return () => clearInterval(id);
  }, [playing, rate, duration, expand, dynamic]);
  function seek(v: number) {
    play(false);
    setT(v);
  }
  const title = {
    curve: "Function plot",
    surface: "3D surface",
    projectile: "Trajectory",
    phase: "Phase portrait",
    field: "Vector field",
  }[graph.kind];
  return (
    <div className={"plot " + (large ? "large" : "")}>
      <div className="row plot-title">
        <h3>
          {graph.kind === "surface" && <Box size={17} />}
          {title}
        </h3>
        <div className="flex items-center gap-2">
          {ball && <Tabs value={dimension} onChange={dimensionSet} options={["2D", "3D"]} />}
          {!full && (
            <button className="icon-btn" aria-label="Expand plot" onClick={() => setExpand(true)}>
              <Maximize2 />
            </button>
          )}
        </div>
      </div>
      {(graph.kind === "curve" || (graph.kind === "surface" && graph.expressions.length > 1)) && (
        <div className="legend">
          {graph.expressions.map((s, i) => (
            <span key={i}>{s}</span>
          ))}
        </div>
      )}
      <div className="plot-area">
        {!error && !ball && !frame ? (
          <div className="empty" role="status">
            Sampling the plot…
          </div>
        ) : error ? (
          <div className="issue">{error}</div>
        ) : ball && dimension === "2D" ? (
          <Projectile graph={ball} t={t} onSeek={seek} />
        ) : graph.kind === "curve" ? (
          frame && <Curves frame={frame} shade={graph.shade} />
        ) : (
          <CanvasPlot
            startPlayback={
              large && graph.kind === "surface"
                ? () => {
                    if (dynamic) play(true);
                  }
                : undefined
            }
            key={
              graph.kind === "surface"
                ? JSON.stringify([graph.expressions, graph.min, graph.max])
                : graph.kind
            }
            frame={frame}
            ball={ball}
            t={graph.kind === "surface" ? 0 : t}
            kind={graph.kind}
            domain={graph.kind === "projectile" ? [0, 1] : [graph.min, graph.max]}
          />
        )}
      </div>
      {(ball || dynamic || graph.kind === "phase") && (
        <div className="playback">
          <button
            className="play"
            aria-label={playing ? "Pause animation" : "Play animation"}
            onClick={() => play(!playing)}
          >
            {playing ? <Pause /> : <Play />}
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step=".001"
            value={t}
            aria-label="Time"
            style={{
              background:
                "linear-gradient(to right, var(--blue) " + t * 100 + "%, var(--line) " + t * 100 + "%)",
            }}
            onChange={(e) => seek(+e.target.value)}
          />
          <span>{(t * duration).toFixed(2)} s</span>
          <Select
            value={rate}
            label="Playback speed"
            options={["0.25×", "0.5×", "1×", "2×"]}
            onChange={speed}
          />
          {large && (
            <button className="icon-btn" aria-label="Restart" onClick={() => seek(0)}>
              <RotateCcw />
            </button>
          )}
        </div>
      )}
      {expand && (
        <Modal wide title="Graph explorer" onClose={() => setExpand(false)}>
          <Plot graph={graph} large full initialDimension={dimension} initialTime={t} />
        </Modal>
      )}
    </div>
  );
}
