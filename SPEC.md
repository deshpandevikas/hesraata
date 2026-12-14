# Naamakarana

## Goal
A phone-first page where about 20 friends and family suggest baby names and make fun guesses, plus a private page where the two parents read them.
Built to production standard in a public repo with no personal details: family names, dates and the admin path come from settings; admin emails are added by hand in Supabase.

## Pieces
- Public page: intro, countdown, form (names, meaning, "do not use", fun guesses), thank-you with their name and a "prediction card" of their own guesses to screenshot, plus "we will tell you who guessed closest when the baby arrives", closed message after the deadline, rotating Kannada quote.
- Private page: at a path set in settings (not in the repo), behind a Supabase login, which is the real lock. Submissions newest first, grouped by sender. Star per name, notes per submission, both saved in the database.
- Private views: starred only, names suggested by 2+ people, all "do not use", all advice, guess tallies and sorted date and weight guesses, a print page for the keepsake.

## Look
- Cream paper, marigold and deep leaf green, a soft rounded serif for headings. Kannada uses the phone's own Kannada font.
- Guessing section is a separate "game card". A short marigold petal shower on submit, off when the phone asks for less motion.

## Data
- Visitors save through one database function that writes the entry and its names together, all or nothing; they cannot write to the tables directly.
- Two tables: submissions (one row per sender: meaning, do-not-use, guesses, advice, notes) and names (one row per name: boy or girl, name as typed, star).
- Repeats view groups names that sound alike ("Aarav", "Arav") and shows each person's exact spelling. Names are always saved exactly as typed. Ticking "no idea" for both boy and girl is allowed, so someone can just play the guessing game. Same sender means the same name, ignoring capitals and extra spaces.

## Security
- Admin login uses Supabase Auth (email and password). Two accounts made by hand, public signup turned off. No password in page code.
- Row level security (database rules on who sees which rows): visitors can add a submission and nothing else. Reading needs a logged-in user whose email is in an admins table, filled by hand in Supabase, so a stray signup still sees nothing.
- Only the public "anon" key goes in the page. It is safe by design; the rules above protect the data. The secret "service role" key is never used in the app.
- Honeypot: a hidden field; if filled, show the thank-you but save nothing. Visitors cannot update or delete anything; admins can change only stars and notes. Every text field has a length limit; a suggested name is at most 20 letters.
- Submitted text is always shown as plain text, never as page code, so a "name" with a hidden script can't run on the private page.
- Free Supabase pauses after about a week idle and keeps no backups: a weekly GitHub job pings it, and the private page has a download-everything button.
- Keys live in environment variables (.env locally, Vercel settings live). .env is never committed.

## Dates
- Deadline: end of Jan 15, US Pacific time (Jan 16, 1:30 pm in India). One constant in one config file; change it and push. Only the page checks it, on load and again on submit, using the server's clock, not the phone's.
- Countdown: one quiet line, "N days left to send yours in.", whole days, no ticking clock.

## Stack
- TypeScript, Vite (build tool) and Supabase's library. Vitest for tests, against a local Supabase run in OrbStack. Hosted on Vercel, deployed from GitHub. GitHub Actions runs all tests on each push.

## Slices
1. Database: tables and rules, as one SQL file. Check that a visitor can insert but cannot read. Tests run on GitHub on each push, plus the weekly keep-alive job.
2. Public form with countdown, closed state, thank-you and prediction card.
3. Private page: login, list, stars, notes, starred filter, download everything.
4. Private views: repeats, "do not use", advice, guesses.
5. Print keepsake page.
6. Kannada quotes, after you check the researched list.
7. README (screenshots, how it is secured) and DEPLOY.md: step by step for Supabase and Vercel, where each key goes.

## Questions for check-in
1. I assume sound-alike names should be grouped together in the repeats view, because spellings like "Aarav" and "Arav" are the same idea. Is that right? Confirmed.
2. I assume a submission with "no idea" for both names is fine, because the guessing game should be open to everyone. Is that right? Confirmed.

## Decisions
- Admin login method | Supabase Auth, two hand-made accounts, signup off, reads limited to two emails | No password in page code and no server code to write; the database itself refuses reads | Gave up a single shared password. AI default, confirmed at check-in.
- Test database | Local Supabase copy on the laptop, run through OrbStack | Tests can add and delete rows freely without touching the database family uses, and run offline | Gave up a setup with no extra tools; OrbStack must be running to test.
- Supabase tool install | Dev package in package.json | One npm install sets up everything, the version is locked, and it stays inside the project | Gave up a Mac-wide install with Homebrew. AI default, confirmed at check-in.
- Deadline moment | End of Jan 15, US Pacific time | Everyone in both countries gets all of Jan 15 | India gets until about 1:30 pm on Jan 16.
- Deadline check | Page only, deadline in one constant I can change | Fine for 20 friends and family, and one place to change it | Someone calling the database directly could still send a late entry.
- Build setup | Vite and Supabase's library | Keys stay in environment variables, never in committed code; security must be solid throughout | Gave up having no build step. AI default, confirmed at check-in.
- Automated tests | Vitest, plus tests that prove a visitor cannot read entries | Catches broken changes, most of all a privacy leak | One more dev package and a bit more time.
- Hosting | Vercel, free plan | Free for personal projects, the brief named it, and it sets up a Vite site on its own | Gave up Netlify and Cloudflare Pages, which are similar. AI default, confirmed at check-in.
- Deploy route | GitHub repo connected to Vercel | Every push deploys, so changing the deadline is one edit and a push | Needs a GitHub account and repo.
- Countdown style | One quiet line, whole days only | Simplest, matches the brief, and a daily number without a ticking clock reads as a reminder, not pressure | Gave up hiding it until the last week. AI default, confirmed at check-in.
- Name storage | Two tables, one row per name | Do it the right way even for a small project; it also makes counting repeats and starring names simple | Gave up the simpler one-table setup.
- Repeated names | Group names that sound alike | Merging two different names is unlikely, and the exact spellings stay visible anyway | Some risk of grouping two names that aren't the same; more logic to write and test.
- Both names "no idea" | Allowed | Nobody can be forced to suggest a name, and they can still join the guessing game | Some submissions will have no names.
- Look and feel | Cream, marigold and leaf green, game card for guesses, petal shower on submit | Warm and local without baby clipart; the fun stays in small touches so the form still feels short | Gave up a plain neutral look. AI default, confirmed at check-in.
- Repo visibility | Public repo with no personal details | Shows the work on my GitHub without sharing family details | A few more setup steps: names, dates and the admin path go in settings, admin emails in a Supabase table.
- Repo timing | Private until the news is out, then public | The repo must not tell anyone about the baby before we do | Can't show it to anyone until then.
- Language | TypeScript | Reads as more professional and catches type mistakes before the code runs | One more dev package and a bit more code.
- Tests on GitHub | GitHub Actions runs all tests on each push | Production standard: a broken change is caught before it goes live, and it is free for public repos | One config file to maintain.
- Thank-you screen | Prediction card of their own guesses, no "Nth person" count | A count looks sad if few people send; the card is fun and shows nothing about anyone else | Gave up the count and its database function.
- Saving entries | One database function saves the entry and its names together | A dropped connection never leaves a half-saved entry, and visitors get no direct access to the tables | A bit more SQL.
- Time budget | No fixed time box | This is a personal project, so the 90-minute and 45-minute limits don't apply | Gave up the time box that forces a cut line.
- Test focus | Skip money test cases; put first what matters most here | Nothing here involves money; the biggest risks are privacy (nobody reads others' entries) and the deadline across time zones | Gave up the standard money-first test list.
