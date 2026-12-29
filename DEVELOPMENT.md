# Development Guide

This guide covers everything you need to clone, run, modify, test, and sync **Quick Invoice & Receipt Generator** on another PC.

---

## Prerequisites

- **Node.js** `v18+` (originally built & tested on **Node `v23.6.1`** / **npm `10.9.2`**)
- **Git**
- A code editor (recommended: **VS Code** with the *Tailwind CSS IntelliSense* extension)

---

## Clone & Run on Another PC

```bash
git clone https://github.com/niloyahsan1/quick-invoice-generator.git
cd quick-invoice-generator
npm install
npm run dev
```

Once Vite starts, open `http://localhost:5173`.

- **No `.env` file** or API keys are needed.
- **No backend or database** setup is required — everything runs in the browser using `localStorage`.

---

## NPM Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Vite dev server with hot module replacement (`http://localhost:5173`). |
| `npm run build` | Runs TypeScript type-checking (`tsc -b`) and builds the production bundle into `dist/`. |
| `npm run preview` | Serves the compiled `dist/` bundle locally to verify production behavior. |

---

## Architecture & File Map

| Path | Responsibility |
| --- | --- |
| `src/types/document.ts` | Core TypeScript types (`DocType`, `CurrencyCode`, `PresetId`, `DocumentData`, `SenderProfile`, `ClientInfo`, `PaymentInfo`, `SignatureConfig`, `AppBackup`, etc.). |
| `src/data/presets.ts` | `ACCENT_PRESETS`, `PAYMENT_TERMS_OPTIONS`, `PAYMENT_METHOD_OPTIONS`, empty defaults, `createFreshDocument`, `createStarterDocument`, and `applyPreset`. |
| `src/utils/format.ts` | Currency registry (`CURRENCIES`, `CURRENCY_LIST`), `formatCurrency`, `calculateTotals`, date/month helpers, `formatDocNumber`, `extractSeqNumber`, `buildPdfFilename`, and `hasAnyPaymentInfo`. |
| `src/utils/storage.ts` | Safe `localStorage` read/write helpers, `processLogoFile` (validates & resizes raster logos to max `420×200` PNG), `exportBackupJson`, and `parseBackupJson`. |
| `src/index.css` | Tailwind v4 `@import "tailwindcss"`, dark mode `@custom-variant`, fonts (`Inter`, `Caveat`), and `@media print` A4 rules (`.print-root`, `.print-scale-box`, `.print-unscale`, `.print-sheet`). |
| `src/App.tsx` | Top-level React state, `localStorage` sync effects, Invoice/Receipt switching, save/history/clone handlers, JSON backup/restore, and `window.print()` filename handling. |
| `src/components/Header.tsx` | App bar, privacy badge, Invoice/Receipt segmented toggle, History button, Light/Dark switch, Save & Download PDF buttons, and mobile `Edit \| Preview` tabs. |
| `src/components/EditorPanel.tsx` | All form sections, Quick Presets bar, logo dropzone, accent picker, saved clients dropdown, drag/button-reorderable line items, math toggles, payment instructions, notes & signature controls. |
| `src/components/PreviewPane.tsx` | Preview stage with `ResizeObserver` scaling (`Fit` / `100%`) around `PreviewSheet`. |
| `src/components/PreviewSheet.tsx` | The pure-white A4 paper layout (`794px × 1123px` on screen, `210mm × 297mm` in print). |
| `src/components/HistoryDrawer.tsx` | Slide-over drawer for searching, filtering, loading, cloning for a new month, deleting, and exporting/importing `.json` backups. |
| `src/components/SignaturePad.tsx` | DPR-scaled `<canvas>` supporting pointer (mouse & touch) signature drawing. |
| `src/components/ConfirmModal.tsx` | Reusable confirmation modal (reset document, delete history entry, restore backup). |
| `src/components/Toast.tsx` | Lightweight bottom-right toast notification stack. |

---

## Common Modification Guides

### 1. Adding a New Currency

