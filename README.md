# Lidia’s Atelier

An original, interactive artist’s desk and pop-up portfolio for Lidia Likaya. The site is a lightweight, dependency-free static HTML/CSS/JavaScript experience.

## Run locally

Open `index.html` in a modern browser, or serve the folder with:

```sh
python3 -m http.server 8000
```

Then visit http://localhost:8000. No build step or package installation is required.

## Features

- A handcrafted desk scene with original illustrated, transparent object artwork and a paper-theatre-inspired pop-up book.
- Eight portfolio chapters, with a searchable, dismissible catalogue of 134 unique projects from Lidia’s existing ArtStation. Projects open their original ArtStation pages. Album memberships can overlap.
- Eight desk objects: about, stage/exhibition, color playground, motion, interactive plant, contact, sketchbook, botanical art.
- Responsive layouts for desktop, tablet and mobile, including one-time mobile instructions, touch input, accessible direct navigation, keyboard book controls and reduced-motion support.
- Muted-by-default, short procedural interaction sound effects. No audio autoplay.
- No dependencies, WebGL or continuous frame loop. WebP desk illustrations and lazy-loaded ArtStation thumbnails.

## Content & assets

`catalogue.js` contains verified public project names, links, thumbnails and album membership retrieved from https://lidialikaya.artstation.com/ on December 29, 2026. Thumbnails load from ArtStation, so an internet connection is necessary to see them and visit the original works. The desk artwork in `pop-up.webp` and `objects.webp` is original AI-generated decorative art created for this prototype; it is not presented as Lidia’s portfolio work.

## Publishing

This repository was created private for development. To publish via GitHub Pages, use Settings → Pages and choose a publishing source supported by your GitHub plan. A free personal account generally needs a public repository for GitHub Pages. Do not change visibility until the owner approves.

## Reference

Inspired by the interaction principle of object-based environmental navigation in https://imanesalhi-dev.github.io/?from=si4#projets. This project does not copy its source code, artwork or visual layout.
