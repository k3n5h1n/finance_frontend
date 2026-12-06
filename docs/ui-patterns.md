# UI patterns

## In-app dialogs (`AppDialog` + `useAppDialog`)

Replace `window.confirm` and `window.alert` for application messaging.

```javascript
const { confirm, alert, dialogProps, Dialog } = useAppDialog();

const ok = await confirm({
  title: "Delete entry",
  message: "…",
  confirmLabel: "Delete",
});
if (!ok) return;

await alert({
  title: "Save failed",
  message: err.message,
  confirmVariant: "danger",
});

return (
  <>
    {/* page content */}
    <Dialog {...dialogProps} />
  </>
);
```

**Reserve native browser dialogs** for true browser actions (e.g. unsaved navigation warnings) if needed later.

Modals that use dialogs nest `<Dialog {...dialogProps} />` inside the modal fragment so errors can display above the form.

## Entity modals

Standard CRUD modals:

| Pattern | Example |
|---------|---------|
| Props | `isOpen`, `onClose(saved)`, `mode`, entity record |
| View mode | Read-only fields, no submit |
| Add / edit | React Hook Form + Zod |
| Success | `onClose(true)` → parent refetches |
| Cancel | `onClose(false)` |
| Escape | `useEscapeToClose(isOpen, () => onClose(false))` closes without saving |

Bootstrap modal structure: `modal show d-block` overlay (no separate backdrop component in most modals).

### Escape to close

All entity modals and `AppDialog` dismiss on Escape via `useEscapeToClose` (`src/hooks/useEscapeToClose.js`).

- Entity / data-entry modals: Escape = cancel (`onClose(false)` / `onClose()`), same as the cancel button
- `AppDialog`: Escape = cancel / dismiss
- Nested overlays stack (LIFO); Escape closes the topmost open layer only (e.g. confirm dialog above a form modal)

## List pages

Common structure:

1. Header row: title + primary action (`Add …`)
2. Loading: simple `<p>Loading…</p>`
3. Error: `alert alert-danger`
4. Data: table or cards
5. Modal at bottom of fragment

### List pages with filters and pagination

**Events list** is the reference implementation for server-driven lists.

