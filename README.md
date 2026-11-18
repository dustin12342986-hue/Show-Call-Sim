# Show Day

Live production sim. Single self-contained `index.html`, no build step.

## Files
- `index.html` the whole game
- `manifest.webmanifest` app name, colors, icons
- `sw.js` offline cache. Bump `VERSION` in this file every time you change anything, or installed copies keep the old version.
- `icons/` app icons (192, 512, maskable 512, Apple touch 180, SVG favicon)

## Host on GitHub Pages
1. Create a repo and put these files at the repo root.
2. Settings > Pages > Source: Deploy from a branch > `main` / root.
3. Open `https://<user>.github.io/<repo>/` on your phone.
   - Android Chrome: menu > Install app (or the Install app button at the bottom of the game).
   - iPhone Safari: Share > Add to Home Screen.

All paths are relative, so it works from a repo subfolder URL.
Saves live in the browser's local storage on each device.

## Version 2: Crew Call
The RPG version lives in `crew-call/`. On GitHub Pages it opens at `/crew-call/` and installs as its own app, separate from Show Day.
