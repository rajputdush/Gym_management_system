# Ironclad — Gym Management Frontend

A React + Vite + Tailwind frontend for the gym management backend, with three
dashboards: **Admin**, **Trainer**, and **Member**.

## Setup

```bash
npm install
npm run dev
```

The app expects the backend at `http://localhost:5000` by default — change
this in `.env` (`VITE_API_URL`) if yours runs elsewhere.

## Before you run it: apply the backend patches

The frontend needs a few small additions to your backend that weren't wired
up yet. They're in `../backend-patches/` (delivered alongside this project).
See that folder's `README.md` for exactly what changed and why — nothing
existing was removed, only added or fixed.

## Logging in

Use whatever account you created via `/register-admin`, `create-member`, or
`create-trainer`. The role on the account determines which dashboard you land
on after login (`/admin`, `/trainer`, or `/member`).

## Structure

- `src/api/` — axios client + one function per backend endpoint
- `src/context/AuthContext.jsx` — session/login state
- `src/components/` — shared UI primitives and the sidebar shell
- `src/pages/admin|trainer|member/` — one folder per role
