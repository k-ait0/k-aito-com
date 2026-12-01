# A05 hosted synthetic staging — approval gate (2026-12-02 JST)

## Confirmed inventory
Read-only Railway workspace listing: personal workspace k-ait0's Projects (2 projects). Existing a05-research-mobile-preview / preview / a05-mobile-review is a sleeping old preview, with no database or persistent volume, as previously inventoried. It must be preserved. No subscription, remaining credit, billing cap or actual accrued cost could be read with the available connector.

## Proposed change set
- New isolated project: a05-research-staging (environment: staging). Do not alter old preview, existing projects, GitHub Pages, k-aito.com main, DNS, or production settings.
- Private PostgreSQL 16 service, private API/test runner, synthetic fixtures only. No public domain/port; no real identity or consent; no real answers. Begin with disposable DB rather than a durable respondent store. Generated credentials belong in environment secrets, never repository or logs.
- The proven 25-file source assembly is loopback-only. Prepare a separate private-network test adapter that validates target DB and synthetic markers, seeds only an empty synthetic schema, and fails closed outside staging. Do not remove guards from the original D270 or deploy the current one-shot CI image as a public application.
- A deployment smoke run verifies health, submit/retry/delete, aggregate isolation, Y/N partial, and restart. No user-facing admin UI or real IdP until separately configured. No new domain/DNS. No public endpoint.
- First deploy only after explicit authorization of hosting changes and budget. On completion review resource usage and stop/delete temporary test resources under approved scope; preserve the old preview. Avoid indefinite idle charges.
- Budget proposal: maximum intended monthly spend USD 10 equivalent for the synthetic staging experiment, not a confirmed provider hard cap. Previous illustrative RAM/CPU/volume scenario was USD 8.65 monthly before add-ons, not a quote. Confirm actual plan and a reliable spending control before enabling resources. If spend cannot be bounded, report the blocker rather than provision. Real production and longer-lived resources require separate authorization.

## Acceptance
1. Before deployment: confirm selected plan, actual region/available billing controls, isolated source branch, private connectivity, secrets handling, estimated usage.
2. After deployment: verify no public domains, synthetic-only inputs, least-privilege credentials, no actual answer collection, logs free of response data, health and deletion, resource usage.
3. Production remains blocked by real auth/MFA, consent/policy approval, retention and durable deletion journal, backup and recovery, data-location and legal review, explicit collection authorization.

## Public release status
Live release byte/header/link and sitemap checks passed run 46724397271. Final browser navigation run 46724397382 still running at this checkpoint. No changes to production beyond approved T09–11.

This file is a proposal/approval packet, not a deployment, purchase, or claim of a configured spending cap.
