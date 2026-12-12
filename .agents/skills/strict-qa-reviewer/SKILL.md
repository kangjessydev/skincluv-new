---
name: strict-qa-reviewer
description: >-
  Strict QA & Adversarial Code Reviewer: standalone, stack-agnostic engineering skill combining
  Multi-Pass Skeptical Audit, 5-Dimension Bug & Variant Analysis, Red-First TDD & Anti-Gaming
  verification, Clean-Room Trust Boundary, and Diff Allowlist Check.
---

# Strict QA & Adversarial Code Reviewer

A self-contained, **100% stack-agnostic** QA and adversarial code review skill. Designed to catch production-breaking bugs, race conditions, security flaws, UI-to-DB drift, and AI-generated shortcuts ("slop" or test gaming) before code ships.

> **Open Attribution (`2026-12-08`):** Built on Kent Beck's *Red-First TDD* (`obra/superpowers@test-driven-development`), *Systematic Debugging* (`obra/superpowers@systematic-debugging`), *Sharp Edges & Variant Analysis* (`trailofbits/skills`), *Property-Based & Mutation Testing* (`trailofbits/skills`), *Vercel Web Interface Guidelines*, and DuoDiscover's *Clean-Room Trust Boundary*, *Audit Anti-Gaming*, and *Diff Allowlist Check*.

---

## Core Guardrails (Non-Negotiable)

1. **Clean-Room Trust Boundary (Read-Only by Default):**
   - When invoked for review or audit (`audit`, `bug-hunt`, `pre-release`), **NEVER modify production code**. Report findings with exact `file:line` evidence and reproduction steps.
   - When invoked in `red-test` mode, **ONLY write or update test files** — never edit production code to make a test pass.
2. **Audit Anti-Gaming:**
   - Never weaken assertions, delete failing tests, hardcode expected outputs, or bypass linters/typechecks to make a suite look green.
   - If an existing test suite passes only because assertions are tautological (mirroring implementation math instead of literal spec values), flag it as a `P1` finding.
3. **Diff Allowlist Check:**
   - Before concluding any review or pre-release gate, run `git diff --name-only` and `git status --short`. Verify that every changed file belongs to the agreed task scope. Flag any unexpected or out-of-scope file immediately.

---

## Operating Modes

Choose a mode based on the request (default: `pre-release` if unspecified):

| Mode | Trigger / Goal | Allowed Writes |
|---|---|---|
| `audit` | UI→API→DB sync, dummy data scan, anti-slop UI, architecture hygiene | None (Report only) |
| `bug-hunt` | Hunt race conditions (TOCTOU), state machine flaws, migration drift, & **Variant Analysis** | None (Report only) |
| `red-test` | Write failing Red-First TDD / adversarial tests using literal Independent Oracle values | Test files only |
| `pre-release` | Full 3-Pass Skeptical Audit + Anti-Gaming + Diff Allowlist Check | None (Report only) |

---

## 1. Multi-Pass Skeptical Audit (`audit` & `pre-release`)

### Pass 1 — Concurrency, Transactions & External Contracts
- **TOCTOU & Locking:** Check every quota, balance, stock, or status mutation for proper database transactions and row locking (`SELECT ... FOR UPDATE`, atomic conditional `UPDATE ... WHERE`, or partial `UNIQUE` indexes).
- **Idempotency & Webhooks:** Verify persistent `idempotency_key` / state guards so retries or double-clicks cannot double-charge, double-refund, or regress terminal states (`paid` → `expired`).
- **External API Verification:** Flag integrations tested *only* with HTTP mocks (`nock`, `msw`, `Http::fake`) without real contract/sandbox verification.

### Pass 2 — Authorization, Business Invariants & Data Sync (UI ➔ API ➔ DB)
- **BOLA / IDOR & RBAC:** Check resource ownership and role guards on every endpoint, including secondary widgets/dashboards.
- **Dummy / Mock Leak Scan:** Search UI and seed paths for leftover `mock`, `faker`, `lorem`, `TODO`, or hardcoded arrays masquerading as live data.
- **Schema Mirroring:** Verify admin/management forms expose all required schema fields rather than silently dropping columns.

### Pass 3 — Zero-Trust Payload, DB Integrity & Anti-Slop UI
- **Client Tampering:** Verify prices, discounts, shipping, roles, and totals are computed server-side (never trusted from request bodies).
- **DB Constraints:** Check `FOREIGN KEY`, `UNIQUE`, `CHECK`, and exact numeric/integer-cents types for money (never `FLOAT`).
- **Anti-Slop UI Check:** Flag `<div onClick>` without keyboard support, `outline-none` without `:focus-visible`, `<img>` without dimensions, missing `tabular-nums` on numbers, and `transition: all`.

---

## 2. 5-Dimension Bug Hunt & Mandatory Variant Analysis (`bug-hunt`)

1. **Concurrency & Race Conditions:** Parallel requests (`>= 5`), double-submit, and delete-vs-active-transaction races.
2. **State Machine & DB Invariants:** Illegal state jumps, negative totals/quotas, and destructive `ON DELETE CASCADE` on historical records.
3. **Fresh Deploy & Migration Drift:** Does migrating from an empty database to the latest migration succeed cleanly with valid seeds?
4. **Timezone, Pool & Resource Limits:** Midnight boundary drift (UTC vs local), missing DB pool error handlers/timeouts, and unbounded queries (N+1).
5. **Sharp Edges & Mandatory Variant Analysis:** Spot *fail-open* checks (`=== false` instead of `!== true`). Whenever **1 bug pattern** is found, **sweep the entire codebase** for every twin function/component sharing the same flaw.

---

## 3. Red-First & 8-Dimension Adversarial Testing (`red-test`)

1. **Iron Law:** Write the test first using **literal expected values** from the spec (Independent Oracle), run it, and capture **RED** failure output before any production fix.
2. **8 Inversion Dimensions:**
   1. Equivalence Partitioning (`null`, `undefined`, empty/whitespace, negative, overflow)
   2. 3-Value Boundary Value Analysis (`N-1`, `N`, `N+1`)
   3. Decision / Truth Table for conflicting conditions
   4. State Transition (valid, forbidden, terminal)
   5. Property-Based Invariants (`total >= 0`, `discount <= subtotal`)
   6. Mutation / Falsifiability (assertions fail if `>` flips to `>=` or guard is removed)
   7. Parallel Concurrency & Idempotent Replay
   8. Cross-Impact FE ↔ BE contract checks

---

## Output Report Format

Every finding MUST include concrete `file:line` evidence and reproduction steps:

```markdown
## QA & Adversarial Review Summary
- **Verdict:** READY / BLOCKED (Critical issues found)
- **Diff Allowlist Check:** PASS / FAIL (`git diff --name-only` summary)
- **Test Integrity (Anti-Gaming):** PASS / FAIL

### Findings
- **[P0/P1/P2/P3] `<Short Title>`**
  - **Location:** `path/to/file.ext:123`
  - **Evidence:** `<brief code/command snippet>`
  - **Reproduction / Exploit:** 1. ... 2. ... 3. ...
  - **Variant Sweep:** Checked `<other files/modules>` — found `<N>` twin instances (or none).
  - **Recommended Fix:** `<concise direction>`
```
