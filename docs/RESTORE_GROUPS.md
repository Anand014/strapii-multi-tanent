# Restore Group Feature

When you create your new group schema, use this doc to re-enable the group-based filtering and admin UI.

---

## 1. Group content type (API)

**Path:** `src/api/group/content-types/group/schema.json`

```json
{
  "kind": "collectionType",
  "collectionName": "groups",
  "info": {
    "singularName": "group",
    "pluralName": "groups",
    "displayName": "Group"
  },
  "options": { "draftAndPublish": false },
  "pluginOptions": {},
  "attributes": {
    "name": { "type": "string", "required": true, "unique": true },
    "description": { "type": "text" }
  }
}
```

You can add an `adminUsers` relation (manyToMany, inversedBy the admin user’s `groups`) if you want the inverse side on the group.

---

## 2. Admin user → groups relation

**Path:** `src/extensions/admin/content-types/user/schema.json`

Add back the `groups` attribute so admin users can be assigned to groups:

```json
{
  "attributes": {
    "groups": {
      "type": "relation",
      "relation": "manyToMany",
      "target": "api::group.group",
      "inversedBy": "adminUsers"
    }
  }
}
```

If your new group API has a different UID (e.g. `api::my-group.my-group`), use that for `target` and set `inversedBy` on the group schema if you add the inverse relation there.

---

## 3. `src/index.ts` – bootstrap, seed, and document middleware

### 3.1 Add group back to reset/seed UIDs

In `RESET_AND_SEED_UIDS`, include the group content type UID again, e.g.:

```ts
const RESET_AND_SEED_UIDS = [
  "api::doc.doc",
  "api::doc-type.doc-type",
  "api::group.group", // add back
] as const;
```

Update the “Skipping reset and seed” log message to mention `api::group.group` again.

### 3.2 Seed: create groups and connect doc-types/docs

In `resetAndSeed`, after clearing documents:

- Get the group API: `const groupApi = docApi(strapi)("api::group.group");`
- Loop over `SEED_GROUPS` (from `./seed/group-config`):
  - Create each group with `name` and `description`.
  - For each group’s `documentTypes`, create doc-types with `groups: { connect: [{ documentId: group.documentId }] }`.
  - For each group’s `documents`, create docs with `docType` and `groups: { connect: [{ documentId: group.documentId }] }`.

(Adjust UIDs if you use different content types, e.g. `api::tfb-document.tfb-document`.)

### 3.3 Restricted UIDs and document middleware

- Add `"api::group.group"` back to `RESTRICTED_UIDS`.
- In `register()`, re-attach the `groups` attribute on the admin user content type so the document service sees it:

```ts
const adminUser = strapi.contentType("admin::user" as any);
if (adminUser?.attributes) {
  (adminUser.attributes as any).groups = {
    type: "relation",
    relation: "manyToMany",
    target: "api::group.group",
    inversedBy: "adminUsers",
  };
}
```

- Re-enable the `strapi.documents.use(...)` middleware. Add these helpers back before `export default`:

```ts
const CONTENT_API_RESTRICTED_PREFIXES = [
  "/api/groups",
  "/api/docs",
  "/api/doc-types",
];

function isAdminRequest(ctx: any): boolean {
  const path = ctx?.request?.url?.split("?")[0] ?? "";
  if (path.startsWith("/content-manager") || path.startsWith("/admin"))
    return true;
  return CONTENT_API_RESTRICTED_PREFIXES.some((prefix) =>
    path.startsWith(prefix),
  );
}
```

Then in `register()` add the admin user `groups` attribute and the full `(strapi.documents as any).use(...)` middleware (see git history for the full implementation, or replicate from the behavior: run only for `RESTRICTED_UIDS` and when `isAdminRequest(koaCtx)`; load admin user with `populate: ["groups", "roles"]`; skip for super admin; for others filter findMany by `groups: { documentId: { $in: groupDocIds } }` and for findOne verify result’s groups intersect with `groupDocIds` or 403).

---

## 4. Seed config (unchanged)

**Path:** `src/seed/group-config.ts`

Keep as-is. It defines `SEED_GROUPS` (e.g. TFB, Wholesale) with `documentTypes` and `documents` per group. The seed in `index.ts` uses this when group is present.

---

## 5. Admin UI: User Groups settings page

**Path:** `src/admin/app.tsx`

Re-add the settings link so admins can assign users to groups:

```ts
app.addSettingsLink("global", {
  id: "user-groups",
  to: "/settings/user-groups",
  intlLabel: {
    id: "user-groups.settings.link",
    defaultMessage: "User groups",
  },
  Component: () =>
    import(
      /* webpackChunkName: "user-groups-settings-page" */ "./pages/UserGroups"
    ),
  permissions: [],
});
```

**Path:** `src/admin/pages/UserGroups.tsx`

The page is still in the repo. It calls:

- `GET /api/admin-user-groups/users` – list admin users with their groups.
- `GET /api/admin-user-groups/groups` – list groups.
- `PUT /api/admin-user-groups/users/:userId` – body `{ groups: groupDocumentIds }` to save a user’s groups.

So you need an **admin-user-groups** API (or equivalent) that implements these endpoints and uses your new group schema. Re-create that API when you add the new group content type.

---

## 6. Middleware config (admin auth for API)

**Path:** `config/middlewares.ts`

Already includes:

```ts
{
  name: 'global::admin-auth-for-api',
  config: {
    pathPrefixes: [
      '/api/admin-user-groups',
      '/api/groups',
      '/api/docs',
      '/api/doc-types',
    ],
  },
},
```

Leave as-is. When you restore the group and admin-user-groups APIs, these prefixes will again be used to attach the admin user to `ctx.state` for the document-service group filter.

---

## 7. Policy: `restrict-by-group` (users-permissions)

**Path:** `src/policies/restrict-by-group.ts`

This policy is for **plugin::users-permissions.user** (front-end users), not admin users. It:

- Loads the user with `populate: ["groups"]`.
- If no groups: for list returns `{ data: [], meta: ... }`; for single returns 403.
- If has groups: for list adds filter `groups: { id: { $in: userGroupIds } }`; for single, after `next()`, checks that the response entry’s `groups` intersect with `userGroupIds`, else 403.

It is currently stubbed to always call `next()` (no filtering). To restore:

- Ensure the users-permissions **user** content type has a `groups` relation (e.g. to your group API) if you use this policy.
- Re-paste the original filtering logic from git history and attach the policy to the routes that should be restricted by group.

---

## Checklist when creating the new group schema

- [ ] Create `src/api/group/` (or your chosen API name) with schema, controller, routes, service.
- [ ] Add `groups` back to `src/extensions/admin/content-types/user/schema.json` (and optional `adminUsers` on group).
- [ ] In `src/index.ts`: add group UID to `RESET_AND_SEED_UIDS` and `RESTRICTED_UIDS`, restore seed group creation and connections, re-attach admin user `groups` attribute, and re-enable the document middleware for group filtering.
- [ ] In `src/admin/app.tsx`: re-add the “User groups” settings link.
- [ ] Re-create or restore the **admin-user-groups** API (routes + controller) used by `UserGroups.tsx`.
- [ ] Optionally restore `src/policies/restrict-by-group.ts` and assign it to the relevant users-permissions routes.
