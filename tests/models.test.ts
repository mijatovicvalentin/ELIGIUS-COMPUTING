import { it, expect, describe } from "vitest";
import { solve, run } from "../lib/solver";
import { sample } from "../lib/solver/plot";
import { defaults } from "../lib/types";
import { trajectory } from "../lib/physics/trajectory";
import { advancedCommand } from "../lib/advanced";
const solveQ = (q: string) => solve(q, "Auto", defaults);
const value = (q: string) => Number(solveQ(q).quantity!.si);

describe("additional word problems", () => {
  it("distinguishes an acceleration from a distance request", () =>
    expect(
      value("A car starts from rest and accelerates at 5 m/s^2 for 10 s. How far does it travel?"),
    ).toBeCloseTo(250));
  it("converts centimeter focal lengths", () =>
    expect(
      value("A lens has focal length 10 cm with an object distance of 30 cm. Find the image distance."),
    ).toBeCloseTo(0.15));
  it("reads THz", () =>
    expect(value("Calculate the wavelength of light with frequency 500 THz.") * 1e9).toBeCloseTo(
      599.584916,
    ));
  it("rejects incompatible quantities", () =>
    expect(() => value("A 5 kg box has a velocity of 10 m/s. Find the net force.")).toThrow());
  it("asks which variable to isolate", () =>
    expect(() =>
      value("A ball is launched at 30 m/s at 45 degrees. Find the range and time of flight."),
    ).toThrow(/multiple/));
  it("measures time falling from height", () =>
    expect(value("A 10 kg ball drops from a height of 10 m. Find the time.")).toBeCloseTo(
      Math.sqrt(20 / 9.81),
    ));
  it("handles temperature offsets", () =>
    expect(value("Calculate the pressure of 1 mol gas at 25 °C in 1 L.")).toBeCloseTo(2478957.03));
  it("retains the SI value for CGS", () => {
    const s = solve("A 4 kg object accelerates at 2 m/s². Find the force.", "Mechanics", {
      ...defaults,
      units: "CGS",
    });
    expect(s.result).toContain("800000");
    expect(s.quantity?.si).toBe("8");
  });
  it("rejects repeated measurements", () =>
    expect(() => solveQ("A mass of 3kg and a mass of 5kg accelerate at 2m/s². Find force.")).toThrow(
      /clarification/,
    ));
});
describe("plot sampling and symbolic input", () => {
  it("evaluates a multi-function time dependent surface", () => {
    const f = sample(
      { kind: "surface", min: -5, max: 5, expressions: ["a*cos(x+y-t)", "x*y"], params: { a: 3 } },
      Math.PI,
    );
    expect(f.mesh[21][21]).toBeCloseTo(-3);
    expect(f.layers?.[1][42][42]).toBeCloseTo(25);
  });
  it("integrates a circular phase trajectory", () => {
    const frame = sample({ kind: "phase", min: -5, max: 5, expressions: ["y", "-x"] }, 0);
    const last = frame.samples.at(-1)!;
    expect(Math.hypot(last.x, last.values[0]!)).toBeCloseTo(3, 6);
  });
  it("samples a derivative at a known point", () => {
    const graph = solveQ("diff(x^2,x)").graph;
    if (graph?.kind !== "curve") throw Error("Missing derivative plot");
    expect(sample(graph, 0).samples.at(-1)?.values).toEqual([25, 10]);
  });
  it("reaches ground level for elevated launches", () => {
    const { duration, vy } = trajectory(19, 1, 9.81, 10);
    expect(10 + vy * duration - (9.81 * duration ** 2) / 2).toBeCloseTo(0);
  });
  it("solves a linear ODE with an initial condition", () => {
    const g = solveQ("y'=-2y, y(0)=3").graph;
    if (g?.kind !== "curve") throw Error("No trajectory");
    expect(sample(g, 0).samples[32].values[0]).toBeCloseTo(3 * Math.exp(-2));
  });
  it("recognizes advanced expressions", () =>
    expect(advancedCommand("sympy(integrate(exp(-x^2),x))")).toBe("integrate(exp(-x^2),x)"));
  it("supports equivalent LaTeX and plain calculus", () =>
    expect(solveQ("\\frac{d}{dx} x^{4}").result).toBe(solveQ("What is the derivative of x^4?").result));
  it("retains a significant-figure approximation", () =>
    expect(
      solve("1/7", "Auto", { ...defaults, format: "Significant figures", precision: 6 }).decimal,
    ).toBe("0.142857"));
  it("normalizes miles per hour", () => expect(solveQ("60 mph to m/s").result).toContain("26.82"));
  it("rejects unknown unit symbols", () => expect(() => solveQ("5 foo to m")).toThrow());
  it("blocks unsupported operations", () => {
    for (const input of [
      "import(2)",
      "constructor(3)",
      "1/0",
      "createUnit(x)",
      "det([1, 2; 3, 4]).constructor",
    ]) {
      expect(run({ type: "solve", input, domain: "Auto", settings: defaults }).issue).toBeDefined();
    }
  });
});