1. Add the currency code to `CurrencyCode` in `src/types/document.ts`:
   ```ts
   export type CurrencyCode = 'BDT' | 'USD' | 'EUR' | 'GBP' | 'INR'
   ```
2. Add its metadata to `CURRENCIES` and include it in `CURRENCY_LIST` in `src/utils/format.ts`.

### 2. Adding or Editing Quick Presets

1. Update `PresetId` in `src/types/document.ts` if adding a new preset ID.
2. Add its label/hint to `PRESET_META` and handle its logic inside `applyPreset()` in `src/data/presets.ts`.
3. Update the preset toast label in `handleApplyPreset` inside `src/App.tsx` if you added a new preset.

### 3. Customizing Accent Color Swatches

Edit `ACCENT_PRESETS` in `src/data/presets.ts`. Each entry takes `{ name, hex }`.

### 4. Editing the A4 PDF Layout & Print Styles

- **Document content & layout:** Edit `src/components/PreviewSheet.tsx`. Keep the sheet in light mode (`color-scheme: light`, white background) so Dark Mode never bleeds onto exported PDFs.
- **Preview scaling:** `src/components/PreviewPane.tsx` wraps `PreviewSheet` inside `.print-scale-box` and `.print-unscale` (using `794px × 1123px` for A4 at 96 DPI).
- **Print rules:** Edit `@media print` in `src/index.css`. Always verify that `.print-unscale` and `.print-sheet` reset `transform: none !important;` and keep `width: 210mm !important;`, and that `.no-print` hides all UI chrome.

### 5. Working with `localStorage` Data

All app state is stored in the browser under these keys (`src/utils/storage.ts`):

| Key | Contents |
| --- | --- |
| `qrg_sender` | Sender profile & Base64 logo |
| `qrg_payment_defaults` | Default payment instructions (Bank, bKash, Nagad, Payoneer/Link) |
| `qrg_clients` | Saved client quick-fill list |
| `qrg_history` | Saved invoices and receipts |
| `qrg_counters` | Auto-increment counters (`{ invoice, receipt }`) |
| `qrg_draft` | Currently open document draft |
| `qrg_theme` | App shell theme (`"light"` or `"dark"`) |

You can inspect or delete them via **Browser DevTools → Application → Local Storage**, or clear your test workspace cleanly by running `localStorage.clear()` in the console.

---

## Pre-Push Verification Checklist

Before pushing changes, verify:

1. **Type-check & build:** Run `npm run build` and ensure it exits with `0` and no TypeScript errors.
2. **PDF print output:** Press **Download PDF** (in Chrome/Edge print preview):
   - Paper size is **A4 Portrait** with no headers/footers or app UI chrome.
   - Sheet renders at full width (not scaled down) and stays **pure white** even when app **Dark Mode** is enabled.
   - Default filename matches `INV-2026-XXX_ClientName` / `REC-2026-XXX_ClientName`.
3. **Invoice vs Receipt:** Toggle between modes and verify Receipt shows the `PAID` stamp, Payment Date, Payment Method, `Amount Paid`, and hides Payment Instructions.
4. **Mobile layout:** Resize DevTools viewport to ~`390×844` and verify the `Edit | Preview` tab toggle works with no horizontal overflow.

---

## Syncing Across PCs (Git Workflow)

Before starting work on either PC:

```bash
git pull origin main
```

After making and testing your changes:

```bash
git status
git add .
git commit -m "feat: describe your change"
git push origin main
```

> **Note:** If you notice `tsconfig*.tsbuildinfo` showing up as modified in git status, it is generated by TypeScript incremental builds (`tsc -b`). You can leave it untouched or stop tracking it later with `git rm --cached *.tsbuildinfo`.

---

## Deploying (Optional)

Since this is a static single-page app, run `npm run build` and deploy the `dist/` folder to any static host:

- **Vercel / Netlify / Cloudflare Pages:** Connect the GitHub repo with build command `npm run build` and output directory `dist`.
- **GitHub Pages:** Set `base: '/quick-invoice-generator/'` in `vite.config.ts` if deploying under the project subpath.
