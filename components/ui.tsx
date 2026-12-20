"use client";
import { useState, useEffect, useRef, useMemo, type ReactNode } from "react";
import katex from "katex";
import {
  ChevronDown,
  Check,
  X,
  CheckCircle2,
  Upload,
  ChevronUp,
  Copy,
  FileCode2,
  FileText,
} from "lucide-react";
import type { Entry, Solution, Issue, Step } from "@/lib/types";
import { repository, markdown } from "@/lib/db";
import { useApp } from "./shell";
export function MathText({ tex, className = "" }: { tex: string; className?: string }) {
  const rendered = useMemo(
    () =>
      katex.renderToString(tex, {
        displayMode: true,
        throwOnError: false,
        strict: "ignore",
        trust: false,
        maxExpand: 250,
        maxSize: 8,
        output: "htmlAndMathml",
      }),
    [tex],
  );
  return <div className={"math " + className} dangerouslySetInnerHTML={{ __html: rendered }} />;
}
export function Modal({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      aria-label={title}
      className={wide ? "wide" : ""}
      ref={ref}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div>
        <div className="dialog-head">
          <h2>{title}</h2>
          <button className="icon-btn" aria-label="Close dialog" onClick={onClose}>
            <X />
          </button>
        </div>
        <div className="dialog-body">{children}</div>
      </div>
    </dialog>
  );
}
export function Menu({
  trigger,
  children,
  className = "",
  name,
}: {
  trigger: ReactNode;
  children: ReactNode;
  className?: string;
  name: string;
}) {
  const [open, set] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const outside = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) set(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);
  return (
    <div
      className="menu"
      ref={ref}
      onKeyDown={(e) => {
        if (e.key === "Escape") set(false);
      }}
    >
      <button
        className={className || "btn"}
        aria-label={name}
        aria-expanded={open}
        onClick={() => set(!open)}
      >
        {trigger}
      </button>
      {open && (
        <div className="dropdown" onClick={() => set(false)}>
          {children}
        </div>
      )}
    </div>
  );
}
export function Select({
  value,
  options,
  onChange,
  label,
  className = "",
}: {
  value: string;
  options: readonly string[];
  onChange: (v: string) => void;
  label: string;
  className?: string;
}) {
  return (
    <div className={"select " + className}>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <ChevronDown size={16} />
    </div>
  );
}
export function Tabs<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: readonly T[];
  onChange: (s: T) => void;
}) {
  return (
    <div className="tabs">
      {options.map((o) => (
        <button type="button" aria-pressed={value === o} key={o} onClick={() => onChange(o)}>
          {o}
        </button>
      ))}
    </div>
  );
}
export function ProblemError({ issue }: { issue: Issue }) {
  return (
    <div className="issue">
      <strong>{issue.message}</strong>
      {issue.detected && (
        <p>
          Detected {issue.detected.length ? issue.detected.join(", ") : "no recognized measurements"}
        </p>
      )}
      {!!issue.missing?.length && (
        <>
          <p>Please provide</p>
          <ul>
            {issue.missing.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
export function Steps({ steps, collapse = false }: { steps: Step[]; collapse?: boolean }) {
  return (
    <div className="steps">
      {steps.map((s, i) => (
        <details key={i} open={!collapse} className={s.check ? "check-step" : ""}>
          <summary>
            <span className="number">{s.check ? <Check size={16} /> : i + 1}</span>
            {s.title}
            <ChevronUp size={16} />
          </summary>
          <div className="step-body">
            {s.text && <p>{s.text}</p>}
            {s.math.map((t, j) => (
              <MathText key={j} tex={t} />
            ))}
          </div>
        </details>
      ))}
    </div>
  );
}
export function CopyMenu({ solution }: { solution: Solution }) {
  const { toast } = useApp();
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast("Copied to clipboard");
    } catch {
      toast("Clipboard access unavailable");
    }
  }
  return (
    <Menu
      name="Copy result"
      className="copy"
      trigger={
        <>
          <Copy size={16} /> <ChevronDown size={13} />
        </>
      }
    >
      <button onClick={() => copy(solution.result)}>
        <FileCode2 size={16} />
        Copy LaTeX
      </button>
      <button onClick={() => copy(markdown(solution))}>
        <FileText size={16} />
        Copy Markdown
      </button>
    </Menu>
  );
}
export function EditEntry({
  entry,
  onClose,
  onSave,
}: {
  entry: Entry;
  onClose: () => void;
  onSave?: (e: Entry) => void;
}) {
  const [title, setTitle] = useState(entry.title),
    [tags, setTags] = useState(entry.tags.join(", ")),
    [notes, setNotes] = useState(entry.notes);
  const { toast } = useApp();
  return (
    <Modal title={entry.saved ? "Edit saved solution" : "Save to archive"} onClose={onClose}>
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          const saved = {
            ...entry,
            title: title.trim(),
            tags: [
              ...new Set(
                tags
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean),
              ),
            ],
            notes,
            saved: true,
          };
          try {
            await repository.put(saved);
            onSave?.(saved);
            toast("Solution saved to archive");
            onClose();
          } catch {
            toast("Could not save. Check the title and storage space.");
          }
        }}
      >
        <label>
          Title
          <input value={title} required maxLength={140} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label>
          Tags
          <input
            value={tags}
            maxLength={300}
            placeholder="Mechanics, homework"
            onChange={(e) => setTags(e.target.value)}
          />
        </label>
        <label>
          Notes
          <textarea
            rows={4}
            maxLength={20000}
            value={notes}
            placeholder="Add context or observations…"
            onChange={(e) => setNotes(e.target.value)}
          />
        </label>
        <button className="btn primary" disabled={!title.trim()}>
          <CheckCircle2 size={17} />
          Save solution
        </button>
      </form>
    </Modal>
  );
}
export function ImportButton() {
  const { toast } = useApp();
  return (
    <label className="btn">
      <Upload size={16} />
      Import JSON
      <input
        hidden
        type="file"
        accept=".json,application/json"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          try {
            if (f.size > 24000000) throw Error();
            const text = await f.text();
            if (confirm("Merge this backup? Records with matching IDs will be replaced."))
              toast(await repository.restore(text));
          } catch {
            toast("Unable to import. Choose a valid Eligius backup under 24 MB.");
          }
        }}
      />
    </label>
  );
}
