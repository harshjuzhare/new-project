# Lumen Loop

A mobile-first, three-lane neon arcade game. Built with vanilla JavaScript, HTML and CSS; no backend or account required.

## Run locally
Use Node.js 20+:
```bash
npm test
npm run check
npx serve .
``
Open the local URL in a modern browser. Service workers require localhost or HTTPS.

## Controls
- Tap/click the left or right half of the playfield to switch lanes.
- Keyboard: Left/Right arrows or A/D.
- Escape pauses/resumes.
- Toggle sound from the top-right button.

## Included
- Three lanes, collectible sparks, glitches, two shields, increasing speed.
- Responsive portrait canvas, keyboard and touch controls.
- Locally stored best score and synthesized sound effects.
- PWA manifest, SVG icon and offline service worker.
- Deterministic game rules in `game-core.js`, with Node test coverage.
- GitHub Actions runs tests on pushes and pull requests.

## Publish as a website
In GitHub: Settings → Pages → Deploy from a branch → `main` → `/(root)`.

## Android / Play Store
This is the complete web/PWA game source, not a signed Android App Bundle. Android packaging, device QA, store listing assets and Play Console release remain separate steps. A Play Store publisher account and current Google Play requirements must be satisfied by an eligible adult publisher. Revenue is not guaranteed.

## Monetization
No ads or tracking are included. Consider optional rewarded ads only after playtesting and retention validation, using an eligible publisher/payment account and complying with Google Play and ad-network policies.