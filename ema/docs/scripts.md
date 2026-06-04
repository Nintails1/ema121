# npm Scripts Reference

This project uses three `package.json` files — one at the root and one each in `api/` and `reactnative/`. The root scripts orchestrate the sub-projects.

---

## Root scripts

| Script | Command |
|---|---|
| `npm run build` | Generate documentation for all sub-projects and combine them into `docs-html/` |
| `npm run serve` | Build docs then serve them locally at `http://localhost:8080` |
| `npm run clean` | Remove `docs-html/`, `node_modules`, and build artefacts from root, `api/`, and `reactnative/` |
| `npm run install-deps` | Run `npm ci` in root, `reactnative/`, and `api/` (with suppressed log output) |
| `npm run dev` | Start the API and React Native dev servers concurrently |
| `npm run reactnative:dev` | Start only the React Native (Vite) dev server |
| `npm run service:dev` | Start only the Express API dev server (with file watching) |
| `npm run build-reporter` | Compile the custom Jest reporter (`scripts/integrationAdviceReporter.ts`) |
| `npm run test` | Build the reporter then run Jest integration tests |
| `npm run assess` | Install all dependencies then run tests (one-shot assessment) |
| `npm run zip` | Package the project into `25J-EMA.zip` (excludes `node_modules` and the temp folder) |

### Details

**`build`** chains three steps:

1. `cd reactnative && npm run build-docs` — generates TypeDoc documentation for the React Native app
2. `cd api && npm run build-docs` — generates TypeDoc documentation for the API
3. `node scripts/build-docs-simple.js` — copies the generated docs and compiles any local Markdown files into a combined `docs-html/` site with navigation

**`dev`** uses `concurrently` to run the API (`tsx watch app.ts` on port 3001) and React Native Vite dev server side-by-side.

**`test`** first compiles the custom test reporter, then runs Jest with `jest -i` (sequential execution). The reporter produces console advice and an HTML report (`test-report.html`).

**`assess`** is intended for one-command marking: installs everything, then runs the full test suite.

**`zip`** is a PowerShell command that copies the project (excluding `node_modules` and the temp `ema/` folder) into `25J-EMA.zip`.

---

## API scripts (`api/`)

| Script | Command |
|---|---|
| `npm run build` | Compile TypeScript (`tsc --build`) |
| `npm run dev` | Start the API with file watching (`tsx watch app.ts`) |
| `npm run test` | Run Jest tests (passes with no tests found) |
| `npm run test:cov` | Run Jest tests with coverage reporting |
| `npm run docs` | Generate TypeDoc documentation |
| `npm run serve-docs` | Generate docs then serve them at `http://localhost:8080` |
| `npm run build-docs` | Alias for `docs` (used by the root build script) |
| `npm run build-db` | Compile and execute `scripts/dbBuild.ts` to rebuild the SQLite database |

---

## React Native scripts (`reactnative/`)

| Script | Command |
|---|---|
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Production build via Vite |
| `npm run preview` | Preview the production build |
| `npm start` | Start via Expo |
| `npm run build-docs` | Generate TypeDoc documentation |
| `npm run serve-docs` | Serve the generated docs locally |
| `npm run test` | Run Jest tests (using `jest.config.cjs`) |
| `npm run check` | Type-check without emitting (`tsc --noEmit`) |
