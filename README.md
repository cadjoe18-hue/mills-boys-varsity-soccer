# Mills Boys Varsity Soccer — Official Team Hub

A neat, organized, mobile-friendly team website built for **Mills Boys Varsity Soccer** with multi-season archiving, hybrid video clip importing, CSV schedule importing, calendar export (`.ics`), a privacy-conscious roster, and a role-based Admin Portal designed for smooth year-to-year handoff.

## Features

- **Home Hub**: Season record (W-L-T), Goals For/Against, Next Match card (with `.ics` calendar download), Latest Result, and Featured Video Clips.
- **Schedule & Results**: Filter by Upcoming/Completed, search opponents/locations, link straight to each match's clips, and export the full season or single matches to Apple/Google/Outlook Calendar (`.ics`).
- **Video Clips & Match Film**: Hybrid import supporting **YouTube, Hudl, Veo, Google Drive links** *and* **direct MP4/MOV uploads (up to 50 MB)**. Filter by Season, Category (`Goals`, `Saves`, `Highlights`, `Full Game`), Match, and Tagged Players.
- **Privacy-Conscious Roster**: Displays First Name + Last Initial, Jersey #, Position, Grad Year, and Captain badge (no photos). Clicking a player filters their tagged clips.
- **Role-Based Admin Portal & Handoff**:
  - **Super Admin** (Head Coach): Full control over users/roles, seasons, roster, branding, and ownership transfer.
  - **Editor** (Captains / Managers): Can import/manage clips and update schedules/scores.
  - Built-in **Handoff Guide** right inside the Admin Portal.
- **Maroon & White Theme**: Matches the Mills "M" logo with a Light & Dark mode toggle (defaulting to bright athletic light mode).

## Running Locally (Instant Demo Mode)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Without Supabase environment variables, the app runs in **Demo Mode** with realistic sample data, local persistence, IndexedDB storage for short uploaded clips, and one-click Super Admin / Editor role switching in `/admin`.

## Deploying Live (Free Hosting + Custom Domain)

1. **Database & Auth (Supabase — Free Tier)**
   - Create a free project at [supabase.com](https://supabase.com).
   - Open the **SQL Editor** and run `supabase/schema.sql`.
   - Copy your Project URL and Anon Key.
2. **Hosting (Vercel — Free Hobby Tier)**
   - Push this repo to GitHub (use a shared team account so future coaches have access).
   - Import the repo at [vercel.com](https://vercel.com) and add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Environment Variables.
3. **Custom Domain (~\$10–15/year)**
   - Register a domain (e.g., `millsboyssoccer.com`) via Cloudflare Registrar or Namecheap and attach it under Vercel → Settings → Domains.
