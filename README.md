# AI Procurement Copilot 🤖📋

**Intelligent Purchase & Vendor Management — built with freestyle SAP UI5**

A production-styled procurement management system (in the spirit of SAP Ariba) built entirely with freestyle SAP UI5/Fiori, demonstrating advanced frontend architecture and six genuinely explainable AI features — with zero backend dependency, zero API keys, and zero deployment risk.

---

## Why this project (for reviewers)

This project is deliberately architected to showcase **frontend-focused SAP development depth**, not backend/CAP skills:

| Skill area | Where it shows up |
|---|---|
| **Freestyle SAPUI5 architecture** | Full MVC separation — `controller/`, `view/`, `model/`, `service/`, `formatter/`, `fragment/` — no business logic in controllers |
| **Enterprise navigation patterns** | `sap.tnt.ToolPage` + `SideNavigation` shell, `sap.m.routing.Router` with named routes across 8 screens |
| **Reusable service layer** | `ProcurementService.js` abstracts all data access; `AIService.js` abstracts all AI logic — controllers never touch raw data or scoring logic directly |
| **OData-ready design** | Every screen binds to data returned by service methods, never to a hardcoded JSONModel path — swapping mock JSON for a real OData/REST backend later touches only `ProcurementService.js` |
| **SAP Fiori 3 design language** | `sap_horizon` theme, `sap.m` control library throughout, ObjectStatus/ObjectHeader/GenericTile used per Fiori guidelines |
| **VizFrame charting** | Column, bar, and donut charts on Dashboard and Analytics screens |
| **Explainable AI engineering** | Every AI feature returns *why*, not just an answer — see below |
| **Testing discipline** | 22 unit tests covering all 6 AI features and the data service, runnable with `npm test`, with zero UI5 runtime required |

---

## Architecture

```
Browser (SAP UI5 Freestyle, sap_horizon theme)
        │
        ├── view/ + fragment/     → XML views, Fiori 3 controls
        ├── controller/           → thin controllers, call services only
        ├── formatter/            → shared display formatting (status colors, currency, etc.)
        │
        ├── service/ProcurementService.js  → data access layer (mock JSON today, OData/REST-ready)
        └── service/AIService.js            → all 6 AI features, explainable rules engines
                │
                └── mockdata/*.json    → realistic seed data, including deliberately
                                          anomalous records for fraud-detection demo
```

**Data flow discipline**: no view binds directly to a hardcoded model path, and no controller contains scoring/business logic inline. Everything routes through the two service classes. This is the single architectural decision that makes the "designed so OData can be integrated later without major changes" requirement actually true, rather than aspirational.

---

## The 6 AI Features — and why they're explainable, not black-box

Every AI feature in this app is implemented as a **weighted scoring engine or rules-based heuristic with human-readable reasoning**, not a call to an external LLM API. This is a deliberate architecture decision, explained in detail in `service/AIService.js`:

1. **No external dependency** — the app runs with zero API keys, zero network calls to third parties, and zero cost. It demos reliably every single time, with no risk of a rate limit or outage during an interview.
2. **Explainability** — a procurement approver needs to see *why* a vendor was recommended or an invoice was flagged, not just trust an opaque score. Every result includes the reasoning.
3. **Swappable** — each AI method has a narrow, single-purpose signature (e.g. `recommendVendor(vendors, category)`). Swapping the internals for a real OpenAI/Gemini call later is a contained change to one file.

| Feature | What it does | Where |
|---|---|---|
| **Vendor Recommendation** | Weighted scoring (price 25%, quality 35%, delivery 25%, risk 15%) across all eligible vendors in a category, with a plain-English explanation of the top pick | Vendor List → "AI Recommend Vendor"; also inline on Create Purchase Request |
| **Quotation Summarization** | Compares multiple quotations on price/delivery/warranty, normalizes them into a 0-100 score, and picks a balanced recommendation | Quotation Comparison screen |
| **Procurement Chat Assistant** | Pattern-matches natural-language questions ("which vendor delivers fastest?", "show high-risk suppliers") to real queries against live app data — answers are always grounded, never hallucinated | AI Assistant screen |
| **Spend Insights** | Auto-generates narrative insights from purchase request data (top spending department, high-value requests, rejected-request savings) | Dashboard |
| **Vendor Risk Score** | Six-factor risk scoring (delivery reliability, defect rate, trading history, certifications, blacklist status, order volume) with itemized reasons | Vendor Detail screen |
| **Duplicate Invoice / Fraud Detection** | Flags duplicate invoice numbers, price mismatches vs. the original purchase request, blacklisted vendors, and missing GST — each with a specific, cited reason | Analytics screen ("AI Risk Analysis") |

---

## Screens (Phase 1 + Phase 2 AI)

- **Dashboard** — KPI tiles, spend-by-department chart, AI spend insights
- **Purchase Request List** — filterable table, click any row for full detail + Approve/Reject workflow actions
- **Create Purchase Request** — full form with inline AI vendor recommendation
- **Vendor List** — all vendors with rating/risk/status, AI Recommend Vendor dialog
- **Vendor Detail** — full profile with AI risk assessment and itemized reasoning
- **Quotation Comparison** — select a request, see AI-summarized quotation comparison
- **AI Assistant** — chat interface with quick-suggestion buttons
- **Analytics** — spend-by-vendor and risk-distribution charts, AI invoice fraud/anomaly table

---

## Running locally

This is a static freestyle SAPUI5 app — no build step, no server-side code, no database. Any static file server works:

```bash
cd webapp
npx http-server -p 8080
```

Then open `http://localhost:8080/index.html`.

Alternatively, open `webapp/index.html` directly with the VS Code "Live Server" extension, or serve the whole project root with any static file server pointed at `webapp/` as the document root.

## Running the AI logic tests

```bash
npm test
```

This runs 22 unit tests directly against `AIService.js` and `ProcurementService.js` using a lightweight Node shim for `sap.ui.define` (see `test/ui5-shim.js`) — no browser or UI5 runtime required. Tests cover all 6 AI features against the actual mock dataset, including the deliberately-seeded duplicate invoice, blacklisted vendor, and price-mismatch records.

---

## What I'd build next (interview answer to "what would you add?")

- Wire `ProcurementService.js` to a real OData/REST backend (the abstraction is already in place for this)
- Add SAP Build Process Automation (BPA) for the multi-stage approval workflow, replacing the current in-app status field
- Real OCR for invoice upload (Tesseract.js), matching the pattern used in my other project, [ExpenseGuard](../expense-guard)
- Role-based views (Employee / Manager / Finance / Procurement Team) with SAP BTP authentication
- Deploy to SAP BTP Cloud Foundry as an HTML5 app with destinations

---

## Tech Stack

| Component | Technology |
|---|---|
| Frontend | SAP UI5 Freestyle |
| Design | SAP Fiori 3 (sap_horizon theme) |
| Charts | VizFrame |
| AI | Explainable rules/scoring engines (JavaScript) — see architecture note above |
| Data | Local mock JSON, OData-ready service abstraction |
| Testing | Node.js `assert`, 22 unit tests |
