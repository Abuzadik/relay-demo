# Relay portfolio

From this directory use Node 22 and run `npm ci`, `npm run build`, `npx playwright install chromium`, then `npm test`. Set BROWSER_PATH to use an installed Chromium instead. Run `npm run preview` to review the build locally. Tests serve the production bundle under /relay-demo/.

The React demo adapts Relay's workspace rail, dashboard and CSS. All records and prices are fictional. Use sample inputs only. Reset demo restores the browser fixture. Speech requires a local English synthesis voice and may fall back to text. The caller selects scripted prompts. No microphone, remote services, account, payment or backend is involved. Call history is a fixed sample independent of edits.

After preview approval, select GitHub Actions as the Pages source and manually run Relay portfolio on the default branch with the approval box checked. Only dist is uploaded. Set DEMO_URL to the deployed Pages URL with a trailing slash and run `npm test` to verify the public site.
