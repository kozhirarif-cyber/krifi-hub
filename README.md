# Krifi Project Hub

A single home for three Krifi projects:

- **Krifi Stuff** — static pages for product, market, and business information.
- **Invoice Maker** — a self-contained browser-based invoicing tool.
- **Krifi Web Platform** — a live website hosted on Vercel, with a source snapshot in `projects/web-platform/`.

The two static projects open from this site. The web platform source is included for reference; it requires its own application runtime and is not hosted by GitHub Pages. The hub links to the verified live site at [web-platform-kozhir.vercel.app](https://web-platform-kozhir.vercel.app/en).

## Project layout

```text
index.html
projects/
  krifi-stuff/
  invoice-maker/
  web-platform/
```

The web-platform source snapshot excludes environment files, generated/dependency directories, Payload-generated type/import-map files, and internal documentation. Generate the Payload files and configure the required environment before running that source. See the [original web-platform repository](https://github.com/kozhirarif-cyber/krifi-web-platform) for project setup.

## GitHub Pages

The Pages workflow publishes the repository root on pushes to `main`. Project links are relative so they also work under this repository's GitHub Pages subpath.
