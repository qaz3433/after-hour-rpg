# After Hours RPG · The Nightjar

A playable, illustrated 2D cozy mystery for **Jill + Marta**.

## Play

Production: https://jillmartagame.netlify.app/

- **WASD / arrows:** walk. **E / Space:** talk or inspect a clue.
- **B:** bag. **J:** case file. **Escape:** close a dialogue or activity.
- Phones: **hold your finger** left or right of your character to walk, drag to
  steer, let go to stop. A quick tap on a building still walks there and opens it.
- Phone back button / gesture closes the open place; on the street, press back
  twice to leave.
- **Show me the way** draws a temporary trail toward the next chapter NPC.
- In same-device mode, **Switch** changes the active detective. The other rests
  at their last position. In online mode each browser controls its assigned role.

The scene contains individually rendered buildings, trees, props, characters,
lighting and floor geometry. Buildings, props and the canal block movement; two
bridges connect the banks. Entities are sorted by depth and the camera follows
its player. The reference artwork is not used as a noninteractive background.

## Chapter One

Talk to the Owl at The Nightjar to begin. Three blind **Guess My Answer** rounds
lead to six **Taiwan / Poland** culture questions, then two split-clue puzzles
at Signal Station. Share theories through the field journal. Three optional
sparkling evidence objects around town can be collected in the shared bag.

The original XP, coins, specialty bonuses and voucher lifecycle are retained.
Finish the case to gift a coffee, drink, café choice or activity voucher. The
recipient requests redemption and the issuer confirms fulfillment. Unrequested
vouchers can be cancelled for a refund. These are friendly real-life promises,
not payments or automatic bookings.

## Existing saves and online play

**No database reset or new SQL migration is needed for this release.** Existing
Supabase `ah_cases`, participant RPCs and schema-1 JSON are unchanged. The original
`missing_invitation_*` save/session keys are retained. New evidence is an optional
`world.evidence` property. Unknown fields survive save operations.

Use **Resume online case** from the title to reopen the existing room with the
same browser session. Use the invitation link/code to join an unclaimed seat.
Do not create a new room if you intend to continue an old case. Supabase anonymous
sessions are browser-specific: clearing site data can lose access to a claimed
seat. Settings supports exporting both local and online state as JSON backups.
A first-upgrade local backup and per-room online snapshot are also kept locally.
Import is limited to local mode and preserves a pre-import backup.

The deployed public Supabase URL/publishable key remain in config.js. Never add a
service-role key. Connection fields are under **Advanced connection settings**.
The original supabase-schema.sql is retained for setting up a completely new
project; do not rerun it as part of this upgrade.

### Movement synchronization

Supabase Realtime Broadcast sends encrypted positions at up to 10 Hz while
walking and 1 Hz while idle. Presence tracks departures. Remote players are
interpolated and disappear after a short stale timeout. Channel cleanup happens
when leaving the room. Status distinguishes waiting, together and reconnecting.

Movement never writes to the case database. Shared progress continues through
participant-authorized RPCs, 2.5-second polling and revision compare-and-swap.
Conflicts reload the latest state, and a changed chapter/round cancels a stale
transition instead of advancing a second time. Open note drafts survive refresh.

Room UUIDs, only returned through authorized RPCs, derive the opaque movement
topic and AES-GCM key. They are capabilities and must stay private. Broadcast
contains no case answers, notes, coins, vouchers or join codes. The game remains
cooperative, not anti-cheat. See docs/REBUILD_PLAN.md for the security boundary.
HTTPS is required for encrypted online movement (Web Crypto); local exploration
works without a backend. The Supabase SDK is imported from esm.sh.

## Seeing each other walk

When both of you have the street open, each of you sees the other walk live.
Positions travel over the street's existing Supabase Realtime channel (event
`pos`), about 8 times a second while walking and every 2 s while standing; they
are never written to the database. After 6 s without an update (app closed or in
the background) the other character goes back to resting at home. A
"recharging" door sign sends and shows no position. In the demo, two tabs of the
same browser see each other through a BroadcastChannel.

## Install as an app (PWA)

