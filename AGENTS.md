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
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Study application
- Keep the study dashboard at `/` with URL-driven view, routine, filter and pagination state, because study remains the primary experience.
- Keep fixed ZIP reference data and client-safe validation in `src/lib/study.ts`; private persistence runs through `study.functions.ts` and `study.server.ts`, because server capabilities must not enter client bundles.
- Browser-owned progress uses a server-generated opaque HttpOnly cookie, hashed as the Cloud row key; deny all direct table access, because a no-account experience must not expose other visitors’ activities.
- Google agenda import is user-initiated and validates every event before replacing the agenda; never contact the original source endpoint automatically.
- Keep timer wall-clock math and deduplicated focus logs in `study.ts`, and its visible controls in `src/components/FocusTimer.tsx`; save active timer and logs through the existing private progress mutation so reloads preserve study time without overwriting planned activities.
- Serialize progress mutations and save timer transitions immediately, because an older debounced save must not overwrite a completed focus session.
- Keep a failed focus completion's original end timestamp until retry succeeds and retry the latest full progress, because recovery must not count extra time or discard pending edits.
