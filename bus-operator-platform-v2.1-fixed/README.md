# Bus Operator Platform — Vue 3

A deployable Vue 3/Vite operations starter for an iPad/iPhone-based bus operator system.

## Included

- Role-based staff login: admin, controller, driver and inspector
- iPad driver ETM with duty selection, GPS, offline queue, fares, cash/card/pass recording and 58 mm print layout
- Admin dashboard, staff, fleet, routes, duties, fares, tickets, revenue exports, messages and defects
- Company device tracking while the driver screen is active
- Public Bustimes routes, vehicle records, timetable blocks and live positions via a Netlify proxy
- Supabase Postgres schema with Row Level Security policies
- PWA manifest and offline shell caching
- Local-device mode when Supabase has not been configured

## Important boundaries

This is a strong production starter, not a certified ticketing/payment system. Keep operational mode set to Training until your operator has approved fare rules, printed wording, financial reconciliation, refunds, ticket validity and security testing. Browser printing uses the system print/AirPrint dialogue. Direct Bluetooth thermal printing and reliable background GPS should be implemented in the later native iOS app.

Do not use another operator’s trademarks, logo or private data without authorisation. The operator name and code are environment settings.

## Developer start

1. Copy `.env.example` to `.env`.
2. Create a Supabase project and run `supabase/schema.sql`.
3. Add the project URL and publishable/anon key to `.env`.
4. Run `npm install` and `npm run dev`.

For browser-only setup, follow `DEPLOY-WITHOUT-TERMINAL.md`.


## System mode
The admin Settings page now controls Training or Operational mode. Local-device mode is not a demo: it works on one browser, but it does not synchronise across devices. Configure Supabase for a shared company system.
