# Relay · AI Receptionist

[Open the demo](https://abuzadik.github.io/relay-demo/) · [Feature parity and limitations](PARITY.md)

Explore Willow & Pine’s workspace, test Ivy, qualify a lead, schedule a consultation, or switch Demo access to Super admin. The product tour includes plan comparisons. Reset demo restores the fictional records. Use sample inputs only. Edits stay in browser storage and cannot be shared across devices. Local speech is optional. No live providers, authentication, payments or backend are used.

## Local preview

Use Node 22. Run `npm ci`, `npm run build`, `npx playwright install chromium` and `npm test`. Set BROWSER_PATH for an installed Chromium binary. Run `npm run preview` to explore the production build. Tests serve it under /relay-demo/. Set DEMO_URL to the public URL with the trailing slash to test a deployment.

## Deployment

GitHub Pages uses GitHub Actions. Run Relay portfolio from the default branch with the approval box checked. The workflow builds, tests, publishes only dist and repeats the browser tests on the public site.
