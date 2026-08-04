# Production readiness checklist

- Confirm the company has rights to all names, logos, route/fare data and vehicle records used.
- Use a custom domain with HTTPS.
- Keep the Supabase service-role key out of all browser files and GitHub.
- Review every Supabase Row Level Security policy with a qualified developer.
- Require strong passwords and multi-factor authentication for management users.
- Create separate admin, controller, driver and inspector accounts; never share logins.
- Complete a DPIA and worker monitoring notice before collecting driver GPS.
- Set a documented retention period and automatically delete old positions.
- Conduct penetration testing, accessibility testing, backup/restore testing and incident-response exercises.
- Confirm fare rules, ticket validity, void/refund controls, cash reconciliation and audit requirements.
- Use an approved payment terminal/provider; this project only records the selected payment method.
- Choose and test an AirPrint/network printer for the web phase.
- Build the native iOS app before requiring reliable background tracking or direct Bluetooth printer SDK access.
- Obtain an authorised, supported operational feed for control-room decisions rather than relying on Bustimes.
