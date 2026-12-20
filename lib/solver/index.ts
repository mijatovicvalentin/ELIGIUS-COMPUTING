import type { Answer, Job, Solution, Domain, Preferences } from "../types";
import { solutionSchema } from "../types";
import { solvePhysics } from "../physics";
import { normalize, mathPreview, callOf } from "../parser";
import { NeedInput, identify, givenTex, isWord } from "../parser/physics";
import { calculus, equation, evaluateExpression } from "./symbolic";
import { ode } from "./ode";
import { convert } from "./numeric";
import { advancedCommand } from "../advanced";
import { sample } from "./plot";
export function solve(input: string, domain: Domain, settings: Preferences): Solution {
  if (!input.trim()) throw Error("Enter a problem first.");
  if (input.length > 4000) throw Error("Keep your problem under 4,000 characters.");
  const prompt = input
    .trim()
    .replace(
      /^(?:what is|find|calculate|compute|evaluate)\s+(?:the\s+)?(?=derivative\b|integral\b|[\d(]|[a-z]\s*[+*/^=])/i,
      "",
    )
    .replace(/\?$/, "");
  if (isWord(prompt)) return solvePhysics(input, domain, settings);
  const s = normalize(prompt.replace(/^convert\s+/i, ""));
  if (/y['′]/.test(s)) return ode(s, settings);
  const { fn } = callOf(s);
  if (
    ["diff", "integrate", "defint", "laplace", "ilt", "limit", "simplify", "factor", "expand"].includes(
      fn,
    )
  )
    return calculus(input, s, settings);
  if (fn === "solve" || (s.includes("=") && !/^(?:z|y|f\([a-z]\))\s*=/.test(s)))
    return equation(input, s, settings);
  return evaluateExpression(input, s, domain, settings);
}
export function run(job: Job): Answer {
  try {
    if (job.type === "sample") return { frame: sample(job.graph, job.time) };
    if (job.type === "convert") return { converted: convert(job.value, job.from, job.to, job.settings) };
    const { input, domain, settings } = job;
    if (job.type === "preview") {
      const advanced = advancedCommand(input);
      if (advanced) {
        const raw = advanced;
        if (raw.includes("'")) return { preview: advanced };
        const { fn, args } = callOf(raw);
        if (fn === "integrate") {
          const [f, x, lower, upper] = args;
          const bound = (v: string) =>
            v === "oo" ? "\\infty" : v === "-oo" ? "-\\infty" : mathPreview(v);
          return {
            preview:
              "\\int" +
              (lower && upper ? "_{" + bound(lower) + "}^{" + bound(upper) + "}" : "") +
              mathPreview(f) +
              "\\,d" +
              mathPreview(x),
          };
        }
        if (args.length)
          return {
            preview:
              "\\operatorname{" +
              fn.replaceAll("_", "\\_") +
              "}\\left(" +
              args.map((a) => mathPreview(a)).join(",") +
              "\\right)",
          };
      }
      if (isWord(input)) {
        const d = identify(input, settings);
        return { preview: givenTex(d.givens, d.projectile).join(",\\quad ") };
      }
      if (/y['′]/.test(input)) return { preview: input };
      return { preview: mathPreview(normalize(input)) };
    }
    const result = solutionSchema.safeParse(solve(input, domain, settings));
    if (!result.success)
      throw Error("This solution is too large to display. Try splitting the calculation.");
    return { solution: result.data };
  } catch (err) {
    if (err instanceof NeedInput) return { issue: err.issue };
    return {
      issue: {
        message:
          err instanceof Error
            ? err.message.slice(0, 320)
            : "Check the expression, units and variable names.",
      },
    };
  }
}
