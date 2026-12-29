# Serving the animated page inside a Next.js site (output mode B)

The animated page stays one finished HTML file, because the kit owns the whole document (its own
router, scroll engine and 3D canvas). Next.js serves that file at `/` and keeps every other route
(subscribe, privacy, terms, checkout later) as normal React pages.

1. Create the Next.js app as usual (TypeScript, Tailwind). Delete `app/page.tsx`, so `/` has no React page,
   and delete the starter files in `public/` (the sample SVGs). Copy the logo or icon into `public/`.
   Leave `cacheComponents` as the new app sets it: that is why a page that reads the URL (like
   `/subscribe?plan=yearly`) wraps that part in a `<Suspense>` boundary.
2. Write the source page to `site/home.src.html` (kept in the repo, it is the file you edit).
3. Inline the kit into the public folder. This command builds the served file (`finish.mjs` with the same two
   paths and `--url http://localhost:3000/ --shots <a folder outside public>` builds and checks it in one go):

```bash
node <this skill>/scripts/inline-kit.mjs site/home.src.html public/home.html
```

4. In `next.config.ts`, serve that file at `/`:

```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [{ source: "/", destination: "/home.html" }];
  },
};
export default nextConfig;
```

5. Add an npm script so a rebuild after an edit is one command:
   `"site": "node <path to this skill>/scripts/inline-kit.mjs site/home.src.html public/home.html"`.
   Run `npm run site` after every edit to `site/home.src.html`, and commit `public/home.html`. Do not
   chain it into `build`: Vercel builds without this skill folder, so `npm run site` would fail there.
6. Other routes (`app/subscribe/page.tsx`, `app/privacy/page.tsx`, `app/terms/page.tsx`) are normal
   Next.js pages. Give them the same `--bg`, `--ink` and `--brand` colours and fonts so the jump from
   the animated page does not feel like a different site.
7. Links from the animated page to those routes are plain hrefs (`/subscribe?plan=yearly`). Links
   back go to `/`.
8. Check: `npm run lint`, `npm run build`, then `npm run dev` and open `/` and `/subscribe` in the
   browser. `/` must show the 3D layer with no console errors. For screenshots, point
   `finish.mjs --url` (Step 5 of SKILL.md) at `http://localhost:3000/`, not at the file, so `/logo.svg` and friends load.
