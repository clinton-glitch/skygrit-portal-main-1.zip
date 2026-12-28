/* The words for the User Manual and Help & Support pages. They follow section 18 of the Airline Control Panel document,
   with the button names that staff see on each page. When a page changes, update its guide here. */
export interface Guide { title: string; steps: string[]; note?: string }
export interface Topic { id: string; name: string; to: string; icon: string; about: string; guides: Guide[] }

export const TOPICS: Topic[] = [
  { id: "dashboard", name: "Dashboard", to: "/dashboard", icon: "dashboard", about: "See the day's activity and passenger requests in one place, and spot what needs attention first.", guides: [
    { title: "Check what needs attention", steps: ["Log in. The Dashboard opens first.", "Read the four totals at the top: refunds, pending approvals, cancellations and settled amount.", "Look at Pending Approvals for requests that are waiting for a decision.", "Select Review beside a request to open it.", "Check Recent Activity to see what has just happened."], note: "The bell at the top of every page shows how many approvals are waiting." },
    { title: "Compare request trends", steps: ["Go to Request Trends on the Dashboard.", "Choose Weekly, Monthly or Yearly.", "Use the switch to change between percentages and numbers."] } ] },
  { id: "requests", name: "Requests", to: "/requests", icon: "requests", about: "Review what passengers have asked for after booking, and approve or decline it.", guides: [
    { title: "Find a request", steps: ["Open Requests.", "Choose All, or a type: Cancellation, Accommodation, Rebooking, Reprotection or Compensation.", "Search, or use Filter to narrow the list.", "Select the request to open it."] },
    { title: "What each status means", steps: ["Pending: submitted. Waiting for eligibility checks, or for more details from the passenger.", "Queue: waiting for a reviewer to check it.", "In Progress: being checked or paid by the system.", "Review: needs a second approval.", "Approved: passed every check, and paid or arranged.", "Declined: didn't meet the rules, was refused, or the payment failed."], note: "Approved and Declined are final." },
    { title: "Approve or decline a request", steps: ["Open a request in Queue or Review.", "Check the details and the policy.", "For a second approval, select Review and give a reason.", "Otherwise, select Approve or Decline.", "For a refund, check the Refund Value. To decline, give a reason."], note: "Approve moves the request to In Progress. It becomes Approved once it is paid or arranged." },
    { title: "Complete a request", steps: ["Open a request that is In Progress.", "Select Complete.", "Enter what was arranged, or why it couldn't be done."], note: "The status changes to Approved or Declined. The passenger sees what you enter, except the cost to the airline." },
    { title: "Message a passenger", steps: ["Open the request.", "Go to the messages section.", "Type your message and send it. It stays with the request, so your team can follow the conversation."] } ] },
  { id: "disrupted-passengers", name: "Disrupted Passengers", to: "/passengers", icon: "disrupted-passengers", about: "Choose who can sign in to the passenger app when a flight is disrupted.", guides: [
    { title: "Upload passengers", steps: ["Open Disrupted Passengers and select Upload Passengers.", "Download the template and fill in one row for each passenger.", "Save it as a CSV file and choose it.", "If any rows need fixing, correct them in your file and choose it again.", "Select Upload."], note: "Uploading the same passenger and flight again updates their details. Fill in cabin_type, route_type and client_id so the right policy can be found." },
    { title: "See a passenger's client and policy", steps: ["Open Disrupted Passengers and find the passenger.", "Check the Client ID and Policy ID columns, or select the PNR for more details.", "Select an ID to open that client or policy."] },
    { title: "Stop or give back access", steps: ["Find the passenger in the list.", "Open the menu at the end of the row.", "Select Stop access, or Give access again."] } ] },
  { id: "client-management", name: "Client Management", to: "/clients", icon: "client-management", about: "Set up the clients and sales channels you serve, and choose the options each one gets.", guides: [
    { title: "Add a client", steps: ["Open Client Management and select Add New Client.", "Enter the client name and contact email.", "Choose the business unit, sales type and category.", "Select Create Client.", "Open the client to check that the details are right."] },
    { title: "Choose a client's options", steps: ["Open the client and select Client Configuration.", "Turn on the options this client can use: Refund, Rebooking, Reprotection, Compensation or Accommodation.", "Choose a fully automated or semi-automated flow.", "Save your changes."] },
    { title: "Edit or delete a client", steps: ["Find the client in the list.", "Open the menu at the end of the row.", "Select Edit to change the details, or Delete to remove the client."], note: "Deleting a client also removes its workflow settings, and can't be undone." } ] },
  { id: "policy-management", name: "Policy Management", to: "/policies", icon: "policy-management", about: "Decide who qualifies for what, by client, route, cabin and ticket class.", guides: [
    { title: "Create a policy", steps: ["Open Policy Management and select New Policy.", "Choose the client.", "Choose the route: Domestic, International or Regional.", "Choose the cabin type.", "Select Create Policy.", "Open the policy and set the rules for each ticket class and option."] },
    { title: "Set up upgrades and downgrades", steps: ["Open Policy Management and choose the policy.", "Go to Reprotection, then Outbound Request.", "Select Add Upgrade, then choose the new cabin and the airline.", "Under MC Pays, enter how much of the operating carrier's extra fee the marketing carrier absorbs. The passenger pays the rest.", "For downgrades, select Add Downgrade, choose the lower cabin and enter how much the marketing carrier refunds to the passenger.", "Choose % for a percentage or ₦ for a flat amount beside each rate.", "Select Save Changes."], note: "Each policy has its own rates, and they start from the policy's cabin. Moves in the same cabin use the inbound and outbound tables." },
    { title: "Find the policy used on a request", steps: ["Open the request.", "Under Client and Policy, select the Policy ID to open that policy.", "Or copy the Policy ID, open Policy Management and paste it in the search box."] },
    { title: "Change, rename or deactivate a policy", steps: ["Open the policy.", "Select Edit to change a rule, then save it.", "To rename it, open its actions menu and select Edit Policy.", "To stop using the policy, open its actions menu and select Deactivate Policy."] } ] },
  { id: "alert-notifications", name: "Alert & Notifications", to: "/notifications", icon: "alert-notifications", about: "Write the messages passengers receive, decide when they are sent, and check that they arrive.", guides: [
    { title: "Create a message template", steps: ["Open Alert & Notifications and select New Template.", "Enter a name, and choose the category and client.", "Choose the channels and write the message.", "Select Publish Template, or Save as Draft to finish it later."] },
    { title: "Send messages automatically", steps: ["Go to Triggers & Rules and select New Trigger.", "Choose the event and when to send.", "Choose the template and channels.", "Select Save Trigger Rule."] },
    { title: "Send a message now", steps: ["Select Instant Notification.", "Find passengers by flight number, PNR or ticket number, or email or phone number.", "Tick one passenger, or several.", "Write the message and choose the channels.", "Send it, then follow it in Delivery & Analytics."] } ] },
  { id: "reports-analytics", name: "Reports & Analytics", to: "/reports", icon: "reports-analytics", about: "View and download reports on disruptions, refunds and settlements.", guides: [
    { title: "View and download a report", steps: ["Open Reports & Analytics.", "Choose the report you need from the tabs.", "Use the filters where they are available.", "Read the results.", "Select Export CSV to work with the figures, or Export PDF to share them."] } ] },
  { id: "user-management", name: "User Management", to: "/users", icon: "user-management", about: "Add staff, and control what each person can see and do.", guides: [
    { title: "Add a user", steps: ["Open User Management and select Add New User.", "Enter the person's full name and email address.", "Assign a role.", "Select Create User."] },
    { title: "Pause or remove a user", steps: ["Find the person in the list.", "Open the menu at the end of the row.", "Select Deactivate to pause their access, or Delete to remove them."], note: "Deactivate someone who may come back. Deleting can't be undone." },
    { title: "Create a role", steps: ["Select Manage Roles, then Add New Role.", "Name the role and tick what it can do.", "Select Create Role. You can now assign it to users."] } ] },
  { id: "audit-trail", name: "Audit Trail", to: "/audit", icon: "audit-trail", about: "Trace who did what, and when.", guides: [
    { title: "Check someone's activity", steps: ["Open Audit Trail.", "Choose User Activity Log, or Policy Activity Log for policy changes only.", "Search for the person and select their name.", "Open a date to see each action and its time.", "Select Download Report to keep a copy."] } ] },
  { id: "help-support", name: "Help & Support", to: "/help", icon: "help-support", about: "Find a quick answer, fix a common problem or contact the Skygrit team.", guides: [
    { title: "Get help", steps: ["Open Help & Support and look through the FAQs.", "Go to Self-Service to fix a common problem yourself.", "If you still need help, select New Support Request.", "Say what happened, choose the module and send it.", "Follow its progress in My Requests."] } ] },
  { id: "settings", name: "Settings", to: "/settings", icon: "settings", about: "Set your own preferences, change your password and manage general settings.", guides: [
    { title: "Change your preferences", steps: ["Open Settings.", "Choose your start page and side menu, and the emails you want.", "Select Save Changes."] },
    { title: "Change your password", steps: ["Open Settings and go to Password.", "Enter your current password.", "Enter the new password twice. Each rule is ticked as you meet it.", "Select Change Password."] },
    { title: "Manage the lists used in dropdowns", steps: ["Open Settings and go to Lists.", "Select Add beside a list to create a new choice.", "Use the pencil to rename one, or the switch to stop it being used."], note: "Turning a choice off doesn't change records that already use it. For cabin types, use the arrows to put the highest cabin at the top. That order decides what counts as an upgrade or a downgrade." },
    { title: "Manage general settings", steps: ["Open Settings and go to General.", "Set the date format and automatic sign-out.", "Select Save Changes. Skygrit sets your airline's time zone and currency."] } ] },
];

