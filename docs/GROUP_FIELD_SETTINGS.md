# Group field: schema and admin settings

## Group content type schema

The **Group** collection type ([src/api/group/content-types/group/schema.json](../src/api/group/content-types/group/schema.json)) defines:

- **name** (string, required) – e.g. "TFB", "Wholesale", "Retail"
- **description** (text) – optional

Other content types (e.g. TFB_Wholesale Doc) can link to a Group via a relation field named `group` (oneToOne to `api::group.group`). The schema sets `pluginOptions["content-manager"].mainField = "name"` so relation dropdowns show the group name (e.g. "TFB", "Wholesale") instead of document IDs.

## Relations API (500)

If the group relation picker returns **500 Internal Server Error** when you open "Add or create a relation", the Content Manager is likely blocked from listing Group entries by permissions.

**Fix:** Grant **READ** on the **Group** collection type to every role that needs to pick a group when creating/editing entries:

1. **Settings** → **Administration panel** → **Roles**.
2. For each role (e.g. Super Admin, BU-TFB, Admin-TFB, Editor-TFB, BU-WHOLESALE, ADMIN-WHOLESALE, Editor-wholesale): open the role → **Collection Types** → enable **READ** for **Group** → Save.

Without READ on Group, the relations endpoint cannot load the list of groups and may return 500.

## Relation dropdown shows IDs instead of TFB/Wholesale

If the group dropdown shows raw document IDs (e.g. `gqy419ymxvqtvw3uj4zi6mmh`) instead of "TFB" or "Wholesale", the admin is not using the Group’s display field.

**Fix:** The Group schema sets `mainField: "name"` in `pluginOptions["content-manager"]`. After rebuilding the admin (`npm run build` or restart), the relation picker should show group names. If it still shows IDs, in the admin go to **Content-Type Builder** → **Group** → **Configure the view** (or the Content Manager settings for Group) and set the **entry title** / main display field to **name**.

## Making the "group" field visible to a role

If a user sees **"No permissions to see this field"** for the **group** field when creating or editing an entry, grant field-level permissions for that role:

1. Go to **Settings** → **Administration panel** → **Roles**.
2. Open the role (e.g. ADMIN-WHOLESALE, BU-WHOLESALE, Admin-TFB, BU-TFB, Editor-TFB, Editor-wholesale).
3. Open the **Collection Types** tab.
4. Find **Tfb-wholesale-doc** (or any collection type that has a `group` relation).
5. Click the **Settings (gear)** icon next to it (next to the CREATE/READ/UPDATE/DELETE checkboxes).
6. In the field list, enable **view** and **edit** for the **group** field.
7. Save the role.

Repeat for every role that should be able to set or change the group when creating/editing entries. Super Admin does not need this; they can see all fields by default.

## Roles to configure (suggested)

For TFB_Wholesale Doc (and any other multi-group type with a group relation), enable the **group** field for:

- **BU-TFB**, **Admin-TFB**, **Editor-TFB**
- **BU-WHOLESALE**, **BU-Wholesale**, **ADMIN-WHOLESALE**, **Editor-wholesale**

Add any new BU roles when you create them.