1. **Informational URL** — filters and pagination live in the query string (see [Informational URLs](#informational-urls-list-filters))
2. **Filter card** — filter controls above the table; changes reset to page 1 and refetch
3. **Debounced text search** — description filter waits ~400ms before writing the URL param
4. **Status filter** — `draft` / `posted` / all (omit param); other filters: dates, supplier
5. **Pagination** — `ListPagination` component above and below the table
6. **API** — `listEvents(orgId, filters)` sends query params; response normalized via `normalizePaginatedListResponse`

Reusable pieces:

| Piece | Location |
|-------|----------|
| `ListPagination` | `src/components/ListPagination.jsx` |
| `normalizePaginatedListResponse` | `src/utils/paginatedList.js` |
| `listSearchParams` helpers | `src/utils/listSearchParams.js` |

When adding pagination to another list, wire `page_number` / `page_size` in `*Api.js` and reuse `ListPagination` with the same envelope shape.

**Events list** also supports replicate via `ReplicateEventModal`.

## Informational URLs (list filters)

**Standard for this app:** list filters and pagination belong in the URL query string, not only in component state. Apply the same pattern when adding filters or list→detail flows elsewhere.

### Why

- List → detail → back restores the same filtered view (browser history)
- Sidebar links to the bare path (e.g. `/accounting/events`) start fresh
- Refresh and shareable URLs work without a global store
- Matches existing drill-through links (e.g. Account History `?account=…`)

### Conventions

1. **URL is source of truth** for applied filters and page — derive UI from `useSearchParams`
2. **Param names match the API** where possible (`description_contains`, `status`, `page_number`, …)
3. **Omit empty and default values** (`page_number=1`, default `page_size`) so URLs stay clean — use `patchListSearchParams` / `clearListSearchParams`
4. **Replace history** on filter/page changes (`replace: true`) so tweaking filters does not stack history entries
5. **Debounced text** — keep a local input; write the query param after debounce
6. **Org change** — clear list search params when `selectedOrganizationId` changes
7. **Detail back** — navigate from the source list with location state (`fromEventsList`, `fromAccountHistory`, …); Back uses `navigate(-1)` when that flag is set (restores the informational URL), otherwise a sensible bare fallback path. Label the link for the source (“Back to transactions”, “Back to account history”).

References: `EventsList.jsx`, `AccountHistory.jsx`, `EventWorkspace` Back link.

## Expandable tree tables

Used in: Accounts list, Income Statement, Balance Sheet.

State: `expandedIds` as `Set<number>`.

- `getExpandableIds(accounts)` — expand all
- Toggle on chevron click only (not whole row)
- Recursive row component flattens visible nodes

Shared styles: `accounts.css` tree classes; reports use `reportComponents.jsx`.

### Nested sub-rows (non-tree)

Used in: Event workspace line resources, External Data authorizations.

Parent row has a chevron when nested records exist. Expanding inserts a full-width sub-row (`colSpan`) with a nested table/panel. Toggle on chevron click only.

## Event workspace

Multi-level document UI on one page:

- Header card: event metadata (status, type, internal/external) + actions (edit, replicate, **post event**, delete, add group)
- Sections per entry group with entries as cards; group header has **post group**
- Entry lines in table; line resources in expandable sub-row
- Line resource modal can optionally link to a setup catalog resource (`resource_id`); Item, Service, and Instrument
- Each level has its own modal component

After any mutation, **reload full event** via `getEvent` — do not patch local tree incrementally unless you add optimistic update logic deliberately.

### Editability

- Event header edit: allowed even when posted
- Add/delete entry, lines, items: draft event and draft entry only
- **Post** actions (green check icon via `PostActionButton`):
  - **Entry** — draft, has lines, debits = credits, date not in the future (`canPostEntry`)
  - **Entry group** — all entries in the group balanced; at least one draft entry postable (`canPostEntryGroup`)
  - **Event** — all entries across all groups balanced; at least one draft entry postable (`canPostEvent`)

Disabled post buttons show the block reason in a tooltip (`event-post-btn-wrap`). Confirm via `useAppDialog` before calling `postEntry`, `postEntryGroup`, or `postEvent`.

## Drill-through links

Reports → Account History:

```
/accounting/account-history?account={id}&start_date=…&end_date=…
```

Income statement passes both dates; balance sheet passes `end_date` only.

Account History keeps `account`, `start_date`, `end_date`, `sort_order`, `page_number`, and `page_size` in the URL (informational URLs) and passes them to `getAccountHistory`. Event links use `state: { fromAccountHistory: true }` so the workspace Back link returns to Account History with those params intact.

Events list / Account History → event detail:

```
/accounting/events/{eventId}
```

Back navigation depends on `location.state` (`fromEventsList` vs `fromAccountHistory`).
## Responsive behavior

Pattern used where mobile matters:

```jsx
<div className="table-responsive d-none d-md-block">{/* table */}</div>
<div className="d-md-none">{/* cards */}</div>
```

Not every page has mobile cards yet; add both when the list is a primary workflow on phone.

## Navigation

`sidebarNav.js` supports nested children (e.g. Financial Reports, Inventory). Routes must be registered separately in `App.jsx`.

Active link highlighting compares `location.pathname` to `item.href` (exact match).

## Accessibility basics

- `aria-label` on org selector and icon buttons (`title` + button)
- `aria-expanded` on tree toggles
- Form labels associated with `htmlFor` / `id`
- Modal `role="dialog"` and `aria-modal="true"` on custom modals

## Anti-patterns

- Do not use `window.confirm` for delete in new code — use `useAppDialog`
- Do not guess API URLs — see [API handling](./api-handling.md)
- Do not store org ID only in context without syncing `setActiveOrganizationId` when it changes
