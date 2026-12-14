# Homepage visual comparison

Captured on 12 December 2026 with Playwright Chromium at device scale factor 1. Both pages were captured at 1440 × 900 and 390 × 844 with full-page screenshots.

| View | Reference | Actual frontend |
|---|---|---|
| Desktop | [reference-desktop.png](reference-desktop.png) | [actual-desktop.png](actual-desktop.png) |
| Mobile | [reference-mobile.png](reference-mobile.png) | [actual-mobile.png](actual-mobile.png) |

The actual homepage reproduces the reference's dark plum background, purple hero gradients and grid, light lavender middle panel, two-column hero, framed studio photograph, six photographic cards, rounded borders, and compact footer. The original logo and image sources were available locally in both projects with matching hashes; the actual frontend now bundles local copies of each required image. The reference's waitlist and insider password sections were intentionally replaced by registration actions linked to the existing `/register` and `/login` routes.

The actual mobile layout uses one card per row and a keyboard-accessible menu. It has no horizontal overflow at 320, 375, 390, 768, 1024, 1280, 1440, or 1920 pixels. All homepage images loaded at each width. The reference mobile page itself has horizontal overflow at 390 pixels, which was not reproduced.

Automated checks covered the public homepage, navigation, role registration links, image loading, responsive widths, accessibility, and dashboard access. Authentication, API client, token handling, and staff MFA code were not changed for this design migration. Public categories remained reachable through the configured backend during the end-to-end run. No registration account or staff MFA factor was created as part of this visual audit.

Final checks passed: TypeScript, ESLint, 7 unit/integration tests, 10 Playwright tests, and the production build. Browser network inspection found no request from the actual homepage to port 8765. An original port 5173 "before" screenshot was not captured before editing; the reference and final actual screenshots above provide the visual comparison.
