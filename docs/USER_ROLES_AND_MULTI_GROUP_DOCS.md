# User Roles, CRUD Operations & Multi-Group Document Filtering

This document describes the user and role assignments created for the Strapi admin panel, the create/read/update/delete and publish operations available to viewers, editors, and admins, and how multi-shared document types (e.g. **TFB_Wholesale Doc**) are automatically filtered by role so that data is scoped by business unit (BU).

---

## 1. Users and Roles Created

### 1.1 Users (Settings → Administration Panel → Users)

| First name | Last name | Email                        | Roles                                  | User status |
| ---------- | --------- | ---------------------------- | -------------------------------------- | ----------- |
| Kumar      | Anand     | kumar.anand@rhombuz.io       | **Super Admin**                        | Active      |
| buadmin    | tfb       | buadmin.tfb@test.local       | **Admin-TFB**, **BU-TFB**              | Active      |
| buadmin    | wholesale | buadmin.wholesale@test.local | **BU-Wholesale**, **Admin-Wholesale**  | Active      |
| editor     | tfb       | editor.tfb@test.local        | **Editor-TFB**, **BU-TFB**             | Active      |
| editor     | wholesale | editor.wholesale@test.local  | **BU-Wholesale**, **Editor-wholesale** | Active      |
| nogroups   | test      | nogroups@test.local          | **Editor-TFB**, **Editor-wholesale**   | Active      |
| viewer     | tfb       | viewer.tfb@test.local        | **BU-TFB**                             | Active      |
| viewer     | wholesale | viewer.wholesale@test.local  | **BU-Wholesale**                       | Active      |

### 1.2 Roles (Settings → Administration Panel → Roles)

| Role name            | Description                                                   | Users   |
| -------------------- | ------------------------------------------------------------- | ------- |
| **Super Admin**      | Super Admins can access and manage all features and settings. | 1 user  |
| **Admin-TFB**        | Created February 16th, 2026                                   | 1 user  |
| **Admin-Wholesale**  | Created February 16th, 2026                                   | 1 user  |
| **BU-TFB**           | Created February 16th, 2026                                   | 3 users |
| **BU-Wholesale**     | Created February 16th, 2026                                   | 3 users |
| **Editor-TFB**       | Created February 16th, 2026                                   | 2 users |
| **Editor-wholesale** | Created February 16th, 2026                                   | 2 users |

---

## 2. Create, Read, Update, Delete & Publish by Role

Collection-type permissions are configured under **Settings → Roles → [Role] → Collection Types**. The following reflects the tested setup.

### 2.1 Admin-TFB

| Collection type       | CREATE | READ | UPDATE | DELETE | PUBLISH |
| --------------------- | ------ | ---- | ------ | ------ | ------- |
| **Tfb-document**      | ✓      | —    | ✓      | ✓      | ✓       |
| **Tfb-wholesale-doc** | ✓      | —    | ✓      | ✓      | ✓       |
| **User**              | —      | —    | —      | —      | —       |
| **Wholesale-doc**     | —      | —    | —      | —      | —       |

- **Scope:** TFB only. No access to **Wholesale-doc** or **User**.
- **Tested:** Create, update, delete, and publish on **Tfb-document** and **Tfb-wholesale-doc**.

### 2.2 Admin-Wholesale

| Collection type       | CREATE | READ | UPDATE | DELETE | PUBLISH |
| --------------------- | ------ | ---- | ------ | ------ | ------- |
| **Tfb-document**      | —      | —    | —      | —      | —       |
| **Tfb-wholesale-doc** | ✓      | —    | ✓      | ✓      | ✓       |
| **User**              | —      | —    | —      | —      | —       |
| **Wholesale-doc**     | ✓      | —    | ✓      | ✓      | ✓       |

- **Scope:** Wholesale only. No access to **Tfb-document** or **User**.
- **Tested:** Create, update, delete, and publish on **Tfb-wholesale-doc** and **Wholesale-doc**.

