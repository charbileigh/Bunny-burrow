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

## Project rules

- Timer, history, task and backup rules live in the pure module `src/lib/burrow/model.ts` (no browser APIs), with tests in `src/test/burrow-model.test.ts`. Why: the rules stay testable and safe to load during server rendering.
- `src/lib/burrow/store.ts` is the only module that touches localStorage, the sound engine, notifications and the clock tick; components read it through `useBurrow()` and change it through `actions`. Why: one owner for saved state keeps tabs and reloads consistent.
- All user data is device-local (localStorage, JSON backup); there is no backend. Why: the original app was private and offline-first.
- Media (audio, bunny art) is uploaded with `lovable-assets` and referenced through `.asset.json` pointers in `src/assets`; never commit media files. Sound and bell ids are declared in `model.ts` and described in `catalog.ts`; old ids from the earlier app are mapped in `model.ts` so old backups restore.
- Accent colours are driven by the `--ah` / `--ac` tokens in `src/styles.css` via `[data-accent]`; add a colour there and in `ACCENTS`, not with per-component colours.
