# Eligius

A five-page Next.js App Router application for math, physics and time-dependent visualization. Calculations run in the browser. The app requires no database server, API key or account.

## Run locally

Use a current Node.js LTS installation and npm. From the project root, run

```sh
npm ci
npm run dev
```

Open [the workspace](http://localhost:3000). On Windows, use `npm.cmd` if PowerShell blocks the npm script.

## Verify and deploy

```sh
npm run lint
npm test
npm run build
npx playwright install chromium
npm run e2e
```

The browser tests start the production server on port 3040. To use an installed Google Chrome, set the environment variable `CHROME_CHANNEL` to `chrome` before running them. Use `npm start` for a normal production preview.

Import the project root into Vercel with the Next.js preset and `npm run build` as the build command. Keep the two wheel files in `public/pyodide` and the lockfile in source control. The build prepares the Web Workers and copies the runtime before running Next.js. Calling `next build` directly skips that preparation. No environment variables or server-side compute services are needed.

## Workspace

Use **Examples** to load a working calculation. Press **Ctrl + Enter** to solve. Drag the handles between panels, use arrow keys when a handle has focus, or double-click to reset the widths. The workspace stacks on narrow screens.

| Input | Example |
| --- | --- |
| Word problem | A 1200 kg car travels at 72 km/h. What is its kinetic energy? |
| Equation or rearrangement | `solve(F=m*a, a)` |
| Exact roots | `x^2 - 2 = 0` |
| LaTeX | `\int_{0}^{1} x^2\,dx` |
| Derivative | `diff(x^2*cos(x), x)` |
| Definite integral | `integrate(x*sin(x), x, 0, pi)` |
| Limit | `limit(sin(x)/x, x, 0)` |
| Units | `72 km/h to m/s` |
| Matrix | `inv([2,1;5,3])` |
| Complex numbers | `(2+3i)*(4-i)` |
| Linear ODE | `y'' + 0.6y' + 4y = 0, y(0)=2, y'(0)=0` |
| Laplace transform | `laplace(sin(t), t, s)` |
| Animated surface | `z=exp(-(x^2+y^2)/5)*cos(2*sqrt(x^2+y^2)-t)` |

The English parser matches quantities, dimensions and one requested target against the rules in `lib/physics/model.ts`. Supported families include ballistic motion, free fall, constant acceleration, forces, work and energy, momentum, circuits, pressure, ideal gases, lenses, waves and photon energy. Give units explicitly and identify one target. The projectile model assumes uniform gravity, a horizontal landing plane, and negligible drag. Default gravity is 9.81 m/s². Ambiguous problems can be entered directly as equations.

The 134 reference entries include identities, governing laws and worked inputs. **View details** shows definitions, validity conditions, an equivalent form and the editable solver input. General theorems and partial differential equations may send a representative instance or solution field for exploration. The library covers more topics than the English parser.

## Advanced worker

Advanced inputs load a separate self-hosted Pyodide and SymPy runtime on first use. Open **Examples** and select an advanced calculation, or enter a command directly. Use explicit multiplication, nested lists for matrices and `oo` for infinity.

```text
sympy(integrate(exp(-x^2), x, -oo, oo))
dsolve(y'' - x*y = 0, x)
series(sin(x)/x, x, 0, 9)
hessian(x^3 + x*y^2, [x, y])
jacobian([x*y, x+y], [x, y])
rref([[1, 2, 3], [2, 4, 5]])
eigenvals([[1, 2], [3, 4]])
tensor([[1, 0], [0, -1]], [[0, 1], [1, 0]])
fourier(exp(-x^2), x, k)
inverse_laplace(1/(s^2+4), s, t)
```

The worker builds symbolic expressions from a restricted Python syntax tree. It accepts a limited set of numeric operators, variables, lists and named functions. It does not execute user-supplied Python programs. Worker time limits are 30 seconds for the standard engine and 120 seconds for SymPy including initialization.

## Graph lab

Edit curves or surfaces with independent coordinates `x` and `y`, time `t` and adjustable parameters `a`, `b`, `k` and `d`. Up to six curves or three surfaces share a view. Drag a surface to rotate. Scrub time or change playback speed. In 3D space, **Record** captures the plot canvas locally for up to 60 seconds. **Stop & save** downloads a silent WebM or MP4 in browsers with a compatible encoder.

The lab includes a Gaussian quantum packet in natural units, interference, a membrane mode, radial waves and a softened potential. Models illustrate the stated equations under the displayed assumptions. The phase portrait uses a fourth-order Runge–Kutta trajectory with the displayed initial point. Plots are finite samples, so narrow features, discontinuities and rapidly varying functions require care. Surface heights share a scale across frames. Wave and phase models use radians.

## Precision and scope

mathjs uses 82 working digits for real decimal evaluation. The precision setting controls the displayed decimal approximation. Physical simulations, complex arithmetic, ODE coefficients and visualization use floating-point numbers. Symbolic differentiation and integration use radians. The built-in linear ODE solver handles first and second order constant coefficients and optional conditions at zero. Use the advanced worker for more general symbolic equations.

KaTeX renders the preview and steps. The input normalizer recognizes common LaTeX math forms, including fractions, radicals, integrals, derivatives and matrices. It is not a full TeX interpreter. Derivations show the transformations available for each method. Computer algebra routines can return a result without exposing every internal step. Check solution branches, restrictions and improper integrals independently when they matter.

## Persistence and maintenance

- `lib/db.ts` contains the Dexie repository, versioned schema and import/export operations. Preferences use local storage. The current draft uses session storage.
- User solves enter the archive automatically. The initial demonstration is saved only on request. **Save to archive** edits the same record and adds tags and notes.
- **Settings → Back up data** exports all solutions and custom formulas. The archive can export filtered entries separately. Import validates the file, then merges records in one IndexedDB transaction. Matching IDs are replaced on confirmation. Clearing browser data removes local records.
- To print a solution or save a PDF, open its archive detail and select **Print / PDF**.
- `scripts/worker.mjs` builds the standard engine and the advanced worker. After editing worker-only modules during development, rerun the script and reload the page.
- The SymPy 1.13.3 and mpmath 1.3.0 wheels are from the Pyodide 0.27.7 distribution. Their SHA-256 digests are validated against the installed Pyodide lockfile before bundling. When upgrading Pyodide, update both vendored wheels to the matching versions. Distribution license files are included inside the wheels.
