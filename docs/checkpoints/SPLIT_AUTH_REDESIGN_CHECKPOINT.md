# Split-screen authentication checkpoint

Created on 18 December 2026 at 12:24 IST in the Collabs Moves 365 frontend repository.

| Item | Value |
|---|---|
| Original branch | `feature/premium-interactive-animations` |
| Baseline commit | `947516947b64b59006a66f0388a7dd614a0c0563` |
| Private checkpoint ref | `refs/checkpoints/pre-split-auth-redesign-20261218-1224` |
| Private snapshot commit | `a272a1436b9cf76b33c3aad2073fd8fe865b3275` |
| Redesign branch | `feature/split-screen-auth-animations` |
| Preserved work | 33 tracked edits and 15 reviewed untracked source, test, and documentation files |
| New dependencies | None |

The snapshot carries forward the previously verified local work and the committed public motion upgrade. A temporary Git index matched every current source file to the snapshot before the feature branch was created. The branch switch preserved the original working-tree status. Credentials, ignored environment files, dependencies, and generated artifacts are outside the snapshot.

## Baseline verification

Typecheck, production build, 70 unit and integration tests, and 23 relevant Edge browser tests passed. Lint passed with the existing generated `logs/sample-staging-build/**` excluded. The local `logs/split-auth-visuals/before/` folder contains Login and Create Account captures at 1440, 1024, 768, and 390 pixels in normal and reduced motion.

## Safe rollback

Use a separate worktree to inspect or build the exact pre-redesign source while preserving newer edits in the current checkout. Run these commands from the original frontend checkout and choose an unused destination.

```powershell
git rev-parse refs/checkpoints/pre-split-auth-redesign-20261218-1224
git worktree add --detach ../collab365Frontend-pre-split-auth refs/checkpoints/pre-split-auth-redesign-20261218-1224
Set-Location ../collab365Frontend-pre-split-auth
npm.cmd ci
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
$env:VITE_PRODUCTION_API_BASE_URL = 'https://13-210-128-182.sslip.io'
npm.cmd run build
```

The ref must resolve to `a272a1436b9cf76b33c3aad2073fd8fe865b3275`. Keep this checkpoint private.

To remove only the redesign on a branch that contains it, protect any newer edits to the affected files, then inspect and revert its commit.

```powershell
$splitAuthCommit = git log -1 --format=%H --grep='^Add split-screen authentication layout$'
git show --stat $splitAuthCommit
git revert $splitAuthCommit
```

To keep the split layout and static photos with decorative motion disabled, set `VITE_DISABLE_DECORATIVE_MOTION=true` and restart Vite or rebuild. The browser's reduced-motion setting also disables collage animation and parallax.

## Implementation and verification

| File | Purpose |
|---|---|
| `src/features/auth/AuthCollage.tsx` | Shared, lazily loaded collage with existing photography, decorative sparks, and bounded pointer movement |
| `src/features/auth/split-auth.css` | Responsive columns, image composition, and motion rules |
| `src/layouts/PublicLayout.tsx` | Places the collage next to the existing Login and Create Account route content |
| `src/features/homepage/styles/motion.css` | Keeps the form stationary while its background settles and removes the superseded full-page auth effects |
| `tests/e2e/split-auth.spec.ts` | Covers layout, original images, responsive behavior, reduced motion, cleanup, keyboard navigation, and MFA |

Typecheck, production build, 70 unit and integration tests, and 62 browser tests passed. The sample-workspace browser suite passed separately with its opt-in enabled. Lint passed with the existing generated staging files excluded. The resize checks found no horizontal overflow at the four requested widths. Browser fixtures exercise the original login and registration payloads and the MFA challenge.

The local `logs/split-auth-visuals/after/` folder contains matching screenshots across both motion settings. A two-second Edge sample with 4× CPU throttling recorded zero long tasks at 1440 and 390 pixels. The environment switch was verified with the desktop photos and form still visible.
