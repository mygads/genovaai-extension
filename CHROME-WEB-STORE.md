# Chrome Web Store submission checklist
**Status: candidate package only.** The public listing, publisher identity/contact, and submission must be reviewed by the authorized account owner. Google review has not been requested or completed.

Single purpose: help users review permitted study material in their selected GenovaAI session using their own configured AI provider.

Listing copy: GenovaAI Study Workspace lets you choose a study session, review a selected text passage or a user-triggered screenshot, and request an explanation with relevant source references. It uses your own configured OpenAI-compatible provider. No automatic answer submission, background page monitoring or hidden answer indicators.

Public privacy page: https://genova.genfity.my.id/privacy (verify after deployment).
Disclosure: sign-in information, study content explicitly submitted, session context, model-provider processing, and operational records are used to provide the requested review. Captures are previewed before submission. Provider processing and retention are governed by the user's selected provider. The extension uses browser session storage for tokens and the current draft; it never stores provider API keys.

## Permissions
- contextMenus: user selects text and explicitly requests a study review.
- activeTab: user-triggered capture of the visible study tab.
- storage: temporary authenticated session, scoped draft and pending request.
- sidePanel: visible review controls, explanations, source citations and history.
- scripting: optional visible review-availability notice, only when the user clicks the notice action; no answer injection.
- https://genova.genfity.my.id/*: first-party authenticated service API. No localhost permissions in the store package.

## Package and review
1. Run npm ci, npm test, npm run build:store. Upload the *-store.zip, not the local development ZIP. Verify release/SHA256SUMS-store.txt.
2. Verify privacy/support URLs, listing screenshots, extension behavior, consent, data categories, Limited Use statement, and publisher identity.
3. Supply only dedicated review account credentials through Google's official reviewer instructions; do not expose an actual user's password/API key in the listing.
4. Select visibility and submit through the authorized developer account. Signing and distribution are handled by the store. Approval is a separate external step.
5. Keep the previous unpacked test install until the new package passes browser UAT. Do not reuse a historically exposed signing key.

Reference: https://developer.chrome.com/docs/webstore/program-policies/policies