export const FAQS: { group: string; items: [question: string, answer: string][] }[] = [
  { group: "Requests", items: [
    ["Which requests can I approve or decline?", "Any request in Queue or Review. Pending requests are still being checked by the system."],
    ["What does Review do?", "It asks for a second approval before the request goes ahead. Your reason is added to the request history."],
    ["I approved a request. Why does it say In Progress?", "It is being paid or arranged. It changes to Approved when that is done."],
    ["What if a refund takes too long?", "Each policy has a refund timeline. If a refund is still In Progress after that, check it with your payment partner."],
    ["Can I change the refund amount?", "Yes. When you approve a refund you can lower the Refund Value. It can't be more than the amount requested."] ] },
  { group: "Clients and policies", items: [
    ["What is the difference between a general policy and a policy for one client?", "A general policy covers one kind of client, such as all direct sales corporate clients. A policy for one client covers only that client, and is always used first."],
    ["What happens when I deactivate a policy?", "It stops being used but stays in the list, so you can activate it again later."],
    ["Why can't I add an upgrade or downgrade?", "Upgrades and downgrades start from the policy's own cabin. The highest cabin has no upgrades and the lowest has no downgrades. The order is set in Settings, Lists, under Cabin Types."],
    ["How does the system know which cabin is higher?", "It uses the order of the Cabin Types list in Settings, Lists. The cabin at the top is the highest. Moving to a cabin above is an upgrade and moving to one below is a downgrade."] ] },
  { group: "Notifications", items: [
    ["Which channels can I use to message passengers?", "Email, SMS and WhatsApp. You can manage each one in Alert & Notifications, under Channel Settings."],
    ["How do I know if a message arrived?", "Open Alert & Notifications and go to Delivery & Analytics. Each message shows as Pending, Delivered or Failed."] ] },
  { group: "Users and access", items: [
    ["Why can't I see a page or a button?", "Your role decides what you can see and do. Ask your administrator to check the role you have been given."],
    ["Should I deactivate or delete a user?", "Deactivate someone who may come back, because you can turn their access on again. Delete only when you are sure, as it can't be undone."],
    ["I forgot my password. What should I do?", "Choose Forgot password on the log in page and we'll email you a link to set a new one. If you know your current password, you can change it yourself in Settings, under Password."] ] },
];

export const FIXES: { title: string; steps: string[]; to: string; link: string }[] = [
  { title: "A list looks out of date", steps: ["Select Refresh above the list.", "Clear any filters that are still on.", "Reload the page if it still looks wrong."], to: "/requests", link: "Go to Requests" },
  { title: "A passenger didn't get a message", steps: ["Find the message in Delivery & Analytics.", "If it shows Failed, check the email address or phone number.", "Send it again with Instant Notification."], to: "/notifications/delivery", link: "Go to Delivery & Analytics" },
  { title: "A colleague can't log in", steps: ["Find the person in User Management.", "Check that their status is Active and their email is correct.", "Activate them if they were deactivated."], to: "/users", link: "Go to User Management" },
  { title: "A policy isn't being applied", steps: ["Open the policy and check that it is Active.", "Check its client, route and cabin.", "Look for a more specific policy for the same client."], to: "/policies", link: "Go to Policy Management" },
];

export const CONTACT = { email: "partnerships@juneinfra.com", phone: "+234 705 024 7379", tel: "+2347050247379", whatsapp: "https://wa.me/2347050247379", address: "3, Alafia Street, Coker-Aguda, Surulere, Lagos, Nigeria" };
