import { it, expect } from "vitest";
import katex from "katex";
import { catalog } from "../lib/catalog";
import { defaults, formulaSchema } from "../lib/types";
import { run } from "../lib/solver";
it("contains 120+ unique reference formulas", () =>
  expect(new Set(catalog.map((f) => f.id)).size).toBeGreaterThanOrEqual(120));
for (const f of catalog) {
  it("renders and evaluates " + f.name, () => {
    formulaSchema.parse(f);
    for (const tex of [f.tex, f.rearranged]) katex.renderToString(tex, { throwOnError: true });
    const result = run({ type: "solve", input: f.expression, domain: f.domain, settings: defaults });
    expect(result.issue?.message).toBeUndefined();
    const solution = result.solution!;
    for (const value of [solution.preview, solution.result, ...solution.steps.flatMap((s) => s.math)])
      katex.renderToString(value, { throwOnError: true });
  });
}
