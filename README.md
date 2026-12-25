# DJ AAHI — Official Website

Cyberpunk-themed profile website for **DJ Aahi (Aahi Naskar)** — Kolkata-based DJ blending Bollywood bootlegs, bigroom, electro house and deep house.

Static HTML/CSS/JS. No build step, no frameworks, no external CDN dependencies. Everything (fonts, images, video) is self-hosted inside this folder, so it works offline and deploys directly to GitHub Pages.

**Live site:** https://syn460.github.io/dj-aahi-website/

**GitHub repository:** https://github.com/Syn460/dj-aahi-website

## Preview locally

Open `index.html` in a browser, or serve the folder:

```bash
# Python 3
python -m http.server 5500

# or Node
npx serve .
```

Then visit `http://localhost:5500`.

## Deploy to GitHub Pages

Option A — repository root (simplest):

1. Create a new repository on GitHub, e.g. `dj-aahi-website`.
2. Push the **contents of this folder** to the `main` branch:

   ```bash
   cd dj-aahi-website
   git init
   git add .
   git commit -m "Initial commit: DJ AAHI cyberpunk website"
   git branch -M main
   git remote add origin https://github.com/<your-username>/dj-aahi-website.git
   git push -u origin main
   ```

3. On GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `(root)` → Save**.
4. Your site goes live at `https://<your-username>.github.io/dj-aahi-website/`.
5. Optional: add a custom domain under **Settings → Pages → Custom domain**. If you use `www.aahindia.com`, create a `CNAME` file in this folder containing `www.aahindia.com`.

Option B — project page in a larger repo: push this folder as `docs/` and select `/docs` as the Pages source.

> The canonical, Open Graph, Twitter, JSON-LD, `sitemap.xml`, `robots.txt` and `404.html` links currently point to `https://syn460.github.io/dj-aahi-website/`. If you connect a custom domain, update those URLs to the new domain.

## Folder structure

```text
dj-aahi-website/
├── index.html              # All page content (single page)
├── 404.html                # Branded 404 page (GitHub Pages serves it automatically)
├── favicon.ico
├── .nojekyll               # Tells GitHub Pages to serve files as-is
├── robots.txt              # Crawl rules + sitemap reference
├── sitemap.xml
├── README.md
├── css/
│   └── style.css           # Theme, layout, animations, responsive rules
├── js/
│   └── main.js             # Nav, preloader, hero canvas, filters, lightbox, email guard, form, particles
└── assets/
    ├── brand/              # Logo variants (webp), favicons
    ├── data/
    │   └── disposable-domains.json  # ~12,750 temp/disposable email domains (lazy-loaded)
    ├── fonts/              # Self-hosted woff2 (latin subset)
    └── img/                # Hero cutout, about/contact portraits, OG cover, press clip
        ├── gallery/        # 15 optimized photo frames
        └── flyers/         # 24 optimized event flyer posters
```

## Sections

1. **Hero** — Valorant × cyberpunk "agent dossier": cutout portrait on an angular crimson backplate with rotating radar rings, field-intel bars (32+ hrs, 65+ venues, 15 cities), speed-line SVG background art, diagonal ember-streak canvas, subtle pointer parallax, glitch `DJ AAHI` title and organizer-focused proof strip.
2. **Stats** — 32+ hours non-stop, 65+ venues, 15 cities, 4 genres (animated counters).
3. **Identity** — bio, quick facts, studio portraits.
4. **Sound** — Bollywood Bootleg, Bigroom, Electro House, Deep House cards.
5. **World Record** — 32+ hour KIDF set with 1,600+ classical dancers, The Telegraph feature.
6. **Club Circuit** — 15 cities, 65+ venues, campus gigs + status terminal.
7. **Gallery** — filterable (All / Portraits / Live) masonry gallery with lightbox.
8. **Flyer Archive** — masonry wall of 24 event posters with lightbox.
9. **Booking** — contact form with temp/disposable email filtering + live email-domain (MX) verification, then opens the visitor's email app with a pre-filled enquiry; plus copy-email button and social links.
10. **Footer** — quick links, socials, back to top.

## Things you may want to edit

| What | Where |
| --- | --- |
| Social links (Instagram, Facebook, YouTube, email) | `index.html` — search for `instagram.com`, `facebook.com`, `youtube.com`, `aahinaskar@gmail.com`; also in the JSON-LD block in `<head>` |
| Booking email | `index.html` (`#copyEmail` `data-email`, `mailto:` links) and `js/main.js` (`initBookingForm`) |
| Stats / counters | `index.html` `.stat` blocks: `data-count` plus adjacent label |
| Gallery images | Add files to `assets/img/gallery/`, then add a `<button class="gallery__item">` in `#galleryGrid` (copy an existing one; set `data-cat="portraits"` or `"live"`) |
| Flyers | Add files to `assets/img/flyers/`, then add a `<button class="flyer">` in `#flyersGrid` (copy an existing one) |
| Colors | `css/style.css` — `:root` custom properties (`--cyan`, `--pink`, `--violet`, `--gold`, `--bg`) |
| OG / social preview image | Replace `assets/img/og-cover.jpg` (1200×630) |
| Logo | Replace `assets/brand/logo-white.webp` (and gold if desired) |
| Blocked temp-mail domains | `assets/data/disposable-domains.json` (one lowercase domain per JSON string); common providers are also hard-coded in `js/main.js` (`emailGuard` fallback list) |
| 404 page links | `404.html` uses absolute `https://syn460.github.io/dj-aahi-website/` URLs — update these if you connect a custom domain |

## Notes

- **Booking form** is fully static — it opens the visitor's default mail client with the enquiry pre-filled (`mailto:`). No data is sent to a server. To collect submissions server-side, connect a form backend (e.g. Formspree, Getform, Basin) and post to its endpoint instead.
- **Email guard (temp-mail filter)**: the email field blocks ~12,750 known disposable/temp-mail domains (list lazy-loaded on first email focus; ~70 common providers included inline as fallback), matches parent domains too (`sub.mailinator.com`), and verifies the domain can actually receive mail by checking MX/A records through Cloudflare DNS-over-HTTPS. Network failures never block a real user. Because the form is client-side, this stops normal visitors and lazy bots — it is not a server-enforced wall. For hardened server-side validation, add a form backend and run the same domain list there. Domain list derived from `disposable-email-domains/disposable-email-domains` (CC0 1.0).
- **Fonts**: Chakra Petch, Rajdhani, Share Tech Mono, Unbounded — all SIL Open Font License, self-hosted in `assets/fonts/`.
- **Accessibility**: semantic landmarks, keyboard-operable lightbox (with focus return and Esc/arrow keys), skip link, visible focus styles, alt text, and `prefers-reduced-motion` support (hero canvas streaks, background particles, parallax and animations disabled).
- **Performance**: images are compressed WebP with width/height attributes and lazy loading below the fold. The hero uses a single ~110 KB transparent WebP cutout, inline SVG art and a lightweight canvas — no video download.
- **Source material**: original high-resolution photos, videos, logos and the DJ AAHI profile PDF remain in the parent folder and are intentionally **not** included in this site folder (GitHub rejects files over 100 MB and the raw videos are 200–340 MB each).

© DJ AAHI. All rights reserved.
