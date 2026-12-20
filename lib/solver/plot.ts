import type { Frame, Graph } from "../types";
import { parseSafe, symbols } from "./numeric";
import { normalize } from "../parser";
let previous = "";
let funcs: ReturnType<ReturnType<typeof parseSafe>["compile"]>[] = [];
export function sample(graph: Exclude<Graph, { kind: "projectile" }>, time: number): Frame {
  const { expressions, min, max, params, kind, degrees } = graph;
  if (max <= min || !Number.isFinite(max - min)) throw Error("Maximum must exceed minimum.");
  const id = JSON.stringify([expressions, degrees, Object.keys(params ?? {})]);
  if (id !== previous) {
    funcs = expressions.map((raw) => {
      const s = normalize(raw);
      const unbound = symbols(s).filter(
        (k) => !["x", "y", "t"].includes(k) && !Object.hasOwn(params ?? {}, k),
      );
      if (unbound.length) throw Error("Unbound plot variable: " + unbound.join(", "));
      return parseSafe(s, "plot", degrees).compile();
    });
    previous = id;
  }
  const scope = { ...params, x: 0, y: 0, t: time };
  const frame: Frame = { samples: [], mesh: [], vectors: [] };
  const at = (i: number, n: number) => min + ((max - min) * i) / n;
  const read = (i: number) => {
    const value = funcs[i].evaluate(scope);
    return Number.isFinite(value) && Math.abs(value) < 1e16 ? Number(value) : NaN;
  };
  if (kind === "curve") {
    for (let i = 0; i <= 320; i++) {
      scope.x = at(i, 320);
      frame.samples.push({
        x: scope.x,
        values: funcs.map((_, j) => {
          const v = read(j);
          return Number.isFinite(v) ? v : null;
        }),
      });
    }
    if (!frame.samples.some((s) => s.values.some((v) => v !== null)))
      throw Error("No finite real values on this interval.");
  } else if (kind === "surface") {
    frame.layers = funcs.map((_, idx) => {
      const mesh: number[][] = [];
      for (let i = 0; i <= 42; i++) {
        scope.y = at(i, 42);
        const row: number[] = [];
        for (let j = 0; j <= 42; j++) {
          scope.x = at(j, 42);
          row.push(read(idx));
        }
        mesh.push(row);
      }
      return mesh;
    });
    frame.mesh = frame.layers[0];
    if (!frame.mesh.some((row) => row.some(Number.isFinite)))
      throw Error("No real surface over this domain.");
  } else {
    if (funcs.length !== 2) throw Error("Supply two components.");
    for (let i = 0; i <= 16; i++)
      for (let j = 0; j <= 16; j++) {
        scope.x = at(i, 16);
        scope.y = at(j, 16);
        frame.vectors.push([scope.x, scope.y, read(0), read(1)]);
      }
    if (kind === "phase") {
      const dt = 0.012,
        flow = (x: number, y: number) => {
          scope.x = x;
          scope.y = y;
          return [read(0) * dt, read(1) * dt];
        };
      let x = (max - min) * 0.3,
        y = 0;
      for (let i = 0; i < 1200; i++) {
        frame.samples.push({ x, values: [y] });
        const [u, v] = flow(x, y),
          [a, b] = flow(x + u / 2, y + v / 2),
          [c, d] = flow(x + a / 2, y + b / 2),
          [e, f] = flow(x + c, y + d);
        x += (u + 2 * a + 2 * c + e) / 6;
        y += (v + 2 * b + 2 * d + f) / 6;
        if (!Number.isFinite(x + y) || x > max || x < min || y > max || y < min) break;
      }
    }
  }
  return frame;
}
