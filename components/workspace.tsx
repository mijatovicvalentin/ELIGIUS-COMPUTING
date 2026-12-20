"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Atom,
  Bookmark,
  BookMarked,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  CircleCheck,
  CornerDownLeft,
  Ellipsis,
  Equal,
  GripVertical,
  Lightbulb,
  ListOrdered,
  LoaderCircle,
  Maximize2,
  PenLine,
  Plus,
  RotateCcw,
  Sigma,
  Sparkles,
  Trash2,
  ArrowRight,
  ChartNoAxesCombined,
} from "lucide-react";
import {
  domains,
  type Domain,
  type Entry,
  type Issue,
  type Preferences,
  type Solution,
} from "@/lib/types";
import { advancedExamples, advancedCommand } from "@/lib/advanced";
import { examples } from "@/lib/examples";
import { compute } from "@/lib/client";
import { preferred, unitTex } from "@/lib/units";
import { entryFor, repository } from "@/lib/db";
import { CopyMenu, EditEntry, Modal, MathText, ProblemError, Steps, Tabs, Select } from "./ui";
import { useApp } from "./shell";
import { Plot } from "./graph";
import Link from "next/link";

const symbols = [
  ["π", "pi", "\\pi"],
  ["√", "sqrt()", "\\sqrt{}"],
  ["x²", "^2", "^{2}"],
  ["xⁿ", "^()", "^{}"],
  ["∫", "integrate(, x)", "\\int  dx"],
  ["∑", "sum([])", "sum([])"],
  ["θ", "θ", "\\theta"],
  ["Δ", "delta", "delta"],
  ["∞", "Infinity", "\\infty"],
  ["÷", "/", "\\div"],
  ["×", "*", "\\times"],
  ["°", "°", "°"],
  ["d/dx", "diff(, x)", "\\frac{d}{dx}"],
  ["sin", "sin()", "\\sin()"],
  ["cos", "cos()", "\\cos()"],
  ["log", "log()", "\\ln()"],
];
const first = examples[0];

