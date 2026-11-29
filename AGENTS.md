<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Database tables are server-only (RLS on, no client policies); all reads/writes go through server functions in src/lib/radar.functions.ts with the admin client. Why: the app has no sign-in yet and lead data must not be editable from the browser.
- Free scans use OpenStreetMap; Maps synchronization requires Supabase bearer authentication and the Google Maps connector gateway. Why: prevent public billable API calls and keep provider credentials server-only.
- Maps synchronization is deduplicated in Supabase per search and UTC hour and runs automatically only on an open page after opt-in. Why: bound repeated lookups without pretending to provide a background scheduler.
- Daily outreach templates are stored separately from leads, one batch per São Paulo calendar date. Why: preserve the ten-sector campaign without creating fictitious businesses.
- CNPJ enrichment uses identifiers provided by the source or user, never guesses from names; automatic registry enrichment requires matching name and municipality. Why: avoid merging unrelated companies.
- Attach Supabase bearer tokens through function middleware; Maps login controls remain inline on the public radar page. Why: authenticated actions must work without making public SSR loaders require a session.
- Offer Supabase email-link or password login for Maps, with same-origin email redirects. Why: users can establish a verified session without sharing passwords in chat.
- Pure business rules (score, phone normalisation, copy templates) live in src/lib/rf.ts with tests in src/test/rf.test.ts. Why: keep rules testable and client-safe.
- Map tiles are OSM tiles darkened by the .map-dark CSS filter. Why: CARTO dark tiles now require an API key.
- Maps updates merge existing commercial and registry fields through src/lib/maps-merge.ts before upsert. Why: provider refreshes must not reset pipeline stages or erase verified enrichment.
