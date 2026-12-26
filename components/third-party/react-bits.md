# React Bits TiltedCard

Source: https://github.com/DavidHDev/react-bits/tree/cf2801031f07f53d4684e65b961bde7c2e2a6921/src/ts-default/Components/TiltedCard

Author: David Haz. License: [MIT + Commons Clause](react-bits-LICENSE.md), retained verbatim. This component is used inside the portfolio, not redistributed as a component product.

Vendored implementation: `components/TiltedCard.tsx` and `components/TiltedCard.css`. The homepage integrates it through `components/PortraitCard.tsx` with the original local portrait, 12-degree tilt, 1.05 hover scale, glare/shadow 0.5 and a depth-30 caption layer. No new dependency is required. The original image is served directly at its native resolution; no external demo image is used.

Local adaptations:
- Reduced-motion and coarse-pointer paths keep the photo static and flip instantly. Preference changes while mounted reset motion.
- Gyroscope disabled by the homepage consumer, so no device-motion permission prompt.
- Escape and focus departure restore the front; hidden face is excluded from the accessibility tree.
- The original custom tilt, bob, wave and flip animation implementations are removed rather than stacked beneath the vendor component.

Upstream original SHA-256 hashes, verified against the pinned commit:
- TiltedCard.tsx: `b822562e5612910886909d64ac06d8279283224fa279b5c32d6d7294f892488f`
- TiltedCard.css: `6214acb092fd97b67af30712ae7d53590bd65ee695c79867410dbed68a042904`
- LICENSE.md: `4bdd1fa59a6b7d5954bc3b213dbc34e455c635a94bbcecf9293553797d0fad02`

Regression tests: `tests/portrait-react-bits.spec.ts`.
