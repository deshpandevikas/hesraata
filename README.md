# Hesraata

A small, phone-first website where friends and family suggest baby names and
make a few fun guesses, plus a private page where the parents read what came in.

*Hesraata* (ಹೆಸರಾಟ) is "the name game" in North Karnataka Kannada.

## What it does

**Public page**, shared as one link on WhatsApp:
- A short intro, a countdown to the last day to send, and a short form: up to
  three boy and three girl names, "no idea" for either, a meaning, and a name to avoid.
  A little baby in a speech bubble cracks a joke in Kannada along the way.
- A guessing game about the baby, open from the start, with a counter that goes
  up as you play: boy or girl, first word (Amma or Appa), who the baby will look
  like, the stricter parent, who will spoil the baby more, day or night birth,
  hair, weight and birth date. Then one piece of advice for us, outside the game.
- A thank-you note in English and North Karnataka Kannada, and a personal
  "prediction card" with a Save my card button: on a phone it opens the share
  sheet with a picture of the card, elsewhere it downloads it.
- The baby tries on each name as it is typed, and has a line about you on your card.
- A half-filled form survives a reload. Coming back after sending shows your card,
  with a button to send more or let someone else on the phone have a turn.
- Blind by design: nobody can see anyone else's entry.
- Closes itself at the deadline, the same moment in India and the US.
- After the birth, the same link becomes the announcement: the name, who
  suggested it and who guessed closest, all typed in by the parents.

**Private page**, behind a login with a short name and password:
- People: one card per person with everything they sent (names, meaning,
  guesses). Someone who sent more than once gets one card with each send
  inside. Tap a star to add a name to the shortlist at the top; keep a note on
  any send. A "x2" badge marks a name more than one person suggested.
- Guesses: the family's verdict in one sentence, each this-or-that question as
  a one-line tug of war, and the middle birth date and weight guess.
- "The baby is here!": enter the real answers to rank who guessed closest, with
  a top-3 card to share. The answers stay on that device.
- "This is ours" on each card: the parents' own entries stay out of the scores
  and get their own section in the keepsake.
- Announce the name: publish the birth announcement and write why we chose the name.
- Notes: the "do not use" answers, the advice, each promise with the date it was
  kept, a keepsake to print (a family edition, and a private one for the child
  with our notes and the names starred along the way), the keepsake as one file
  that opens without internet, and a full download as a backup.

## Look

The design comes from North Karnataka: Ilkal saree colors (a red band with a
white temple-tooth border on top, green for everything you tap) and small Kasuti
cross-stitch motifs. Red is otherwise kept for error messages. One round font,
[Baloo Tamma 2](https://github.com/EkType/Baloo2), covers both English and
Kannada. It is served from the site itself, so visitors' phones never contact a
font service. Its license (SIL Open Font License) is in `public/fonts/OFL.txt`.

## How it is secured

The site has no server code of its own. The page talks straight to a Supabase
(Postgres) database, so all the protection lives in the database:

| Who | Can do |
|---|---|
| Visitor (public key) | Call one function, `submit_entry`, which saves an entry and its names together, and read the birth announcement once it exists. Nothing else: no reading, changing or deleting entries. |
| Logged-in admin | Read everything. Change only stars, notes, "this is ours" and promise dates. Write the announcement. |
| Any other logged-in user | Nothing. Admins are listed in a table only the database itself can read. |

More details:
- Row level security is on for every table, and table permissions are granted
  column by column, so an admin cannot edit what a sender wrote.
- Every text field has a length limit in the database. A name is at most 30 letters, since Kannada counts each vowel sign.
- Everything people typed is shown as plain text, never as HTML, so a script
  hidden in a name cannot run on the private page.
- Login uses Supabase Auth with public signup turned off. No password is in the
  page code.
- A hidden honeypot field catches simple spam bots, and the database takes at
  most 500 entries, so a script cannot fill it.
- Every star and unstar is recorded by the database itself; nobody can edit
  that record by hand.
- The phone keeps a copy of what the person typed (until they send it) and of
  what they last sent (to show their card when they come back). It stays on
  that phone and never leaves it.
- The deadline is checked against the server's clock when someone presses Send,
  not just the phone's.
- Only the public key is used in the browser. Names and the admin path come from
  environment variables, so none are in this repo. The due date comes from one
  too, but src/settings.ts has a fallback date and season that are in the repo.

The privacy rules have their own tests that run against a real local database,
including a test that fails if a visitor can read any entry.

## Stack

TypeScript and Vite, no UI framework. Supabase for the database and login.
Vitest and happy-dom for tests. Hosted on Vercel; GitHub Actions runs every test
on each push and pings the database weekly so the free plan does not pause it.

## Run it locally

You need Node 22 or newer and Docker (OrbStack works well on a Mac).

```
npm install
npm run db:start            # starts a local Supabase in Docker and applies the migrations
cp .env.example .env.local  # then fill it in; `npx supabase status` shows the local URL and anon key
npm run dev                 # http://localhost:5173
npm test                    # all tests: database rules and page logic
npx playwright install chromium  # once, for the browser test
npm run e2e                 # a real browser fills in the whole form and checks the private page
```

## Project layout

```
src/config.ts            the deadline (one line)
src/settings.ts          personal details, read from environment variables
src/lib/                 deadline, dates, form-to-entry, prediction card
src/public/page.ts       the public page
src/admin/               private page: grouping, views, keepsake
src/dom.ts               the one helper that builds elements, text-only
supabase/migrations/     tables, rules and functions
tests/db/                database rule tests (need the local Supabase)
tests/unit/              page logic tests
```

## Deploying

See [DEPLOY.md](DEPLOY.md) for step-by-step setup of Supabase, GitHub and Vercel.

## How it was built

[SPEC.md](SPEC.md) has the plan and a log of every design decision, with the
reason and the trade-off for each.