### 2.3 BU-TFB (Viewer)

| Collection type       | CREATE | READ | UPDATE | DELETE | PUBLISH |
| --------------------- | ------ | ---- | ------ | ------ | ------- |
| **Tfb-document**      | —      | ✓    | —      | —      | —       |
| **Tfb-wholesale-doc** | —      | ✓    | —      | —      | —       |
| **User**              | —      | —    | —      | —      | —       |
| **Wholesale-doc**     | —      | —    | —      | —      | —       |

- **Scope:** Read-only for TFB content. No **Wholesale-doc** access.
- **Tested:** View (read) **Tfb-document** and **Tfb-wholesale-doc** entries only.

### 2.4 BU-Wholesale (Viewer)

| Collection type       | CREATE | READ | UPDATE | DELETE | PUBLISH |
| --------------------- | ------ | ---- | ------ | ------ | ------- |
| **Tfb-document**      | —      | —    | —      | —      | —       |
| **Tfb-wholesale-doc** | —      | ✓    | —      | —      | —       |
| **User**              | —      | —    | —      | —      | —       |
| **Wholesale-doc**     | —      | ✓    | —      | —      | —       |

- **Scope:** Read-only for **Tfb-wholesale-doc** and **Wholesale-doc**. No **Tfb-document** access.
- **Tested:** View (read) **Tfb-wholesale-doc** and **Wholesale-doc** only.

### 2.5 Editor-TFB

| Collection type       | CREATE | READ | UPDATE | DELETE | PUBLISH |
| --------------------- | ------ | ---- | ------ | ------ | ------- |
| **Tfb-document**      | ✓      | —    | ✓      | ✓      | —       |
| **Tfb-wholesale-doc** | ✓      | —    | ✓      | ✓      | —       |
| **User**              | —      | —    | —      | —      | —       |
| **Wholesale-doc**     | —      | —    | —      | —      | —       |

- **Scope:** Create, update, delete on TFB content only. No read/publish in this role; typically combined with **BU-TFB** for view access.
- **Tested:** Create, update, delete on **Tfb-document** and **Tfb-wholesale-doc**.

### 2.6 Editor-wholesale

| Collection type       | CREATE | READ | UPDATE | DELETE | PUBLISH |
| --------------------- | ------ | ---- | ------ | ------ | ------- |
| **Tfb-document**      | —      | —    | —      | —      | —       |
| **Tfb-wholesale-doc** | ✓      | —    | ✓      | ✓      | —       |
| **User**              | —      | —    | —      | —      | —       |
| **Wholesale-doc**     | ✓      | —    | ✓      | ✓      | —       |

- **Scope:** Create, update, delete on **Tfb-wholesale-doc** and **Wholesale-doc** only. No **Tfb-document** access.
- **Tested:** Create, update, delete on **Tfb-wholesale-doc** and **Wholesale-doc**.

### 2.7 Summary: Who Can Do What

| Role type                 | Tfb-document | Tfb-wholesale-doc | Wholesale-doc |
| ------------------------- | ------------ | ----------------- | ------------- |
| **Admin-TFB**             | C, U, D, P   | C, U, D, P        | —             |
| **Admin-Wholesale**       | —            | C, U, D, P        | C, U, D, P    |
| **BU-TFB** (viewer)       | R only       | R only            | —             |
| **BU-Wholesale** (viewer) | —            | R only            | R only        |
| **Editor-TFB**            | C, U, D      | C, U, D           | —             |
| **Editor-wholesale**      | —            | C, U, D           | C, U, D       |

_C = Create, R = Read, U = Update, D = Delete, P = Publish_

---

## 3. Multi-Shared Document: TFB_Wholesale Doc & Role-Based Filtering

### 3.1 What We Achieved

**TFB_Wholesale Doc** is a **multi-shared** collection type: both TFB and Wholesale users have permissions on it, but **which rows** each user sees is filtered by **business unit (BU)** using the **creator’s roles**.

