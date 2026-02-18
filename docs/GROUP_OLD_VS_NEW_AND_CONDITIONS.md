# Group: Old vs New Setup, and Using Conditions

## Conditions you have (BU-TFB → Tfb-wholesale-doc)

In **Settings → Roles → BU-TFB → Collection Types → Tfb-wholesale-doc**, the **Conditions** modal gives you:

| Option                       | Meaning                                                                                                                                                                                                         |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Default**                  | No extra rule: if the role has READ, they see all entries (subject to any backend middleware).                                                                                                                  |
| **Is creator**               | User can read only entries **they** created. Too strict for your case (TFB admin should see all TFB-created entries, not only their own).                                                                       |
| **Has same role as creator** | User can read only entries whose **creator** shares at least one role with the current user. So BU-TFB users see entries created by other BU-TFB users; BU-Wholesale see entries created by BU-Wholesale users. |

**Recommendation:** For BU-TFB (and BU-Wholesale), set **CAN READ WHEN** to **Has same role as creator** for Tfb-wholesale-doc. That aligns with the filtering you want (TFB sees TFB data, Wholesale sees Wholesale data).

Strapi applies this condition in addition to any document middleware you have in `src/index.ts`. If both are active, you get role-based filtering from Strapi and from your code; they should agree if your BU roles are the same ones used in the condition.

---

## Group: Old (Working) vs New (Current)

### Old setup (what worked before)

| Piece                                                    | What it was                                                                                                                                                                                                |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Group content type**                                   | Existed (e.g. TFB, Wholesale). Used for both “which docs” and “which users”.                                                                                                                               |
| **Admin user**                                           | Had a **groups** relation (manyToMany → Group). You assigned each admin to one or more groups.                                                                                                             |
| **Documents** (e.g. doc, doc-type, or tfb_wholesale_doc) | Had a **groups** relation on the schema. When creating/editing an entry, you could **set the group** on the document (e.g. TFB or Wholesale).                                                              |
| **Filtering**                                            | Document middleware in `src/index.ts`: list/findOne were filtered so a user only sees documents whose **groups** overlap with **their** groups. So TFB user ↔ TFB group ↔ only docs linked to TFB group. |
| **User assignment**                                      | **User Groups** settings page in the admin: listed admin users and groups, and let you assign/remove groups per user (via an API like `/api/admin-user-groups`).                                           |
| **Result**                                               | You could (1) assign users to groups on the User Groups page, (2) set the group on each document when creating/editing, and (3) have the list automatically filtered by group.                             |

So in the old setup: **group was on both the user and the document**, and filtering was “user’s groups ∩ document’s groups”. The User Groups page was the place to manage user ↔ group.

---

### New / current setup

| Piece                                  | What it is now                                                                                                                                                                                                                                                                                     |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Group content type**                 | Still exists (`api::group.group`). Used as a normal collection (e.g. Name, Description).                                                                                                                                                                                                           |
| **Admin user**                         | **No `groups` relation** (removed due to bugs). So you **cannot** assign admin users to groups in the admin schema.                                                                                                                                                                                |
| **Documents** (e.g. TFB_Wholesale Doc) | Can have a **group** relation (e.g. oneToOne to Group). So the **doc** can still have a “group” field, but the **user** no longer has a groups relation.                                                                                                                                           |
| **Filtering**                          | In `src/index.ts` we use **creator’s BU role** (not group): list/findOne are restricted to entries whose **creator** has the same BU role(s) as the current user (e.g. BU-TFB, BU-Wholesale). No group relation on the user, so we can’t filter by “user’s groups”.                                |
| **User assignment**                    | **User Groups page** still exists in the repo but depends on an **admin-user-groups** API that was removed. So you **cannot** assign users to groups via that page anymore.                                                                                                                        |
| **Result**                             | Filtering works by **role** (creator’s role vs your role). The **group** field on the document exists, but (1) non–Super Admin roles may not have permission to see/edit it (field-level permissions), and (2) there is no user–group assignment UI, so “group on user” is not used for filtering. |

So in the new setup: **group is only on the document** (and only if you give roles permission to see that field). **User** has no group; filtering is by **role** (creator’s role), not by group. There is no working “user group” page for admin users.

---

## Extending BU groups (new BUs)

Filtering uses BU groups loaded from the **Group** content type (each group’s **roleNames** = list of admin role names for that BU). When you add a new BU (e.g. Retail), create a new **Group** in Content Manager and set **roleNames** to e.g. `["BU-Retail", "Admin-Retail", "Editor-Retail"]`. No need to edit `src/index.ts`. Users with any role in that array can see docs created by users with any role in the same array. If no Group documents have roleNames, non–Super Admin users see no entries for multi-group types until Groups are configured (optional: add `roleNames` to `src/seed/group-config.ts` so bootstrap seeds them).

## Summary

- **Conditions:** Use **“Has same role as creator”** for READ on Tfb-wholesale-doc for BU-TFB (and similarly for BU-Wholesale) so that filtering inside the doc is by role (TFB vs Wholesale).
- **Old group:** User had groups, document had groups, User Groups page assigned users to groups, middleware filtered by group. You could add group on the doc and filter worked.
- **New group:** User has no groups (removed). Document can still have a group field, but filtering is by **creator’s role** in code. No working User Groups page for admin users. To get back the old behavior (group on user + doc, User Groups page, filter by group), you’d need to restore the full flow described in `RESTORE_GROUPS.md` (admin user `groups` relation, middleware that filters by document groups and user groups, and the admin-user-groups API for the User Groups page).
