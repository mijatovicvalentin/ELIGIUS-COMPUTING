import type { Job } from "./types";
import { run } from "./solver";
self.onmessage = (event: MessageEvent<{ id: number; job: Job }>) => {
  const { id, job } = event.data;
  self.postMessage({ id, answer: run(job) });
};
