# PropPilot AI

**Your intelligent real estate workspace for India's property market.**

PropPilot AI brings property professionals' day-to-day work into one place: lead tracking, property listings, client budgets, and appointment visibility.

## Current product

- Supabase email/password authentication
- Private workspace backed by Supabase Row Level Security
- Lead creation, search, CSV export, and editable pipeline stages (new, contacted, qualified, visit scheduled, negotiation, won, lost)
- Property listing creation, editing, availability controls (available / reserved / sold / inactive), portfolio search/filtering, and CSV export
- Site-visit scheduling linked to a lead and property, with editable requested / confirmed / completed / cancelled / no-show states and appointment status filtering
- Follow-up reminders with WhatsApp, phone, email, or in-person channels and completion tracking
- Optional AI follow-up message drafting through Groq (requires a server-side `GROQ_API_KEY`); only property preferences are sent, not lead contact details
- Lead preference capture (city, locality, property type, bedrooms, and budget range)
- Transparent rule-based lead-to-property fit scoring for available listings
- AI-powered property recommendations with model-generated explanations (Groq; server-side key required)
- Automatic lead activity timeline for lead creation/status changes, appointments, and follow-up events
- Dashboard metrics for leads, available listings, appointments, and pipeline budgets
- Lead pipeline insights showing stage counts, won-lead share, active pipeline size, and won-lead budget totals (budget estimates, not booked revenue)
- Mobile-friendly workspace search across leads and properties
- Responsive workspace UI

## Technology

- Next.js 15 / React 19 / TypeScript
- Tailwind CSS 4
- Supabase Auth and Postgres
- Vercel deployment

## Local setup

Requirements: Node.js 20.9+ and npm.

```bash
git clone https://github.com/abhinavprasadsingh/PropPilot-AI.git
cd PropPilot-AI
npm install
```

Create `.env.local` in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Then run:

```bash
npm run dev
```

Open http://localhost:3000.

## Database

The app expects these Supabase tables in the `public` schema:

- `profiles`
- `leads`
- `properties`
- `appointments`
- `follow_ups`
- `lead_activity`

Enable Row Level Security and scope user-owned records to `auth.uid()`. Never put a Supabase service-role key or private API key in browser code or commit secrets to GitHub.

## Product roadmap

- Advanced conversion analytics and reporting
- Team workspaces, roles, and collaboration
- Calendar integrations and configurable reminders

Rule-based fit scores and generative AI recommendations are presented separately. AI matching and AI follow-up drafting use Groq when `GROQ_API_KEY` is configured; otherwise the core workspace continues to work. The API key must remain server-side and must never use a `NEXT_PUBLIC_` prefix.

## Demo and reviewer guide

See [`docs/HACKATHON_DEMO.md`](docs/HACKATHON_DEMO.md) for a repeatable product walkthrough, configuration notes, and a final reviewer checklist.

## Hackathon

Built for the AiChargeLabs Kepler Hackathon — First Orbit (2026).

**PropPilot AI — Find opportunities. Build connections. Close smarter.**
