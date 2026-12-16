# Hesraata

## Goal
A phone-first page where about 20 friends and family suggest baby names and make fun guesses, plus a private page where the two parents read them.
Built to production standard in a public repo with no personal details: family names, dates and the admin path come from settings; admin emails are added by hand in Supabase.

## Pieces
- Public page: intro, countdown, form (names, meaning, "do not use", fun guesses), thank-you with their name and a "prediction card" of their own guesses to screenshot, plus "we will tell you who guessed closest when the baby arrives", closed message after the deadline. Thank-you opens with ಭಾಳ ಥ್ಯಾಂಕ್ಸ್ ರೀ, one rotating line and a fixed keepsake line.
- Private page: at a path set in settings (not in the repo), behind a Supabase login, which is the real lock. Submissions newest first, grouped by sender. Star per name, notes per submission, both saved in the database. Views: starred only, names suggested by 2+ people, all "do not use", all advice, guess tallies and sorted date and weight guesses, a print page for the keepsake (no stars or notes, so it can be shared).

## Look
- Ilkal saree colors: a red band on top with a white temple-tooth border, green for everything you tap, red otherwise only for errors. Kasuti cross-stitch motifs and dashed stitch lines. One round font (Baloo Tamma 2) for English and Kannada, served from our own site. Short petal shower on submit, off when the phone asks for less motion.

## Data
- Visitors save through one database function that writes the entry and its names together, all or nothing; they cannot write to the tables directly.
- Two tables: submissions (one row per sender: meaning, do-not-use, guesses, advice, notes) and names (one row per name: boy or girl, name as typed, star). Repeats view groups names that sound alike ("Aarav", "Arav") and shows each person's exact spelling. Names are always saved exactly as typed. Ticking "no idea" for both boy and girl is allowed, so someone can just play the guessing game. Same sender means the same name, ignoring capitals and extra spaces.

## Security
- Admin login uses Supabase Auth (email and password). Two accounts made by hand, public signup turned off. No password in page code.
- Row level security (database rules on who sees which rows): visitors can add a submission and nothing else. Reading needs a logged-in user whose email is in an admins table, filled by hand in Supabase, so a stray signup still sees nothing.
- Only the public "anon" key goes in the page. It is safe by design; the rules above protect the data. The secret "service role" key is never used in the app. Keys live in environment variables (.env locally, Vercel settings live). .env is never committed.
- Honeypot: a hidden field; if filled, show the thank-you but save nothing. Visitors cannot update or delete anything; admins can change only stars and notes. Every text field has a length limit; a suggested name is at most 20 letters.
- Submitted text is always shown as plain text, never as page code, so a "name" with a hidden script can't run on the private page.
- Free Supabase pauses after about a week idle and keeps no backups: a weekly GitHub job pings it, and the private page has a download-everything button.

## Dates
- Deadline: end of Jan 15, US Pacific time (Jan 16, 1:30 pm in India). One constant in one config file; change it and push. Only the page checks it, on load and again on submit, using the server's clock, not the phone's. Countdown: "N days left to send yours in." in whole days, no ticking clock, in one green box with the last date.

## Stack
- TypeScript, Vite (build tool) and Supabase's library. Vitest for tests, against a local Supabase run in OrbStack. Hosted on Vercel, deployed from GitHub. GitHub Actions runs all tests on each push.

