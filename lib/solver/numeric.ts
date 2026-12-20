import { unitTex } from "../units";
export { unitTex, choices, preferred } from "../units";
import { create, all, type MathNode } from "mathjs";
import type { Preferences } from "../types";

export const math = create(all, { number: "BigNumber", precision: 82, predictable: false });
export const fast = create(all, { number: "number" });
export function format(value: unknown, prefs: Preferences): string {
  if (math.isMatrix(value)) return format(value.toArray(), prefs);
  if (Array.isArray(value))
    return (
      "\\begin{bmatrix}" +
      value
        .map((row) =>
          Array.isArray(row) ? row.map((v) => format(v, prefs)).join("&") : format(row, prefs),
        )
        .join(Array.isArray(value[0]) ? "\\\\" : "&") +
      "\\end{bmatrix}"
    );
  if (math.isComplex(value))
    return (
      format(value.re, prefs) + (value.im < 0 ? " - " : " + ") + format(Math.abs(value.im), prefs) + "i"
    );
  if (math.isUnit(value))
    return format(value.toNumeric(value.formatUnits()), prefs) + "\\;" + unitTex(value.formatUnits());
  if (typeof value !== "number" && !math.isBigNumber(value))
    throw Error("Expected a finite number, complex value, unit or matrix.");
  const n = math.bignumber(value);
  if (!n.isFinite()) throw Error("The result is undefined. Check the domain and any zero denominators.");
  const sig = prefs.format === "Significant figures";
  const places = prefs.precision;
  const scientific = !n.isZero() && (n.e >= 10 || n.e < -(sig ? 4 : places));
  const result = scientific
    ? n.toExponential(sig ? places - 1 : places)
    : sig
      ? n.toPrecision(places)
      : n.toFixed(places);
  return (sig ? result : result.replace(/(\.\d*?[1-9])0+(?=e|$)|\.0+(?=e|$)/, "$1")).replace(
    /e\+?(-?\d+)/,
    "\\times 10^{$1}",
  );
}
export function convert(value: string, from: string, to: string, prefs: Preferences) {
  return format(math.unit(math.bignumber(value), from).toNumeric(to), prefs);
}
const functions = new Set(
  "sin cos tan sec csc cot asin acos atan atan2 sinh cosh tanh asinh acosh atanh sqrt cbrt nthRoot abs exp log log2 log10 pow floor ceil round sign min max mod factorial gamma sum mean median std variance gcd lcm det inv transpose trace cross dot norm eigs lusolve rank conj re im arg complex diag size simplify factor expand diff integrate defint limit laplace ilt solve".split(
    " ",
  ),
);
export function parseSafe(
  input: string,
  mode: "number" | "symbol" | "plot" = "number",
  degrees = false,
) {
  if (
    !input.trim() ||
    input.length > 1600 ||
    /[{}"'":#`\\]|__|\b(?:constructor|prototype|import|evaluate|parse|config|createUnit|resolve|random|Infinity|NaN)\b/i.test(
      input,
    )
  )
    throw Error(
      "Enter a single mathematical expression. Scripts, assignments and property access are disabled.",
    );
  if (/(?:!{2,}|\^\s*\d{6,}|\d{5,}\s*!)/.test(input))
    throw Error("This expression exceeds the size limit.");
  const node = fast.parse(input);
  let count = 0;
  node.traverse((n) => {
    if (
      ++count > 400 ||
      ![
        "ConstantNode",
        "SymbolNode",
        "FunctionNode",
        "OperatorNode",
        "ParenthesisNode",
        "ArrayNode",
      ].includes(n.type)
    )
      throw Error("Use numbers, variables and mathematical operations only.");
    if (n.type === "FunctionNode" && !functions.has((n as MathNode & { name: string }).name))
      throw Error("Unknown function. Use standard names such as sin, sqrt, diff or integrate.");
  });
  const parser = mode === "number" ? math : fast;
  const tree = parser.parse(input);
  if (!degrees || /\b(?:rad|deg)\b/.test(input)) return tree;
  return tree.transform((n) => {
    if (parser.isFunctionNode(n) && ["sin", "cos", "tan", "sec", "csc", "cot"].includes(n.fn.name))
      return new parser.FunctionNode(n.fn, [
        new parser.OperatorNode("*", "multiply", [n.args[0], parser.parse("pi/180")]),
      ]);
    if (parser.isFunctionNode(n) && ["asin", "acos", "atan", "atan2"].includes(n.fn.name))
      return new parser.OperatorNode("*", "multiply", [n, parser.parse("180/pi")]);
    return n;
  });
}
export function tex(input: string) {
  return parseSafe(input, "number")
    .toTex({ parenthesis: "auto", implicit: "hide" })
    .replaceAll("\\cdot", "\\,");
}
export function symbols(input: string) {
  const names = new Set<string>();
  parseSafe(input, "symbol").traverse((n, _p, parent) => {
    if (
      fast.isSymbolNode(n) &&
      !(fast.isFunctionNode(parent) && parent.fn === n) &&
      !["e", "pi", "i", "Infinity"].includes(n.name)
    )
      names.add(n.name);
  });
  return [...names];
}
