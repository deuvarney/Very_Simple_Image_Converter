# Very Simple Image Converter

A browser-only image converter, published to GitHub Pages as a static export. It is a demo of how to build a site well, so keep it accessible, translated, offline-capable and tested. There is no server: images must never be sent anywhere.

The architecture diagram and the reasons for the main choices are in [README.md](README.md).

## Commands

Yarn 1 (classic), Node 24 in CI.

```bash
yarn dev
yarn lint && yarn typecheck && yarn format:check && yarn test:coverage
yarn format       # apply Prettier
yarn test:stories  # renders, scans and plays every story
yarn storybook     # http://localhost:6006
yarn build   # static export, service worker, then Storybook at out/storybook
yarn test    # Playwright against ./out, so build first
```

CI serves the site under the repository's name. To reproduce that, set `GITHUB_ACTIONS=true GITHUB_REPOSITORY=deuvarney/Very_Simple_Image_Converter` for both the build and the tests.

Every change goes through a pull request; the `check` job must pass. Merging to `main` deploys.

The `skip-e2e` label skips the browser tests and Lighthouse on a pull request, for changes that cannot affect them or urgent fixes. It is for a person to add, not an agent. The deploy still runs everything, so a failure then leaves `main` ahead of the live site.

## Things that break easily

- **`@ant-design/cssinjs` must be a single copy, the one antd uses.** A second copy leaves the CSS variables out of the exported HTML, and the page jumps when scripts load. `resolutions` in `package.json` holds it; check antd's requirement when upgrading antd.
- **antd styles load after CSS modules.** An override needs a more specific selector, as `.dropArea` does in `converter.module.css`.
- **Import the single-threaded AVIF codec directly.** The `@jsquash/avif` entry point makes `next build` hang.
- **Large codecs are not precached.** `scripts/build-sw.mjs` puts them in on-demand packs and fails the build if a pack is empty. Check it after changing a codec.
- **Base path.** Build URLs from `NEXT_PUBLIC_BASE_PATH`, never from `/`.
- **Keep `agentRules: false`** in `next.config.mjs`, or `next dev` rewrites this file.

- **The Content Security Policy** is added after the build by `scripts/add-csp.mjs`. A new external resource is blocked by design; do not loosen the policy without a reason.
- **Actions are pinned to commit SHAs**, with the version in a comment.

## Conventions

- Every visible string comes from `src/messages/`. Add it to all ten files; a missing one is a type error.
- Client code loads one language at a time through `src/i18n/load.ts`. Never import `src/i18n/all.ts` from a client component.
- Arabic is right-to-left: use logical CSS properties (`inline-start`, not `left`).
- Queue behaviour belongs in `src/lib/conversionStore.ts`, outside React, with a unit test.
- New UI must pass the axe scans in both themes.
- A new component or visible state gets a story beside it (`*.stories.tsx`). Stories render inside `Providers`, the same one the app uses.
