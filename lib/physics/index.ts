import { trajectory } from "./trajectory";
import type { Domain, Preferences, Solution, Step } from "../types";
import { givenTex, identify, NeedInput, tidy, type Givens } from "../parser/physics";
import { choices, convert, fast, preferred, unitTex } from "../solver/numeric";
import { constants, rules, vars, type Key } from "./model";

function measurement(k: Key, n: number, prefs: Preferences) {
  if (!Number.isFinite(n))
    throw Error("No finite real solution. Check the signs and denominators of the given quantities.");
  const [, symbol, unit] = vars[k],
    target = preferred(unit, prefs);
  return {
    result: symbol + " = " + convert(String(n), unit, target, prefs) + "\\," + unitTex(target),
    quantity: { symbol, unit, si: String(n), choices: choices[unit] ?? [unit] },
  };
}
function missing(detected: string[], keys: Key[]): never {
  throw new NeedInput({
    message: "I need a little more information to solve this problem.",
    detected,
    missing: keys.map((k) => vars[k][0] + " (" + vars[k][2] + ")"),
  });
}
function projectile(input: string, data: ReturnType<typeof identify>, prefs: Preferences): Solution {
  const { givens: g, detected, target } = data;
  if (!target || !["R", "T", "H"].includes(target))
    throw new NeedInput({
      message: "Which projectile quantity should I find?",
      detected,
      missing: ["Ask for horizontal range, maximum height or time of flight."],
    });
  if (!g.v || !g.angle)
    missing(
      detected,
      (["v", "angle"] as Key[]).filter((k) => !g[k]),
    );
  if (
    /drag|wind|air resistance/i.test(input) &&
    !/(?:no|ignore|without|neglect|ignoring|negligible)\s+(?:air resistance|drag|wind)/i.test(input)
  )
    throw new NeedInput({
      message: "The ballistic model assumes negligible drag and wind.",
      detected,
      missing: ["Remove drag or wind to apply the vacuum model."],
    });
  const speed = g.v.n,
    angle = g.angle.n,
    gravity = g.g?.n ?? 9.81,
    height = g.h?.n ?? 0;
  if (speed <= 0 || gravity <= 0 || height < 0 || angle < 0 || angle > Math.PI / 2)
    throw Error(
      "Use a positive speed and gravity, a nonnegative height and a launch angle from 0° to 90°.",
    );
  if (!g.g) g.g = { n: gravity, raw: "standard" };
  const { duration, range, peak } = trajectory(speed, angle, gravity, height);
  const v = tidy(speed),
    theta = tidy((angle * 180) / Math.PI) + "^\\circ",
    acc = tidy(gravity),
    h = tidy(height);
  const T = "\\frac{v_0\\sin\\theta+\\sqrt{(v_0\\sin\\theta)^2+2gh_0}}{g}";
  const subT =
    "\\frac{" +
    v +
    "\\sin " +
    theta +
    "+\\sqrt{(" +
    v +
    "\\sin " +
    theta +
    ")^2+2(" +
    acc +
    ")(" +
    h +
    ")}}{" +
    acc +
    "}";
  const formulas = {
    R: [
      height ? "v_0\\cos\\theta\\,T" : "\\frac{v_0^2 \\sin(2\\theta)}{g}",
      height
        ? v + "\\cos(" + theta + ")\\cdot " + subT
        : "\\frac{" + v + "^2 \\sin(2\\times " + theta + ")}{" + acc + "}",
    ],
    H: [
      "h_0+\\frac{v_0^2\\sin^2\\theta}{2g}",
      h + "+\\frac{" + v + "^2\\sin^2(" + theta + ")}{2(" + acc + ")}",
    ],
    T: [
      height ? T : "\\frac{2v_0\\sin\\theta}{g}",
      height ? subT : "\\frac{2(" + v + ")\\sin(" + theta + ")}{" + acc + "}",
    ],
  };
  const id = target as keyof typeof formulas,
    [law, sub] = formulas[id];
  const n = { R: range, H: peak, T: duration }[id];
  const measured = measurement(target, n, prefs),
    label = vars[target][0];
  const steps: Step[] = [
    { title: "Identify known values", math: givenTex(g, true).map((m) => m.replace(/^h /, "h_0 ")) },
    {
      title: target === "R" ? "Apply the range formula" : "Apply the kinematic equations",
      text: height
        ? "Account for the initial height and assume no air resistance."
        : "Assume level ground and negligible air resistance.",
      math: [...(height && target === "R" ? ["T=" + T] : []), id + " = " + law],
    },
    { title: "Substitute values", math: [id + " = " + sub] },
    {
      title: "Simplify and evaluate",
      math: [
        ...(target === "R" && !height
          ? [
              "R \\approx \\frac{" +
                tidy(speed ** 2) +
                " \\times " +
                Number(Math.sin(2 * angle).toPrecision(5)) +
                "}{" +
                acc +
                "}",
            ]
          : []),
        measured.result.replace(" = ", " \\approx "),
      ],
    },
    {
      title: "Dimensional check",
      text:
        label[0].toUpperCase() +
        label.slice(1) +
        " has units of " +
        (target === "T" ? "time." : "length."),
      math: [
        target === "T"
          ? "\\frac{\\mathrm{m/s}}{\\mathrm{m/s^2}}=\\mathrm{s}"
          : "\\frac{(\\mathrm{m/s})^2}{\\mathrm{m/s^2}}=\\mathrm{m}",
      ],
      check: true,
    },
  ];
  return {
    input,
    domain: "Mechanics",
    title: "Projectile motion",
    steps,
    preview:
      givenTex(g, true)
        .filter((t) => !t.startsWith("g ="))
        .join(",\\quad ") +
      ",\\quad " +
      id +
      " =\\,?",
    exact: id + "=" + sub + "\\," + unitTex(vars[id][2]),
    ...measured,
    graph: { kind: "projectile", speed, angle, gravity, height },
  };
}

