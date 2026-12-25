# Krifi Project Hub

One address for everything Krifi: a public hub of pages and tools, and a private staff system for running the business.

Live site: <https://kozhirarif-cyber.github.io/krifi-hub/>

## What is where

| Address | Folder | What it is | Who can open it |
| --- | --- | --- | --- |
| `/` | `index.html` | Hub homepage with all gateways | Everyone |
| `/general/` | `general/` | Product gallery, brochure concepts, research, price list | Everyone |
| `/invoice-maker/` | `invoice-maker/` | Browser-based invoice maker | Everyone |
| `/app/` | `system/` (source) | Staff system: Admin, Inventory, Client data, Sales, Invoices | Signed-in staff |
| (not served) | `web-platform/` | Source snapshot of the live website on Vercel | Read on GitHub |
| `/projects/…` | `projects/` | Redirects from the old addresses | Everyone |

The live website runs separately at [web-platform-kozhir.vercel.app](https://web-platform-kozhir.vercel.app/en). Its snapshot in `web-platform/` leaves out environment files and generated files; see [`web-platform/README.md`](web-platform/README.md).

## The staff system

The system is a web app in [`system/`](system/). The app itself is public code with **no business data in it**. Data is saved in private repositories, one per department:

| Department | Private data repository |
| --- | --- |
| Admin | `krifi-data-admin` |
| Inventory | `krifi-data-inventory` |
| Client data | `krifi-data-clients` |
| Sales | `krifi-data-sales` |
| Invoices | `krifi-data-invoices` |

How it works:

- **Sign-in** uses a personal GitHub access key that is limited to the data repositories. The key stays in the user's browser.
- **Access** is decided by GitHub: a user sees only the departments whose repository they were invited to.
- **Saving** writes one small file per record: `data/<collection>/<id>.json`.
- **Deleting** marks a record as deleted. Nothing is erased, and deleted records can be restored.
- **The change log** is the history of the data repository: who changed what, and when.
- **Export and import** work per collection, as a full backup (JSON) or a spreadsheet (CSV).

Each department is independent. To move one elsewhere, take its folder in `system/src/modules/` and transfer its data repository. The owner of the data repositories is set in one place: [`system/src/config.ts`](system/src/config.ts).

Status: phase 0 (foundation). Sign-in, saving, the change log, export/import and a System check page are built. The department screens follow in later phases.

## Working on the system

```bash
cd system
npm ci
npm run dev          # local preview at http://127.0.0.1:5183
npm run format:check # formatter
npm run lint         # linter
npm run typecheck    # type checker
npm test             # unit tests
npm run build        # production build into system/dist
```

A test against the real private repository is available for people with access:

```bash
GH_TOKEN=$(gh auth token) npm run test:integration
```

## Publishing

Every push to `main` builds the staff system, assembles the public site with [`scripts/assemble-site.sh`](scripts/assemble-site.sh) and publishes it to GitHub Pages. Pull requests run the same checks without publishing.
