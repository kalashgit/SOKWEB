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

Step 3A adds four coordinated cinematic environments: an instanced Mediterranean grove, a macro citrus composition with a procedural peel texture, an animated orange-juice sequence, and the final reveal of the supplied SOK GLB. A shared normalized scroll-progress value drives camera keyframes across all four scenes. Grove geometry is instanced to reduce draw calls, mobile scene density and shadow-map resolution are reduced, and locally created grove resources are disposed on unmount.

The actual carton GLB remains the source of truth. Its geometry and materials are not replaced; the scene bounds are used only for centering and presentation scale. The product inspection controls, sound system and full device QA audit remain later steps.
