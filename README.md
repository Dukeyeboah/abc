# Ash Baccus-Clark

A responsive portfolio built from the supplied Figma wireframes with React, TypeScript, and Vite. Images intentionally use neutral blank placeholders.

## Run

Use Node.js 22.12 or newer.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

## Content and images

Edit `src/seed-content.ts` for the biography, projects, talks, press, and contact email. Put images in `public/images/`, then set each project's `image` (e.g. `/images/nsaf-cover.jpg`) and `imageAlt`. Add optional `gallery` entries with `src` and `alt`. Set `biography.portrait` for the portrait. Empty paths display blank placeholders; failed image loads also fall back gracefully.

The first version has no external CMS or account system. Content is maintained in the repository. A CMS can be connected later without changing the page layouts. Project copy and media should be reviewed before a final public launch; only the NSAF example has detailed provisional copy.

## Pages and behavior

- `/`: scattered project index, category filters, speaking highlights, biography, selected work, press.
- `/work`: project grid with filterable bead rows and keyboard-accessible project links.
- `/work/:slug`: reusable detail template for each project.
- `/about`: biography and professional record.
- `/speaking`: 27 speaking entries and email booking link.
- Other paths: a helpful not-found view.

Filters persist in the URL (`?category=art`, `biology`, or `cognition`). All media is optional. The mobile menu closes on navigation or Escape. Motion respects reduced-motion preferences.

## Vercel

Import `Dukeyeboah/abc`, select the Vite framework, use `npm run build`, and output `dist`. `vercel.json` handles client-side routes. No environment variables or paid services are required. Vercel Git integration can generate branch/PR previews. The first deployed preview should be reviewed before attaching any production domain.

## Motion and source guide

- `src/components/motion.tsx`: opening sequence, animated name, and scroll reveals.
- `src/components/FloatingProjects.tsx`: card content, filters, keyboard/touch interaction, pause control, and accessible fallback.
- `src/components/SpatialScene.tsx`: lazy-loaded React Three Fiber scene. World positions project onto HTML cards so text stays crisp and links remain accessible.
- `src/components/scatter-layout.ts`: refresh-only randomized starting slots and varied drift phases; reading order stays stable.
- `src/motion.css`: timing, spacing, hover styles, and responsive/reduced-motion rules.

Desktop cards stay upright and drift gently in three dimensions; hovering or focusing one enlarges it and pauses its motion. The pause control is currently hidden at the client’s request. Mobile uses a two-column layout with tap-to-expand cards; reduced-motion and unavailable WebGL use the DOM layout. The opening sequence can be skipped and does not run for reduced-motion visitors. Motion pauses when the scene is offscreen or the tab is hidden.


## Content dashboard — review branch

Open `/admin` on this branch. The dashboard starts with the existing website content and provides project, speaking, Home, About, navigation, media and page editors. New pages use approved text, image, gallery and project sections. Hero selections are limited to nine projects, and Highlights to three.

**This is a browser-local CMS prototype, not a live publishing system.** Save draft writes to IndexedDB for the current browser and origin. Preview website saves and loads that draft into the portfolio. The preview banner links back to the dashboard; Exit preview returns to the original content. Unsaved edits warn before leaving. Uploaded images are resized to a maximum of 1800 pixels and included in the local draft. Clearing browser data removes drafts. Export backup downloads JSON for safekeeping; there is not yet a restore/import UI. Drafts do not sync between devices or different deployment URLs.

- `src/admin/model.ts`: structured content, seed data and validation.
- `src/admin/storage.ts`: replaceable local persistence adapter.
- `src/admin/Dashboard.tsx`: editor and preview workflow.
- `src/bootstrap.ts`: separates the admin entry and opt-in preview from the original site.
- `src/content.ts`: applies draft data to the existing website components.

Before production editing, connect an authenticated shared CMS and media store, add server-enforced administrator access, draft/publish separation, revision recovery and secure upload validation. Sign-in alone is not sufficient: writes must be protected on the server. Migrate and verify real content before launch. Keep this branch and its Vercel preview separate from main until approved.
