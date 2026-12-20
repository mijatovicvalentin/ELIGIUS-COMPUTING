import { z } from "zod";

export const domains = [
  "Auto",
  "Algebra",
  "Calculus",
  "Linear Algebra",
  "Differential Equations",
  "Mechanics",
  "Electromagnetism",
  "Thermodynamics",
  "Optics",
  "Quantum/Relativity",
] as const;
export type Domain = (typeof domains)[number];
export const preferences = z.object({
  precision: z.number().int().min(1).max(64),
  format: z.enum(["Decimal places", "Significant figures"]),
  units: z.enum(["SI", "CGS", "Imperial"]),
  angles: z.enum(["rad", "deg"]),
  theme: z.enum(["light", "dark"]),
});
export type Preferences = z.infer<typeof preferences>;
export const defaults: Preferences = {
  precision: 2,
  format: "Decimal places",
  units: "SI",
  angles: "rad",
  theme: "light",
};
const short = z.string().max(4000);
export const formulaSchema = z.object({
  id: short.min(1),
  name: short.min(1),
  category: short.min(1),
  domain: z.enum(domains),
  tex: short.min(1),
  variables: short.min(1),
  validity: short.min(1),
  rearranged: short.min(1),
  expression: short.min(1),
});
export type Formula = z.infer<typeof formulaSchema>;
const stepSchema = z.object({
  title: short,
  text: short.optional(),
  math: z.array(short).max(40),
  check: z.boolean().optional(),
});
export type Step = z.infer<typeof stepSchema>;
const graphSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("projectile"),
    speed: z.number(),
    angle: z.number(),
    gravity: z.number(),
    height: z.number(),
  }),
  z.object({
    kind: z.enum(["curve", "surface", "field", "phase"]),
    expressions: z.array(short).max(6),
    min: z.number(),
    max: z.number(),
    params: z.record(z.string().regex(/^[abkd]$/), z.number()).optional(),
    shade: z.tuple([z.number(), z.number()]).optional(),
    degrees: z.boolean().optional(),
  }),
]);
export type Graph = z.infer<typeof graphSchema>;
export const solutionSchema = z.object({
  input: short,
  domain: z.enum(domains),
  title: short,
  preview: short,
  steps: z.array(stepSchema).max(90),
  result: short,
  exact: short.optional(),
  decimal: short.optional(),
  quantity: z
    .object({ symbol: short, si: short, unit: short, choices: z.array(short).max(40) })
    .optional(),
  graph: graphSchema.optional(),
});
export type Solution = z.infer<typeof solutionSchema>;
export const recordSchema = z.object({
  id: short.min(1),
  created: z.number().int().min(0).max(8640000000000000),
  title: short.min(1),
  tags: z.array(short).max(100),
  notes: z.string().max(20000),
  favorite: z.boolean(),
  saved: z.boolean(),
  solution: solutionSchema,
});
export type Entry = z.infer<typeof recordSchema>;
export type Issue = { message: string; detected?: string[]; missing?: string[] };
export type Sample = { x: number; values: (number | null)[] };
export type Frame = { samples: Sample[]; mesh: number[][]; layers?: number[][][]; vectors: number[][] };
export type Job =
  | { type: "solve"; input: string; domain: Domain; settings: Preferences }
  | { type: "preview"; input: string; domain: Domain; settings: Preferences }
  | { type: "sample"; graph: Exclude<Graph, { kind: "projectile" }>; time: number }
  | { type: "convert"; value: string; from: string; to: string; settings: Preferences };
export type Answer = {
  solution?: Solution;
  preview?: string;
  issue?: Issue;
  frame?: Frame;
  converted?: string;
};
