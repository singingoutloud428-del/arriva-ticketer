# Leaving Training / Development Mode

The old build used two separate ideas under one label:

1. **Database mode** — local browser storage or a shared Supabase database.
2. **Ticket mode** — Training tickets or Operational tickets.

This updated project separates them.

## Change ticket mode without Terminal

1. Sign in with the administrator account.
2. Open **Settings**.
3. Under **System mode**, choose **Operational**.
4. Tick the authorisation confirmation.
5. Type `ENABLE OPERATIONAL MODE`.
6. Select **Save settings**.

The setting is saved in the local browser or, when configured, in Supabase.

## Why it may still say “Local device database”

That is not development mode. It means the site stores its data only on the current iPad, iPhone or browser. To share staff, duties, tickets and settings across devices, connect Supabase using `DEPLOY-WITHOUT-TERMINAL.md`.

## Static preview limitation

The separate static preview is only a visual mock-up. It cannot become the working operational system. Deploy the complete Vue project through GitHub and Netlify.
