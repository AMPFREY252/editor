# Stratenet Docs

**All editors in one place — by Stratenetcomputing and Digital Media.**
*"We Build, We Design, We Deliver"*

Tel / WhatsApp: **0773252005** · WhatsApp link: <https://wa.me/256773252005>

A complete, premium **static web app** built with **pure HTML, CSS, JavaScript and Bootstrap 5**. No React. No Next.js. No npm build. Drag the folder to Vercel and it works.

---

## 🚀 Deploy to Vercel (60 seconds)

1. Go to <https://vercel.com/new> (sign in free).
2. **Drag this whole folder** (`MY TOOL`) onto the drop zone — or click *Add New → Project* and upload the folder.
3. Vercel detects a static site automatically. **Do not change any build settings** (no framework, no build command, output directory = root).
4. Click **Deploy**. Done — your app is live at `https://your-project.vercel.app`.

> Also works on Netlify (drag to app.netlify.com/drop), GitHub Pages, or any static host. It even runs offline from a USB stick — just open `index.html`.

---

## ✨ What's inside (12 editors)

| Editor | File | Highlights |
|---|---|---|
| Document Editor | `editor-document.html` | Word-like WYSIWYG, headings, lists, images, tables, **KaTeX equations** (type `x^2+1`), Export PDF |
| LaTeX Visual Editor | `editor-latex.html` | Looks like Word, auto-numbered sections, exports a **LaTeX-style PDF — no code shown** |
| Markdown Editor | `editor-markdown.html` | Live split preview (marked.js), toolbar, export .md/PDF |
| Code Editor | `editor-code.html` | HTML/CSS/JS with instant live preview + console, **Python via Pyodide** (lazy one-time download) |
| Spreadsheet Editor | `editor-sheet.html` | Excel-style grid, formula bar: `=SUM`, `=AVG`, `=MIN`, `=MAX`, `=COUNT`, arithmetic, CSV export |
| Presentation Editor | `editor-presentation.html` | Slide builder, thumbnails, fullscreen **Present mode**, one-slide-per-page PDF export |
| PDF Editor | `editor-pdf.html` | pdf.js viewer, pen/highlight/note annotations, **flattened PDF export** |
| Image Editor | `editor-image.html` | Open/camera, crop, rotate, flip, filters (brightness/contrast/saturation/blur/gray/sepia), text overlay, PNG download |
| CV / Resume Builder | `editor-cv.html` | Form → live A4 preview, 3 themes, print-to-PDF |
| Notes Editor | `editor-notes.html` | Notion-style blocks, checklists, drag-reorder |
| Form Builder | `editor-form.html` | 8 field types, live preview, JSON export |
| Whiteboard / Mindmap | `editor-whiteboard.html` | Draggable nodes, connections, freehand pen, PNG export |

---

## 🏠 Dashboard (`index.html`)

- Glass sticky navbar with live **search**, Templates link, green **WhatsApp Us** button, avatar menu
- Animated gradient **hero** with floating shapes, headline *"Create Anything. Anywhere."*, and 3 CTAs (**+ New Document**, **Browse Templates**, **Chat on WhatsApp**)
- **Stats row** with count-up animation (Documents, Templates, Exports, Users)
- Category pills: All | Documents | Design | Code | Media | Office | PDF (smooth fade)
- **All-Editors-on-Earth grid** — 1 column phone, 2 tablet, 4 desktop; every card has [Open] + a WhatsApp help icon
- **Recent Documents** with per-card menu: Open, Rename, *Share via WhatsApp*, Duplicate, **Download**, Delete + Favourites stars, Sort, Folders (School, Work, CVs, Business, Personal + create your own)
- **Import & Organise** — drag & drop or pick files; every import lands in the right editor, is auto-sorted into a folder (Documents, PDFs, Images, Spreadsheets…), tagged `imported` + file type, with duplicates skipped and an organised summary
- **Download all (ZIP)** button — packs the whole workspace into one ZIP that keeps your folder layout
- **Templates Gallery** — CV, Assignment, Report, Thesis, Business Proposal, Invoice, Letter with [Use] + [Ask on WhatsApp]
- **Stratenet Support card** + full branded footer on every page

## 📱 Mobile

- Fixed bottom navigation: **Home · + New · Templates · WhatsApp · Profile** (phones only)
- Editors switch to **Edit | Preview** tabs; desktops get side-by-side views
- Floating pulsing **WhatsApp button** on every page → `https://wa.me/256773252005`

## 💾 Data & offline

