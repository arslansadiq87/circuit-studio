# Security Policy

## Supported versions

Circuit Studio does not currently publish a maintained-version matrix. The current `main` branch is the supported development line. No older package versions or release tags are promised security fixes.

## Reporting a vulnerability

Please report suspected security vulnerabilities privately through GitHub's [private vulnerability reporting](https://github.com/arslansadiq87/circuit-studio/security/advisories/new). Do not open a public issue or pull request containing exploit details, credentials, personal data, or a proof of concept that exposes users.

Include the affected version or commit, affected files/dependencies, impact, reproduction steps, and a suggested mitigation when available. Share only the minimum information necessary. Maintainers will review the report, investigate and coordinate a fix and disclosure with the reporter. This project does not promise a response or resolution time.

Private vulnerability reporting is enabled for this repository. If that route is unavailable, use GitHub's repository contact options to request a private reporting channel without posting sensitive details publicly.

## Dependency security

Report a vulnerable npm dependency through private vulnerability reporting. Include the package name, installed and affected versions, advisory identifier/link, relevant `package-lock.json` context, and whether the issue is reachable in the browser application or build/test tooling. Do not run or recommend broad forced upgrades as a security fix without checking compatibility and lockfile effects.

## Sensitive information

Do not attach unredacted project files, browser storage exports, logs, screenshots, environment files, tokens, private keys, or personal information to a public issue. Circuit Studio projects and custom component packages can embed model data; inspect and sanitize attachments before sharing. If a secret was exposed, revoke or rotate it and report the exposure privately.

## Triage and resolution

Maintainers will assess reproducibility and impact, identify affected versions, and determine a fix or mitigation. A fix may be released through the default branch or a tagged release if one is appropriate. Coordinated public disclosure should happen after users have a reasonable opportunity to apply the available fix; timing is agreed with the reporter based on the risk and circumstances. Dependency alerts and security advisories will be reviewed alongside application vulnerabilities.
