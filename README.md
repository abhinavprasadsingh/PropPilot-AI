# PropPilot AI

**A calmer way to manage property enquiries, clients and the next step.**

Buying or selling a home is personal. But for the people helping make it happen, the work can get scattered across chats, spreadsheets, notes and calendars. A promising enquiry gets buried. A viewing is arranged, but nobody follows up. A suitable property is available, but the right client is hard to find.

PropPilot AI brings those everyday details into one workspace, so real-estate professionals can spend less time chasing information and more time looking after people.

**Live app:** https://proppilot-ai-web.vercel.app  
**Hackathon demo guide:** [docs/HACKATHON_DEMO.md](docs/HACKATHON_DEMO.md)

## What you can do with PropPilot

- **Keep every client conversation moving.** Add enquiries, capture what a client is looking for, and follow their progress from first contact to a closed deal.
- **Keep property information close at hand.** Maintain listings, update availability, and search your portfolio without digging through separate files.
- **Find a more relevant shortlist.** Compare a client's location, property type, bedroom and budget preferences with available listings. The fit score is transparent and rule-based; optional AI recommendations add a plain-language explanation.
- **Make viewings easier to coordinate.** Schedule a visit against the right client and property, then keep its status up to date.
- **Remember the human follow-through.** Set WhatsApp, phone, email or in-person reminders, and mark them complete when the conversation has happened.
- **See the story, not just the status.** Use the activity timeline and workspace overview to understand what has happened and what still needs attention.
- **Take your data with you.** Export lead and property lists as CSV.

## Built around privacy

Each person signs in to a private workspace. Supabase authentication and row-level security protect user-owned records. AI features are optional: when configured, the server sends property preferences for matching and follow-up drafting, not a lead's name, email address or phone number. The core workspace remains usable without the AI provider key.

Use fictional client details in demos. Never add real customer data to a public presentation or share credentials, API keys or access tokens.

## Technology

- Next.js 15, React 19 and TypeScript
- Tailwind CSS 4
- Supabase Auth and Postgres
- Optional Groq-powered AI recommendations and follow-up drafting
- Vercel hosting and Web Analytics

## Run locally

You need Node.js 20.9+ and npm.

```bash
git clone https://github.com/abhinavprasadsingh/PropPilot-AI.git
cd PropPilot-AI
npm install
```

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Optional AI features also need a server-side `GROQ_API_KEY`. Keep it private and do not give it a `NEXT_PUBLIC_` prefix.

Start the app:

```bash
npm run dev
```

Then open http://localhost:3000.

## Database

The app uses these tables in the Supabase `public` schema:

- `profiles`
- `leads`
- `properties`
- `appointments`
- `follow_ups`
- `lead_activity`

Enable row-level security and scope user-owned records to `auth.uid()`. Never put a service-role key or private API key in browser code or commit secrets to GitHub.

## A quick look for reviewers

The [five-minute demo guide](docs/HACKATHON_DEMO.md) walks through a realistic client enquiry, a matching property, a viewing and a thoughtful follow-up. It includes sample fictional data and a final reviewer checklist.

## What's next

PropPilot is a focused foundation for a better client relationship workflow. Future improvements could include shared team workspaces, calendar integrations, configurable reminders and deeper reporting.

**PropPilot AI — Better organised work. More thoughtful follow-through.**
