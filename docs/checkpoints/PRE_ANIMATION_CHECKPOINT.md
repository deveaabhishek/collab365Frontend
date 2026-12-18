# Pre-animation checkpoint

**Created 18 December 2026 at 12:01 IST.** The Collabs Moves 365 frontend checkout was on `main` at `0359aa2889a4a5d500c181aa5fb7304d1663424d`.

| Checkpoint detail | Value |
|---|---|
| Private local ref | `refs/checkpoints/pre-premium-animations-20261218-1201` |
| Snapshot commit | `72b0c7e31ea3399ec234454eca7fc96d36dc8358` |
| Animation branch | `feature/premium-interactive-animations` |
| Protected changes | 33 tracked edits and 15 reviewed untracked source, test, and documentation files, including the user directories and sample workspace |
| Verification | Git reported an identical source tree and no remaining untracked source in the temporary checkpoint index. Switching branches preserved the original working-tree status. |

The snapshot excludes ignored environment files, credentials, dependencies, and generated output. It contains local development work and should stay private. Run the following command for the exact protected file list.

```powershell
git diff --name-status 0359aa2889a4a5d500c181aa5fb7304d1663424d refs/checkpoints/pre-premium-animations-20261218-1201
```

## Baseline evidence

Typecheck and the production build passed. The 70 unit and integration tests and 15 relevant Edge browser tests passed. Lint passed with the existing generated `logs/sample-staging-build/**` excluded. Baseline screenshots are in the local, ignored `logs/premium-animation-visuals/before/` folder. They cover the hero, community panel, category grid, final CTA, Login and Create Account at 375, 390, 768, 1440 and 1920 pixels.

## Restore in a separate checkout

From the frontend repository, verify the private reference and create a separate worktree. Choose a new path so the current checkout and any newer work stay intact.

```powershell
git rev-parse refs/checkpoints/pre-premium-animations-20261218-1201
git worktree add --detach ../collab365Frontend-pre-animation refs/checkpoints/pre-premium-animations-20261218-1201
Set-Location ../collab365Frontend-pre-animation
npm.cmd ci
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
$env:VITE_PRODUCTION_API_BASE_URL = 'https://13-210-128-182.sslip.io'
npm.cmd run build
```

The reference must resolve to `72b0c7e31ea3399ec234454eca7fc96d36dc8358`. Use the same non-secret frontend configuration and viewport sizes to compare the restored design to the baseline screenshots.

## Disable or revert the animation

Set `VITE_DISABLE_DECORATIVE_MOTION=true` and restart Vite or rebuild for deployment. The browser's reduced-motion preference also disables decorative movement.

To remove only the animation change from a branch containing it, first protect any newer edits to the animation files and verify the commit selected by the following commands.

```powershell
$animationCommit = git log -1 --format=%H --grep='^Add premium public-page animations$'
git show --stat $animationCommit
git revert $animationCommit
```

The snapshot worktree remains available for comparison.

## Animation files

| File | Change |
|---|---|
| `src/features/homepage/Atmosphere.tsx` | Lazily loaded hero sparks and interactive lighting |
| `src/features/homepage/motion.ts` | Shared viewport detection, motion preferences, and bounded card tilt |
| `src/features/homepage/styles/motion.css` | Motion tokens, reveals, ambient movement, interaction states, and reduced-motion behavior |
| `src/features/homepage/styles/homepage.css` | Existing accent and card-copy styles follow the new visual wrappers |
| `src/features/homepage/index.tsx` | Motion layers on the original hero, community panel, six cards, and CTA |
| `src/layouts/PublicLayout.tsx` | Public-surface motion switch, tab visibility handling, and auth background |
| `src/pages/auth/LoginPage.tsx` | Accessible email error association and feedback styling |
| `src/pages/auth/RegisterPage.tsx` | Role selection styling and accessible validation associations |
| `src/components/PasswordInput.tsx` | Styling hook for the existing visibility icon |
| `tests/e2e/public-motion.spec.ts` | Browser checks for motion bounds and cleanup, responsiveness, keyboard access, and auth request payloads |
| `docs/checkpoints/PRE_ANIMATION_CHECKPOINT.md` | Baseline evidence, file inventory, and restoration instructions |

The implementation uses native browser APIs and CSS without changing package dependencies. Matching screenshots and the motion review captures are stored locally in `logs/premium-animation-visuals/after/`.
