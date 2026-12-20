import type { Answer, Job } from "./types";
import { advancedCommand } from "./advanced";
let worker: Worker | undefined,
  id = 0;
let advanced: Worker | undefined;
const queued = new Map<number, (value: Answer) => void>();
function startAdvanced(job: Extract<Job, { type: "solve" }>): Promise<Answer> {
  function stop() {
    advanced?.terminate();
    advanced = undefined;
    queued.forEach((done) =>
      done({
        issue: { message: "SymPy was interrupted. Check your connection or try a smaller expression." },
      }),
    );
    queued.clear();
  }
  if (!advanced) {
    advanced = new Worker("/advanced.js");
    advanced.onmessage = ({ data }) => {
      queued.get(data.id)?.(data.answer);
      queued.delete(data.id);
    };
    advanced.onerror = stop;
  }
  const key = ++id;
  return new Promise((resolve) => {
    const timeout = setTimeout(stop, 120000);
    queued.set(key, (value) => {
      clearTimeout(timeout);
      resolve(value);
    });
    advanced!.postMessage({ id: key, job });
  });
}
const pending = new Map<number, (value: Answer) => void>();
function reset(message: string) {
  worker?.terminate();
  worker = undefined;
  for (const resolve of pending.values()) resolve({ issue: { message } });
  pending.clear();
}
export function compute(job: Job): Promise<Answer> {
  if (job.type === "solve" && advancedCommand(job.input)) return startAdvanced(job);
  if (!worker) {
    worker = new Worker("/engine.js");
    worker.onmessage = ({ data }) => {
      pending.get(data.id)?.(data.answer);
      pending.delete(data.id);
    };
    worker.onerror = () =>
      reset("Computation interrupted. Try a simpler expression or reload the page.");
  }
  const key = ++id;
  return new Promise((resolve) => {
    const timeout = setTimeout(
      () => reset("Computation timed out. Try simplifying the expression."),
      30000,
    );
    pending.set(key, (value) => {
      clearTimeout(timeout);
      resolve(value);
    });
    worker!.postMessage({ id: key, job });
  });
}
