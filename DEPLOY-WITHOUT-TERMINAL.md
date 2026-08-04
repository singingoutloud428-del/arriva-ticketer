# Publish without using Terminal

## Part 1 — Create the private database

1. Create a Supabase account and a new project.
2. Open **SQL Editor**, paste all of `supabase/schema.sql`, and select **Run**.
3. Open **Authentication → Users** and create your first admin email/password user.
4. Copy that user’s UUID.
5. Open **Table Editor → profiles** and add a row using the same UUID, your name, an employee number, role `admin`, and `active=true`.
6. Open **Project Settings → API** and copy the Project URL and publishable/anon key.

## Part 2 — Put the files on GitHub

1. Create a private GitHub repository.
2. Upload every file and folder from this project using **Add file → Upload files**.
3. Do not upload a real `.env` file or any service-role key.

## Part 3 — Deploy on Netlify

1. In Netlify, choose **Add new project → Import an existing project**.
2. Select the GitHub repository.
3. Netlify should detect `npm run build` and the `dist` folder from `netlify.toml`.
4. Add these environment variables in **Site configuration → Environment variables**:
   - `VITE_OPERATOR_NAME`
   - `VITE_OPERATOR_SHORT_NAME`
   - `VITE_OPERATOR_CODE`
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_ENABLE_VALID_TICKETS=false`
5. Deploy the site.
6. Use Netlify’s HTTPS website address on the iPad and iPhones.

## Add to an iPad Home Screen

Open the HTTPS website in Safari, tap **Share**, then **Add to Home Screen**.


## Leaving Training mode
After signing in as an administrator, open **Settings**, select **Operational**, tick the authorisation confirmation, type `ENABLE OPERATIONAL MODE`, and save. This changes ticket wording. For shared multi-device use, Supabase must also be connected.
