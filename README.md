# The Dere Index

A mobile-first static community dere list for GitHub Pages.

## Included
- Purple/dark responsive public page
- 30 categories
- Search and sorting
- Add-member dialog
- Profile picture by image URL or upload
- Supabase shared database + public image bucket integration

## 1. Create Supabase project
Create a project at https://supabase.com, then open **SQL Editor** and run `sql/setup.sql`.

This starter uses open community submissions: anyone can read and add entries. Public visitors cannot edit or delete existing entries. Add authentication/moderation before enabling those actions.

## 2. Configure the frontend
Edit `js/config.js`:
- `supabaseUrl`: Project URL from Supabase Project Settings → API
- `supabaseAnonKey`: publishable/anon key from the same page
- `storageBucket`: leave as `member-avatars`

Only use the public anon/publishable key in browser code. NEVER put a `service_role` or secret key in GitHub.

## 3. Publish with GitHub Pages
1. Create a GitHub repository.
2. Upload the contents of this folder (not the outer folder itself).
3. In repository Settings → Pages, choose **Deploy from a branch**.
4. Select `main` and `/ (root)`, then Save.
5. Open the Pages URL after deployment.

## Notes
- Without Supabase configuration, the page renders as a local visual preview and will not save entries.
- Public uploads are limited to 3 MB and common image formats.
- For a public community site, consider moderation, rate limiting, duplicate detection, and reporting before sharing widely.
- Category descriptions are original short summaries for this project. Verify wording against the DereTest reference before publishing if exact fidelity matters.


Category portraits are stored in `images/dere/` (one square JPG per dere category). You can replace any portrait by keeping the same filename.
