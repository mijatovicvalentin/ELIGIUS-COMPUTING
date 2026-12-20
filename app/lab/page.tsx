"use client";
import { useState } from "react";
import {
  Activity,
  Atom,
  Box,
  ChartSpline,
  Grid3X3,
  MoveUpRight,
  Orbit,
  Plus,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { Plot } from "@/components/graph";
import { MathText, ProblemError, Select, Steps } from "@/components/ui";
import { useApp } from "@/components/shell";
import { repository, entryFor } from "@/lib/db";
import { compute } from "@/lib/client";
import type { Answer, Graph } from "@/lib/types";
const modes = [
  ["3D space", Box],
  ["2D curves", ChartSpline],
  ["Projectile", MoveUpRight],
  ["Vector field", Activity],
  ["Phase portrait", Orbit],
  ["Matrix & vector", Grid3X3],
] as const;
type Mode = (typeof modes)[number][0];
const presets = [
  {
    name: "Radial wave",
    expr: "a*cos(k*sqrt(x^2+y^2)-b*t)*exp(-d*(x^2+y^2))",
    detail:
      "A circular wave with a Gaussian amplitude envelope. Change the wave number or angular frequency to reshape the wavefronts.",
  },
  {
    name: "Free quantum packet",
    expr: "exp(-((x-b*t)^2+y^2)/(a^2+(t/a)^2))/(pi*(a^2+(t/a)^2))",
    detail:
      "Probability density of a normalized free Gaussian wave packet in two dimensions. In natural units ℏ = m = 1, a sets the initial width and b is the horizontal velocity.",
  },
  {
    name: "Standing membrane",
    expr: "a*sin(pi*(x+5)/5)*sin(pi*(y+5)/5)*cos(b*t)",
    detail:
      "A standing wave on a square membrane. The edges at ±5 and the central nodal lines remain stationary.",
  },
  {
    name: "Two-source interference",
    expr: "cos(k*sqrt((x-a)^2+y^2)-b*t)+cos(k*sqrt((x+a)^2+y^2)-b*t)",
    detail:
      "Two equal-amplitude coherent waves from sources at (±a, 0). The sum shows interference without geometric attenuation.",
  },
  {
    name: "Softened potential",
    expr: "-a/sqrt((x-2*cos(t))^2+(y-2*sin(t))^2+0.5)",
    detail:
      "A softened inverse-distance potential from a mass following a prescribed circular path. This shows potential, not a spacetime metric.",
  },
];
function Slider({
  name,
  value,
  min,
  max,
  step,
  onChange,
  unit = "",
}: {
  name: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  unit?: string;
}) {
  return (
    <label className="slider">
      <span className="row">
        {name}
        <strong>
          {value} {unit}
        </strong>
      </span>
      <input
        aria-label={name}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}
const operations: Record<string, string> = {
  Determinant: "det",
  Inverse: "inv",
  Transpose: "transpose",
  Trace: "trace",
  "Euclidean norm": "norm",
  "Dot product": "dot",
  "Cross product": "cross",
  "Matrix product": "*",
  "Linear system": "lusolve",
};
function MatrixLab() {
  const [op, operation] = useState("Determinant"),
    [a, setA] = useState("[2, 1; 5, 3]"),
    [b, setB] = useState("[1, 0; 0, 1]"),
    [answer, set] = useState<Answer>(),
    [busy, wait] = useState(false);
  const two = ["dot", "cross", "*", "lusolve"].includes(operations[op]);
  const { settings, toast } = useApp();
  const expr =
    operations[op] === "*"
      ? "(" + a + ") * (" + b + ")"
      : operations[op] + "(" + a + (two ? ", " + b : "") + ")";
  return (
    <div className="lab-grid">
      <div className="card padded stack">
        <h2>
          <Grid3X3 />
          Operations
        </h2>
        <Select
          label="Operation"
          options={Object.keys(operations)}
          value={op}
          onChange={(v) => {
            operation(v);
            set(undefined);
            const vectors = /product/.test(v) && v !== "Matrix product";
            setA(vectors ? "[1,2,3]" : "[2,1;5,3]");
            setB(vectors ? "[4,5,6]" : v === "Linear system" ? "[3,8]" : "[1,0;0,1]");
          }}
        />
        <label>
          Input A
          <input
            value={a}
            onChange={(e) => {
              setA(e.target.value);
              set(undefined);
            }}
          />
        </label>
        {two && (
          <label>
            Input B
            <input
              value={b}
              onChange={(e) => {
                setB(e.target.value);
                set(undefined);
              }}
            />
          </label>
        )}
        <p className="subtext">Use commas between entries and semicolons between matrix rows.</p>
        <button
          className="btn primary"
          disabled={busy}
          onClick={async () => {
            wait(true);
            const response = await compute({
              type: "solve",
              input: expr,
              settings,
              domain: "Linear Algebra",
            });
            set(response);
            wait(false);
            if (response.solution)
              try {
                await repository.put(entryFor(response.solution));
              } catch {
                toast("Could not save this calculation on this device.");
              }
          }}
        >
          Calculate
        </button>
      </div>
      <div className="card padded">
        <h2>Result</h2>
        {answer?.solution ? (
          <>
            <MathText className="card-math mt-6" tex={answer.solution.result} />
            <Steps steps={answer.solution.steps} />
          </>
        ) : answer?.issue ? (
          <ProblemError issue={answer.issue} />
        ) : (
          <div className="empty">
            <Grid3X3 />
            {expr}
          </div>
        )}
      </div>
    </div>
  );
}
function LabPanel({ mode }: { mode: Exclude<Mode, "Matrix & vector"> }) {
  const { settings } = useApp();
  const surface = mode === "3D space",
    curve = mode === "2D curves",
    projectile = mode === "Projectile",
    field = mode === "Vector field";
  const [preset, pick] = useState(presets[0]);
  const [expressions, change] = useState(
    surface
      ? [preset.expr]
      : curve
        ? ["a*sin(k*x-b*t)", "cos(x)"]
        : field
          ? ["-y", "x"]
          : ["y", "-k*x-d*y"],
  );
  const [params, adjust] = useState({ a: 1, b: 2, k: 3, d: 0.065 });
  const [range, bounds] = useState(5);
  const [speed, velocity] = useState(25),
    [angle, theta] = useState(40),
    [gravity, setG] = useState(9.81),
    [height, launch] = useState(0);
  const graph: Graph = projectile
    ? { kind: "projectile", speed, angle: (angle * Math.PI) / 180, gravity, height }
    : {
        kind: surface ? "surface" : curve ? "curve" : field ? "field" : "phase",
        expressions,
        min: -range,
        max: range,
        params,
        degrees: !surface && curve && settings.angles === "deg",
      };
  const names = {
    a: preset.name === "Free quantum packet" ? "Width" : "Amplitude",
    b: preset.name === "Free quantum packet" ? "Velocity" : "Angular frequency",
    k: mode === "Phase portrait" ? "Stiffness" : "Wave number",
    d: "Damping",
  };
  return (
    <div className="lab-grid">
      <div className="card padded stack controls">
        <h2>
          <SlidersHorizontal />
          Parameters
        </h2>
        {surface && (
          <label>
            Physical model
            <Select
              label="Physical model"
              options={presets.map((p) => p.name)}
              value={preset.name}
              onChange={(name) => {
                const p = presets.find((p) => p.name === name)!;
                pick(p);
                change([p.expr]);
                adjust({ a: 1, b: name === "Free quantum packet" ? 0.45 : 2, k: 3, d: 0.065 });
              }}
            />
          </label>
        )}
        {projectile ? (
          <>
            <Slider
              name="Launch speed"
              value={speed}
              onChange={velocity}
              min={1}
              max={150}
              step={1}
              unit="m/s"
            />
            <Slider
              name="Launch angle"
              value={angle}
              onChange={theta}
              min={1}
              max={89}
              step={1}
              unit="°"
            />
            <Slider
              name="Gravity"
              value={gravity}
              onChange={setG}
              min={0.1}
              max={30}
              step={0.01}
              unit="m/s²"
            />
            <Slider
              name="Initial height"
              value={height}
              onChange={launch}
              min={0}
              max={100}
              step={1}
              unit="m"
            />
            <MathText className="card-math" tex="y=h_0+v_0 t\\sin\\theta-gt^2/2" />
          </>
        ) : (
          <>
            {expressions.map((expr, i) => (
              <div key={i}>
                <div className="row">
                  <label htmlFor={"func" + i}>
                    {surface
                      ? "z" + (i + 1) + "(x, y, t)"
                      : curve
                        ? "f" + (i + 1) + "(x, t)"
                        : field
                          ? ["Horizontal component", "Vertical component"][i]
                          : ["dx/dt", "dy/dt"][i]}
                  </label>
                  {(curve || surface) && expressions.length > 1 && (
                    <button
                      className="icon-btn"
                      aria-label="Remove function"
                      onClick={() => change(expressions.filter((_, idx) => idx !== i))}
                    >
                      <X />
                    </button>
                  )}
                </div>
                <textarea
                  id={"func" + i}
                  rows={surface ? 3 : 1}
                  value={expr}
                  spellCheck={false}
                  onChange={(e) => change(expressions.map((v, idx) => (idx === i ? e.target.value : v)))}
                />
              </div>
            ))}
            {(curve || surface) && expressions.length < (surface ? 3 : 6) && (
              <button
                className="btn"
                onClick={() => change([...expressions, surface ? "0.4*sin(x+y-t)" : "x"])}
              >
                <Plus />
                Add function
              </button>
            )}
            <p className="subtext">
              Use a, b, k or d for sliders and t for playback.{" "}
              {curve ? "Angles in " + settings.angles + "." : "Angles in radians."}
            </p>
            {(Object.keys(params) as Array<keyof typeof params>)
              .filter((key) => expressions.some((f) => new RegExp("\\b" + key + "\\b").test(f)))
              .map((key) => (
                <Slider
                  key={key}
                  name={key + " · " + names[key]}
                  min={key === "a" ? 0.1 : 0}
                  max={key === "d" ? 2 : 8}
                  step={key === "d" ? 0.005 : 0.05}
                  value={params[key]}
                  onChange={(v) => adjust({ ...params, [key]: v })}
                />
              ))}
            <Slider name="Axis extent (±)" value={range} onChange={bounds} min={1} max={25} step={1} />
          </>
        )}
      </div>
      <div className="card padded space">
        <Plot graph={graph} large />
        {surface && (
          <div className="lab-note">
            <Atom size={21} />
            <p>
              {expressions[0] === preset.expr
                ? preset.detail
                : "The vertical axis gives the function value at each point in the plane."}{" "}
              Drag the surface to orbit the camera.
            </p>
          </div>
        )}
        {mode === "Phase portrait" && (
          <div className="lab-note">
            The orange trajectory starts at (0.6 × extent, 0). It follows the vector field using
            fourth-order Runge–Kutta integration.
          </div>
        )}
        {field && (
          <div className="lab-note">
            The arrows show direction. Color changes with the vector magnitude.
          </div>
        )}
      </div>
    </div>
  );
}
export default function Lab() {
  const [mode, choose] = useState<Mode>("3D space");
  return (
    <>
      <div className="page-title">
        <h1>Graph lab</h1>
      </div>
      <div className="lab-tabs">
        {modes.map(([label, Icon]) => (
          <button key={label} className={label === mode ? "selected" : ""} onClick={() => choose(label)}>
            <Icon size={17} />
            {label}
          </button>
        ))}
      </div>
      {mode === "Matrix & vector" ? <MatrixLab /> : <LabPanel key={mode} mode={mode} />}
    </>
  );
}
