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

Step 3B adds a dedicated product-photography canvas inside the product chapter. It lazy-mounts near the viewport, uses the actual GLB hierarchy and original PBR materials, computes a non-destructive presentation scale from the model bounds, and centers the model on its own pivot. Drag gestures rotate the carton independently of the camera; vertical drag adds a restrained tilt, while accessible arrow controls rotate it in fixed increments. GSAP ScrollTrigger drives a separate normalized progress ref for the camera's wide → close-up → three-quarter → wide composition. The camera and product pivot are updated in the render loop without React state churn. The renderer unmounts outside the viewport, uses a lower DPR and smaller shadow maps on mobile, and leaves cached GLTF geometry/material/texture ownership with Drei's loader rather than disposing shared assets.

The actual carton GLB remains the source of truth. Its geometry, proportions, packaging and materials are not replaced or edited. The model's existing PBR material settings are retained.\n\nStep 3C adds a compact fixed navigation with accessible mobile expansion and Escape-key dismissal, a sound toggle, and GSAP-powered hero/story typography reveals. Section background tints transition with ScrollTrigger using `power3.inOut`; text entrances use `power2.out`. All entrance and scene-tint motion is disabled when the visitor requests reduced motion. The sound toggle starts muted and generates a restrained ambient sound bed locally with the Web Audio API only after explicit user activation; its master gain fades in/out and the context suspends after fade-out. No remote audio asset or autoplay is used.
