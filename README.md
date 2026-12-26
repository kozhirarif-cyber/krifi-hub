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
- **Levels** come from each department's own access list (`data/access/<username>.json` in its repository): read only or can edit. The list can lower what GitHub allows, never raise it. It guides the screens; GitHub remains the real lock.
- **Saving** writes one small file per record: `data/<collection>/<id>.json`.
- **Deleting** marks a record as deleted. Nothing is erased, and deleted records can be restored.
- **The change log** is the history of the data repository: who changed what, and when.
- **Export and import** work per collection, as a full backup (JSON) or a spreadsheet (CSV).

Each department is independent. To move one elsewhere, take its folder in `system/src/modules/` and transfer its data repository. The owner of the data repositories is set in one place: [`system/src/config.ts`](system/src/config.ts).

The **Admin** department (`system/src/modules/admin/`) has four sections:

- **Users**: the staff directory, one record per GitHub username.
- **Access**: the access list of each department, plus sending and cancelling GitHub invitations. Invitations need an access key with the "Administration" permission.
- **Settings**: company details used by other departments, such as on invoices.
- **Change log**: every change in a department, with filters and a spreadsheet download.

The **Inventory** department (`system/src/modules/inventory/`) has five sections:

- **Stock**: what is in stock now, low-stock warnings, value at cost, and what is left per batch with expiry dates. It is calculated, never typed in.
- **Stock in and out**: every delivery, dispatch, loss and count correction. Stock cannot leave if it is not there.
- **Products**, **Suppliers** and **Shipments**: the lists the movements refer to.

The **Client data** department (`system/src/modules/clients/`) has four sections: **Clients**, **Contacts**, **Price lists** and **Prices**. A client with a price list pays that list's price; otherwise the product's normal selling price applies. Prices choose their product from the Inventory department.

The **Sales** department (`system/src/modules/sales/`) has three sections:

- **Sales**: enter a sale with its lines; prices come from the client's price list. Saving it takes the goods out of stock and makes a numbered invoice. A sale is never edited; cancelling it puts the stock back and cancels the invoice.
- **Payments**: money received against an invoice.
- **Returns**: goods sent back, with the amount credited; sellable goods go back into stock.

The **Invoices** department (`system/src/modules/invoices/`) lists every invoice with what is still owed, shows each one ready to print or save as a PDF, and has a **Layout** section (style, paper size, heading, columns, signature lines, footer text). An invoice is a snapshot: it copies seller, client and lines at the moment of the sale.

A sale writes to three departments. Each step can be repeated safely, so a sale that could not finish (for example without edit access to Inventory) shows a **Finish** button.

Beside the departments the home page has:

- **Today at a glance**: stock needing attention, sales this month, and money still owed.
- **Reports**: sales added up by client, product or month for any dates, with a spreadsheet download.
- **Backup and restore**: one file per department with every record, and a previewed restore.
- **User guide**: a short how-to for staff, also for the admin.

The demo on the sign-in page starts with sample data entered through the same steps staff use. It saves nothing.

Status: all five phases are built: foundation, Admin, Inventory, Client data, Sales and Invoices, and the dashboard, reports, backup and guide.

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
