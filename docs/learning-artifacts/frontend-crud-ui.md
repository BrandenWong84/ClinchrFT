# Frontend CRUD UI — Accounts (initial)

1) Summary

- Implemented a minimal Accounts CRUD UI: `AccountList` and `AccountForm`, plus a `Manage` page and App route. The UI uses existing typed `tauri-api` wrappers (`getAccounts`, `createAccount`, `updateAccount`, `deleteAccount`) and provides basic create/edit/delete flows with simple validation and mock-friendly behavior for dev/tests.

2) Line-by-line explanation (key files)

- `src/components/AccountForm.tsx`: small controlled form component that accepts `initial`, `onSave`, and `onCancel`. Validates non-empty `name` and calls `onSave({ id?, name })`.
- `src/components/AccountList.tsx`: fetches accounts with `getAccounts()` on mount, renders a list with Edit/Delete buttons, and shows `AccountForm` inline for create/edit. Uses `confirm()` for delete confirmation and refreshes the list after operations.
- `src/pages/Manage.tsx`: lightweight page exposing `AccountList` (placeholder for category management to be added next).
- `src/App.tsx`: added `/manage` route and navigation link so the Manage page is reachable from the app UI.
- `tests/account-crud.test.tsx`: Vitest + RTL tests that mock `src/services/tauri-api` and assert render and create flows call the expected API wrappers.

3) How to run and test locally

```powershell
npx tsc --noEmit
npm test
npm run dev
```

Expected outcomes:
- `npx tsc --noEmit` passes with no type errors.
- `npm test` runs unit tests including the new `tests/account-crud.test.tsx`.
- `npm run dev` opens the app; navigate to the Manage page and use the Accounts list to create/edit/delete accounts (in dev the `tauri-api` mock persists to `localStorage`).

4) Suggested follow-ups

- Implement `CategoryList` and `CategoryForm` with sub-category management and inline editing as described in the task spec.
- Add proper modals, toasts, and nicer UX for delete-block warnings when backend prevents a delete due to existing transactions.
- Add E2E flows covering create→transaction→delete scenarios.