function formTex(expr: string, data?: Givens) {
  return fast
    .parse(expr)
    .toTex({
      parenthesis: "auto",
      handler: (node: import("mathjs").MathNode) => {
        if (fast.isSymbolNode(node) && Object.hasOwn(vars, node.name)) {
          const key = node.name as Key;
          return data ? "(" + tidy(data[key]!.n) + ")" : vars[key][1];
        }
      },
    })
    .replaceAll("\\cdot", "\\,");
}
export function solvePhysics(input: string, domain: Domain, prefs: Preferences): Solution {
  const data = identify(input, prefs);
  if (data.projectile) return projectile(input, data, prefs);
  const { givens: g, target, detected } = data;
  if (!target)
    throw new NeedInput({
      message: "Which quantity do you want to calculate?",
      detected,
      missing: ["Specify one target, such as “find the force”."],
    });
  const options = rules
    .flatMap((rule) => {
      const expr = rule.forms[target];
      if (!expr || !rule.match.test(input)) return [];
      const need = (expr.match(/[A-Za-z]+/g) ?? []).filter((k) => Object.hasOwn(vars, k)) as Key[];
      const absent = need.filter((k) => !g[k] && !constants[k]);
      const used = need.filter((k) => g[k]);
      return [
        {
          rule,
          expr,
          need,
          absent,
          score:
            used.length * 5 -
            absent.length * 8 +
            (domain === rule.domain ? 1 : 0) +
            (rule.match.test(input.split(/\b(?:find|what|determine)\b/i)[0]) ? 1 : 0),
        },
      ];
    })
    .sort((a, b) => b.score - a.score);
  if (!options.length)
    throw new NeedInput({
      message: "I couldn’t match a governing equation for " + vars[target][0] + ".",
      detected,
      missing: ["Describe the model and givens, or enter its equation directly."],
    });
  const { rule, expr, need, absent } = options[0];
  if (absent.length) missing(detected, absent);
  const unused = (Object.keys(g) as Key[]).filter(
    (k) => !need.includes(k) && !(rule.title === "Free fall" && k === "m"),
  );
  if (unused.length)
    throw new NeedInput({
      message: "Some measurements do not fit " + rule.title.toLowerCase() + ".",
      detected,
      missing: unused.map((k) => "Clarify the role of " + g[k]!.raw),
    });
  const chosen: Givens = {};
  const scope: Record<string, import("mathjs").Unit> = {};
  for (const key of need) {
    const value = g[key] ?? { n: constants[key]!, raw: "constant" };
    if (
      ["m", "wave", "r", "volume", "area", "res", "n", "temp", "period", "f", "g"].includes(key) &&
      value.n <= 0
    )
      throw Error("Use a positive " + vars[key][0] + " in this model.");
    chosen[key] = value;
    scope[key] = fast.unit(value.n, vars[key][2]);
  }
  const [, sym, unit] = vars[target];
  const evaluated = fast.evaluate(expr, scope);
  if (!fast.isUnit(evaluated) || !evaluated.equalBase(fast.unit(1, unit)))
    throw Error("The units do not balance. Check each measurement.");
  const value = evaluated.toNumber(unit);
  const measured = measurement(target, value, prefs);
  const sub = sym + " = " + formTex(expr, chosen);
  const conversions = need.filter((k) => g[k] && g[k]?.raw !== "rest").map((k) => g[k]!.raw);
  const steps: Step[] = [
    {
      title: "Identify known values",
      math: givenTex(chosen),
      text: conversions.length ? "Express " + conversions.join(", ") + " in SI units." : "Use SI units.",
    },
    { title: "Apply " + rule.title, math: [rule.law], text: rule.note },
    { title: "Isolate " + vars[target][0], math: [sym + " = " + formTex(expr)] },
    { title: "Substitute and evaluate", math: [sub, measured.result] },
    {
      title: "Dimensional check",
      math: ["[" + sym + "] = " + unitTex(evaluated.toSI().formatUnits()) + " = " + unitTex(unit)],
      text: "The calculated dimensions match " + vars[target][0] + ".",
      check: true,
    },
  ];
  return {
    input,
    domain: rule.domain,
    title: rule.title,
    preview: givenTex(g).join(",\\quad ") + ",\\quad " + sym + " =\\,?",
    steps,
    exact: sub + "\\," + unitTex(unit),
    ...measured,
  };
}
