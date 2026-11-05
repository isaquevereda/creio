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
- Modules live as route files under `src/routes/_authenticated/`; shared CRUD UI is config-driven via `src/components/app/ui-kit.tsx` (EntityDialog/DataTable) so new modules reuse it.
- Data access goes through `src/lib/data.ts` (useList/useSave/useRemove + realtime invalidation); permissions are enforced by RLS helper functions (is_general, can_finance, can_see_cong), never only in UI.
- Business rules (finance totals, contact alerts, frequency, recurrences) live in pure functions in `src/lib/` and are covered by `src/test/rules.test.ts`.
- tsconfig drops exactOptionalPropertyTypes / noPropertyAccessFromIndexSignature / noUncheckedIndexedAccess to keep dynamic Supabase rows ergonomic.
- Two environments: users whose only role is `lider_cong` are bound to one church via `vinculos_congregacao` (admin-managed) and land on `/minha-congregacao`; RLS uses `my_cong`/`my_lider`/`is_sector` so isolation never depends on UI.
- Finance rows carry `congregacao_id` (null = CREIO general cash); church receipts upload under `cong/<id>/` so storage RLS can scope them.
- Environment selection, congregation menu visibility and calendar activity ownership use pure helpers in `src/lib/access.ts`; login resolves assigned roles before choosing a home, and congregation activity submissions pin the linked church, while RLS remains authoritative.
