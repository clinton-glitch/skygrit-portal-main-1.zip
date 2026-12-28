# How the control panel uses the Skygrit server

- `src/lib/http.ts`: sign-in, tokens and every call. Set `VITE_API_URL` to use another server.
- `src/lib/api.ts`: every page loads and saves through here.
- `src/lib/server.ts`: clients, business units, passengers, requests, dashboard and lists. It passes other areas to:
  - `serverPolicies.ts`: policies
  - `serverStaff.ts`: users, roles, approval levels, departments, audit trail
  - `serverMessages.ts`: templates, trigger rules, delivery log, channels, Instant Notification
  - `serverReports.ts`: the figures in Reports
  - `serverSettings.ts`: preferences, general settings, support contact

Nobody can open the control panel without a staff account. There is no sample data.

One server policy covers a cabin and a client, with separate rules for domestic, international and regional flights.
The portal shows each flight type on its own, with the ID `POLICY~ROUTE`. Status and description are shared by all three.

**Not in the API yet**

| Feature | What is needed |
|---|---|
| Voluntary Cancellation, on the client's workflow page | `showRefundForVoluntary` on the workflow, next to `showRefundForInvoluntary` |
| Flat amounts in refund rules | amounts as well as percentages for the fare parts. Only the penalty can be flat |
| Percentages in delay compensation | a percentage as well as an amount |
| "Hourly" refund timeline | a timeline in hours |
| Reprotection rates | inbound and outbound rates for each airline and charge, inside a policy. `/partners` holds one rate for each airline |
| Upgrades and downgrades inside a policy | the share the marketing carrier pays or refunds. `/cabin-change-rules` has a different model |
| Accommodation and care rules | nothing holds them |
| Email opens and clicks, failover channel | tracking, and a fallback on the channel |
| A test message to any address | an endpoint. Messages can only go to passengers on the list |
| Support requests | an endpoint. They open an email for now |
| Policy change emails, weekly summary | two more choices in `/me/preferences` |
| Queue status | the server never sets `QUEUE`. The portal shows `PENDING` as Queue |
| Sign in with a ticket number typed without its dash | compare the digits only |
| General clients in policies | confirm that a policy for a General client also reaches the named clients of that kind. The description only says a policy matches its own client |
