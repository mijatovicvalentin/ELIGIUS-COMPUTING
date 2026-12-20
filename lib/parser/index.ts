import { math, tex } from "../solver/numeric";
export function splitArgs(input: string, sep = ",") {
  let depth = 0,
    start = 0;
  const out: string[] = [];
  for (let i = 0; i < input.length; i++) {
    if ("([".includes(input[i])) depth++;
    if (")]".includes(input[i])) depth--;
    if (depth === 0 && input[i] === sep) {
      out.push(input.slice(start, i).trim());
      start = i + 1;
    }
  }
  out.push(input.slice(start).trim());
  return out;
}
function replaceGroups(
  source: string,
  token: string,
  count: number,
  make: (a: string, b: string) => string,
) {
  let s = source;
  for (let j = 0; j < 60; j++) {
    const idx = s.lastIndexOf(token + "{");
    if (idx < 0) break;
    let at = idx + token.length;
    const groups = [];
    for (let i = 0; i < count; i++) {
      if (s[at] !== "{") throw Error("Add braces around the arguments of " + token);
      const start = ++at;
      let depth = 1;
      while (at < s.length && depth) {
        if (s[at] === "{") depth++;
        if (s[at] === "}") depth--;
        at++;
      }
      if (depth) throw Error("Close the missing brace.");
      groups.push(s.slice(start, at - 1));
    }
    s = s.slice(0, idx) + make(groups[0], groups[1]) + s.slice(at);
  }
  return s;
}
export function normalize(raw: string) {
  let s = raw
    .trim()
    .replace(/\bmph\b/gi, "mile/hour")
    .replace(/\bkph\b/gi, "km/h")
    .replace(/\\prime/g, "'")
    .replace(/\$|\\(?:left|right|displaystyle)|\\[,!; ]/g, "")
    .replace(/\\(?:dfrac|tfrac)/g, "\\frac")
    .replace(/[−–]/g, "-")
    .replace(/×|·|\\times|\\cdot/g, "*")
    .replace(/÷|\\div/g, "/")
    .replace(/²/g, "^2")
    .replace(/³/g, "^3")
    .replace(/π|\\pi\b/g, "pi")
    .replace(/θ|\\theta/g, "theta")
    .replace(/√/g, "sqrt")
    .replace(/∞|\\infty/g, "Infinity")
    .replace(/\\(?:mathrm|operatorname|text)\{(\w+)\}/g, "$1")
    .replace(/\\(sin|cos|tan|ln|log|exp|lim|arcsin|arctan)\b/g, "$1")
    .replace(
      /\\begin\{[bp]?matrix\}([\s\S]*?)\\end\{[bp]?matrix\}/g,
      (_, a: string) => "[" + a.replaceAll("&", ",").replaceAll("\\\\", ";") + "]",
    )
    .replace(/\\frac\{d\}\{d([a-z])\}/gi, "d/d$1 ")
    .replace(/\bln\b/g, "log")
    .replace(/\barc(sin|cos|tan)\b/g, "a$1");
  s = replaceGroups(s, "\\frac", 2, (a, b) => "((" + a + ")/(" + b + "))");
  s = replaceGroups(s, "\\sqrt", 1, (a) => "sqrt(" + a + ")");
  const integral = s.match(
    /^(?:\\int|∫)(?:_\s*(?:\{([^}]+)\}|([-\w.]+))\s*\^\s*(?:\{([^}]+)\}|([-\w.]+)))?\s*(.+?)\s*d\s*([a-z])$/i,
  );
  if (integral)
    s =
      "integrate(" +
      integral[5] +
      "," +
      integral[6] +
      (integral[1] || integral[2]
        ? "," + (integral[1] || integral[2]) + "," + (integral[3] || integral[4])
        : "") +
      ")";
  s = s
    .replace(/\{/g, "(")
    .replace(/\}/g, ")")
    .replace(/\b(sin|cos|tan|log|exp)\s+([a-zA-Z0-9.]+)/g, "$1($2)")
    .replace(
      /^(?:differentiate|derivative of)\s+(.+?)(?:\s+with respect to ([a-z]))?$/i,
      (_, a, b) => "diff(" + a + "," + (b || "x") + ")",
    )
    .replace(/^d\/d([a-z])\s*(.+)$/i, "diff($2,$1)")
    .replace(
      /^(?:integrate|integral of)\s+(.+?)\s*(?:d([a-z]))?\s+from\s+(.+?)\s+to\s+(.+)$/i,
      (_, a, b, c, d) => "integrate(" + a + "," + (b || "x") + "," + c + "," + d + ")",
    )
    .replace(
      /^(?:integrate|integral of)\s+(.+?)(?:\s*d([a-z]))?$/i,
      (_, a, b) => "integrate(" + a + "," + (b || "x") + ")",
    )
    .replace(/^solve\s+(.+?)\s+for\s+([a-z]\w*)$/i, "solve($1,$2)")
    .replace(/^solve\s+/i, "")
    .replace(/(\d+(?:\.\d+)?)°/g, "($1 deg)")
    .replaceAll("Ω", "ohm")
    .replaceAll("²", "^2")
    .replaceAll("**", "^");
  return s.trim();
}
export function callOf(s: string) {
  const m = s.match(/^([a-zA-Z]\w*)\s*\((.*)\)$/s);
  return m ? { fn: m[1], args: splitArgs(m[2]) } : { fn: "", args: [] as string[] };
}
export function mathPreview(s: string): string {
  const {
    fn,
    args: [a, x, l, u],
  } = callOf(s);
  if (fn === "solve") return mathPreview(a);
  if (fn === "diff")
    return (
      "\\frac{d" +
      (l ? "^{" + tex(l) + "}" : "") +
      "}{d" +
      (x || "x") +
      (l ? "^{" + tex(l) + "}" : "") +
      "}\\left(" +
      tex(a) +
      "\\right)"
    );
  if (fn === "integrate" || fn === "defint")
    return (
      "\\int" + (l && u ? "_{" + tex(l) + "}^{" + tex(u) + "}" : "") + " " + tex(a) + "\\,d" + (x || "x")
    );
  if (fn === "limit") return "\\lim_{" + x + "\\to " + tex(l) + "}" + tex(a);
  if (s.includes("="))
    return s
      .split("=")
      .map((el) => tex(el))
      .join(" = ");
  return tex(s);
}
export function asCas(s: string) {
  const tree = math.parse(s);
  return tree.toString({ implicit: "show", parenthesis: "auto" });
}
