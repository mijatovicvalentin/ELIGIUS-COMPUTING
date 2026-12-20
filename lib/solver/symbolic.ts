import nerdamer from "nerdamer";
import type { Domain, Graph, Preferences, Solution, Step } from "../types";
import { choices } from "../units";
import { asCas, callOf, mathPreview } from "../parser";
import { fast, format, math, parseSafe, symbols, tex } from "./numeric";

type Value = { text: () => string; toTeX: () => string; variables: () => string[] };
const cas = (s: string) => nerdamer(s) as unknown as Value;
const clean = (v: Value) => v.toTeX().replaceAll("\\cdot", "\\,");
function variable(x: string) {
  if (!/^[a-zA-Z]\w{0,31}$/.test(x)) throw Error("Enter one variable name.");
  return x;
}
function checked(s: string) {
  parseSafe(s, "symbol");
  if (
    /[[\];!]|(?:\b(?:solve|integrate|diff|defint|limit|simplify|expand|factor|laplace|ilt)\s*\()/i.test(
      s,
    )
  )
    throw Error("Use a scalar expression without nested solver commands.");
  return asCas(s);
}
function at(f: string, x: string, value: string) {
  return f.replace(new RegExp("\\b" + variable(x) + "\\b", "g"), () => "(" + value + ")");
}
function numberOf(s: string, prefs: Preferences) {
  try {
    return format(parseSafe(s).evaluate(), prefs);
  } catch {
    return undefined;
  }
}
function plot(f: string, x: string, prefs: Preferences, second?: string): Graph | undefined {
  const items = [f, ...(second ? [second] : [])].map((v) => at(v, x, "x"));
  try {
    if (items.some((v) => symbols(v).some((k) => k !== "x"))) return;
  } catch {
    return;
  }
  return { kind: "curve", expressions: items, min: -5, max: 5, degrees: prefs.angles === "deg" };
}
export function equation(input: string, s: string, prefs: Preferences): Solution {
  const call = callOf(s);
  const [eq, requested] = call.fn === "solve" ? call.args : [s, undefined];
  const [left, right = "0", extra] = eq.split("=");
  if (extra !== undefined || !left || !right)
    throw Error("Provide one equation with a left and right side.");
  const lhs = checked(left),
    rhs = checked(right);
  const diff = "(" + lhs + ")-(" + rhs + ")";
  const names = symbols(diff);
  const x = variable(requested || (names.includes("x") ? "x" : (names[0] ?? "x")));
  if (!names.includes(x)) throw Error("The equation must contain the requested unknown " + x + ".");
  const preview = tex(left) + "=" + tex(right);
  const reduced = cas("expand(" + diff + ")");
  const steps: Step[] = [{ title: "Collect terms on one side", math: [preview, clean(reduced) + "=0"] }];
  if (reduced.text() === "0")
    return {
      input,
      domain: "Algebra",
      title: "Identity",
      steps,
      preview,
      result: "\\text{All values in the original domain}",
    };
  const get = (expr: string) => cas("(" + expr + ")");
  const d = cas("diff(" + diff + "," + x + ")");
  const d2 = cas("diff(" + d.text() + "," + x + ")");
  if (d2.text() === "0" && d.text() !== "0") {
    const c = get(at(diff, x, "0"));
    steps.push(
      { title: "Isolate the variable term", math: ["(" + clean(d) + ")" + x + "=-(" + clean(c) + ")"] },
      {
        title: "Divide by the coefficient",
        text: "Assume the coefficient is nonzero.",
        math: [x + "=\\frac{-(" + clean(c) + ")}{" + clean(d) + "}"],
      },
    );
  } else if (!d2.variables().includes(x) && d2.text() !== "0" && !/(sin|cos|log|sqrt|abs)/.test(diff)) {
    const a = clean(get("(" + d2.text() + ")/2")),
      b = clean(get(at(d.text(), x, "0"))),
      c = clean(get(at(diff, x, "0")));
    steps.push(
      {
        title: "Identify quadratic coefficients",
        math: ["a=" + a + ",\\quad b=" + b + ",\\quad c=" + c],
      },
      {
        title: "Use the quadratic formula",
        math: [
          x + "=\\frac{-b\\pm\\sqrt{b^2-4ac}}{2a}",
          x + "=\\frac{-(" + b + ")\\pm\\sqrt{(" + b + ")^2-4(" + a + ")(" + c + ")}}{2(" + a + ")}",
        ],
      },
    );
  } else {
    const factored = cas("factor(" + diff + ")");
    steps.push({
      title: "Solve the reduced equation",
      text: "Find values that make the expression vanish.",
      math: [clean(factored) + "=0"],
    });
  }
  const solved = nerdamer("solve(" + diff + "," + x + ")") as unknown as { toArray(): Value[] };
  const roots = solved.toArray();
  if (!roots.length)
    throw Error(
      "No roots were returned. Check the equation and variable or plot the residual in Graph lab.",
    );
  const result = x + "\\in\\left\\{" + roots.map(clean).join(",\\;") + "\\right\\}";
  const nums = roots.map((r) => numberOf(r.text(), prefs));
  steps.push({ title: "Collect the solutions", math: [result] });
  if (names.length === 1 && nums.every(Boolean)) {
    const residuals = roots.map((r) => get(at(diff, x, r.text())).text());
    if (residuals.every((r) => r === "0"))
      steps.push({
        title: "Verify by substitution",
        math: roots.slice(0, 6).map((r) => "f(" + clean(r) + ")=0"),
        check: true,
      });
  }
  return {
    input,
    domain: "Algebra",
    title: "Solve for " + x,
    preview,
    steps,
    result,
    decimal: nums.every(Boolean) ? nums.join(",\\;") : undefined,
    graph: plot(diff, x, prefs),
  };
}

export function calculus(input: string, s: string, prefs: Preferences): Solution {
  const { fn, args } = callOf(s);
  const [raw, x = "x", low, high] = args;
  const f = checked(raw);
  variable(x);
  const preview = mathPreview(s);
  const steps: Step[] = [];
  let title = "",
    result = "",
    decimal: string | undefined,
    graph: Graph | undefined;
  const domain: Domain = ["laplace", "ilt"].includes(fn) ? "Differential Equations" : "Calculus";
  if (fn === "integrate" || fn === "defint") {
    if (!!low !== !!high || args.length > 4)
      throw Error("Give both limits, as in integrate(x^2, x, 0, 1).");
    title = low ? "Definite integral" : "Indefinite integral";
    const F = cas("integrate(" + f + "," + x + ")");
    if (/integrate\(/.test(F.text()))
      throw Error(
        "No symbolic antiderivative was found. Try splitting the expression into simpler terms.",
      );
    const node = fast.parse(raw);
    if (fast.isOperatorNode(node) && node.op === "*") {
      const [first, second] = node.args.map((v) => asCas(v.toString()));
      const v = cas("integrate(" + second + "," + x + ")"),
        du = cas("diff(" + first + "," + x + ")");
      if (!v.text().includes("integrate("))
        steps.push({
          title: "Apply integration by parts",
          math: [
            "\\int u\\,dv=uv-\\int v\\,du",
            "u=" + tex(first) + ",\\quad v=" + clean(v),
            "du=(" + clean(du) + ")\\,d" + x,
          ],
        });
    } else if (
      fast.isOperatorNode(node) &&
      node.op === "^" &&
      node.args[0].toString() === x &&
      node.args[1].toString() !== "-1"
    )
      steps.push({
        title: "Use the power rule",
        math: ["\\int " + x + "^n\\,d" + x + "=\\frac{" + x + "^{n+1}}{n+1}+C\\quad(n\\ne-1)"],
      });
    result = clean(F) + " + C";
    steps.push({ title: "Find an antiderivative", math: ["F(" + x + ")=" + clean(F)] });
    graph = plot(f, x, { ...prefs, angles: "rad" });
    if (low && high) {
      const l = checked(low),
        h = checked(high),
        a = cas(at(F.text(), x, l)),
        b = cas(at(F.text(), x, h));
      const answer = cas("(" + b.text() + ")-(" + a.text() + ")");
      result = clean(answer);
      decimal = numberOf(answer.text(), prefs);
      steps.push(
        {
          title: "Evaluate at the bounds",
          math: ["F(" + tex(high) + ")-F(" + tex(low) + ")", "=(" + clean(b) + ")-(" + clean(a) + ")"],
        },
        { title: "Simplify the difference", math: [result] },
      );
      const min = Number(fast.evaluate(l)),
        max = Number(fast.evaluate(h));
      if (graph?.kind === "curve" && Number.isFinite(min + max) && min !== max) {
        const pad = Math.abs(max - min) * 0.2;
        graph.min = Math.min(min, max) - pad;
        graph.max = Math.max(min, max) + pad;
        graph.shade = [Math.min(min, max), Math.max(min, max)];
        for (let i = 0; i <= 120; i++) {
          const value = fast.evaluate(f, { [x]: min + ((max - min) * i) / 120 });
          if (!Number.isFinite(value))
            throw Error(
              "The integrand is singular or non-real over these bounds. Split the interval and check one-sided limits.",
            );
        }
      }
    } else
      steps.push({
        title: "Differentiate to check",
        math: ["F'(" + x + ")=" + clean(cas("diff(" + F.text() + "," + x + ")"))],
        check: true,
      });
  } else if (fn === "diff") {
    title = "Derivative";
    const order = Number(low ?? 1);
    if (!Number.isInteger(order) || order < 1 || order > 12)
      throw Error("Use a derivative order between 1 and 12.");
    const node = fast.parse(raw);
    if (fast.isOperatorNode(node) && ["+", "-", "*", "/"].includes(node.op) && node.args.length === 2) {
      const [l, r] = node.args.map((v) => v.toString());
      const rule = (
        { "+": "u'+v'", "-": "u'-v'", "*": "u'v+uv'", "/": "\\frac{u'v-uv'}{v^2}" } as Record<
          string,
          string
        >
      )[node.op];
      steps.push(
        { title: "Separate the terms", math: ["u=" + tex(l) + ",\\quad v=" + tex(r)] },
        {
          title: "Differentiate each part",
          math: [
            "u'=" +
              clean(cas("diff(" + asCas(l) + "," + x + ")")) +
              ",\\quad v'=" +
              clean(cas("diff(" + asCas(r) + "," + x + ")")),
          ],
        },
        { title: "Combine the derivatives", math: [rule] },
      );
    } else if (fast.isFunctionNode(node)) {
      const inner = asCas(node.args[0].toString());
      steps.push({
        title: "Use the chain rule",
        math: [
          "u=" + tex(inner),
          "\\frac{d}{d" + x + "}f(u)=f'(u)\\frac{du}{d" + x + "}",
          "\\frac{du}{d" + x + "}=" + clean(cas("diff(" + inner + "," + x + ")")),
        ],
      });
    } else
      steps.push({
        title: "Differentiate with respect to " + x,
        text: "Hold all other variables constant.",
        math: [preview],
      });
    let value = f;
    for (let i = 1; i <= order; i++) {
      const derivative = cas("diff(" + value + "," + x + ")");
      value = derivative.text();
      result = clean(derivative);
      steps.push({ title: order > 1 ? "Derivative of order " + i : "Simplify", math: [result] });
    }
    graph = plot(f, x, { ...prefs, angles: "rad" }, value);
  } else {
    const map: Record<string, string> = {
      limit: "Limit",
      laplace: "Laplace transform",
      ilt: "Inverse Laplace transform",
      factor: "Factorization",
      simplify: "Simplification",
      expand: "Expansion",
    };
    title = map[fn];
    if (["limit", "laplace", "ilt"].includes(fn) && args.length !== 3)
      throw Error("Use three arguments, for example laplace(sin(t), t, s).");
    const cmd = fn + "(" + args.map((a) => checked(a)).join(",") + ")";
    const out = cas(cmd);
    if (out.text().includes(fn + "("))
      throw Error("The symbolic engine could not evaluate this expression.");
    result = clean(out);
    decimal = numberOf(out.text(), prefs);
    steps.push({ title: "Identify the expression", math: [preview] });
    if (fn === "laplace")
      steps.push({
        title: "Apply the transform definition",
        math: ["\\int_0^\\infty e^{-" + low + x + "}\\left(" + tex(raw) + "\\right)\\,d" + x],
      });
    if (fn === "limit")
      steps.push({ title: "Approach the specified point", math: [x + "\\to " + tex(low)] });
    steps.push({ title, math: [result] });
    graph = plot(f, x, { ...prefs, angles: "rad" });
  }
  return { input, title, domain, steps, result, decimal, graph, preview };
}

export function evaluateExpression(
  input: string,
  s: string,
  domain: Domain,
  prefs: Preferences,
): Solution {
  const assignment = s.match(/^(?:z|y|f\([a-z]\))\s*=\s*(.+)$/);
  const expr = assignment ? assignment[1] : s;
  const node = parseSafe(expr, "number", prefs.angles === "deg");
  const preview = (assignment ? s.split("=")[0] + "=" : "") + tex(expr);
  const steps: Step[] = [];
  const names = symbols(expr);
  const matrix = s.includes("[");
  const unitExpr =
    names.length > 0 &&
    names.every((name) => {
      try {
        fast.unit(1, name);
        return true;
      } catch {
        return false;
      }
    });
  if (/\bto\b/.test(expr) && !unitExpr)
    throw Error("Unrecognized unit. Use compatible unit names, for example 60 mile/hour to m/s.");
  if ((names.length && !matrix && !unitExpr) || assignment) {
    const value = cas(checked(expr));
    const surface = names.includes("y") || /^z\s*=/.test(s);
    const result = (assignment ? s.split("=")[0] + "=" : "") + clean(value);
    const canPlot = names.every((n) => ["x", "y", "t"].includes(n));
    const graph: Graph | undefined = canPlot
      ? {
          kind: surface ? "surface" : "curve",
          expressions: [expr],
          min: -5,
          max: 5,
          degrees: prefs.angles === "deg",
        }
      : undefined;
    steps.push(
      { title: "Identify the variables", math: [names.join(",\\quad ")] },
      { title: "Collect like terms", math: [result] },
    );
    if (graph)
      steps.push({
        title: surface ? "Sample the surface" : "Evaluate the function",
        text: "Evaluate at the origin and at unit coordinates, with time set to zero.",
        math: [0, 1].map((n) => {
          const y = parseSafe(expr, "plot", prefs.angles === "deg").evaluate({ x: n, y: n, t: 0 });
          return (
            "f(" +
            n +
            (surface ? "," + n : "") +
            ")=" +
            (Number.isFinite(y) ? format(y, prefs) : "\\text{undefined}")
          );
        }),
      });
    return {
      input,
      title: surface ? "Surface function" : "Symbolic expression",
      domain: domain === "Auto" ? "Algebra" : domain,
      steps,
      preview,
      result,
      graph,
    };
  }
  const value = node.evaluate();
  let quantity: Solution["quantity"];
  let result = format(value, prefs),
    decimal: string | undefined;
  steps.push({
    title: matrix ? "Set up the matrix operation" : "Parse the expression",
    math: [preview],
  });
  if (matrix) {
    const { fn, args } = callOf(expr);
    if (["inv", "det"].includes(fn)) {
      const m = parseSafe(args[0]).evaluate();
      if (math.isMatrix(m) && m.size().join(",") === "2,2") {
        const [[a, b], [c, d]] = m.toArray() as unknown as number[][];
        steps.push({
          title: "Calculate the determinant",
          math: ["\\det A=(" + a + ")(" + d + ")-(" + b + ")(" + c + ")=" + format(math.det(m), prefs)],
        });
        if (fn === "inv")
          steps.push({
            title: "Scale the adjugate",
            math: [
              "A^{-1}=\\frac{1}{\\det A}\\begin{bmatrix}" +
                d +
                "&-" +
                b +
                "\\\\-" +
                c +
                "&" +
                a +
                "\\end{bmatrix}",
            ],
          });
      }
    }
    if (fn === "dot" || fn === "cross")
      steps.push({
        title: "Combine the components",
        math: [
          fn === "dot"
            ? "\\mathbf a\\cdot\\mathbf b=\\sum_i a_i b_i"
            : "(\\mathbf a\\times\\mathbf b)_i=\\sum_{j,k}\\epsilon_{ijk}a_jb_k",
        ],
      });
  } else if (math.isUnit(value)) {
    const base = Object.keys(choices).find((unit) => value.equalBase(math.unit(1, unit)));
    if (base) {
      const unit = value.formatUnits();
      const list = choices[base];
      quantity = {
        symbol: "",
        unit,
        si: String(value.toNumeric(value.formatUnits())),
        choices: [...new Set([unit, ...list])],
      };
    }
    steps.push({ title: "Reduce to SI base units", math: [format(value.toSI(), prefs)] });
    if (/\bto\b/.test(expr))
      steps.push({
        title: "Check dimensional compatibility",
        text: "The source and destination share the same base dimensions.",
        math: [format(value.toSI(), prefs) + "=" + result],
        check: true,
      });
  } else if (
    !names.length &&
    !/!|(?:\b(?:log|complex|mean|sum|abs|min|max|floor|round|gcd|lcm|mod|log10)\b)/.test(expr) &&
    !(prefs.angles === "deg" && /sin|cos|tan/.test(expr))
  ) {
    try {
      const out = cas(checked(expr));
      if (
        !out.variables().length &&
        out.text().length < 300 &&
        numberOf(out.text(), { ...prefs, format: "Significant figures", precision: 64 }) ===
          format(value, { ...prefs, format: "Significant figures", precision: 64 })
      ) {
        decimal = result;
        result = clean(out);
      }
    } catch {
      /* Numeric-only functions have no symbolic representation. */
    }
  }
  steps.push({ title: matrix ? "Evaluate the operation" : "Evaluate and simplify", math: [result] });
  return {
    input,
    quantity,
    domain: matrix ? "Linear Algebra" : domain === "Auto" ? "Algebra" : domain,
    title: matrix
      ? "Matrix calculation"
      : math.isUnit(value)
        ? "Unit calculation"
        : "Numerical evaluation",
    preview,
    steps,
    result,
    decimal,
  };
}
