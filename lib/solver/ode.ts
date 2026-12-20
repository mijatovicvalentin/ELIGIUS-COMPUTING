import type { Preferences, Solution, Step } from "../types";
import { parseSafe, tex } from "./numeric";

function linearCoefficients(left: string) {
  const converted = left.replace(/y''/g, "a").replace(/y'/g, "b").replace(/y/g, "c");
  if (
    !/^[\s.\dabc+\-*/()]+$/.test(converted) ||
    /[abc]\s*[*\/]|\/\s*[abc(]|[abc]\s*[abc]/.test(converted)
  )
    throw Error("Use a linear equation with constant coefficients, for example y'' + 3y' + 2y = 0.");
  const node = parseSafe(converted, "symbol");
  const at = (a: number, b: number, c: number) => Number(node.evaluate({ a, b, c }));
  const k = at(0, 0, 0);
  const a = at(1, 0, 0) - k,
    b = at(0, 1, 0) - k,
    c = at(0, 0, 1) - k;
  if (![k, a, b, c].every(Number.isFinite) || Math.abs(at(2, 3, 5) - 2 * a - 3 * b - 5 * c - k) > 1e-8)
    throw Error("Use constant linear coefficients.");
  return { a, b, c, k };
}
export function ode(input: string, prefs: Preferences): Solution {
  const [eq, ...conditions] = input
    .replaceAll("′", "'")
    .split(/[,;]/)
    .map((v) => v.trim());
  const [left, right] = eq.split("=");
  if (!right) throw Error("Include both sides of the differential equation.");
  const { a, b, c, k } = linearCoefficients("(" + left + ")-(" + right + ")");
  const force = -k;
  if (!Number.isFinite(force) || (!a && !b) || (force && !c))
    throw Error(
      "Use a first- or second-order linear ODE with constant coefficients and a constant right side. For zero y coefficient, use a zero right side.",
    );
  const cond: Record<string, number> = {};
  for (const item of conditions) {
    const m = item.replaceAll(" ", "").match(/^y('?)\(0\)=([-+\d.e]+)$/);
    if (!m || !Number.isFinite(+m[2]))
      throw Error("Use numeric conditions at t = 0, such as y(0)=1, y'(0)=0.");
    cond[m[1] ? "v" : "y"] = Number(m[2]);
  }
  if (
    conditions.length &&
    (cond.y === undefined || (a && cond.v === undefined) || (!a && cond.v !== undefined))
  )
    throw Error(
      a
        ? "Supply both y(0) and y'(0), or omit the initial conditions."
        : "Supply only y(0), or omit the initial condition.",
    );
  const part = force ? force / c : 0;
  let A = cond.y - part,
    B = 0;
  const disc = b * b - 4 * a * c;
  const first = a ? (-b + Math.sqrt(Math.max(0, disc))) / (2 * a) : -c / b;
  const second = a ? (-b - Math.sqrt(Math.max(0, disc))) / (2 * a) : 0;
  const w = Math.sqrt(Math.max(0, -disc)) / (2 * Math.abs(a));
  const roots = a
    ? disc < 0
      ? first + " \\pm " + w + "i"
      : first + ",\\quad " + second
    : String(first);
  const expo = (r: number) => "exp((" + r + ")*t)";
  let f = expo(first),
    g = "";
  if (a) {
    if (disc > 0) {
      B = (cond.v - A * first) / (second - first);
      A -= B;
      g = expo(second);
    } else if (disc === 0) {
      B = cond.v - A * first;
      g = "t*" + f;
    } else {
      B = (cond.v - first * A) / w;
      g = f + "*sin(" + w + "*t)";
      f += "*cos(" + w + "*t)";
    }
  }
  const combine = (x: string, y: string) =>
    (part ? part + "+" : "") + x + "*" + f + (a ? "+" + y + "*" + g : "");
  const general = combine("C1", "C2");
  const preview = left + "=" + right;
  const steps: Step[] = [
    {
      title: "Form the characteristic equation",
      text: "Substitute an exponential trial solution into the homogeneous equation.",
      math: ["y=e^{rt}", tex((a ? a + "*r^2+" : "") + b + "*r+(" + c + ")") + "=0"],
    },
    {
      title: "Find the characteristic roots",
      text: !a
        ? "First-order decay or growth."
        : disc < 0
          ? "A complex pair gives oscillatory motion."
          : disc
            ? "Two distinct exponential modes."
            : "For a repeated root, multiply the second mode by time.",
      math: ["r\\approx " + roots],
    },
    {
      title: "Combine the independent modes",
      text: part ? "Add the constant particular solution." : "Use one arbitrary constant per mode.",
      math: ["y(t)=" + tex(general)],
    },
  ];
  const display = (n: number) => String(Number(n.toPrecision(Math.min(14, prefs.precision + 3))));
  if (conditions.length)
    steps.push({
      title: "Apply the initial conditions",
      math: ["C_1\\approx " + display(A) + (a ? ",\\quad C_2\\approx " + display(B) : "")],
    });
  const result = "y(t)\\approx " + tex(conditions.length ? combine(display(A), display(B)) : general);
  return {
    input,
    domain: "Differential Equations",
    title: "Linear differential equation",
    steps,
    preview,
    result,
    graph: conditions.length
      ? {
          kind: "curve",
          min: 0,
          max: 10,
          expressions: [combine(String(A), String(B)).replaceAll(/\bt\b/g, "x")],
        }
      : undefined,
  };
}
