import Dexie, { type Table } from "dexie";
import { z } from "zod";
import { recordSchema, formulaSchema, type Entry, type Formula, type Solution } from "./types";

class LocalDatabase extends Dexie {
  entries!: Table<Entry, string>;
  formulas!: Table<Formula, string>;
  constructor() {
    super("Eligius");
    this.version(1).stores({
      entries: "id, created, title, *tags, solution.domain",
      formulas: "id, name, category, domain",
    });
  }
}
const db = new LocalDatabase();
const backup = z.object({
  version: z.literal(1),
  entries: z.array(recordSchema).max(20000),
  formulas: z.array(formulaSchema).max(5000),
});
export function entryFor(solution: Solution): Entry {
  return {
    id: crypto.randomUUID(),
    title: solution.title,
    tags: [],
    notes: "",
    saved: false,
    favorite: false,
    created: Date.now(),
    solution,
  };
}
export const repository = {
  entries: () => db.entries.orderBy("created").reverse().toArray(),
  formulas: () => db.formulas.orderBy("name").toArray(),
  get: (id: string) => db.entries.get(id),
  put: (entry: Entry) => db.entries.put(recordSchema.parse(entry)),
  remove: (id: string) => db.entries.delete(id),
  putFormula: (f: Formula) => db.formulas.put(formulaSchema.parse(f)),
  removeFormula: (id: string) => db.formulas.delete(id),
  clear: () =>
    db.transaction("rw", db.entries, db.formulas, async () => {
      await db.entries.clear();
      await db.formulas.clear();
    }),
  async export(selected?: Entry[]) {
    return JSON.stringify(
      {
        version: 1,
        entries: selected ?? (await repository.entries()),
        formulas: selected ? [] : await repository.formulas(),
      },
      null,
      2,
    );
  },
  async restore(text: string) {
    if (text.length > 24000000) throw Error("Import files must be smaller than 24 MB.");
    const data = backup.parse(JSON.parse(text));
    await db.transaction("rw", db.entries, db.formulas, async () => {
      await db.entries.bulkPut(data.entries);
      await db.formulas.bulkPut(data.formulas);
    });
    return data.entries.length + " solutions and " + data.formulas.length + " formulas imported";
  },
};
export function download(name: string, data: string) {
  const href = URL.createObjectURL(
    new Blob([data], {
      type: name.endsWith("json") ? "application/json" : "text/markdown;charset=utf-8",
    }),
  );
  const link = document.createElement("a");
  link.download = name;
  link.href = href;
  link.click();
  setTimeout(() => URL.revokeObjectURL(href), 3000);
}
export function markdown(s: Solution, e?: Entry) {
  return [
    "# " + (e?.title ?? s.title),
    s.input,
    ...s.steps.flatMap((step, i) => [
      "## " + (i + 1) + ". " + step.title,
      step.text,
      ...step.math.map((t) => "$$" + t + "$$"),
    ]),
    "## Result",
    "$$" + s.result + "$$",
    s.exact && "$$" + s.exact + "$$",
    s.decimal && "Approximation $" + s.decimal + "$",
    e?.notes,
    e?.tags.join(", "),
  ]
    .filter(Boolean)
    .join("\n\n");
}
