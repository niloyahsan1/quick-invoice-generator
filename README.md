# Quick Invoice & Receipt Generator

A fast, minimalist, single-page web app to create, preview, and download clean A4 **Invoices** and **Payment Receipts** as PDF files directly in your browser — with **zero signup, zero backend, and zero watermarks**.

Built for freelancers, private tutors, and small businesses who want to send crisp, professional billing documents in under 60 seconds.

---

## Features

- **Invoice & Receipt Modes**
  - **Invoice:** Issue Date, Due Date, Payment Terms (`Due on Receipt`, `Net 7`, `Net 15`, `Net 30`, `Custom`), Payment Instructions block, and a prominent **Total Due** (or **Balance Due**) badge.
  - **Receipt:** Payment Date, Payment Method (`Bank Transfer`, `bKash`, `Nagad`, `Cash`, `Payoneer`, `Stripe`, `Card`, or custom), a rotated **PAID** stamp badge, and **Amount Paid**.
- **One-Tap Quick Presets:** `General`, `Freelance` (milestones + advance/deposit deduction), and `Tutoring` (monthly billing period + session units).
- **Branding & Styling**
  - Drag-and-drop or click **Logo Upload** (PNG, JPG, SVG, WebP — resized automatically for `localStorage`).
  - **5 Accent Color Presets** (Slate Black, Royal Blue, Emerald, Coral, Deep Indigo) plus a custom color picker and hex input.
  - **Auto-incrementing Document Numbers** (`INV-2026-001`, `REC-2026-001`).
- **Dynamic Line Items & Live Math**
  - Add, remove, and reorder line items via drag handle or up/down buttons.
  - Toggleable columns: `Qty`, `Unit`, `Rate`.
  - **4 Currencies:** `BDT (৳)`, `USD ($)`, `EUR (€)`, `GBP (£)` with comma grouping.
  - Toggleable **Discount** (`%` or flat), **Tax / VAT** (custom label + `%`), and **Advance / Deposit Paid** deduction.
- **Payment Instructions & Signatures**
  - Built-in support for Bank Transfer, **bKash** & **Nagad** (`Personal`, `Merchant`, or `Agent`), Payoneer/Stripe links, and custom notes.
  - Optional **Signature Line** with both **Typed** (handwriting script) and **Draw** (mouse/touch canvas) modes.
- **Local History & Portability**
  - Sender profile, logo, payment defaults, saved clients quick-fill, document history, counters, draft, and theme persist in `localStorage`.
  - **Recent Documents Drawer** with search, type filter, Edit, **Clone for new month**, Delete, and **Export / Import Backup (`.json`)**.
- **Responsive Layout & Clean A4 PDF Export**
  - Desktop split-screen (editor left, live scaled A4 preview right) and mobile **Edit | Preview** tab toggle.
  - Light/Dark mode for the app shell while keeping the A4 sheet strictly crisp white (`210mm × 297mm`).
  - Uses native browser print (`window.print()`) with tuned `@media print` CSS and smart default filenames (e.g., `INV-2026-004_AcmeCorp.pdf`).

---

## Tech Stack

- **Framework:** React 18 + TypeScript
- **Build Tool:** Vite 6
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **Icons:** `lucide-react`
- **Fonts:** `Inter` (UI & A4 typography) and `Caveat` (optional typed signature)

---

## Quick Start

```bash
git clone https://github.com/niloyahsan1/quick-invoice-generator.git
cd quick-invoice-generator
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. No `.env` file, database, or backend server is required.

### Build & Preview

```bash
npm run build      # Type-check with TypeScript and build production bundle to dist/
npm run preview    # Serve the production build locally
```

---

## Project Structure

```text
├── index.html                  # App entry HTML, fonts, and favicon
├── package.json                # Dependencies and npm scripts
├── vite.config.ts              # Vite + React + Tailwind v4 configuration
├── tsconfig*.json              # TypeScript configuration
└── src/
    ├── main.tsx                # React root mount
    ├── index.css               # Tailwind v4 setup, theme variant, and @media print A4 rules
    ├── App.tsx                 # Top-level state, persistence, history, backup & PDF export
    ├── types/
    │   └── document.ts         # Shared TypeScript interfaces and types
    ├── data/
    │   └── presets.ts          # Accent swatches, payment options, starter docs & presets
    ├── utils/
    │   ├── format.ts           # Currency, totals math, dates, doc numbering & PDF filenames
    │   └── storage.ts          # localStorage helpers, logo resizing & JSON backup import/export
    └── components/
        ├── Header.tsx          # Top bar, Invoice/Receipt toggle, theme, save & PDF buttons
        ├── EditorPanel.tsx     # Left-hand form sections, presets, items & adjustments
        ├── PreviewPane.tsx     # Responsive scaled preview stage with Fit / 100% zoom
        ├── PreviewSheet.tsx    # Crisp white A4 document renderer
        ├── HistoryDrawer.tsx   # Saved docs list, search, clone & JSON backup/restore
        ├── SignaturePad.tsx    # DPR-scaled mouse/touch drawing canvas
        ├── ConfirmModal.tsx    # Confirmation dialog for reset/delete/import
        └── Toast.tsx           # Bottom-right notification toasts
```

---

## Privacy

**100% Client-Side • Your data stays in your browser.**  
Nothing you enter is ever sent to a server. All profiles, logos, saved clients, and documents live exclusively in your browser's `localStorage`. Use **History → Export Backup** to save a `.json` copy before clearing browser data or switching devices.

---

## Local Development

See [DEVELOPMENT.md](./DEVELOPMENT.md) for setting up, modifying, testing, and syncing this project across multiple PCs.
