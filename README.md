# Fundora

This template should help get you started developing with Vue 3 in Vite.

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Recommended Browser Setup

- Chromium-based browsers (Chrome, Edge, Brave, etc.):
  - [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd)
  - [Turn on Custom Object Formatter in Chrome DevTools](http://bit.ly/object-formatters)
- Firefox:
  - [Vue.js devtools](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/)
  - [Turn on Custom Object Formatter in Firefox DevTools](https://fxdx.dev/firefox-devtools-custom-object-formatters/)

## Type Support for `.vue` Imports in TS

TypeScript cannot handle type information for `.vue` imports by default, so we replace the `tsc` CLI with `vue-tsc` for type checking. In editors, we need [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) to make the TypeScript language service aware of `.vue` types.

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
npm install
```

### Administrator workspace

1. Run `supabase/setup.sql` in a new project's SQL Editor if the schema has not been created.
2. Create the administrator in **Authentication → Users** with the email and password they will use to sign in. Run `supabase/administrator.sql` for the configured account. Update the UUID in that script when setting up a different account.
3. Copy `.env.example` to `.env.local`. Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from your Supabase project's **Connect** dialog.
4. Start or restart Vite, open `/#/workspace/admin`, and sign in.

Create a collector from the **Borrowers** tab before adding the first loan. The borrower and collector demo portals still use browser storage.

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Type-Check, Compile and Minify for Production

```sh
npm run build
```

Serve the contents of `dist/` with any static HTTP server. Workspace links use hash routing, so opening or refreshing `/#/workspace/admin`, `/#/workspace/collector`, or `/#/workspace/borrower` works without server rewrite rules.

### Run Unit Tests with [Vitest](https://vitest.dev/)

```sh
npm run test:unit
```
