# Leo visual identity

Preserve the supplied shield, serif L, and burnt orange heritage. The refreshed identity removes small lettering from the shield so it remains readable at small sizes; the separate lowercase wordmark provides a friendlier travel voice.

| Token | Value | Use |
| --- | --- | --- |
| Leo orange | `#c4552e` | Primary action, shield and highlights |
| Rust | `#ab4b2d` | Small text accents on cream |
| Cream | `#f8f6f0` | Page canvas and inverse lettering |
| Charcoal olive | `#282d26` | Body text and primary navigation |
| Mist | `#eeeee5` | Editorial panels |

Typography: Manrope headings, DM Sans body, Georgia italic editorial accents. Use consistent Lucide outline icons. The palette and logo are design proposals pending Leo approval.

Assets: `leo-mark.svg` (standalone shield); `leo-animated.svg` (shield outline draw and restrained sparkle). Both include accessible titles; animation respects reduced motion. Header brand uses a matching CSS shield and wordmark with entrance and sparkle animations. Original PNGs remain unchanged under both root assets and public/brand.

Do not use motion as a loading barrier. Do not rely on colour alone for status. Keep a text label on important actions.

## Floating contact and Leo assistant

The green WhatsApp control opens the client business number `+91 90372 64535` using click-to-chat with an editable greeting. It does not send a message automatically. `NEXT_PUBLIC_WHATSAPP_NUMBER` can override the public business number at build time.

The orange compass launcher opens **Leo**, a guided adventure assistant. It uses the sample catalogue and deterministic intent matching locally; no AI model/provider is connected. Recommendations include catalogue cards and enquiry actions. Chat text remains in React memory for the current page session and is not sent to an external service or stored. The footer explains that this is a guided preview with sample prices. Closing/reopening retains conversation; reset starts a fresh chat. Escape closes the panel and returns focus to its launcher. Floating controls hide while the enquiry dialog is open and on private workspace screens.

## Follow the Compass motion landing · 11 November 2026

The public hero now uses three-line editorial typography, a layered photographic landscape, restrained grain and contour lines, and a dimensional compass built from CSS/SVG. Its shaded brass bezel, glass highlight, crown, face and needle use no WebGL engine or new runtime dependency. Fine-pointer movement tilts the compass; passive scroll events schedule one animation frame at a time for landscape parallax and needle rotation. Offscreen motion work stops. Touch layouts omit pointer tilt and use a smaller composition; reduced-motion preferences remove animation and reveal content immediately.

A dotted route-line transition leads into tours. IntersectionObserver reveals editorial sections and cards; MutationObserver registers cards added by regional filtering. Photography eases on hover, cards receive slight perspective tilt for fine pointers, and the celebrations section uses warm light tones and slow decorative rotation. All effects keep native scrolling and standard enquiry/chat controls.

Browser visual QA for this revision remains pending because of the previously reported browser access-policy restriction. Build/type checks and the existing test suite are the automated verification scope.
