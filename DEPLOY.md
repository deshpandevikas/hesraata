# Deploying Hesraata

About 30 minutes, start to finish. You need accounts on GitHub, Supabase and
Vercel (all free). Do the steps in order: each one gives you something the next
one needs.

Keep a private note open as you go. You will copy five things into it:
the Supabase project URL, the Supabase public key, the Supabase project ref,
your two login names, and the admin page path you choose.

---

## 1. Supabase: the database

1. Go to https://supabase.com and sign in.
2. Click **New project**.
   - Name: `hesraata`
   - Database password: click **Generate a password** and save it in your password manager. You will rarely need it.
   - Region: **South Asia (Mumbai)**, closest to most of the family.
   - Click **Create new project** and wait a minute or two.
3. Copy the **project ref**: it is the random word in the page address,
   `https://supabase.com/dashboard/project/<this part>`. Put it in your note.
4. Load the tables and rules from your laptop, in the project folder:
   ```
   npx supabase login
   npx supabase link --project-ref <your project ref>
   npx supabase db push --remote
   ```
   `login` opens a browser to approve. `link` may ask for the database password.
   `db push --remote` runs every file in `supabase/migrations`, in order. It should say it
   applied three migrations.
5. Turn off public signup, so nobody else can make an account:
   **Authentication > Sign In / Providers**. Turn **Allow new users to sign up** off. Click **Save**.
6. Make your two logins: **Authentication > Users > Add user > Create new user**.
   You log in with a short name, so the email is that name plus `@names.local`
   (a made-up address that only exists as a login), like `dad@names.local`.
   Enter it and a strong password, tick **Auto Confirm User**, click **Create user**.
   Do it again for the other parent. A forgotten password is reset here too, not by email.
7. Allow those two logins to read entries: **SQL Editor > New query**, paste this
   with your two login names in lowercase, and click **Run**:
   ```sql
   insert into public.admins (email) values ('mom@names.local'), ('dad@names.local');
   ```
8. Copy the keys: **Project Settings > API Keys** (or **Data API**).
   - **Project URL**, like `https://abcd1234.supabase.co`.
   - The **publishable** key (older projects call it **anon public**).

   Put both in your note.

   **Never copy the secret / service_role key anywhere.** The app never needs it.
   The publishable key is safe in the page because the database rules decide
   what it can do.

## 2. GitHub: the code

1. Go to https://github.com/new.
   - Name: `hesraata`
   - **Private** (switch to public after the news is out: Settings > General > Danger Zone > Change visibility).
   - Do not add a README or .gitignore; the project has them.
   - Click **Create repository**.
2. In the project folder on your laptop:
   ```
   git remote add origin https://github.com/<your-username>/hesraata.git
   git push -u origin main
   ```
3. Open the repo's **Actions** tab. The **Tests** job should go green in a few minutes.
4. Set up the weekly keep-alive (stops the free database from being paused):
   **Settings > Secrets and variables > Actions > New repository secret**, twice:
   - `SUPABASE_URL` = the Project URL from your note
   - `SUPABASE_ANON_KEY` = the publishable key from your note

   To check it: **Actions > Keep Supabase awake > Run workflow**. It should go green.

## 3. Vercel: the website

1. Go to https://vercel.com and **Continue with GitHub**.
2. **Add New... > Project**, find `hesraata`, click **Import**.
   Vercel will need permission to see the repo; allow it for that one repo.
3. Framework preset should say **Vite**. Leave build settings as they are.
4. Open **Environment Variables** and add each of these (name on the left, value on the right):

   | Name | Value |
   |---|---|
   | `VITE_SUPABASE_URL` | Project URL from your note |
   | `VITE_SUPABASE_ANON_KEY` | publishable key from your note |
   | `VITE_FAMILY_NAME` | your surname, as it should appear in "Baby ___, coming soon" |
   | `VITE_MOM_NAME` | mom's name as it should appear on the buttons |
   | `VITE_DAD_NAME` | dad's name as it should appear on the buttons |
   | `VITE_DUE_WINDOW` | when the baby is expected, in words: `late February or early March` |
   | `VITE_DUE_DATE` | due date as `2027-03-01` (only limits the birth-date guesses) |
   | `VITE_ADMIN_PATH` | your private page address, starting with `/`, like `/mango-tree-quiet-river`. Make up a few random words. Put it in your note. |
   | `VITE_SITE_URL` | the site's own address with `https://` and no `/` at the end, like `https://baby-name-ideas.vercel.app`. Only used for the WhatsApp link preview. |

5. Click **Deploy**. Wait for the confetti screen.
   (`vercel.json` in the repo tells Vercel to send every address, including your
   admin path, to the app. Without it the admin path would show 404.)
6. Pick a nicer address: **Settings > Domains**, edit the `.vercel.app` one to
   something like `baby-name-ideas.vercel.app`.

If you ever change an environment variable, go to **Deployments**, open the
latest one, and click **Redeploy**: the page only picks up new values on a build.

## 4. Check it before you share it

1. Open the site on your phone. Send a test entry with your own name.
2. Open `<your site>/<your admin path>` and log in. You should see the test entry.
   Star a name, write a note, refresh: both should still be there.
3. Log out and open the admin path in a private window: you should only see the login.
4. Delete the test entry: Supabase **Table Editor > submissions**, tick the row, **Delete**.
   Its names are deleted with it.
5. Send the main link to yourself on WhatsApp first: you should see the picture,
   the title and one line. WhatsApp remembers old previews, so if it shows an
   old one, add `?v=2` to the end of the link.
6. Share the main link (not the admin path) on WhatsApp.

## Changing things later

| To change | Do this |
|---|---|
| The deadline | Edit the one line in `src/config.ts`, commit, push. Vercel redeploys on its own. |
| Names, due date, admin path | Vercel **Settings > Environment Variables**, then **Redeploy**. |
| Who can read entries | Supabase SQL Editor: `insert into public.admins ...` or `delete from public.admins where email = '...';` |
| Back up everything | Log in to the private page, **Download all**. Do this every week or two. |

## When it is all over

The free database and the hosting will not be around for 18 years. Once the
name is announced and the keepsake is done:

1. Log in to the private page, open **Notes**, tick **Private edition** and click
   **Save the keepsake as one file**. Untick it and save the family one too.
   Each is a single page that opens without internet.
2. Click **Download backup** for the raw data (every entry, the star history,
   the announcement).
3. Print one copy of the keepsake.
4. Put the files and the printout in the baby's folder.
5. Then the Supabase project can be paused or deleted: Supabase **Project
   Settings > General**.

