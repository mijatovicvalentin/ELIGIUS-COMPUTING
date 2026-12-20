"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { ArrowUpRight, BookOpen, Edit3, Plus, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { catalog } from "@/lib/catalog";
import { domains, type Domain, type Formula } from "@/lib/types";
import { repository } from "@/lib/db";
import { Modal, MathText, Select } from "@/components/ui";
import { useApp } from "@/components/shell";

function Edit({ initial, onClose }: { initial: Formula; onClose: () => void }) {
  const [data, set] = useState(initial);
  const { toast } = useApp();
  const field = (k: keyof Omit<Formula, "id" | "domain">, label: string, placeholder: string) => (
    <label>
      {label}
      <input
        required
        maxLength={500}
        placeholder={placeholder}
        value={data[k]}
        onChange={(e) => set({ ...data, [k]: e.target.value })}
      />
    </label>
  );
  return (
    <Modal title={data.id ? "Edit formula" : "New formula"} onClose={onClose}>
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await repository.putFormula({ ...data, id: data.id || crypto.randomUUID() });
            onClose();
            toast("Formula saved");
          } catch {
            toast("Unable to save. Check the fields and available storage.");
          }
        }}
      >
        {field("name", "Name", "Newton’s second law")}
        <div className="pair">
          <label>
            Domain
            <Select
              label="Domain"
              value={data.domain}
              options={domains}
              onChange={(v) => set({ ...data, domain: v as Domain })}
            />
          </label>
          {field("category", "Topic", "Dynamics")}
        </div>
        {field("tex", "Formula in LaTeX", "F = ma")}
        {data.tex && <MathText className="card-math" tex={data.tex} />}
        {field("expression", "Solver expression", "F=m*a")}
        {field(
          "variables",
          "Variable definitions and units",
          "F force (N), m mass (kg), a acceleration (m/s²)",
        )}
        {field("validity", "Validity conditions", "Constant mass, inertial frame")}
        {field("rearranged", "Rearrangement in LaTeX", "a=F/m")}
        <button className="btn primary">Save formula</button>
      </form>
    </Modal>
  );
}
export default function Database() {
  const custom: Formula[] = useLiveQuery(repository.formulas, [], []);
  const [q, query] = useState(""),
    [domain, choose] = useState("All domains"),
    [category, filter] = useState("All topics"),
    [edit, editing] = useState<Formula>(),
    [selected, select] = useState<Formula>(),
    [page, show] = useState(0);
  const { toast } = useApp();
  const all = [...custom, ...catalog];
  const inDomain = all.filter(
    (f) =>
      domain === "All domains" || (domain === "My formulas" ? custom.includes(f) : domain === f.domain),
  );
  const results = inDomain.filter(
    (f) =>
      (category === "All topics" || f.category === category) &&
      [f.name, f.category, f.domain, f.tex, f.variables, f.expression]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  const start = Math.min(page, Math.max(0, Math.floor((results.length - 1) / 12)));
  const send = (f: Formula) => (
    <Link className="send" href={{ pathname: "/", query: { q: f.expression, domain: f.domain } }}>
      Send to solver <ArrowUpRight size={16} />
    </Link>
  );
  return (
    <>
      <div className="page-title">
        <h1>Formula library</h1>
        <button
          className="btn dark"
          onClick={() =>
            editing({
              id: "",
              name: "",
              domain: "Algebra",
              category: "",
              tex: "",
              variables: "",
              validity: "",
              rearranged: "",
              expression: "",
            })
          }
        >
          <Plus />
          New formula
        </button>
      </div>
      <div className="filters">
        <div className="search">
          <Search />
          <input
            placeholder="Search equations, topics or variables…"
            aria-label="Search formulas"
            value={q}
            onChange={(e) => {
              query(e.target.value);
              show(0);
            }}
          />
        </div>
        <Select
          label="Domain filter"
          value={domain}
          options={["All domains", "My formulas", ...new Set(all.map((f) => f.domain))]}
          onChange={(v) => {
            choose(v);
            filter("All topics");
            show(0);
          }}
        />
        <Select
          label="Topic filter"
          value={category}
          options={["All topics", ...new Set(inDomain.map((f) => f.category))]}
          onChange={(v) => {
            filter(v);
            show(0);
          }}
        />
      </div>
      <div className="results-count">
        {results.length} {results.length === 1 ? "formula" : "formulas"}
      </div>
      <div className="library-grid">
        {results.slice(start * 12, start * 12 + 12).map((f) => (
          <article key={f.id} className="card formula">
            <div className="row">
              <span className="tag">{f.category}</span>
              {custom.includes(f) && (
                <div className="actions">
                  <button aria-label="Edit formula" className="icon-btn" onClick={() => editing(f)}>
                    <Edit3 />
                  </button>
                  <button
                    aria-label="Delete formula"
                    className="icon-btn danger"
                    onClick={async () => {
                      if (confirm("Delete this custom formula?")) {
                        await repository.removeFormula(f.id);
                        toast("Formula deleted");
                      }
                    }}
                  >
                    <Trash2 />
                  </button>
                </div>
              )}
            </div>
            <h2>{f.name}</h2>
            <MathText className="card-math" tex={f.tex} />
            <div className="row">
              <button className="sub-link" onClick={() => select(f)}>
                View details
              </button>
              {send(f)}
            </div>
          </article>
        ))}
      </div>
      {!results.length ? (
        <div className="card empty">
          <BookOpen />
          <h3>No matching formulas</h3>
          <button
            className="send"
            onClick={() => {
              choose("All domains");
              filter("All topics");
              query("");
            }}
          >
            Reset filters
          </button>
        </div>
      ) : (
        results.length > 12 && (
          <div className="pagination">
            <button
              className="btn"
              disabled={!start}
              onClick={() => {
                show(start - 1);
                scrollTo(0, 0);
              }}
            >
              Previous
            </button>
            {start + 1} / {Math.ceil(results.length / 12)}
            <button
              className="btn"
              disabled={(start + 1) * 12 >= results.length}
              onClick={() => {
                show(start + 1);
                scrollTo(0, 0);
              }}
            >
              Next
            </button>
          </div>
        )
      )}
      {edit && <Edit initial={edit} onClose={() => editing(undefined)} />}
      {selected && (
        <Modal title={selected.name} onClose={() => select(undefined)}>
          <div className="stack">
            <MathText className="card-math" tex={selected.tex} />
            <Detail name="Variables and units" text={selected.variables} />
            <Detail name="Validity conditions" text={selected.validity} />
            <div>
              <h3>Rearrangement</h3>
              <MathText className="mt-2" tex={selected.rearranged} />
            </div>
            <Detail name="Editable solver input" text={selected.expression} />
            {send(selected)}
          </div>
        </Modal>
      )}
    </>
  );
}
function Detail({ name, text }: { name: string; text: string }) {
  return (
    <div>
      <h3>{name}</h3>
      <p className="subtext">{text}</p>
    </div>
  );
}
