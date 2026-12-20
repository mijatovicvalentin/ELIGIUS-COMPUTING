"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import {
  Archive,
  ArrowUpRight,
  Bookmark,
  Download,
  Edit3,
  FileText,
  Printer,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import type { Entry } from "@/lib/types";
import { repository, download, markdown } from "@/lib/db";
import { Modal, MathText, Select, EditEntry, ImportButton, Steps, Menu } from "@/components/ui";
import { useApp } from "@/components/shell";
import { Plot } from "@/components/graph";
function localDay(ms: number) {
  const date = new Date(ms);
  return new Date(ms - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
export default function ArchivePage() {
  const entries = useLiveQuery(repository.entries, [], []);
  const [q, query] = useState(""),
    [domain, choose] = useState("All subjects"),
    [tag, filter] = useState("All tags"),
    [date, pick] = useState(""),
    [kind, show] = useState("All solutions"),
    [edit, editing] = useState<Entry>(),
    [selected, select] = useState<Entry>();
  const { toast } = useApp();
  const results = entries
    .filter(
      (e) =>
        (kind === "All solutions" || (kind === "Favorites" ? e.favorite : e.saved)) &&
        (domain === "All subjects" || e.solution.domain === domain) &&
        (tag === "All tags" || e.tags.includes(tag)) &&
        (!date || localDay(e.created) === date) &&
        [e.title, e.notes, e.solution.input, e.solution.result, ...e.tags]
          .join(" ")
          .toLowerCase()
          .includes(q.trim().toLowerCase()),
    )
    .sort((a, b) => Number(b.favorite) - Number(a.favorite));
  async function remove(e: Entry) {
    if (!confirm("Delete this solution from the archive?")) return;
    await repository.remove(e.id);
    const current = JSON.parse(sessionStorage.getItem("current-solver") || "null");
    if (current?.id === e.id) sessionStorage.removeItem("current-solver");
    toast("Solution deleted");
  }
  return (
    <>
      <div className="page-title">
        <h1>Solution archive</h1>
        <div className="actions">
          <ImportButton />
          <Menu
            name="Export archive"
            className="btn dark"
            trigger={
              <>
                <Download />
                Export
              </>
            }
          >
            <button onClick={async () => download("solutions.json", await repository.export(results))}>
              <Download size={16} />
              Filtered JSON
            </button>
            <button
              onClick={() =>
                download("solutions.md", results.map((e) => markdown(e.solution, e)).join("\n\n---\n\n"))
              }
            >
              <FileText size={16} />
              Filtered Markdown
            </button>
          </Menu>
        </div>
      </div>
      <div className="filters">
        <div className="search">
          <Search />
          <input
            placeholder="Search problems, results and notes…"
            aria-label="Search solutions"
            value={q}
            onChange={(e) => query(e.target.value)}
          />
        </div>
        <Select
          label="Saved status"
          value={kind}
          options={["All solutions", "Favorites", "Saved"]}
          onChange={show}
        />
        <Select
          label="Subject"
          value={domain}
          options={["All subjects", ...new Set(entries.map((e) => e.solution.domain))]}
          onChange={choose}
        />
        <Select
          label="Tag"
          value={tag}
          options={["All tags", ...new Set(entries.flatMap((e) => e.tags))]}
          onChange={filter}
        />
        <input type="date" aria-label="Date" value={date} onChange={(e) => pick(e.target.value)} />
      </div>
      <div className="results-count">
        {results.length} {results.length === 1 ? "solution" : "solutions"}
      </div>
      {results.length ? (
        <div className="card archive">
          {results.map((e) => (
            <article className="archive-row" key={e.id}>
              <button
                className={"icon-btn " + (e.favorite ? "starred" : "")}
                aria-label={e.favorite ? "Remove favorite" : "Favorite"}
                onClick={() => repository.put({ ...e, favorite: !e.favorite })}
              >
                <Star fill={e.favorite ? "currentColor" : "none"} />
              </button>
              <button className="archive-name" onClick={() => select(e)}>
                <h3>
                  {e.saved && <Bookmark size={15} />}
                  {e.title}
                </h3>
                <p>{e.solution.input}</p>
                <div className="tags">
                  <span>{e.solution.domain}</span> · {localDay(e.created)}
                  {e.tags.map((t) => (
                    <span className="tag" key={t}>
                      {t}
                    </span>
                  ))}
                </div>
              </button>
              <MathText tex={e.solution.result} />
              <div className="actions">
                <Link
                  className="icon-btn"
                  aria-label="Open in solver"
                  href={"/?id=" + encodeURIComponent(e.id)}
                >
                  <ArrowUpRight />
                </Link>
                <button aria-label="Edit solution" className="icon-btn" onClick={() => editing(e)}>
                  <Edit3 />
                </button>
                <button aria-label="Delete solution" className="icon-btn" onClick={() => remove(e)}>
                  <Trash2 />
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty card">
          <Archive />
          <h2>{entries.length ? "No matching solutions" : "No solutions yet"}</h2>
          <p>
            {entries.length
              ? "Try another search or clear the filters."
              : "Solved problems appear here automatically on this device."}
          </p>
          <Link className="btn primary mt-3" href="/">
            Open solver <ArrowUpRight />
          </Link>
        </div>
      )}
      {edit && <EditEntry entry={edit} onClose={() => editing(undefined)} />}
      {selected && (
        <Modal wide title={selected.title} onClose={() => select(undefined)}>
          <div className="details stack">
            <p>{selected.solution.input}</p>
            <div className="card">
              <Steps steps={selected.solution.steps} />
            </div>
            <MathText className="card-math" tex={selected.solution.result} />
            {selected.solution.exact && <MathText tex={selected.solution.exact} />}
            {selected.solution.decimal && <MathText tex={"\\approx " + selected.solution.decimal} />}
            {selected.notes && <p className="notes">{selected.notes}</p>}
            {selected.solution.graph && <Plot graph={selected.solution.graph} />}
            <div className="actions">
              <Link className="btn primary" href={"/?id=" + encodeURIComponent(selected.id)}>
                Open in solver
                <ArrowUpRight />
              </Link>
              <button
                className="btn"
                onClick={() => download("solution.md", markdown(selected.solution, selected))}
              >
                <FileText />
                Markdown
              </button>
              <button
                className="btn"
                onClick={async () => download("solution.json", await repository.export([selected]))}
              >
                <Download />
                JSON
              </button>
              <button className="btn" onClick={() => window.print()}>
                <Printer />
                Print / PDF
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
