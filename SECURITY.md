# Security

Only the latest version is supported.

## Reporting a vulnerability

Please do **not** open a public issue. Open a private report under
**Security → Report a vulnerability**
([how this works](https://docs.github.com/en/code-security/security-advisories/guidance-on-reporting-and-writing-information-about-vulnerabilities/privately-reporting-a-security-vulnerability)).
Helpful are the affected version (shown at the bottom of the app), browser and device, and the steps
that show the problem.

## What the app assumes

- A static web page: no server code (the test address alone has a few lines that remove an old service worker,
  `tools/test-address.ts`), no account, no data sent anywhere. The web host receives the
  usual request data.
- Settings, patterns and quiz progress stay in the browser.
- Nothing is loaded from third parties: no fonts, scripts or analytics.
- Values from the address are untrusted. They and the stored settings are checked before use.
- The service worker keeps only files of the app itself.