- **TFB** users (Admin-TFB, Editor-TFB, BU-TFB) see only entries **created by** users who have at least one TFB role (BU-TFB, Admin-TFB, Editor-TFB).
- **Wholesale** users (Admin-Wholesale, Editor-wholesale, BU-Wholesale) see only entries **created by** users who have at least one Wholesale role (BU-Wholesale, Admin-Wholesale, Editor-wholesale).
- So: **when a TFB admin or editor creates a doc in TFB_Wholesale Doc, only TFB viewers, editors, and admins can access that document — not wholesale users.** The opposite holds for docs created by Wholesale users.

### 3.2 Example (From Content Manager)

In **Content Manager → TFB_Wholesale Doc**:

- Entry **ID 8** – **CREATEDBY:** editor tfb → visible only to TFB users (viewer/editor/admin).
- Entry **ID 9** – **CREATEDBY:** editor wholesale → visible only to Wholesale users (viewer/editor/admin).

So the same content type is shared between BUs, but **data is automatically filtered by the creator’s BU**.

### 3.3 How It Works (Technical)

1. **BU groups** are loaded from the **Group** content type: each Group has a **roleNames** field (JSON array of admin role names). Configure in **Content Manager → Group** (e.g. TFB group → `["BU-TFB", "Admin-TFB", "Editor-TFB"]`; Wholesale group → `["BU-Wholesale", "Admin-Wholesale", "Editor-wholesale", "BU-WHOLESALE"]`). If no groups have roleNames set, non–Super Admin users see no entries for multi-group types until Groups are configured (bootstrap seeds from `src/seed/group-config.ts` when `roleNames` is set there).

2. For the current admin user we:

   - Load their roles and find which BUs they belong to.
   - Resolve **all role names** in those same BUs (e.g. if user has **Editor-TFB**, they are in TFB BU, so allowed role set includes BU-TFB, Admin-TFB, Editor-TFB).
   - Find all **admin user IDs** that have **any** of those allowed role names → these are the **allowed creator IDs**.

3. **List (findMany):** Only documents whose `createdBy.id` is in **allowed creator IDs** are returned.

4. **Single (findOne):** After loading the document, we check that its `createdBy.id` is in **allowed creator IDs**; otherwise we return **403 Forbidden**.

5. **Super Admin** is not filtered and sees all entries.

6. Users with **no** role in any BU see **no** entries for that collection type (empty list or 403).

7. A collection type is included in this behavior if its schema has `"pluginOptions": { "multi-group-filter": { "enabled": true } }` (e.g. **TFB_Wholesale Doc**).

### 3.4 Enabling Filtering for Another Collection Type

In the collection type’s `schema.json`, set:
```json
"pluginOptions": {
  "multi-group-filter": { "enabled": true }
}
```

Role-based **permissions** (create/read/update/delete/publish) are still defined in **Settings → Roles**. The multi-group logic only restricts **which rows** a user sees within types they already have access to.

---

## 4. Testing Summary

- **Users and roles:** Created the users and roles above and assigned them as in the Users table.
- **View:** Verified BU-TFB and BU-Wholesale can only read their respective content; list and single document access match BU.
- **Edit:** Verified Editor-TFB and Editor-wholesale can update/delete only their BU’s documents in the permitted types.
- **Publish:** Verified Admin-TFB and Admin-Wholesale can publish in their respective types.
- **Create:** Verified editors and admins can create entries in their permitted types; new entries are then filtered by creator’s BU for other users.
- **Multi-shared doc:** Confirmed in **TFB_Wholesale Doc** that docs created by **editor tfb** are visible only to TFB users, and docs created by **editor wholesale** only to Wholesale users.

---

_Document generated from the Strapi admin configuration and `src/index.ts` multi-group filtering logic. Last updated: February 16, 2026._
