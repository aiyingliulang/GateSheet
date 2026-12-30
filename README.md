# GateSheet

A volunteer can check a two-column badge roster, hold every instance of a duplicate ID and export cleared rows in source order. The app runs in a single browser tab. It needs no backend or cloud credentials.

The example uses fictional names and IDs. The app creates real TSV downloads but does not talk to a printer or a registration service. If session storage fails, downloads pause. Reconcile saved rows with your original sheet before resuming.

## Run locally

With Node.js 22 and npm, run `npm start` from the repository root. No install step is needed. Open http://127.0.0.1:8080/ with session storage and downloads enabled. Stop with Ctrl+C. For another port use `npm start -- 8081`.

Paste one badge per line, ID first, then a tab and a name. Omit headers. Duplicate IDs are compared without regard to case. Filters change which held rows you see. They leave the export unchanged.

## Check the workflow with synthetic data

1. Start in an empty tab. Load example holds lines 2–4. Filter by Missing name to see line 4. Return to All. Preview A01 and A04, cancel and check that history is empty.
2. Preview again and confirm. Inspect the TSV as text for Maya Chen and 林晓. Change a02 to A05 and supply Kai for A03. Confirm the next batch for A02, A05 and A03.
3. Search Maya and confirm Reprint one. Check the third file for A01 only. Reload and search again for Reprints 1.

## Data handling

Use one desk and one tab. History records requests before download and cannot confirm printing. Verify the files and badge layout. Import both columns as text. Start new event clears this tab and makes IDs eligible again. Delete saved files separately. Keep names and real rosters out of source control.

## AWS Amplify Gen 3 release candidate

Run node build.cjs with Node 22 in a clean checkout. Check both SHA-256 pins and the inline CSP after any intentional change. Archive only index.html and health.json at the root of the ZIP. For a prebuilt release, use this ZIP with the Amplify Gen 3 CLI in preview first. Verify both responses against dist before approving the same ZIP for production. Confirm the Basic plan and account allowances before creating resources.

The optional amplify.jsonc describes a separate source build from this directory. It uses no application dependencies and outputs dist. Review the app name before use. The source build can consume cloud build capacity.

History and the current roster use sessionStorage. Reloading preserves them in the same tab. Closing it may lose them. A canceled download can still reserve an ID. Check the saved file before requesting a replacement.

## Verify

Run `npm run build` to check file names, SHA-256 pins and the health digest. The build rejects unexpected or stale files in dist/. For browser tests only, run:

```sh
npm ci
npx playwright install chromium
npm test
```

Tests start a temporary loopback server, check HTTP responses and CSP enforcement, and exercise previews, downloads, filters, history and storage failures in Chromium at widths of 390 and 1280 pixels. These are simulated viewports.

## License

[MIT](LICENSE) © 2026-2027 aiyingliulang.
