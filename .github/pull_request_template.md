## What

<!-- What does this PR change? One or two sentences. -->

## Why

<!-- The motivation: the problem it solves or the decision behind it. -->

## Checklist

- [ ] The title follows Conventional Commits and the title and description are in English, with no mention of Claude, any other AI or similar (no names, session links or "generated with" footers).
- [ ] The branch is named `<type>/<description>`, not `main`.
- [ ] `pnpm check`, `pnpm build` and `node scripts/check-links.mjs` pass.
- [ ] Posts and `docs/` are in Spanish; code samples, identifiers, names and code/config comments are in English.
- [ ] New or changed posts went through the `humanizer` skill as the last step.
- [ ] Pending post dates are at least 2 days apart, do not overlap, and no published post date or filename changed.
- [ ] Demo code: one class per file, braces always, folders by feature, test projects inside `src/`.
- [ ] No new `overrides` or pins for transitive dependencies, or the PR explains why they are strictly necessary.
- [ ] Not published (`published: true`) or merged without Mookie's go-ahead.