## Slices
1. Database: tables and rules, as one SQL file. Check that a visitor can insert but cannot read. Tests run on GitHub on each push, plus the weekly keep-alive job. 2. Public form with countdown, closed state, thank-you and prediction card.
3. Private page: login, list, stars, notes, starred filter, download everything. Later made compact: names as tap-to-star chips, notes behind "+ note", cards in columns on a laptop, one box per person who sent more than once, log in with a short name (changes existing code).
4. Private views: repeats, "do not use", advice, guesses. Later: 3 tabs (People, one card per person with names and guesses and a shortlist; Guesses with a verdict and "who guessed closest"; Notes) (changes existing code).
5. Print keepsake page. 6. Thank-you note: ಭಾಳ ಥ್ಯಾಂಕ್ಸ್ ರೀ, the Shakespeare line, one rotating line, fixed keepsake line. 7. README and DEPLOY.md (Supabase and Vercel step by step). 8. Design polish: Ilkal and Kasuti, picked from four previews on the phone. 9. More guesses: first word (Amma or Appa), hair, day or night birth, who will spoil the baby more (changes existing code).
10. The baby hosts the page, all of slices 10 to 13 as one commit on the live site, cut back if too much. Three new optional one-tap answers saved through submit_entry: what the baby calls them (Ajja, Ajji, Muttajja, Muttajji, Kaka, Kaku, Maushi, Mama, Mami, Atya, Anna, Akka, Uncle, Aunty), whose side (mom, dad, Both) and a promise. A new send from the same person is its own card inside their box with its own answers; side counts and the side comparison use their latest send. Kannada names need a higher length limit, added in the same database change. The relation chips must fit three rows on a 360 px phone with 44 px taps, or the list is trimmed with us. The baby says "Hi, Ajji!"; the word replaces the first name in the thank-you heading and on the card. Private page: relation on each card, a count per side, and in "The baby is here!" which side guessed better, skipped if a side has fewer than two people (changes existing code).
11. The baby replies to each guess in a line under that question (English only); four faces, asleep to laughing, wake up as guesses go up; "When we meet, I will..." promise (lullaby, story, piggyback ride, mischief) on the card, on the Notes tab and in the keepsake (changes existing code).
12. Thank-you from the baby with a footprint, the Shakespeare line kept as ours, no first-photo promise; card title from guesses ("Team Girl · Night Owl"). A Kannada or English switch at the top: Kannada by default, covers every line that has both, shows English where Kannada is missing, carries from the form to the thank-you screen in the same visit, not remembered after a reload (changes existing code).
13. Before sharing: names typed in Kannada are accepted, matched as repeats and drawn on the saved card; a test that fills in the whole form; fix the README's due date claim; a reminder to commit in early February so keep-alive keeps running.

## Risks
- Undoing the commit leaves the new columns: the old page still saves only because the new answers default to empty.

## Questions for check-in
1. I assume sound-alike names should be grouped together in the repeats view, because spellings like "Aarav" and "Arav" are the same idea. Is that right? Confirmed.
2. I assume a submission with "no idea" for both names is fine, because the guessing game should be open to everyone. Is that right? Confirmed.