- **localStorage** — folders, tags, favourites, stats, settings
- **IndexedDB** (`stratenet-docs`) — document content, imported files (blobs), autosave
- **Import & Organise**: `.docx` (mammoth.js), `.tex`, `.pdf`, `.md`, `.txt`, `.csv`, images (gallery, **camera** or drag & drop) — auto-sorted into folders, auto-tagged, duplicates skipped
- **Export & Download**: per-document **Download** (document/latex → Word `.doc`, markdown/notes → `.md`, sheet → `.csv` with live formulas, code/presentation/CV → `.html`, form → `.json`, whiteboard → `.png`, PDF & image → the original file), **Download all (ZIP)** with folder structure, and **JSON backup / restore** of everything (Profile menu)
- **PWA**: `manifest.json` + `service-worker.js` — installable, works offline after first visit

## 🗂 Project structure

```
MY TOOL/
├── index.html                  ← dashboard
├── editor-*.html               ← 12 editor pages
├── css/style.css               ← complete design system
├── js/whatsapp.js              ← WhatsApp CTAs, FAB, bottom nav, toasts, helpers
├── js/storage.js               ← localStorage + IndexedDB
├── js/templates.js             ← the 7 templates
├── js/import.js                ← file import + auto-organise (folders, tags, duplicates)
├── js/export.js                ← downloads: per-doc files, ZIP of everything, JSON backup/restore
├── js/app.js                   ← dashboard logic
├── js/editor.js                ← editor shell + document/latex/markdown/notes/form/whiteboard
├── manifest.json  service-worker.js  icons/  README.md
```

## 🔧 Customisation

- **Phone/WhatsApp number**: search `0773252005` / `256773252005` — used in `js/whatsapp.js`, footers and buttons.
- **Email**: replace `stratenetcomputing@gmail.com` in the footer with your real address.
- **Colours**: edit the CSS variables at the top of `css/style.css` (`--sn-navy`, `--sn-blue`, `--sn-purple`, `--sn-green`, `--sn-gold`).
- **New templates**: add objects to `SN.templates` in `js/templates.js`.

> Libraries load from CDNs (Bootstrap, Animate.css, AOS, KaTeX, mammoth, marked, html2pdf, pdf.js, Pyodide). First visit needs internet; the service worker caches them for offline use afterwards.

---

## 💰 Payments & Admin (added features)

**Downloads are the only paid action — creating, editing and AI preview are FREE.**

- **Paywall on every Download/Export button** — first download attempt opens a modal: *Download = 5,000 UGX per file OR PRO 15,000 UGX/month unlimited*, with `[Pay Per Download] [Upgrade PRO] [Cancel]` + instant activation-code entry.
- **Payment flow (no gateway)** — Step 1 collects Full Name + Phone (Document Name auto-filled, Plan selector). Step 2 shows deposit details: *MTN MoMo / Airtel 0773252005 · Names: STRATENET COMPUTING · Reference: your name*, then `[I Have Sent Money]` saves a **pending** payment to `localStorage['stratenet_payments']` and offers `[Call Admin]` (`tel:0773252005`) and `[WhatsApp Admin]` (`wa.me/256773252005?text=Hi Stratenet, I am NAME, I paid AMOUNT for PLAN`). Documents stay **locked until the admin approves** — or the user redeems a `STRATE-PRO-XXXX` code.
- **`admin.html` — Admin Dashboard** (password `Strate@ampfrey`, 3 wrong tries = 1-minute lock, sessionStorage): dark-navy sidebar + gold, Stripe-style. Stats (Total Users, Docs Created, Downloads, Pending Payments, Total Earnings UGX, PRO Users) with **Chart.js bar + pie** charts. Payment Requests table (`Approve & Unlock` / `Reject` / `Call` / `WhatsApp`), Users table (`Make PRO` / `Block` / `Unblock` / `Call`), Activation Codes generator, Settings (change prices, toggle Free downloads / AI / Scanner, announcement banner, Export Data JSON) and an Activity Log.
- **`scan.html` — Document Scanner**: camera capture, Rotate, Enhance, Add Page, Upload from Gallery, Save as PDF (same paywall) + optional save to My Documents.
- **Stratenet AI panel** (Document Editor only): `[AI Write] [Fix Grammar] [Summarize] [Translate Luganda]` + prompt box, *"Stratenet AI is thinking…"* loading, result preview and `[Insert]`. 100% offline template AI — no API key.
- **localStorage keys**: `stratenet_payments` (payment requests), `stratenet_users`, `stratenet_codes`, `stratenet_settings`, `stratenet_activity`.
- Admin approvals apply on the admin's device/browser; for users on other devices, send them an activation code — they enter it in the paywall and unlock PRO instantly.

© 2026 Stratenetcomputing and Digital Media | Tel: 0773252005 | WhatsApp: 0773252005
