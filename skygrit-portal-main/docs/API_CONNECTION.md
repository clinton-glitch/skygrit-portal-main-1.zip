# How the control panel uses the Skygrit server

- `src/lib/http.ts`: sign-in, tokens and every call. Set `VITE_API_URL` to use another server.
- `src/lib/server.ts`: changes the pages' data to and from the server's.
- `src/lib/api.ts`: decides what uses the server and what uses sample data (`src/lib/sample.ts`).

Nobody can open the control panel without a staff account. The server checks the email and password, and every call after that.

**Connected:** login, forgotten password, invitation links, change password, dashboard, requests, clients and their options, business units, disrupted passengers, and the lists in Settings.

**Still sample data (the page says so):** policies, notifications, reports, users and roles, approval levels, audit trail, support, other settings.

**Not in the API yet**

| Feature | What is needed |
|---|---|
| Voluntary Cancellation, on the client's workflow page | `showRefundForVoluntary` on the workflow, next to `showRefundForInvoluntary` |
| Flat amounts in refund rules | amounts as well as percentages |
| Queue status | the server never sets `QUEUE`. The portal shows `PENDING` as Queue |
| Sign in with a ticket number typed without its dash | compare the digits only. The description says this works, but `2308664105957` is refused |
