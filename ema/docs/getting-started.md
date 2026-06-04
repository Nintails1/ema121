# Getting Started

A quick guide to setting up and running the Isca Augusta duty roster project locally.

## Prerequisites

- **Node.js** (v18 or later recommended)
- **npm** (comes with Node.js)
- **PowerShell** (for the `zip` script — Windows only)

## Project layout

```
.
├── api/              Express REST API (TypeScript, SQLite)
├── reactnative/      React Native web client (Vite, TypeScript)
├── scripts/          Root-level build & test tooling
├── docs/             Project documentation (Markdown)
├── db/               Shared database seed data
├── shared-libraries/ Code shared between api and reactnative
├── jest.config.js    Root Jest config (runs both sub-project test suites)
└── package.json      Root orchestration scripts
```

## Initial setup

From the project root, install dependencies for all three package.json files in one command:

```bash
npm run install-deps
```

This runs `npm ci` in the root, `reactnative/`, and `api/` directories.

## Running the app

Start both the API server (port 3001) and the React Native Vite dev server together:

```bash
npm run dev
```

Or start them individually:

```bash
npm run service:dev      # API only (tsx watch, auto-reloads on changes)
npm run reactnative:dev  # React Native only (Vite dev server)
```

Once running (VCE):

Remember to replace USERID with your VCE USERID

- **App**: open the URL shown by Vite `https://user.ocl.open.ac.uk/user/USERID/proxy/absolute/5173`
- **Swagger UI**: `https://user.ocl.open.ac.uk/user/USERID/proxy/3001/api-docs/`
- **Database browser**: `https://user.ocl.open.ac.uk/user/USERID/proxy/3001/database` 
- **Server status**: `https://user.ocl.open.ac.uk/user/USERID/proxy/3001/index.html`

Once running (local):

- **App**: open the URL shown by Vite (usually `http://localhost:5173`)
- **Swagger UI**: `http://localhost:3001/api-docs/`
- **Database browser**: `http://localhost:3001/database` (dev only)

## Running tests

```bash
npm test
```

This compiles the custom Jest reporter, then runs both the API and React Native test suites sequentially. Results are printed to the console with advice for any failures, and an HTML report is written to `test-report.html`.

To install dependencies and run tests in a single step:

```bash
npm run assess
```

## Building documentation

```bash
npm run build    # generate TypeDoc + combined HTML docs into docs-html/
npm run serve    # build then serve docs 
```

## Rebuilding the database

If you need to recreate the SQLite database from the seed scripts:

```bash
cd api
npm run build-db
```

## Type-checking

To type-check the React Native code without emitting files:

```bash
cd reactnative
npm run check
```

## Packaging for submission (Windows)

```bash
npm run zip
```

Creates `25J-EMA.zip` containing the full project (excluding `node_modules`). This runs in PowerShell on Windows only, please use the TM352 ema submit command on the VCE.

## Further reading

- [scripts.md](scripts.md) — full reference for every npm script
- [specifcation.md](specifcation.md) — system specification and data model
- Swagger UI at `/api-docs/` — interactive API documentation
