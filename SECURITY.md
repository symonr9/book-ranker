# Security

Please report security problems privately through GitHub's **Report a vulnerability** button on the
Security tab, not in a public issue. You'll get an answer within a week.

## What the app defends against
Book Ranker has no server and no accounts. Its untrusted inputs are imported CSV files, backup files
and replies from Open Library. The defenses are in [docs/SPEC.md](docs/SPEC.md#security) and include:
text-only rendering (no HTML sinks, enforced by lint and Trusted Types), schema validation of backup
files, size and row limits, a strict Content-Security-Policy sent by the host (see `netlify.toml`),
no third-party scripts, and pinned, audited dependencies.
