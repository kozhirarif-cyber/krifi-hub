import type { ReactNode } from 'react';
import { NEW_KEY_URL } from '../../config';

interface Topic {
  id: string;
  title: string;
  body: ReactNode;
}

const TOPICS: Topic[] = [
  {
    id: 'start',
    title: 'Signing in',
    body: (
      <ol>
        <li>
          The admin adds you on the Access tab and sends a GitHub invitation. Accept it by email.
        </li>
        <li>
          Create an access key at{' '}
          <a href={NEW_KEY_URL} target="_blank" rel="noopener noreferrer">
            GitHub: new access key
          </a>
          . Choose “Only select repositories”, pick the data repositories you were invited to, and
          set “Contents” to “Read and write”.
        </li>
        <li>Paste the key on the sign-in page. Treat it like a password and never share it.</li>
        <li>Tick “Remember me” only on your own device.</li>
      </ol>
    ),
  },
  {
    id: 'records',
    title: 'Adding, changing and deleting',
    body: (
      <ul>
        <li>Every list has “Add a record”, and “Edit” and “Delete” on each row.</li>
        <li>
          Deleting never erases. Tick “Show deleted records” and press “Restore” to bring one back.
        </li>
        <li>
          The change log under each list shows who changed what, and when. It cannot be edited.
        </li>
        <li>If two people change the same record, the second is asked to reload and try again.</li>
      </ul>
    ),
  },
  {
    id: 'inventory',
    title: 'Inventory',
    body: (
      <ol>
        <li>Add your suppliers, then your products with a unit and a reorder level.</li>
        <li>
          Record each delivery on “Stock in and out” as “Stock in”, with batch and expiry date.
        </li>
        <li>The Stock tab works out what is on hand, what is low and what expires soon.</li>
        <li>After a stock count, use a “Count correction” line instead of changing old lines.</li>
      </ol>
    ),
  },
  {
    id: 'clients',
    title: 'Clients and prices',
    body: (
      <ul>
        <li>Add each client once. A client marked “Closed” no longer appears when selling.</li>
        <li>
          A price list is a named set of prices. Fill it on the Prices tab and choose it on the
          client.
        </li>
        <li>Without a price list, a client pays the product’s normal selling price.</li>
      </ul>
    ),
  },
  {
    id: 'sales',
    title: 'Sales and invoices',
    body: (
      <ol>
        <li>
          In Sales press “New sale”, choose the client and add the products. Prices fill in by
          themselves.
        </li>
        <li>Saving takes the goods out of stock and makes a numbered invoice.</li>
        <li>
          Open the invoice from the sale to print it or save it as a PDF. Its look is set in
          Invoices, Layout.
        </li>
        <li>Record money received on the Payments tab and goods sent back on the Returns tab.</li>
        <li>A sale is never edited. Cancel it, which puts the stock back, and enter it again.</li>
        <li>If a sale shows “Finish”, a step did not complete. Press it to complete the sale.</li>
      </ol>
    ),
  },
  {
    id: 'admin',
    title: 'For the admin',
    body: (
      <ul>
        <li>
          Users is the staff directory. Access decides who opens which department, and at which
          level.
        </li>
        <li>
          To invite people, your access key also needs “Administration” set to “Read and write”.
        </li>
        <li>
          To remove someone, delete them from the access list, then press “Remove from GitHub”.
        </li>
        <li>Settings holds the company details, currency, tax rate and invoice number prefix.</li>
      </ul>
    ),
  },
  {
    id: 'backup',
    title: 'Backups, exports and imports',
    body: (
      <ul>
        <li>“Backup and restore” downloads one file per department with everything in it.</li>
        <li>Each list can also be downloaded as a spreadsheet (CSV) that opens in Excel.</li>
        <li>Importing always shows what would change first. Nothing is saved until you confirm.</li>
        <li>Download a full backup of each department regularly and keep it somewhere safe.</li>
      </ul>
    ),
  },
];

/** A short how-to for staff, in the order they meet the system. */
export function GuidePage() {
  return (
    <main className="guide">
      <p className="eyebrow">Help</p>
      <h1>User guide</h1>
      <p className="intro">How to use the staff system, one topic at a time.</p>
      <nav aria-label="Guide topics">
        <ul>
          {TOPICS.map((topic) => (
            <li key={topic.id}>
              <a href={`#guide-${topic.id}`} onClick={(event) => jump(event, topic.id)}>
                {topic.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      {TOPICS.map((topic) => (
        <section key={topic.id} id={`guide-${topic.id}`} className="card" tabIndex={-1}>
          <h2>{topic.title}</h2>
          {topic.body}
        </section>
      ))}
      <p>
        <a className="link" href="#/">
          <span aria-hidden="true">←</span> All departments
        </a>
      </p>
    </main>
  );
}

/** The address bar is used for pages, so topics are reached by scrolling instead. */
function jump(event: { preventDefault(): void }, id: string) {
  event.preventDefault();
  const target = document.getElementById(`guide-${id}`);
  target?.scrollIntoView();
  target?.focus();
}
