import type { loadPyodide } from "pyodide";
import type { Job, Answer } from "./types";
import { solutionSchema } from "./types";
import { advancedCommand } from "./advanced";
import source from "./solver/advanced.py";

const ctx = globalThis as typeof globalThis & {
  importScripts: (path: string) => void;
  loadPyodide: typeof loadPyodide;
};
async function prepare() {
  ctx.importScripts("/pyodide/pyodide.js");
  const py = await ctx.loadPyodide({ indexURL: new URL("/pyodide/", location.href).href });
  await py.loadPackage("sympy");
  py.runPython(source);
  return py;
}
let engine: ReturnType<typeof prepare> | undefined;
self.onmessage = async (e: MessageEvent<{ id: number; job: Extract<Job, { type: "solve" }> }>) => {
  const { id, job } = e.data;
  let answer: Answer;
  try {
    engine ??= prepare();
    const py = await engine;
    py.globals.set("request", advancedCommand(job.input));
    py.globals.set("places", job.settings.precision);
    py.globals.set("significant", job.settings.format === "Significant figures");
    const data = JSON.parse(py.runPython("solve_advanced(request,places,significant)"));
    const parsed = solutionSchema.safeParse({ ...data, input: job.input });
    if (!parsed.success) throw Error("The output is too large to display.");
    answer = { solution: parsed.data };
  } catch (error) {
    const reason =
      error instanceof Error ? error.message.trim().split("\n").at(-1) : "Check your input.";
    answer = { issue: { message: ("SymPy · " + reason).slice(0, 320) } };
  }
  self.postMessage({ id, answer });
};
