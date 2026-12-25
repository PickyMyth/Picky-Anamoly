# Contributing to Picky Anomaly

Thank you for taking an interest in Picky Anomaly, an early-stage experimental web project by Picky Studios.

## Ways to contribute

- Report reproducible bugs and rendering or accessibility problems.
- Suggest improvements to usability, performance, and device compatibility.
- Improve documentation or clarify implementation details.
- Submit focused changes to the 3D scene, interface, or supporting utilities.

## Local development

Install Node.js and npm. Fork or clone the repository and run these commands from the project root:

```sh
npm ci
npm run dev
```

Before submitting changes, verify that the production build succeeds:

```sh
npm run build
npm run preview
```

## Submitting a change

1. Check existing issues to avoid duplicate work.
2. Open an issue for major proposed changes before starting.
3. Create a branch with a descriptive name.
4. Make a focused change and document any relevant trade-offs.
5. Verify the build and manually test the affected interactions.
6. Open a pull request explaining the change, why it is useful, and how it was verified.

For visual changes, include screenshots where helpful. For performance reports, specify the browser, device or graphics hardware, quality preset, and reproduction steps.

## Project principles

- Keep the experience usable on modest hardware where practical.
- Respect reduced-motion preferences and keyboard accessibility.
- Avoid unnecessary dependencies and expensive per-frame work.
- Preserve browser-local file handling unless a change to storage behavior has been explicitly discussed.
- Keep fictional laboratory records distinct from documented, real development milestones.
- Do not commit credentials, private data, generated build output, or third-party assets that cannot be redistributed.

Only submit work you have permission to contribute. Maintainers may request revisions before accepting a contribution.

For security issues, follow the instructions in [SECURITY.md](SECURITY.md).
