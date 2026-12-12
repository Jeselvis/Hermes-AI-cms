# Big picture, in plain language

An AI (Claude) writes web pages on request. A safety inspector checks each page. Approved pages
are stored as numbered versions and shown inside your other web apps.

## The pieces
| Piece | What it does | Azure service |
|---|---|---|
| People | Editors and admins who review, approve, and change settings | Their browser |
| AI helper | Claude; writes and edits pages when asked | Outside service |
| Sign-in | Confirms who someone is and their role | Microsoft Entra (swappable later) |
| Control room | Screens for pages, approvals, settings | Part of the main app (App Service) |
| AI connector | The door Claude uses: create, change, publish | Part of the main app |
| Safety inspector | Checks every page before use; sends problems back to Claude | Part of the main app |
| Filing cabinet | Records about pages: list, versions, history, settings | Azure SQL Database (its own small one) |
| Storage room | The finished page files; approved files never change | Azure Blob Storage |
| Key safe | Passwords and secret keys, kept out of code | Azure Key Vault |
| Display site | A second small app that only shows approved pages; the safety wall | Second App Service |
| Your web apps | Existing sites where approved pages appear | Your apps |
| Logbook | What happened, for troubleshooting | Application Insights |

## How it flows
1. An editor signs in and asks Claude (through the control room) for a page.
2. Claude drafts it through the AI connector.
3. The safety inspector checks it; problems go back to Claude to fix.
4. A passing page is saved as a numbered version.
5. A person approves and publishes it.
6. The display site hands it to your web apps, which show it to visitors.
