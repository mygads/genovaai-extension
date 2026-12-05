# GenovaAI V3 browser extension

Manifest V3 browser extension for authorized study and practice, using an account's chosen provider on GenovaAI V3.

## Build
```sh
npm ci
npm run build
```

Load dist/ as an unpacked extension in Chrome/Chromium. A local development ZIP is generated under release/. For a public store candidate, use npm run build:store; the package has only the HTTPS service host and a separately verified SHA-256 checksum. The active staging endpoint is https://genova.genfity.my.id; local development endpoint is http://localhost:8090. The extension never stores a provider API key. Authentication tokens are stored in trusted session storage, and session selection is explicit.

## Review
Open the side panel, sign in, select a study session, and review selected text or a user-triggered visible-tab capture (default Ctrl+Shift+Y; check the actual assignment in Chrome's extension shortcut settings). Preview the content, confirm permitted use, and submit. Text-only providers use local OCR on the server. Results show explanations, supporting sources and evidence status. No hidden answer markers, no automatic submission, no persistent screenshot storage in the extension.

The old signing key and packaged CRX are no longer tracked on this branch. Rotate the signing key if it was ever used publicly; removing it from the current tree does not erase Git history.

## Release 3.0.4
Use the GitHub Releases ZIP, extract it, and load its directory as an unpacked Chrome extension.
Verify the downloaded ZIP with the SHA256SUMS.txt file attached to the release. This is not a signed CRX.
Run npm test to check account/session/draft scope isolation.
