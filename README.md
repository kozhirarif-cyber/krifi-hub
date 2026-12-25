# Krifi Project Hub

A single home for three Krifi projects:

- **Krifi Stuff** — static pages for product, market, and business information, including the updated product gallery.
- **Invoice Maker** — a self-contained browser-based invoicing tool.
- **Krifi Web Platform** — a live website hosted on Vercel, with a source snapshot in `projects/web-platform/`.

The two static projects open from this site. The web platform source is included for reference; it requires its own application runtime and is not hosted by GitHub Pages. The hub links to the verified live site at [web-platform-kozhir.vercel.app](https://web-platform-kozhir.vercel.app/en).

## Project layout

```text
index.html
projects/
  krifi-stuff/
    product-gallery-v4/
      index.html
      assets/images/
    brochure-v2/
      index.html
      assets/images/
  invoice-maker/
  web-platform/
```

The updated gallery is available from the hub at `projects/krifi-stuff/product-gallery-v4/`. Its image files are stored separately and loaded with relative paths, so the page works under the repository's GitHub Pages subpath.

The [Krifi brochure v2 concept board](projects/krifi-stuff/brochure-v2/) is also published from the hub; its concept images are separate local assets.

The web-platform source snapshot excludes environment files, generated/dependency directories, Payload-generated type/import-map files, and internal documentation. Generate the Payload files and configure the required environment before running that source. The original web-platform repository is no longer on GitHub; the snapshot's own notes and scripts are in [`projects/web-platform/`](projects/web-platform/).

## GitHub Pages

The Pages workflow publishes the repository root on pushes to `main`. Project links are relative so they also work under this repository's GitHub Pages subpath.
