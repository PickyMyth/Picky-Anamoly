# Security policy

Picky Anomaly is an early-stage, browser-based experimental project. Security reports are welcome, particularly those involving handling of user-selected files, client-side storage, unsafe rendering, or dependency vulnerabilities.

## Supported versions

Security review is focused on the current development branch. Older prototypes are not guaranteed to receive updates.

## Reporting a vulnerability

If the repository has GitHub private vulnerability reporting enabled, use the **Security** tab and select **Report a vulnerability**.

If private reporting is unavailable, open a general issue asking for a private reporting channel. Do not include exploit details, sensitive data, credentials, or personal information in a public issue.

When using a private reporting channel, provide:

- The affected version or commit.
- A concise description of the issue and its potential impact.
- Minimal reproduction steps using your own test data.
- Any relevant environment information.
- Suggested mitigation, if known.

Please avoid accessing other users' data or testing outside an environment you control. Allow maintainers reasonable time to investigate and coordinate a fix before public disclosure.

## Data handling

The current Specimen Vault implementation is designed to retain selected files locally in the browser using IndexedDB. Local storage is not a substitute for encrypted or backed-up storage. Do not use the prototype as the sole copy of important or sensitive files.

No security audit or vulnerability-free guarantee is claimed. Response times and remediation depend on maintainer availability.
