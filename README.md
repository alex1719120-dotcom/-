# School Finance Manager

A web app for managing school projects' finances: track the budget allocated
to each project, record its income and expenses, and see the remaining
balance at a glance.

## Features

- **Dashboard** — overview of all projects with total allocated budget,
  total income, total expenses, and total remaining funds across the school.
- **Projects** — create a project with a name, description, and allocated
  budget; each project tracks its own status (Active / On Hold / Completed).
- **Transactions** — record income (e.g. donations, additional grants) and
  expenses (e.g. purchases) per project, each with an amount, category,
  date, and note.
- **Remaining balance** — automatically computed per project as
  `allocated budget + income − expenses`, and rolled up school-wide on the
  dashboard.

## Tech stack

- **Backend**: Node.js, Express, SQLite (`better-sqlite3`), TypeScript, Zod
  for request validation.
- **Frontend**: React, TypeScript, Vite, Tailwind CSS, React Router.

## Project structure

```
server/   Express REST API + SQLite database
client/   React single-page app
```

## Getting started

### 1. Backend API (http://localhost:4000)

```bash
cd server
npm install
npm run dev
```

The SQLite database file (`server/data.sqlite3`) is created automatically
on first run.

### 2. Frontend (http://localhost:5173)

In a separate terminal:

```bash
cd client
npm install
npm run dev
```

The Vite dev server proxies `/api/*` requests to the backend on port 4000,
so just open http://localhost:5173.

### Production build

```bash
cd server && npm run build && npm start
cd client && npm run build   # outputs static files to client/dist
```

## API overview

| Method | Path                              | Description                          |
| ------ | ---------------------------------- | ------------------------------------- |
| GET    | `/api/projects`                    | List all projects with totals         |
| POST   | `/api/projects`                    | Create a project                      |
| GET    | `/api/projects/:id`                | Get one project with totals           |
| PUT    | `/api/projects/:id`                | Update a project                      |
| DELETE | `/api/projects/:id`                | Delete a project (and its transactions) |
| GET    | `/api/projects/:id/transactions`   | List a project's transactions         |
| POST   | `/api/projects/:id/transactions`   | Add an income/expense transaction     |
| DELETE | `/api/transactions/:id`            | Delete a transaction                  |
| GET    | `/api/summary`                     | School-wide totals across all projects |
