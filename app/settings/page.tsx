"use client";
import { Database, Download, Monitor, Settings2, Sigma, Trash2 } from "lucide-react";
import { useLiveQuery } from "dexie-react-hooks";
import { useApp } from "@/components/shell";
import { Tabs, Select, ImportButton } from "@/components/ui";
import { defaults, type Preferences } from "@/lib/types";
import { download, repository } from "@/lib/db";
import { catalog } from "@/lib/catalog";
import pkg from "../../package.json";
export default function Settings() {
  const { settings, update, toast } = useApp();
  const entries = useLiveQuery(repository.entries, [], []),
    custom = useLiveQuery(repository.formulas, [], []);
  const option = (name: string, children: React.ReactNode) => (
    <div className="row option">
      <span>{name}</span>
      {children}
    </div>
  );
  const versions = pkg.dependencies;
  return (
    <>
      <div className="page-title">
        <h1>Settings & engine</h1>
        <button className="btn" onClick={() => update(defaults)}>
          Reset preferences
        </button>
      </div>
      <div className="settings-grid">
        <div className="stack">
          <section className="card padded">
            <h2>
              <Settings2 />
              Calculation preferences
            </h2>
            {option(
              "Number format",
              <Select
                label="Number format"
                value={settings.format}
                options={["Decimal places", "Significant figures"]}
                onChange={(v) => update({ format: v as Preferences["format"] })}
              />,
            )}
            {option(
              "Precision",
              <Select
                label="Precision"
                value={String(settings.precision)}
                options={Array.from({ length: 64 }, (_, i) => String(i + 1))}
                onChange={(v) => update({ precision: Number(v) })}
              />,
            )}
            {option(
              "Unit system",
              <Tabs
                value={settings.units}
                options={["SI", "CGS", "Imperial"]}
                onChange={(units) => update({ units })}
              />,
            )}
            {option(
              "Angle mode",
              <Tabs
                value={settings.angles}
                options={["rad", "deg"]}
                onChange={(angles) => update({ angles })}
              />,
            )}
            <p className="subtext">
              Applies to new calculations. Symbolic calculus uses radians. Unit systems apply where
              compatible output units exist.
            </p>
          </section>
          <section className="card padded">
            <h2>
              <Monitor />
              Appearance
            </h2>
            {option(
              "Theme",
              <Tabs
                value={settings.theme}
                options={["light", "dark"]}
                onChange={(theme) => update({ theme })}
              />,
            )}
          </section>
        </div>
        <div className="stack">
          <section className="card padded">
            <h2>
              <Database />
              Local data
            </h2>
            <p className="subtext">
              {entries.length} solutions and {custom.length} custom formulas saved in this browser.
              Download a JSON backup to move them to another device.
            </p>
            <div className="actions my-5">
              <button
                className="btn"
                onClick={async () => download("eligius-backup.json", await repository.export())}
              >
                <Download />
                Back up data
              </button>
              <ImportButton />
            </div>
            <button
              className="btn danger"
              onClick={async () => {
                if (
                  confirm(
                    "Permanently remove every saved solution and custom formula from this browser?",
                  )
                ) {
                  await repository.clear();
                  sessionStorage.removeItem("current-solver");
                  toast("Local solutions and custom formulas cleared");
                }
              }}
            >
              <Trash2 />
              Clear local data
            </button>
          </section>
          <section className="card padded">
            <h2>
              <Sigma />
              Engine information
            </h2>
            {option("Numbers, matrices and units", "mathjs " + versions.mathjs.slice(1))}
            {option("Symbolic algebra", "Nerdamer " + versions.nerdamer.slice(1))}
            {option("Advanced symbolic engine", "SymPy 1.13.3 · on demand")}
            {option("Equation typesetting", "KaTeX " + versions.katex.slice(1))}
            {option("Reference library", catalog.length + " formulas")}
            <p className="subtext">
              A local Web Worker evaluates expressions with 82 digits of decimal working precision.
              Physical models, complex arithmetic and plots use floating-point numbers. Word problems use
              rule-based parsing.
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
