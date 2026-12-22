# PropPilot AI

**Your intelligent real estate workspace for India's property market.**

PropPilot AI brings property professionals' day-to-day work into one place: lead tracking, property listings, client budgets, and appointment visibility.

## Current product

- Supabase email/password authentication
- Private workspace backed by Supabase Row Level Security
- Lead creation and editable lead pipeline stages (new, contacted, qualified, visit scheduled, negotiation, won, lost)
- Property listing creation and portfolio view
- Site-visit scheduling linked to a lead and property, with editable requested / confirmed / completed / cancelled / no-show states
- Follow-up reminders with WhatsApp, phone, email, or in-person channels and completion tracking
- Lead preference capture (city, locality, property type, bedrooms, and budget range)
- Transparent rule-based lead-to-property fit scoring for available listings (matching beta)
- Dashboard metrics for leads, available listings, appointments, and pipeline budgets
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

Enable Row Level Security and scope user-owned records to `auth.uid()`. Never put a Supabase service-role key or private API key in browser code or commit secrets to GitHub.

## Product roadmap

- Generative AI-assisted lead-to-property recommendations and explanations
- AI-assisted follow-up message drafting and smart prioritisation
- Analytics and team collaboration

The current matching beta uses transparent, deterministic preference scoring. It is not generative AI. AI message generation and model-powered recommendations remain roadmap items until a model provider is configured and verified.

## Hackathon

Built for the AiChargeLabs Kepler Hackathon — First Orbit (2026).

**PropPilot AI — Find opportunities. Build connections. Close smarter.**
