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

Edit `src/content.ts` for the biography, projects, talks, press, and contact email. Put images in `public/images/`, then set each project's `image` (e.g. `/images/nsaf-cover.jpg`) and `imageAlt`. Add optional `gallery` entries with `src` and `alt`. Set `biography.portrait` for the portrait. Empty paths display blank placeholders; failed image loads also fall back gracefully.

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

Desktop cards stay upright and drift gently in three dimensions; hovering or focusing one enlarges it and pauses its motion. A Pause motion control stops the scene. Mobile uses a two-column layout with tap-to-expand cards; reduced-motion and unavailable WebGL use the DOM layout. The opening sequence can be skipped and does not run for reduced-motion visitors. Motion pauses when the scene is offscreen or the tab is hidden.
