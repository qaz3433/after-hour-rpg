# Nightjar RPG implementation plan

Baseline: GitHub main 1112566360d49407db15f8ce60cc3d2fbca688ea (2026-11-09).

## Audit
The app is buildless JavaScript. game.js owns schema-1 progression, coins, XP,
notes and voucher transitions. world.js originally drew a local-only Canvas town.
Supabase anonymous auth and participant-checked create/join/load/save RPCs already
exist. save_case uses revision compare-and-swap. Netlify serves the repository root.

## Execution
1. Keep all original database objects, schema number, save keys and reward amounts.
2. Add a testable collision/geometry module; replace the map with a layered night
   town, canal bridges, collision props, illustrated individual sprites, NPCs and
   an explorable clue trail. Keep the map as the main interface.
3. Connect movement to Supabase Broadcast and Presence after authorized room load.
   Never mix high-frequency movement with durable case state. Interpolate peers,
   expire disconnected peers, show reconnect status, dispose channels on exit.
4. Preserve existing chapter activities in accessible, focused overlays. Add a
   bag for collected evidence and existing vouchers. Support keyboard and touch.
5. Validate collision/navigation, old-save compatibility, rewards, conflicts,
   movement transport, UI and mobile layout before one atomic GitHub update.
6. Verify the new commit becomes the ready production deploy on the same Netlify
   site. No SQL reset, migration or database deletion is required.

## Security boundary
The current backend protects room UUIDs with participant-only RPCs. Movement uses
an opaque topic derived from that UUID, and AES-GCM encrypted packets with a
separately derived key. A room UUID therefore remains a capability: never publish
it. No answers, notes, coins, vouchers or invitation codes are broadcast. Presence
contains an ephemeral session identifier only. This is a friendly cooperative
game, not an anti-cheat system. A future move to private Realtime channels should
add participant RLS policies; do not silently broaden existing table access.

## Rollback
Restore the earlier source commit through a new commit/deploy. Existing schema-1
saves remain readable; optional world.evidence is additive and ignored by v2.