function AnswerBox({ solution, settings }: { solution: Solution; settings: Preferences }) {
  const q = solution.quantity;
  const [unit, setUnit] = useState(q ? (q.symbol ? preferred(q.unit, settings) : q.unit) : ""),
    [result, setResult] = useState(solution.result);
  const [showExact, show] = useState(false);
  const { toast } = useApp();
  const request = useRef(0);
  async function change(to: string) {
    if (!q) return;
    const id = ++request.current;
    const answer = await compute({ type: "convert", value: q.si, from: q.unit, to, settings });
    if (id !== request.current) return;
    if (answer.converted) {
      setResult((q.symbol ? q.symbol + " = " : "") + answer.converted + "\\," + unitTex(to));
      setUnit(to);
    } else toast(answer.issue?.message ?? "Conversion unavailable");
  }
  const label =
    q?.symbol === "R" && solution.graph?.kind === "projectile" ? "Horizontal range" : "Final answer";
  return (
    <>
      <div className="panel-title">
        <h2>
          <Equal />
          Result
        </h2>
        <CopyMenu solution={{ ...solution, result }} />
      </div>
      <div className="answer">
        <div className="row">
          <span>{label}</span>
          {q && q.choices.length > 1 && (
            <Select label="Result unit" value={unit} options={q.choices} onChange={change} />
          )}
        </div>
        <MathText className={"final " + (result.length > 42 ? "long" : "")} tex={result} />
        {solution.decimal && solution.decimal !== result && (
          <MathText tex={"\\approx " + solution.decimal} />
        )}
        {solution.exact && (
          <>
            <button className="exact" onClick={() => show(!showExact)}>
              {showExact ? "Hide" : "Show"} exact form <ChevronDown size={13} />
            </button>
            {showExact && <MathText tex={solution.exact} />}
          </>
        )}
      </div>
    </>
  );
}
function Empty({ output = false, busy = false }: { output?: boolean; busy?: boolean }) {
  return (
    <div className="empty flex-1">
      {busy ? <LoaderCircle className="spin" /> : output ? <ChartNoAxesCombined /> : <ListOrdered />}
      <h3>{busy ? "Calculating…" : output ? "No result yet" : "Ready to solve"}</h3>
      {!busy && (
        <p>
          {output
            ? "Your answer and available plots will appear here."
            : "Enter a problem and select Solve problem to see each step."}
        </p>
      )}
    </div>
  );
}
export function Workspace() {
  const { settings, ready, toast } = useApp();
  const query = useSearchParams().toString();
  const [input, write] = useState(first.input),
    [domain, choose] = useState<Domain>(first.domain);
  const [mode, modeSet] = useState<"Text" | "LaTeX">("Text");
  const [busy, working] = useState(true),
    [entry, assign] = useState<Entry>(),
    [preview, display] = useState(""),
    [problem, fail] = useState<Issue>();
  const [edit, editing] = useState(false),
    [showExamples, examplesSet] = useState(false),
    [collapse, fold] = useState(false),
    [extended, extend] = useState(false);
  const [bigPreview, expand] = useState(false),
    [sizes, resize] = useState([32, 66.5]);
  const container = useRef<HTMLDivElement>(null),
    editor = useRef<HTMLTextAreaElement>(null);
  const run = useRef(0),
    start = useRef<string | undefined>(undefined);
  const solution = entry?.solution;
  const computeSolution = useCallback(
    async (text: string, choice: Domain, record = true) => {
      const seq = ++run.current;
      working(true);
      fail(undefined);
      assign(undefined);
      fold(false);
      const result = await compute({ type: "solve", input: text, domain: choice, settings });
      if (run.current !== seq) return;
      working(false);
      if (!result.solution) {
        fail(result.issue);
        return;
      }
      const e = entryFor(result.solution);
      assign(e);
      if (record)
        try {
          await repository.put(e);
        } catch {
          toast("Solved, but the browser could not save this entry.");
        }
    },
    [settings, toast],
  );
  useEffect(() => {
    if (!ready || start.current === query) return;
    start.current = query;
    const params = new URLSearchParams(query);
    const id = params.get("id"),
      raw = params.get("q"),
      requested = params.get("domain");
    const d = domains.includes(requested as Domain) ? (requested as Domain) : "Auto";
    async function init() {
      if (id) {
        const e = await repository.get(id).catch(() => undefined);
        if (e) {
          write(e.solution.input);
          choose(e.solution.domain);
          assign(e);
          working(false);
          return;
        }
        toast("Saved solution unavailable on this device");
      }
      if (raw) {
        write(raw);
        choose(d);
        working(false);
        assign(undefined);
        return;
      }
      let saved: string | null = null;
      try {
        saved = sessionStorage.getItem("current-solver");
        if (saved) JSON.parse(saved);
      } catch {
        saved = null;
      }
      if (saved) {
        const data = JSON.parse(saved);
        write(data.input);
        choose(data.domain);
        if (data.id) {
          const stored = await repository.get(data.id).catch(() => undefined);
          if (stored && JSON.stringify(data.settings) === JSON.stringify(settings)) {
            assign(stored);
            working(false);
            return;
          }
        }
        if (data.solved) {
          await computeSolution(data.input, data.domain, false);
        } else working(false);
        return;
      }
      await computeSolution(first.input, first.domain, false);
    }
    void init();
  }, [ready, query, settings, computeSolution, toast]);
  useEffect(() => {
    if (!ready || busy) return;
    try {
      sessionStorage.setItem(
        "current-solver",
        JSON.stringify({ input, domain, id: entry?.id, solved: !!entry, settings }),
      );
    } catch {}
  }, [input, domain, ready, busy, entry, settings]);
  useEffect(() => {
    if (!input.trim() || solution) return;
    let active = true;
    const timer = setTimeout(() => {
      compute({ type: "preview", input, domain, settings }).then((r) => {
        if (active) display(r.preview || "");
      });
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [input, domain, settings, solution]);
  const reset = (text: string, d = domain) => {
    run.current++;
    working(false);
    write(text);
    choose(d);
    fail(undefined);
    display("");
    assign(undefined);
    fold(false);
  };
  function insert(item: string[]) {
    const target = editor.current!;
    const pos = target.selectionStart;
    const str = item[mode === "Text" ? 1 : 2];
    reset(input.slice(0, pos) + str + input.slice(target.selectionEnd));
    const offset =
      str.indexOf("(") >= 0 ? str.indexOf("(") + 1 : str.endsWith("{}") ? str.length - 1 : str.length;
    requestAnimationFrame(() => {
      target.focus();
      target.setSelectionRange(pos + offset, pos + offset);
    });
  }
  function separator(index: number) {
    function adjust(p: number) {
      resize(([l, r]) =>
        index ? [l, Math.min(75, Math.max(l + 25, p))] : [Math.max(25, Math.min(r - 25, p)), r],
      );
    }
    return (
      <div
        className="resize"
        role="separator"
        aria-label="Resize panel"
        aria-orientation="vertical"
        aria-valuenow={Math.round(sizes[index])}
        tabIndex={0}
        onDoubleClick={() => resize([32, 66.5])}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowLeft")
            adjust(sizes[index] + (e.key === "ArrowRight" ? 1 : -1));
        }}
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const r = container.current!.getBoundingClientRect();
          adjust((100 * (e.clientX - r.left)) / r.width);
        }}
      >
        <GripVertical size={17} />
      </div>
    );
  }
  const live = solution?.preview || preview;
  return (
    <>
      <div className="page-title">
        <h1>Solver workspace</h1>
        <div className="actions">
          <button className="btn" onClick={() => examplesSet(true)}>
            <Lightbulb />
            Examples
            <ChevronDown className="chev" />
          </button>
          <button
            className="btn dark"
            onClick={() => {
              reset("", "Auto");
              modeSet("Text");
              editor.current?.focus();
            }}
          >
            <Plus />
            New problem
          </button>
        </div>
      </div>
      <div
        className="workspace"
        ref={container}
        style={{
          gridTemplateColumns:
            sizes[0] + "fr 20px " + (sizes[1] - sizes[0]) + "fr 20px " + (100 - sizes[1]) + "fr",
        }}
      >
        <section className="panel input-panel">
          <div className="panel-title">
            <h2>
              <PenLine />
              Problem input
            </h2>
            <button
              className="icon-btn"
              aria-label="Clear input"
              onClick={() => {
                reset("");
                editor.current?.focus();
              }}
            >
              <Trash2 />
            </button>
          </div>
          <div className="panel-content">
            <label className="label">Domain</label>
            <div className="domain">
              <Atom size={18} />
              <Select
                label="Domain"
                value={domain}
                options={domains}
                onChange={(v) => reset(input, v as Domain)}
              />
            </div>
            <div className="row editor-row">
              <label htmlFor="question" className="label">
                Problem
              </label>
              <Tabs options={["Text", "LaTeX"]} value={mode} onChange={modeSet} />
            </div>
            <div className="editor">
              <textarea
                id="question"
                ref={editor}
                spellCheck={false}
                value={input}
                maxLength={4000}
                placeholder={
                  mode === "Text"
                    ? "Type a word problem or math expression…"
                    : "Enter LaTeX, e.g. \\frac{d}{dx} x^3"
                }
                onChange={(e) => reset(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && input.trim() && !busy)
                    void computeSolution(input, domain);
                }}
              />
              <div className="symbols">
                {symbols.slice(0, 7).map((item) => (
                  <button onClick={() => insert(item)} key={item[0]}>
                    {item[0]}
                  </button>
                ))}
                <button
                  aria-label="More symbols"
                  aria-expanded={extended}
                  onClick={() => extend(!extended)}
                >
                  <Ellipsis size={18} />
                </button>
              </div>
              {extended && (
                <div className="symbols">
                  {symbols.slice(7).map((item) => (
                    <button key={item[0]} onClick={() => insert(item)}>
                      {item[0]}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="row preview-row">
              <span className="label">Live preview</span>
              <button aria-label="Enlarge preview" className="icon-btn" onClick={() => expand(true)}>
                <Maximize2 />
              </button>
            </div>
            <div className="preview">
              {live ? (
                <MathText tex={live} />
              ) : (
                <span>{input ? "Waiting for a complete expression…" : "Your equation preview"}</span>
              )}
            </div>
            <button
              className="btn primary solve"
              disabled={busy || !input.trim()}
              onClick={() => computeSolution(input, domain)}
            >
              {busy ? <LoaderCircle className="spin" /> : <Sparkles />}
              {busy ? (advancedCommand(input) ? "Running SymPy…" : "Solving…") : "Solve problem"}
              <kbd>
                Ctrl <CornerDownLeft size={13} />
              </kbd>
            </button>
          </div>
        </section>
        {separator(0)}
        <section className="panel step-panel">
          <div className="panel-title">
            <h2>
              <ListOrdered />
              Solution steps
            </h2>
            <button
              className="icon-btn"
              aria-label={collapse ? "Expand steps" : "Collapse steps"}
              onClick={() => fold(!collapse)}
            >
              {collapse ? <ChevronsUpDown /> : <ChevronsDownUp />}
            </button>
          </div>
          {problem ? (
            <ProblemError issue={problem} />
          ) : solution ? (
            <Steps key={entry.id + String(collapse)} steps={solution.steps} collapse={collapse} />
          ) : (
            <Empty busy={busy} />
          )}
        </section>
        {separator(1)}
        <section className="panel output-panel">
          {solution && entry ? (
            <>
              <AnswerBox key={entry.id} solution={solution} settings={settings} />
              {solution.graph ? (
                <Plot graph={solution.graph} />
              ) : (
                <div className="no-graph">
                  <CircleCheck size={18} />
                  Calculation complete
                </div>
              )}
              <div className="save-row">
                <button className="btn save" onClick={() => editing(true)}>
                  {entry.saved ? <BookMarked /> : <Bookmark />}
                  {entry.saved ? "Saved to archive" : "Save to archive"}
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="panel-title">
                <h2>
                  <Equal />
                  Result
                </h2>
              </div>
              <Empty output busy={busy} />
            </>
          )}
        </section>
      </div>
      <div className="workspace-foot">
        <span>
          <Sigma /> {settings.precision} {settings.format.toLowerCase()}
          <i />
          {settings.units} units
          <i />
          {settings.angles === "deg" ? "Degrees" : "Radians"}
        </span>
        <Link href="/lab">
          Open graph lab <ArrowRight size={15} />
        </Link>
      </div>
      {edit && entry && <EditEntry entry={entry} onClose={() => editing(false)} onSave={assign} />}
      {bigPreview && (
        <Modal title="Equation preview" onClose={() => expand(false)}>
          {live ? <MathText tex={live} /> : input}
        </Modal>
      )}
      {showExamples && (
        <Modal title="Try an example" onClose={() => examplesSet(false)}>
          <div className="examples">
            {examples.map((x) => (
              <button
                key={x.name}
                onClick={() => {
                  examplesSet(false);
                  write(x.input);
                  choose(x.domain);
                  display("");
                  modeSet("Text");
                  void computeSolution(x.input, x.domain);
                }}
              >
                <div>
                  <strong>{x.name}</strong>
                  <p>{x.domain}</p>
                </div>
                <ChevronRight size={18} />
              </button>
            ))}
          </div>
          <h3>Advanced · SymPy</h3>
          <p className="subtext mb-4">
            The first advanced calculation loads Python and SymPy locally in a separate worker (about 18
            MB).
          </p>
          <div className="examples">
            {advancedExamples.map((e) => (
              <button
                key={e.name}
                onClick={() => {
                  examplesSet(false);
                  write(e.input);
                  choose("Auto");
                  display("");
                  modeSet("Text");
                  void computeSolution(e.input, "Auto");
                }}
              >
                <strong>{e.name}</strong>
                <ChevronRight size={17} />
              </button>
            ))}
          </div>
          <button
            className="btn"
            onClick={() => {
              reset(first.input, first.domain);
              examplesSet(false);
              void computeSolution(first.input, first.domain, false);
            }}
          >
            <RotateCcw size={15} />
            Restore opening example
          </button>
        </Modal>
      )}
    </>
  );
}
