# SOK — Immersive Website

React + Vite foundation for the SOK Mediterranean citrus experience.

## Stack

- React 19 and TypeScript
- Vite
- Three.js and React Three Fiber
- Drei
- GSAP and ScrollTrigger
- Tailwind CSS

## Run locally

Requires Node.js 20.19 or newer.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Production build

```bash
npm run typecheck
npm run build
npm run preview
```

## Product asset

The root-level `sok-carton.glb` is imported as a Vite asset from the product scene. The model geometry and materials are not procedurally replaced. Its scene bounds are used only to calculate a presentation scale and visual center.

## Legacy prototype

The previous single-file Three.js experience is preserved in `legacy/index.html`. It remains separate from the React application and can be served with the root `sok-carton.glb` asset.

## Current scope

Step 2 establishes the responsive page, navigation, scroll-linked scene progression, procedural grove environment and actual GLB product viewport. The detailed citrus macro scene, liquid sequence, final independent product-inspection controls, sound system and full QA audit remain later steps.
