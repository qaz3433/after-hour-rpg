# Ongoing English cases

## Product contract
The main mystery remains a finite story. A separate Daily English mode continues
with original, dated canal-town mini mysteries. Initial releases: 2026-11-10 to
2026-11-16 (seven cases). Each unlocks at 00:00 Asia/Taipei, using the same date
boundary for Jill and Marta; device clock must be reasonably accurate. Previous
cases remain available; the active case stays selected while being answered.

New content is authored and published by the recurring ChatGPT task requested by
the owner, planned for Sunday evenings in Asia/Taipei. This is an external
scheduled publishing task, not an LLM running inside the website or a timer that
magically produces new stories. It needs continued GitHub/Netlify connector
access. A failed run must be reported; never say a publication succeeded without
verifying the deployed commit. The archive remains playable during delays. If
there is no case dated today, the site labels the latest issue rather than
pretending an old story is new. Refresh the website to load newly published data.

## Content maintenance procedure
1. Fetch the latest `main` of `qaz3433/after-hour-rpg`. Read this file,
   `content/english-cases.json`, `learning-core.js`, current tests and build script.
   Do not depend on an earlier turn's scratch checkout or SHA.
2. Append enough ORIGINAL episodes for one per uncovered date from tomorrow
   through fourteen days after the current Taipei date. Keep all existing IDs,
   dates, stories and answer keys unchanged, including archived entries. Never
   reset state or change the database. Avoid duplicate titles/plots/exercises.
3. Each episode must match the existing JSON schema: stable id/date; title,
   place/NPC; an original 60–140-word B1–B2 story; different relevant Jill/Marta
   clues; two four-choice tasks (inference and natural English/grammar) with one
   unambiguous correct answer and English/Traditional-Chinese explanations;
   3–6 shuffled sentence chunks and an exact solution permutation/sentence;
   a useful phrase/Chinese meaning/example; a 15+-word short-writing model,
   scaffold and B2–C1 reasoning extension; a coherent two-player ending.
4. Teach evidence vs inference, causal/contrast/conditional sentences, practical
   communication and thought organization. Use varied answer positions and
   sentence structures. Do not only swap names or colours in old questions.
   No real-person relationship judgments or invented factual news. For actual
   factual cultural claims, verify authoritative sources. Original fictional
   cases and language exercises do not require live news or an API key.
5. Update `updatedOn` (Taipei calendar date); do not replace old episodes.
   Run `npm test` and `npm run build`. `learning-data.js` is generated in dist;
   edit the JSON source, never the generated bundle. Read every story and
   answer key manually in addition to schema tests. Tests cannot certify CEFR
   level, grammatical quality or whether a distractor is ambiguous.
6. Commit the JSON to main with an expected-head lease/non-forced update.
   Preserve concurrent work; inspect a rejected lease before retrying. Netlify
   tests/builds on push. Verify published state `ready` and matching commit on
   site `1f20a660-874d-4a12-8d72-746bc2cb6af9` (jillmartagame.netlify.app).
7. Tell Jill in Traditional Chinese which dates/themes were added and whether
   deployment succeeded. If blocked, state the blocker; do not claim an update.
   Do not message Marta or other people.

## State and learning semantics
Optional `state.learning.episodes[id]` is additive to schema 1. Each detective
gets 40 coins + 50 XP once per episode after both objective questions and the
chunk order are correct and an English note of at least 15 words is provided.
Writing has NO automated grammar/CEFR score. The model response is an example,
not personalized correction. Each can finish asynchronously. When both finish,
a single team bonus adds 15 coins + 15 XP to each. The main story and old reward
balances/vouchers are untouched. One completed English case unlocks the reward
shop for that detective, so ongoing learning rewards remain useful after or
before the original story. Replays and partner replies never issue more coins.

The existing revision-safe shared commit handles simultaneous updates. Local
writing drafts are scoped by room, detective and episode. Partner writing and
replies are shared through existing saved state; avoid sensitive personal text.
This remains a cooperative game, not an anti-cheat or secure exam system.