## What I'd do next
- A real-person test before sharing: hand a phone to the least technical relative and watch where they stop.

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
- Look and feel | Cream, marigold and leaf green, game card for guesses, petal shower on submit | Warm and local without baby clipart; the fun stays in small touches so the form still feels short | Gave up a plain neutral look. AI default, confirmed at check-in. (Replaced by Design look and Design colors.)
- Repo visibility | Public repo with no personal details | Shows the work on my GitHub without sharing family details | A few more setup steps: names, dates and the admin path go in settings, admin emails in a Supabase table.
- Repo timing | Private until the news is out, then public | The repo must not tell anyone about the baby before we do | Can't show it to anyone until then. (Made public before sharing the link: nobody visits the profile.)
- Language | TypeScript | Reads as more professional and catches type mistakes before the code runs | One more dev package and a bit more code.
- Tests on GitHub | GitHub Actions runs all tests on each push | Production standard: a broken change is caught before it goes live, and it is free for public repos | One config file to maintain.
- Thank-you screen | Prediction card of their own guesses, no "Nth person" count | A count looks sad if few people send; the card is fun and shows nothing about anyone else | Gave up the count and its database function.
- Saving entries | One database function saves the entry and its names together | A dropped connection never leaves a half-saved entry, and visitors get no direct access to the tables | A bit more SQL.
- Design polish | Preview 2 directions on the phone before changing code | The first look was plain; picking from real options on the phone is cheaper than reworking code twice | One extra round before the polish.
- Design look | B refined: playful stickers with the ನಾಮಕರಣ tag and sun on top, one round font (Baloo Tamma 2) for English and Kannada, hard shadows only on Send and the prediction card, mango green, marigold and coral | More fun than A, and calmer than plain B, so the content stays easy to read | The elegant invitation look (A) and the mango-leaf garland header.
- Design colors | Keep the playful layout and font, swap to Ilkal saree colors and Kasuti cross-stitch motifs | The cream, coral and sticker look reads as an AI template to people in tech; this one is ours and family will recognize it | The built and tested sticker colors, and one more preview round.
- Extra guesses | Add first word (Amma or Appa), hair (lots or hardly any), day or night birth, and who will spoil the baby more; skip "who will cry more" | Each is one tap, fun for the family, and none of them teases one parent at the other's expense | A longer game, so a few people may stop before the end.
- Game layout | Keep all 10 guesses, show the game open with the one-tap ones two to a row and date, weight and advice last; show meaning and names to avoid open too, marked optional | We want people to play, and a folded section or a long column hides how quick it is; some relatives would never tap to open a folded part | A shorter form on first sight.
- Game feel | ಹೆಸರಾಟ centered between two Kasuti motifs, a guess counter that sticks while playing and cheers at 10, a small pop on each tap | It should feel like a game so people play to the end, which is the point of the guessing section | A calmer, plainer form.
- Save the card | A "Save my card" button that draws the prediction card as a picture with our own code; phones open the share sheet, laptops download it | Not everyone knows how to screenshot, and sharing straight to the family WhatsApp group is part of the fun | A simpler thank-you screen and about 150 lines less code.
- Font source | Store the font files in the repo and serve them with the site | Relatives' phones should not contact Google just to open a private family page | A slightly bigger repo and a font to update by hand.
- Keepsake contents | Leave out stars and notes | The keepsake may be shown to family, so our private reactions stay out | Our reactions are only kept in the full download.
- Quote theme | Well-known, witty Kannada proverbs to enjoy and learn from, not only about babies | Family should have fun reading them; baby-only lines felt narrow and preachy | Gave up the tight children-and-family theme from the brief.
- Bottom card | Rotate uncommon Kannada words and a tap-to-reveal proverb game; no naming facts | Readers are adult, mostly native speakers, so it must teach them something new or be a small game; naming rules would confuse people we are asking a favor of | Gave up a plain quote line and the naming facts.
- Nakshatra in the intro | Leave it out; mention only the expected dates | Those who follow it can work it out themselves, and it won't look odd to those who don't believe in it | People who would hold back a name over its first letter get no reassurance.
- Due date wording | "late February or early March" instead of one date | A window is closer to the truth and matches the birth-date guess range | Slightly less precise.
- Thank-you note | ಧನ್ಯವಾದ, one random line (village, Shakespeare, many hands), then a fixed line: one day we will tell this baby who helped | Warm and about the sender, not a lesson; shared screenshots differ a little, which is fun | Gave up the bottom card of quotes, words and proverbs, which risked sounding preachy. (Heading later changed to ಭಾಳ ಥ್ಯಾಂಕ್ಸ್ ರೀ.)
- Thank-you languages | English and Kannada shown together, Kannada under each line | Everyone reads the note in the language they are most at home in, and screenshots carry both | A taller note above the prediction card. (Replaced by Language switch.)
- Kannada style | North Karnataka Kannada in the thank-you note | It should sound like us, not like a website | Readers from other regions may find it a little less smooth.
- Time budget | No fixed time box | This is a personal project, so the 90-minute and 45-minute limits don't apply | Gave up the time box that forces a cut line.
- Test focus | Skip money test cases; put first what matters most here | Nothing here involves money; the biggest risks are privacy (nobody reads others' entries) and the deadline across time zones | Gave up the standard money-first test list.
- Baby bubble | A small baby face with a speech bubble under "Your name"; no voice | Fun and quick to read; the phone robot voice sounded bad and the big bubble looked awkward | Gave up a voice: a real one needs a recording, which we did not want.
- Private page layout | Keep one card per sender, but compact: tap-to-star name chips, guesses on one line, notes behind "+ note", cards 2 or 3 across and tabs on top on a laptop | Smallest change that fixes the wasted space and long scroll, and keeps who-sent-what in view | Gave up a single list of every name, which is quicker to scan by name.
- Repeat senders | One box per person, each send inside it with its own time, chips and note | Keeps every send and note visible while grouping them so they are not lost across columns | Gave up merging their names and showing only the latest guesses, which would be shorter.
- Login | A short name like "dad" plus password; the page adds @names.local behind the scenes | Quicker to type on a phone, and just as safe since the password is the lock | Gave up resetting a forgotten password by email; it is reset in the Supabase dashboard instead.
- Private page tabs | Three tabs: Names (repeats shown as badges plus a filter), Guesses, Notes (do not use, advice, keepsake) | Fewer places to look, and a repeat is seen right next to the name | Gave up a separate Repeats screen that lists who suggested each repeated name.
- Who guessed closest | A "The baby is here!" form on the Guesses tab ranks everyone and makes a top-3 card; the real answers stay on the device | Keeps the thank-you screen's promise without tedious hand counting, and needs no database change | Gave up working it out by hand; real answers entered on one phone are not seen on the other.
- Simpler private page | People tab with one card per person (names and guesses together) and a starred shortlist on top; no filter buttons; date and weight as one plain line each; keepsake only in print | A person's names and guesses belong together, and fewer controls is easier to use | Gave up the starred and repeat filters, the date and weight dots, and the on-screen keepsake (replaces the filter part of "Private page tabs")
- Shakespeare line | Always shown, plus one of the other two at random | We like that quote and want everyone to see it | Gave up a shorter note (three lines instead of two)
- Clearer guessing game | Subtitle says the guesses are about the baby, "baby" added to three short labels, advice moved out of the game to above Send | Family said the questions were unclear; short labels keep the game quick | Gave up full-sentence questions
- Baby host round | Build slices 10 to 13 together as one commit on the live site, try it, cut back what feels like too much | The link is not shared yet, so seeing it live is the quickest way to judge, and one commit is easy to undo | Gave up a preview link and building only the core first.
- New questions | Three, optional, one tap each: what the baby calls them, whose side, a promise to the baby | Being called Ajji makes it personal, and the other two are fun | A longer form after feedback that it already felt long.
- Whose side | Mom, Dad or Both; which side guessed better shown only on the private page, skipped if a side has fewer than two people | A friendly family rivalry, and nobody is singled out | Some risk of friction; "Both" may become "Friend".
- Baby faces | Four faces that wake up as guesses go up: asleep at 0, one eye open from the first guess, smiling at 5, laughing at all 9; the counter's color and words change with each face | Looks fun, and the first tap gives a visible change right away | Drawing four faces and a busier game card.
- Greeting | "Hi, Ajji!" (ಹಾಯ್ ಅಜ್ಜಿ!), not Namaskara; built in, may be dropped after seeing it | Namaskara is too formal | Nothing much; it is a one-line change.
- Promise | "When we meet, I will..." with lullaby, story, piggyback ride, mischief; no first-photo promise | A gift, not a debt, so friends can pick one too; a photo to everyone is a promise we do not want to owe | Gave up holige and the first-photo line.
- Language switch | Kannada by default, an English button at the top, for lines that have both languages only; form labels stay English, and the ಹೆಸರಾಟ name in the top band and on the saved card stays as a logo; not remembered | Kannada and English stacked everywhere was getting out of hand | Screenshots carry one language, not both (replaces Thank-you languages).
- Keep-alive | A reminder to make any commit in early February | The repo is public now, and GitHub stops scheduled jobs after 60 days with no commits | It is not automatic.
- Name length | Raise the limit to 30 for every name and update the existing length test to 31 letters (changes existing code) | Names typed in Kannada need room, because each vowel sign counts as a character, and one simple rule for all names is easier to trust | Gave up the tighter 20-letter limit for English names. AI-written reason, correct it if wrong.
- Counting guesses | The Guesses tab and the keepsake totals count each person once, by their latest guesses; cards and the keepsake list still show every send (changes existing code) | Someone who sent twice should not get two votes, and it matches who guessed closest and the side stats | Gave up counting every send. AI-written reason, correct it if wrong.
- Baby's lines in English | The baby's replies, promise replies and thank-you line stay English, even in Kannada mode | Short playful lines read fine in English for this family, and 23 lines of dialect are a lot to get right | Gave up a fully Kannada page in Kannada mode. AI-written reason, correct it if wrong.