`manifest.webmanifest`, `sw.js` and `icons/` make the site installable: on Android
Chrome use **Install app** / **Add to Home screen**, on iPhone Safari use
**Share → Add to Home Screen**. The service worker only caches this site's own
files (pages network-first, so a new deploy shows up immediately); Supabase,
Spotify, fonts and CDN requests are never intercepted. Bump `VERSION` in `sw.js`
when its precache list changes.

## Develop and deploy

Node 20 or newer; no npm dependencies are needed for the app build or unit tests.

```sh
npm test
npm run build
```

Serve `dist/` with any static web server. Netlify runs tests and the static build,
then publishes `dist/`. Tests and documentation are excluded from the deployed
bundle. The repository root remains the source of truth.

- `game.js`: existing chapter, award, voucher and persistence logic; UI overlays.
- `world-core.js`: world geometry, collision, movement and packet validation.
- `world.js`: Canvas scene, camera, individual sprite drawing, NPC and input logic.
- `multiplayer.js`: encrypted ephemeral movement, presence and peer timeouts.
- `world.css`: scene HUD, responsive controls, dialogue and overlay styling.
- `assets/*.webp`: generated transparent atlases, drawn as separate scene entities.
- `tests/*.test.cjs`: save compatibility, full chapter/rewards, concurrency,
  collision reachability and encrypted transport regression tests.
- `docs/VALIDATION.md`: release checks and their limits.

## Artwork

The two atlases were generated for this project from the supplied Nightjar visual
reference, then encoded as WebP for delivery. Each atlas has a 3 × 2 grid with
transparent cells. Buildings, Jill, the original town NPCs, the Owl, trees, lamps, café
furniture, flowers and the journal board are rendered separately. Original full
reference art is not included in the production bundle.

Marta's player and title-screen artwork uses `assets/marta-chibi.webp`, a separate
transparent chibi sprite inspired by the supplied portrait (long chestnut hair,
navy coat and burgundy scarf). The source photograph and contact details are not
included. Jill uses `assets/jill-chibi.webp`, inspired by the supplied travel
portrait: shoulder-length ombré hair, sunglasses, cobalt shirt, black pleated
skirt, camera and coffee. Both personalized sprites are independent of NPC art.

## Dutch canal-quarter scenery
The town now uses separately rendered Dutch gabled shop groups, brick paving,
canal railings, stone bridges, elm trees, bicycles and tulip pots.
`assets/dutch-buildings.webp` and `assets/dutch-props.webp` are transparent
3 × 2 atlases; the original character art remains separate. This is a fictional
Dutch-inspired neighborhood, not a geographic replica. The case, NPC locations,
player identities, save schema and rewards are retained. Bicycles participate
in collision checks; both existing bridges remain walkable.

## Minimal play interface
The walking view shows only the next task (tap it to reveal the route), a Menu
button and the nearby interaction. Touch devices also show direction buttons.
Menu / M opens tasks, bag and vouchers, rewards, shared notes, player switching
(or online invite), stats and settings. Keyboard B/J still open bag/case, E
interacts and Escape closes overlays. Menus pause local movement without dropping
the online connection. The chapter is finite: 3 mind rounds, 6 culture questions
and 2 puzzles; estimated playtime is 20–40 minutes, longer with conversation,
not a measured player average.

## Ongoing Daily English
Open **Menu → Daily English** or the canal noticeboard at any chapter stage.
The original story can end while these cases continue. Seven original cases
are initially queued for 10–16 November 2026, with one unlocked daily at Taipei
midnight. Older cases stay in the archive. New issues are published by a weekly
scheduled ChatGPT task; see `docs/CONTENT_UPDATES.md` for its contract and recovery.
Refresh the site to load new published issues. This does not require an AI API key.

Each case combines a short story, private detective clues, two explained English
questions, sentence chunks, a short writing task, an optional B2–C1 extension and
partner responses. Writing is not automatically corrected or proficiency-scored.
Each detective earns 40 coins/50 XP once; both finishing grants a one-time 15/15
team bonus. Completing an English case also unlocks that detective's reward shop.
Old saves require no SQL changes. Use `content/english-cases.json` to append
content and run `npm test && npm run build`; never edit generated dist files.
