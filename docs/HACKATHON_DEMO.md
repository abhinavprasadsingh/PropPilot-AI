# PropPilot AI — Hackathon Demo Guide

This guide provides a repeatable walkthrough for reviewers and judges.

## Live application

- Production: https://proppilot-ai-web.vercel.app
- Source code: https://github.com/abhinavprasadsingh/PropPilot-AI

## What PropPilot AI does

PropPilot AI is a real-estate relationship workspace for India's property market. It connects client enquiries, property inventory, property recommendations, site visits, and follow-up reminders in one workflow.

## Suggested 5-minute walkthrough

Use a fresh demo account and fictional data. Do not enter real client contact details.

1. **Sign in**
   - Create or sign in to a demo account.
   - If email confirmation is enabled, confirm the account before signing in.

2. **Add a client lead**
   - Open Leads and add a fictional client.
   - Example: Aanya Sharma, Bengaluru, Whitefield, 2-bedroom apartment, budget ₹75 lakh–₹95 lakh.
   - Show how the client brief and pipeline status are captured.

3. **Add a property**
   - Open Properties and add a fictional available listing.
   - Example: 2-bedroom apartment in Whitefield, Bengaluru, ₹88 lakh.
   - Show the listing details and availability controls.

4. **Discover a match**
   - Open Matches and review the fit score for the client and available property.
   - If the Groq server-side key is configured, demonstrate the AI recommendation and its explanation.
   - Explain that the rule-based fit score and AI-generated recommendation are distinct signals.

5. **Schedule a site visit**
   - From the matched property, use the viewing action.
   - Confirm that the client and property are preselected in the appointment form.
   - Save the visit and show its status in Appointments.

6. **Create a follow-up**
   - Create a WhatsApp, phone, email, or in-person follow-up for the same client.
   - Show the due date and completion action in Follow-ups.

7. **Close with the overview and activity**
   - Return to Overview to show the workspace metrics.
   - Open Activity to show the relationship history across lead, appointment, and follow-up events.

## Core capabilities

- Supabase email/password authentication and user-scoped workspace data.
- Lead pipeline management, search, and CSV export.
- Property inventory management, availability states, and CSV export.
- Client preference capture and transparent rule-based property fit scoring.
- Optional AI property recommendations and follow-up message drafting through a server-side Groq API key.
- Appointment scheduling linked to a client and property.
- Follow-up reminders with multiple communication channels.
- Lead activity timeline and workspace metrics.
- Responsive interface for desktop and mobile.

## Configuration notes

The core CRM works without the optional Groq integration. AI matching and AI follow-up drafting require the server-side `GROQ_API_KEY` environment variable in the deployment environment. Never expose this key in client-side code or commit it to the repository.

The application also requires the Supabase project URL and publishable key as environment variables. Keep all credentials private; do not include secrets in screenshots, recordings, or submission documents.

## Reviewer checklist

- [ ] Production URL opens successfully.
- [ ] Demo account can sign in.
- [ ] A lead can be created and its pipeline status changed.
- [ ] A property can be created and its availability changed.
- [ ] Matches show the client/property fit information.
- [ ] A site visit can be scheduled for a selected client and property.
- [ ] A follow-up can be created and marked complete.
- [ ] Activity and dashboard metrics load.
- [ ] CSV exports download successfully.
- [ ] Desktop and mobile layouts are readable.

## Demo safety

Use fictional names, phone numbers, email addresses, and property details. Do not use real customer records or expose API keys, access tokens, or database credentials during the presentation.
