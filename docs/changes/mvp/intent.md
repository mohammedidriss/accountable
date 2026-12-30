# Intent: the Accountable MVP

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## Proposed outcome

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. This first version, the MVP, is a complete sales CRM for one person, running on their own computer. Think of it as a private Salesforce that does the everyday CRM essentials really well. It should feel sharp, modern and professional, and be a pleasure to use.

### Five sections

- **Dashboard**, the landing page: how sales are going at a glance. Deals won and revenue won month by month, the open pipeline and its expected revenue (each deal's value times its probability of close), a sales funnel showing how much value reaches each stage (the value of the open and won deals now at that stage or beyond it; lost deals are left out), recent activity, and the follow-ups that are coming up or overdue. It should be visually stunning, with at least a line chart, a bar chart and a visual of the pipeline. Which figures each one shows, and how, is the designer's call.
- **Organizations**: the companies we do business with. Open one to see its contacts and deals, and a combined timeline of the activity on them. Activities are still logged on a contact or a deal, not on the organization itself.
- **Contacts**: the people we deal with, including leads and customers, with a filter by status. Open one to see their organization and a timeline of everything that has happened with them, including the activity and stage moves of the deals where they are the main contact, labeled with the deal's name.
- **Deals**: the potential sales, with each one's stage, value and close date. Open one to see its details and its timeline. A deal still open after its expected close date stands out, in the table and on its pipeline card.
- **Pipeline**: the deals as cards on a board, one column per stage. Drag a card to another column to change the deal's stage, or within a column to change its place; a card can be dropped anywhere in a column, and it stays where it was dropped. A new deal can be added straight into a column, at that stage. The board shows the total value and expected revenue of the deals still open, each column shows its own, and the figures change as soon as a card moves.

Every table has a search box, columns you can sort by clicking their headings, a way to add a new record, and edit and delete on each row. That's how we add a new deal, a new lead or a new customer. Deleting asks first, and says what will happen to the records linked to the one being deleted. Deleting an organization keeps its contacts and deals: they are unlinked and show no organization, and the confirmation says how many will be unlinked. Contacts and deals can be given an organization again by editing them. Deleting a contact or a deal also deletes its own activities and follow-ups, and the confirmation says how many; a deleted contact's deals stay, with no main contact.

From any contact or deal you can log an activity (a note, call or email) and give it a follow-up date. A follow-up shows on the dashboard as a task until it's marked done. Activities can be edited and deleted too. When a deal moves to another stage, including Won or Lost, an entry such as "Moved from Proposal to Negotiation" appears in its timeline and in the dashboard's recent activity by itself.

### Importing from spreadsheets

Existing records can be brought in from CSV files, one each for organizations, contacts and deals. For each, you download a template, fill it in and upload it. Before anything is saved, a preview shows what will be added, what will be updated and any rows with errors.

- A row that matches an existing record updates it: an organization by its name, a contact by email, a deal by its name and organization. A blank cell keeps the value already there.
- A contact or deal that names an organization not yet in Accountable creates it, with just its name, and the preview says so.
- Deal values are rounded to whole dollars.

### Four kinds of record

- **Organization**: a company we do business with. Name, website, industry and notes. An organization has many contacts and many deals.
- **Contact**: a person we deal with. Name, email, phone, job title, the organization they belong to, and a status (lead, qualified or customer). A lead is a contact with the lead status, so there's no separate list of leads.
- **Deal**: a potential sale. Name, the organization and the main contact it is with, its stage (New, Qualified, Proposal, Negotiation, Won or Lost), its value in whole US dollars, its probability of close, and its expected or actual close date. Each stage has a usual probability of close, and a deal takes its new stage's probability when it moves; a probability set by hand is kept until the stage changes. When a deal moves to Won or Lost, its close date is set to today, and can be corrected afterwards. If it moves back to an open stage it keeps that date, so it shows as late from the next day until a new one is set. Only the name, stage and value are required; a deal with no close date is never shown as late.
- **Activity**: something that happened, or needs to happen, with a contact or deal. Type (note, call or email), the contact or deal it relates to, a description and when it happened, and optionally a follow-up date and whether it's done.

### Sample data

Accountable comes with realistic sample data, so every screen looks alive the first time it starts: organizations across several industries, contacts at every status, deals at every stage (including deals won and lost over the past months, deals expected to close in the months ahead and a few running late), and activities with some follow-ups due soon and some overdue.

### Look and feel

The look follows Accountable's brand guidelines, which take priority over any general design guidance. The MVP is light mode, designed for a laptop or desktop screen.

## Affected users and systems

- One salesperson, using Accountable on their own computer every day. They are a generic B2B salesperson, so wording and sample data stay industry-neutral, with customers across several industries. The rest of the sales team joins later.
- A course reviewer, who is the main judge of the MVP. When there's a trade-off, meeting every success criterion below, with clean code and tests, comes first.
- No other systems are involved yet.

## Constraints

- The technology in `docs/TECH_STACK.md`.
- It runs locally with one documented command that works on Mac, Linux and Windows, and needs no internet connection to use.
- Every change is kept: it's still there after a browser refresh, and every time the app starts it shows every change made before.
- One documented command resets the data to the sample data, to start again from scratch. A second documented command clears all the data, so real records can be entered into an empty app, and it stays empty of sample data when the app restarts. Both warn before erasing anything, and save a dated backup copy of the database first, so a mistake can be undone.
- Scale: up to a few hundred records in total. Tables need no pagination, but search, sorting and drag and drop must stay instant at that size. No deadline.
- Not in the MVP: sign-in, user accounts or several users; a dark mode or a layout for phones; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; exporting data; importing anything other than the CSV templates above, including activities.

## Success criteria

1. Someone non-technical can start Accountable with the one documented command, open it in a browser and land on the dashboard, with sample data on every screen.
2. Organizations, contacts (leads, qualified contacts and customers) and deals can each be added, found by searching, sorted, edited and deleted from their tables, and every change is still there after a refresh and after a restart. Deleting asks first, and linked records are unlinked or deleted as described above. The reset command brings back the sample data; the clear command leaves an empty app that every screen handles well. Both leave a dated backup that can be put back by following the documented steps.
3. Contacts can be filtered by status, and each record's page shows the records it's linked to.
4. Dragging a deal to another column on the pipeline changes its stage and its probability of close, and the deals list shows both. A card dropped anywhere in a column, including higher or lower in its own column, stays there after a refresh. The board's and the columns' totals and expected revenue change as soon as the card moves. A deal added in a column starts at that stage, and late deals stand out.
5. An activity or follow-up logged on a contact or deal appears in its timeline, newest first, and so does an entry for each change of stage. Follow-ups show on the dashboard as upcoming or overdue until they're marked done.
6. The dashboard's figures match the data, and they reflect a deal marked won, which counts in the month of its close date, or a new follow-up.
7. Every screen is sharp, modern and professional, and follows the brand. The dashboard is visually stunning, with a line chart, a bar chart and a visual of the pipeline.
8. Before it's called done, someone has used it end to end in a real browser, the way a salesperson would: every section and every action above, each screen checked by eye, with no errors in the browser's console. Passing tests is necessary, but it isn't enough.
9. Beyond the checks above, the owner's own bar: they would use it for real work in place of their spreadsheets, it is good enough to demo to others, every screen loads instantly and drag and drop feels smooth, and the code and data model are clean enough that team features and ERP can be added later without a rewrite.
10. Organizations, contacts and deals can each be imported from a filled-in CSV template. The preview matches what is then saved, matching records are updated without blank cells wiping anything, and rows with errors are explained clearly.

## Open questions

- Sign-in, several people sharing the same data, and a record of who did what are for a later intent.
- How to match an imported contact that has no email address, and whether a file with some bad rows can still import its good ones, are to be settled in the spec.
- Making Accountable available to people beyond the computer it runs on is for later too.
