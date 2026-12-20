import { build } from "esbuild";
import { mkdir, copyFile, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
await mkdir("public/pyodide", { recursive: true });
const dir = "node_modules/pyodide/";
const lock = JSON.parse(await readFile(dir + "pyodide-lock.json", "utf8"));
for (const name of ["sympy", "mpmath"]) {
  const { file_name, sha256 } = lock.packages[name];
  const wheel = await readFile("public/pyodide/" + file_name);
  if (createHash("sha256").update(wheel).digest("hex") !== sha256)
    throw Error("Invalid wheel for " + name);
}
await Promise.all(
  ["pyodide.js", "pyodide.asm.js", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"].map(
    (file) => copyFile(dir + file, "public/pyodide/" + file),
  ),
);
await build({
  entryPoints: ["lib/advanced.worker.ts"],
  outfile: "public/advanced.js",
  bundle: true,
  minify: true,
  platform: "browser",
  target: "es2022",
  loader: { ".py": "text" },
  legalComments: "linked",
});
await build({
  entryPoints: ["lib/engine.worker.ts"],
  outfile: "public/engine.js",
  bundle: true,
  minify: true,
  platform: "browser",
  target: "es2022",
  legalComments: "linked",
});
