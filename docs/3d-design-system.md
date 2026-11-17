# Leo — a living travel journal

Implemented 13 November 2026. This redesign covers the public landing page, journey details and journal details. Account, admin and payment permissions are unchanged. No database migration or deployment is required.

## Visual direction

Warm paper, deep forest green, aged brass and terracotta; large editorial typography, staggered destination photography and original miniature landscapes. The website keeps the single header and Login account chooser. Moving photography is deliberate pan/zoom and scroll depth, not video footage. No new video files were provided or invented.

## Original 3D scenes

- Explorer: sculpted rock island, moss, mountain ridges, pines, trail and a brass compass with a textured dial, separate needle, glass and crown.
- Archipelago: mountain island, small secondary island, forest and water rings. The exploration chapter switches between this and the compass landscape.
- Celebration: garden platform, brass floral arch and warm string-light bulbs.

The meshes are created locally in apps/web/lib/leo-world.ts. They are procedural stylised models, not scanned or photorealistic Blender/Qwen assets. Named groups include LeoExplorer, TerrainBase, MountainRidge, Trail, CompassBody, CompassDial, CompassNeedle, CompassGlass and CelebrationArch.

apps/web/app/components/immersive-scene.tsx loads Three.js and scene creation lazily near the viewport. It handles drag, keyboard/button rotation, reset, pause and resource cleanup. Shared scene styles live beside it. The editorial page layouts use apps/web/app/immersive.css; detail pages use the journal story stylesheet. Existing catalogue and publishing APIs remain the data source.

## Performance and accessibility

- No Three.js renderer is constructed during server rendering.
- Local model geometry and canvas textures avoid model/texture/font network requests.
- RoomEnvironment supplies reflected lighting; no real-time shadows or post-processing chain.
- Device pixel ratio capped at 1.5 on larger displays and 1 on smaller displays.
- Render loops stop offscreen and when the document is hidden. Paused scenes render on interaction only.
- Resources, observers, listeners and animation frames are disposed on scene change/unmount.
- Reduced-motion and data-saving preferences use the SVG illustration by default. Explicit activation can render the model; reduced-motion scenes remain still until user interaction.
- Vertical touch scrolling is preserved. Rotation has explicit keyboard/button equivalents and mobile targets of 44px.
- The global motion preference pauses model animation, photographic movement and CSS animation. Each scene also has its own pause control.
- WebGL/import failures and context loss retain an illustration rather than blocking site content. Catalogue, enquiries and login do not depend on canvas rendering.

## Qwen / Blender handoff

A supplied GLB can replace createLeoWorld while retaining the scene wrapper, accessibility and business UI. Share the full source, model, textures, licence information and a preview. Preserve named parts if independent needle/lighting animation is desired. Avoid putting text, forms, navigation or booking actions inside a 3D model. Keep assets within a mobile-tested budget; measure actual load and frame times before agreeing a production limit.

## Verification boundary

Production build and lint have passed. HTTP checks returned 200 for landing, journey, journal, customer portal and admin sign-in routes; the landing HTML contains all three scene fallbacks. Unit checks remain separate from GPU visual validation. Browser rendering, drag behaviour, colour composition, real-device performance and visual/accessibility acceptance remain unverified because the earlier browser-tool access denial was not bypassed. No claim of production readiness or pixel-perfect rendering is made.
