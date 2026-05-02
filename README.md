# T-Claw: Tamper-Evident Security & Audit Layer for OpenClaw

T-Claw is a high-assurance security plugin for the OpenClaw Gateway. It provides a verifiable, tamper-evident audit trail for AI agent interactions, enforcing allowlist-based access controls while preserving cryptographic proof of every logged event.

## Vision

T-Claw is built to address the core trust gap in autonomous agent systems: the inability to prove what happened, when it happened, and whether logs were altered. It turns the OpenClaw gateway into an auditable security layer that supports forensic validation, compliance, and operator accountability.

## Problem Statement

AI gateways and agent platforms often behave like black boxes. Without strong logging assurances:

- events can be modified or deleted,
- attacker actions can be hidden,
- investigations cannot reliably reconstruct execution history.

Standard logs alone are insufficient for security-critical deployments.

## T-Claw Solution

T-Claw applies a blockchain-inspired hash chain to audit records, providing:

- **Sequential Integrity:** each record references the prior entry’s hash.
- **Tamper Detection:** editing any earlier log breaks the chain.
- **Real-Time Policy Enforcement:** unauthorized messages are blocked before agent processing.

This design supports a zero-trust audit architecture inside OpenClaw.

## Design Overview

T-Claw is implemented as an OpenClaw hook for the `message:received` event. The core workflow is:

1. load the allowlist from `allowlist.json`
2. identify the incoming sender and message metadata
3. read the latest audit hash from `audit.log`
4. construct a new audit record with `ph` and `hash`
5. append the record to the audit log
6. block unauthorized messages with a security response

The hook is intentionally lightweight so audit enforcement adds minimal latency.

## Audit Record Schema

Every entry in `audit.log` is stored as a compact JSON object with the following fields:

- `t` — event timestamp
- `s` — sender ID
- `u` — username
- `ch` — channel identifier
- `a` — action taken (`ALLOW` / `BLOCK`)
- `m` — raw message content
- `ph` — previous entry hash
- `hash` — current entry hash

Example:

```json
{
  "t": "2026-05-03T12:00:00.000Z",
  "s": "5002788032",
  "u": "example_user",
  "ch": "telegram",
  "a": "ALLOW",
  "m": "Hello, world!",
  "ph": "0000000000000000000000000000000000000000000000000000000000000000",
  "hash": "..."
}
```

## Security Model

T-Claw enforces both access control and audit integrity:

- **Allowlist Enforcement:** only approved sender IDs are permitted.
- **Immutable Chaining:** each new entry depends on the previous entry’s hash.
- **Chain Recovery:** if the log is missing or corrupted, the system continues from a well-defined genesis state and records a chain warning.

This approach is designed for environments where auditability and traceability are mandatory.

## Installation

1. Create the OpenClaw hook directory:
   ```bash
   mkdir -p ~/.openclaw/hooks
   ```
2. Copy `handler.js` into `~/.openclaw/hooks`.
3. Copy `package.json` into the same directory.
4. Ensure the OpenClaw gateway is configured to load the hook for `message:received` events.

## Repository Contents

- `handler.js` — T-Claw security hook logic
- `package.json` — OpenClaw hook manifest
- `allowlist.json` — sample approved sender list
- `README.md` — project overview and implementation guidance

## Log Verification

To validate the audit log:

1. begin with the first entry (genesis hash = 64 zeros)
2. recalculate the SHA-256 hash for each entry
3. compare each computed hash with the `ph` field of the next entry
4. if every comparison succeeds, the log chain is intact

This is the core “proof of trust” for the audit trail.

## Mentorship and Trust Alignment

T-Claw is expressly aligned with Trust-over-IP and the TEA (TSP-Enabled AI Agent) model:

- demonstrates secure AI agent auditing in a live gateway
- provides a reproducible trust record for OpenClaw deployments
- supports compliance, forensics, and governance use cases
- shows practical application of AI trust principles in an open-source context

## Why This Project Matters

T-Claw elevates OpenClaw from a message gateway into a trust-enabled security layer. It is especially relevant for

- enterprise AI deployments,
- developer accountability,
- mentorship evidence of secure design, and
- audits where log integrity is required.

## Next Steps

- extend the hook to support multiple channels and richer metadata
- add a standalone verification script for `audit.log`
- publish the implementation as reusable middleware for other AI frameworks
- pair this project with documentation and demonstrate deployment on Telegram or Discord
