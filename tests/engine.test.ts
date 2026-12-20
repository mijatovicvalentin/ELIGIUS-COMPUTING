import { describe, it, expect } from "vitest";
import { solve, run } from "../lib/solver";
import { normalize } from "../lib/parser";
import { convert } from "../lib/solver/numeric";
import { examples } from "../lib/examples";
import { defaults } from "../lib/types";
const answer = (q: string) => solve(q, "Auto", defaults);
const value = (q: string) => Number(answer(q).quantity!.si);
describe("parser and physics", () => {
  it("parses nested fractions", () => expect(answer(String.raw`\frac{\sqrt{16}}{2}`).result).toBe("2"));
  it("parses integral bounds", () =>
    expect(normalize("\\int_{0}^{1} x^2\\,dx")).toBe("integrate(x^2,x,0,1)"));
  it("converts mass and speed", () =>
    expect(value("A 3000 g ball travels at 36 km/h. Find its kinetic energy.")).toBeCloseTo(150));
  it("recovers missing givens", () =>
    expect(
      run({
        type: "solve",
        input: "A ball is launched at 20 m/s. Find the range.",
        domain: "Mechanics",
        settings: defaults,
      }).issue?.missing?.join(""),
    ).toContain("angle"));
  it("uses the ballistic solution", () =>
    expect(value("Find the range of a projectile launched at 10 m/s at 45 degrees.")).toBeCloseTo(
      100 / 9.81,
    ));
  it("solves for acceleration", () =>
    expect(value("A 3 kg object experiences a 15 N force. Find its acceleration.")).toBeCloseTo(5));
  it("uses Ohm’s law", () => expect(value(examples[8].input)).toBeCloseTo(48));
  it("converts liters", () => expect(value(examples[9].input)).toBeCloseTo(997735.51));
  it("computes photon energy", () => expect(value(examples[10].input) * 1e19).toBeCloseTo(3.973));
});
describe("math", () => {
  it("preserves arbitrary precision", () =>
    expect(answer("123456789012345678901+1").result).toBe("123456789012345678902"));
  it("solves quadratics", () => expect(answer("x^2=9").result).toContain("-3"));
  it("differentiates", () => expect(answer("diff(x^3,x)").result).toContain("x^{2}"));
  it("integrates", () => expect(answer("integrate(sin(x),x,0,pi)").result).toBe("2"));
  it("solves complex arithmetic", () => expect(answer("sqrt(-4)").result).toContain("i"));
  it("evaluates a determinant", () => expect(answer("det([1, 2; 3, 4])").result).toBe("-2"));
  it("uses degree mode", () =>
    expect(solve("sin(30)", "Auto", { ...defaults, angles: "deg" }).result).toBe("0.5"));
  it("rejects assignments", () => expect(() => answer("x=2; y=3")).toThrow());
  it("converts velocity", () => expect(convert("72", "km/h", "m/s", defaults)).toBe("20"));
  it("rejects incompatible conversions", () => expect(() => convert("7", "J", "m", defaults)).toThrow());
});
for (const e of examples)
  it(e.name, () => {
    const result = run({ type: "solve", input: e.input, domain: e.domain, settings: defaults });
    expect(result.issue).toBeUndefined();
    expect(result.solution?.steps.length).toBeGreaterThan(1);
  });
