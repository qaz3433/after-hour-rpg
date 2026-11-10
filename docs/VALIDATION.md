# Nightjar v3 verification · 2026-11-09

## Automated checks (10 passing)

- A populated schema-1 fixture retains coins, XP, notes, vouchers and unknown
  fields through upgrade and optional evidence collection; backup matches input.
- Complete three mind rounds, six culture questions and both puzzles. Verify
  expected balances, blind reveal, duplicate award suppression and wrong answers.
- Gift, request, confirm and cancel vouchers; verify role restrictions and exactly
  one refund. Original reward amounts remain unchanged.
- Simulated revision conflict retains a partner's note; stale chapter transitions
  cannot skip the next round.
- Building/prop/canal/boundary collision, equal diagonal speed, bounded frame step.
- Breadth-first collision-map traversal proves every NPC/clue is reachable.
- Real Web Crypto round-trip with two simulated channels, wrong-room isolation,
  malformed/stale packet rejection, failed-send recovery, expiry and cleanup.

## Live backend smoke test

Two independent temporary anonymous Supabase sessions were created in a new
QA-only room. All checks passed: create/join, two subscribed Realtime channels,
encrypted movement in BOTH directions, a shared note save/read, stale revision
rejection, unchanged coin/voucher values and movement-free save revisions,
and peer departure through Presence. No pre-existing case was accessed or changed.
The isolated QA room is retained; no database deletion/reset was performed.

## Browser checks

Local preview verified scene rendering, independent character/art assets, NPC
conversation, opening/accepting the case, the first question interface and role
switch controls. A 390 × 844 iframe verified the responsive mobile layout and
visible touch controls. Keyboard and touch input were checked against the visible
map. Actual mobile-device hardware and an international Jill–Marta session have
not been exercised.

The preview uses HTTP and lacks Web Crypto's secure-context APIs; encrypted live
transport was therefore checked from Node against the actual Supabase service,
not claimed as passing inside the HTTP preview. Production HTTPS supports those
APIs. No browser account session belonging to Jill or Marta was needed.

## Deployment

The release is built from static sources, runs npm test in Netlify, and publishes
only dist/. Production deployment is verified against the GitHub commit after
publication. Earlier production source remains in Git history for rollback.
