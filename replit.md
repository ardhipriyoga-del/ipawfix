# EMC Admission Operan

Aplikasi manajemen operan shift pasien rawat inap untuk RS EMC Pekayon. Mengelola data pasien, pending operan, laporan shift, dan sinkronisasi data dari TrakCare.

## Run & Operate

- `pnpm --filter @workspace/emc-admission run dev` — jalankan frontend (port 26052)
- `pnpm --filter @workspace/api-server run dev` — jalankan API server
- `pnpm run typecheck` — full typecheck semua packages
- `pnpm run build` — typecheck + build semua packages

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 19 + Vite + Tailwind CSS v4 + Wouter (hash routing)
- State: IndexedDB via `idb` (semua data disimpan lokal di browser — 100% offline)
- Auth: localStorage session (built-in, tanpa server)
- API: Express 5 — proxy ke TrakCare untuk sinkronisasi data pasien
- PDF: jspdf + jspdf-autotable
- Excel: xlsx

## Where things live

- Frontend app: `artifacts/emc-admission/src/`
- Pages: `artifacts/emc-admission/src/pages/`
- Context (Auth, App): `artifacts/emc-admission/src/context/`
- IndexedDB schema & helpers: `artifacts/emc-admission/src/lib/db.ts`
- TrakCare API proxy route: `artifacts/api-server/src/routes/trakcare.ts`

## Default Login

- Username: `admin`
- Password: `admin123`

## Architecture decisions

- Data disimpan 100% di IndexedDB (offline-first), tidak butuh database server.
- Routing menggunakan hash (`#/login`, `#/patients`) agar bisa di-build sebagai single file.
- TrakCare sync dilakukan via Express proxy karena TrakCare tidak mengizinkan CORS dari browser langsung.
- Session timeout dikonfigurasi dari settings (default 30 menit).

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
