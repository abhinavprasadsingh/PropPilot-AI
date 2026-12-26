# PropPilot AI — A five-minute product walkthrough

Thanks for taking a look at PropPilot AI.

Property decisions are personal, and the work behind them can get messy. A client's requirements might live in a WhatsApp chat, property details in a spreadsheet and the next viewing in someone's calendar. PropPilot brings those pieces together, so a real-estate professional can see the relationship from the first enquiry to the next conversation.

## Open the app

- **Live application:** https://proppilot-ai-web.vercel.app
- **Source code:** https://github.com/abhinavprasadsingh/PropPilot-AI

Use a dedicated demo account and fictional information throughout this walkthrough. Never enter real client contact details.

## The story to tell

Imagine a client gets in touch looking for a two-bedroom apartment in Whitefield, Bengaluru. They have a budget in mind, a few preferences and limited time to compare options. The agent needs to understand the brief, find a sensible shortlist, arrange a visit and remember to follow up.

That's the everyday problem PropPilot is designed to make easier.

## Walkthrough

### 1. Start with the client

Sign in or create a demo account. If email confirmation is enabled, confirm the account before signing in.

Open **Leads** and add this fictional enquiry:

- Name: Aanya Sharma
- City: Bengaluru
- Locality: Whitefield
- Requirement: 2-bedroom apartment
- Budget: ₹75 lakh–₹95 lakh

**What to point out:** The enquiry is more than a name in a list. The location, budget and preferences give the agent useful context for the next conversation. The pipeline status helps show where the relationship stands.

### 2. Add a property worth considering

Open **Properties** and add a fictional available listing:

- Listing: Bright 2-bedroom apartment
- City/locality: Bengaluru, Whitefield
- Price: ₹88 lakh

**What to point out:** The listing sits alongside the client brief. Availability can be updated as the situation changes, so the team has a clearer view of what can still be offered.

### 3. Find a relevant match

Open **Matches** and review the fit information for Aanya and the available listing.

**What to point out:** The fit score is a transparent, rule-based comparison of the preferences recorded for the client and the details of the listing. If the server-side Groq key is configured, the optional AI recommendation can add a natural-language explanation. These are two different signals; the AI explanation does not replace the underlying fit score.

### 4. Turn interest into a viewing

From the matched property, choose the viewing action. Check that Aanya and the selected property are already filled into the appointment form. Add a date and time, save it, and open **Appointments**.

**What to point out:** The viewing is connected to both the client and the property. That gives the agent a useful record to return to, rather than another isolated calendar entry.

### 5. Make sure the conversation continues

Create a follow-up for Aanya using WhatsApp, phone, email or an in-person channel. Add a due date and a short reminder. If AI drafting is configured, show how it can help prepare a first draft; review and personalise any suggested message before using it.

**What to point out:** A viewing is not the end of the relationship. The reminder helps the agent remember to ask how it went, answer questions and agree on a next step. Mark the reminder complete when it has been handled.

### 6. Show the bigger picture

Return to **Overview**, then open **Activity**.

**What to point out:** The overview gives a quick snapshot of leads, available listings, appointments and pipeline budgets. The activity timeline brings key client events together. Budget totals are estimates based on recorded lead budgets, not verified revenue.

## What is included

- Email/password sign-in and private, user-scoped workspace data.
- Lead records, pipeline stages, search and CSV export.
- Property listings, availability management, search and CSV export.
- Client preference capture and rule-based property fit scoring.
- Optional AI property recommendations and follow-up drafting through a server-side Groq key.
- Site-visit scheduling connected to a client and a property.
- Follow-up reminders across common communication channels.
- Lead activity timeline and workspace overview.
- Responsive desktop and mobile layouts.
- Vercel Web Analytics enabled for the production project.

## Configuration and honest limitations

The core workspace does not depend on the AI provider. AI matching and AI follow-up drafting require the server-side `GROQ_API_KEY` environment variable. If it is not configured, present the core workflow and explain that the AI layer is optional; do not imply that an AI response was generated.

The app also requires the Supabase project URL and publishable key. Never expose secrets, API keys, access tokens or database credentials in a recording, screenshot or submission document.

## Final reviewer checklist

Before presenting, check each item in the live app:

- [ ] The production URL opens.
- [ ] A demo account can sign in.
- [ ] A lead can be created and its status changed.
- [ ] A property can be created and its availability changed.
- [ ] Matches display client/property fit information.
- [ ] A site visit can be scheduled for the selected client and property.
- [ ] A follow-up can be created and marked complete.
- [ ] Overview metrics and the activity timeline load.
- [ ] Lead and property CSV exports download.
- [ ] The app is readable on a phone and a desktop.

## A safe, confident close

PropPilot is built around a simple idea: good real-estate service is not only about finding a property. It is also about remembering what matters to each client and following through at the right time.

**PropPilot AI — Better organised work. More thoughtful follow-through.**
