# The Missing Invitation · After Hours

A playable English-language mystery RPG made for **Jill + Marta**.

**Chapter One is complete and playable:**

- Customize a detective and pick a specialty: Observer, Linguist, or Codebreaker.
- Play three blind **Guess My Answer** rounds. The reveal occurs only after both detectives submit.
- Solve six **Taiwan vs Poland** culture clues. One person answers; the local guide gets a private hint.
- Exchange two pieces of evidence in each of **two cooperative puzzles**.
- Earn XP and coins, and issue **real-life coffee, drinks, café-choice, and adventure vouchers**.
- Store notes, track rewards, request a real-world redemption, and confirm fulfillment.

## Play immediately on one device (no setup)

Open `index.html` in a web browser and choose **Begin the mystery**. Use **Switch to Jill / Marta** to take turns. The game saves to this browser with localStorage. The Settings gear lets you export/import a `.json` save file.

## Put the game on Netlify

1. Unzip this package.
2. Go to [Netlify Drop](https://app.netlify.com/drop) and drop the **entire `two-worlds-one-case` folder**, or import it through a Git repository.
3. Netlify serves `index.html` automatically; no build step or environment variables are needed for local/pass-and-play mode.

If you keep the supplied files in a Git repository, redeployments will preserve the user's local save in their existing browser (unless they clear site data).

## Enable play across Taiwan and the Netherlands

Online play requires your **own Supabase project**. It does not work until you connect one.

1. Create a project at [Supabase](https://supabase.com/).
2. In **Authentication > Providers**, enable **Anonymous Sign-Ins** (this is not a public guest mode; each browser gets a separate authenticated anonymous user).
3. In **SQL Editor**, run the full contents of `supabase-schema.sql` once.
4. Find your **Project URL** and **publishable key** (or legacy public `anon` key) in Supabase's project API settings. **Never use the `service_role` key or any `sb_secret_` key on a website.**
5. EITHER edit `config.js` to set `supabaseUrl` and `supabaseAnonKey`, then deploy the entire folder to Netlify (simplest if both players use different devices), OR enter those two values into the **Play together online** form separately in each browser.
6. Jill clicks **Play together online**, selects **I'm Jill**, then clicks **Create private case**. Copy the invitation link.
7. Marta opens the link, selects **I'm Marta**, and clicks **Join this case**. The code is prefilled from the link.
8. Play normally. New state is checked about every 3.5 seconds, and updates use revision checks to avoid overwriting concurrent moves.

**Note:** If the origin is `file://` rather than an HTTPS-hosted site, browsers may block remote imports or clipboard actions. Use the Netlify deployment for online mode.

### Privacy and permissions

The database table has no direct client read/write permission. The supplied SQL exposes participant-only RPC functions that check `auth.uid()`. Anyone who obtains an unclaimed join code may occupy an empty detective seat, so send your invitation privately. This is a casual game, **not end-to-end encrypted**. Avoid uploading sensitive information to field notes. Both players can update the shared game state; it is not designed to prevent cheating.

Anonymous Supabase authentication is linked to the browser's stored session. Clearing browser storage or using private browsing can prevent you from reopening an existing occupied player seat. Keep browser data or consider implementing permanent user accounts for long-term use.

## Game mechanics

- Correct mind-reader prediction: 45 coins, 45 XP; otherwise 15 coins, 25 XP.
- Correct culture question: answering player 50 coins/50 XP, guiding partner 25 coins/25 XP; incorrect still grants participation awards.
- Solve each shared cipher: 80 coins and 80 XP for both.
- Observer gets +15 coins on correct mind-reader guesses; Linguist +15 on correct personal culture answers; Codebreaker +15 per puzzle.
- Vouchers are **issued by the player spending coins**, and held by the other player. The holder may request redemption and the issuer must confirm. Unrequested vouchers may be cancelled for a full coin refund.
- Rewards are **friendly, voluntary promises**, not actual payments or automatic bookings.

## Files

- `index.html` — entry point
- `styles.css` — responsive mystery aesthetic and scenes
- `game.js` — all RPG logic, view rendering, storage and optional online connection
- `config.js` — public Supabase configuration (blank by default)
- `supabase-schema.sql` — online room database and security RPCs
- `assets/favicon.svg` — site icon

No bundler, framework or API key is needed for local gameplay. Google Fonts are optional; system fonts will appear if offline. The online connection dynamically imports the public Supabase JavaScript client from esm.sh.

## Explore Rainlight City (new: walkable 2D RPG)

Begin or resume a case to enter the **walkable city overworld**. Move with **WASD** or **arrow keys**, and press **E** / **Space** near glowing NPCs to talk. On touchscreens use the D-pad and **TALK** button. The city includes the Nightjar, Lantern Market, Signal Station, Token House, and field-note locations. NPC interactions open the existing shared chapter quests or reward shop.

Walking coordinates are stored **per detective in this browser only**, not synced across devices. Supabase still synchronizes the *shared investigations, puzzle answers, coins, and vouchers*; this version is not a real-time multiplayer movement engine. When editing the site in future, preserve `world.js` / `world.css` and the `world` integration in `game.js`.

## Cozy Mystery v2

The walking map is the primary full-width screen. Case, notes and rewards are lightweight in-game overlays rather than dashboard panels. Keyboard WASD/arrows and touch controls are supported. Character locations currently remain local to each player's browser; shared case progress still uses Supabase.
