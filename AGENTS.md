<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Formatting

Before finishing a change, run `pnpm exec prettier --write` on the Prettier-supported source files you edited.

## Icons

Use React Icons for UI icons. Prefer the Feather family (`react-icons/fi`) for consistency. Center icons alongside their labels, hide decorative icons from assistive technology, and give icon-only controls an accessible name.

## UI design rules

- Use the shared Select from app/select.tsx for single-choice dropdowns. Keep its 16px chevron 12px from the trailing edge and reserve 40px of end padding for the label.

- Define project colors in OKLCH. Use semantic tokens and check rendered text against its background for at least 4.5:1 contrast, including text over photography and interactive states.
- Keep margins, padding and gaps on a 4px scale. Use a consistent typographic scale, deliberate weights and line heights. Use bounded CSS `clamp()` for fluid type instead of breakpoint-specific font sizes.
- Animate only meaningful state changes, for 150–250ms. Use ease-out on entry and ease-in on exit. Respect reduced-motion preferences and avoid ornamental looping animations.
- Use layout-shaped skeletons with a screen reader status for pending content. Prefer specific action labels that name the outcome.
- When implementing dark mode, use dark gray surfaces and lower-chroma brand accents than in light mode. Recheck contrast for each foreground/background pair.

## User action feedback

For user-initiated saves, updates, submissions, removals and session changes, validate first and ask for confirmation naming the action and its target. Declining must preserve the current state and inputs. Cancel buttons and Escape dismiss the editor immediately without a confirmation or completion alert. For other successful actions, show a localized completion alert before redirecting or reloading. Distinguish a submitted request from an approved change. Show failures separately. Ordinary field entry, navigation, browsing and filtering do not commit changes.
