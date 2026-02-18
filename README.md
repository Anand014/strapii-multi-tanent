# 🚀 Getting started with Strapi

Strapi comes with a full featured [Command Line Interface](https://docs.strapi.io/dev-docs/cli) (CLI) which lets you scaffold and manage your project in seconds.

### `develop`

Start your Strapi application with autoReload enabled. [Learn more](https://docs.strapi.io/dev-docs/cli#strapi-develop)

```
npm run develop
# or
yarn develop
```

### `start`

Start your Strapi application with autoReload disabled. [Learn more](https://docs.strapi.io/dev-docs/cli#strapi-start)

```
npm run start
# or
yarn start
```

### `build`

Build your admin panel. [Learn more](https://docs.strapi.io/dev-docs/cli#strapi-build)

```
npm run build
# or
yarn build
```

## Reset and seed (groups and documents)

To wipe all Group, Document Type, and Document entries and recreate TFB/Wholesale (and any groups defined in `src/seed/group-config.ts`), set in your `.env`:

```
STRAPI_RESET_AND_SEED=true
```

Then start the app once (`npm run develop`). After bootstrap runs, set `STRAPI_RESET_AND_SEED=false` or remove the variable so the app does not wipe data on every restart. To add more groups, edit `src/seed/group-config.ts` and run reset+seed again.

## Admin users and roles

Super Admin can invite or add users in **Settings → Administration Panel → Users**. Collection-type access (TFB Document, Wholesale Doc, TFB_Wholesale Doc) is controlled by **roles** (see below). For legacy group-based filtering (doc/doc-type), see `docs/RESTORE_GROUPS.md`.

### Multi-group list filtering (dynamic collection types)

Any collection type can use **row-level filtering** so that TFB users see only entries created by TFB users, and Wholesale users only entries created by Wholesale users. This applies to **any** “multi-group” collection type (e.g. TFB_Wholesale Doc, Wholesale Broadband Doc, etc.), not a single hardcoded type.

**How it works**

- Filtering is by **creator’s BU**: list and findOne are restricted to entries whose **creator** has at least one role in the same **BU group** as the current user (e.g. TFB group: BU-TFB, Admin-TFB, Editor-TFB; Wholesale group: BU-Wholesale, Admin-Wholesale, Editor-wholesale).
- Users with **no** role in any BU group see no entries for that collection type. Super Admin is not filtered.
- BU groups are configured in the **Group** content type: in **Content Manager → Group**, edit each group and set the **roleNames** field to a JSON array of admin role names for that BU (e.g. `["BU-Retail", "Admin-Retail", "Editor-Retail"]`). **When you add a new BU**, create a new Group entry and set its roleNames. No need to edit `src/index.ts`. If no Group documents have roleNames, non–Super Admin users see no entries for multi-group collection types until Groups are configured (bootstrap can seed from `src/seed/group-config.ts`).

**Enabling filtering for a collection type**

In the collection type’s `schema.json`, set `"pluginOptions": { "multi-group-filter": { "enabled": true } }`. That type is then filtered by creator’s BU. No list in `src/index.ts` is used.

Read access to the collection type is still controlled by **roles** (Settings → Roles → Collection Types). This middleware only filters **which rows** a user sees inside that type.

### Content Manager roles (TFB Document, Wholesale Doc)

To avoid **Wholesale Doc** appearing in the sidebar for **Editor + BU-TFB** users (and then returning 403 when clicked), use this role setup:

- **BU-TFB** (Collection Types): **READ** only on **Tfb-document** and **Tfb-wholesale-doc**. No permissions on Wholesale-doc.
- **BU-Wholesale** (Collection Types): **READ** only on **Wholesale-doc** (and **Tfb-wholesale-doc** if needed).
- **Editor** (Collection Types): **CREATE**, **UPDATE**, **DELETE** (no READ) on **Tfb-document** and **Tfb-wholesale-doc** only. Do **not** give Editor any permission on **Wholesale-doc**.
- **Editor-Wholesale** (create this role): **CREATE**, **UPDATE**, **DELETE** (no READ) on **Wholesale-doc** only.

Assign:

- **Editor + BU-TFB** → users who may see and edit TFB Document and TFB_Wholesale Doc. They will not see Wholesale Doc.
- **Editor-Wholesale + BU-Wholesale** → users who may see and edit Wholesale Doc.

If Editor has any permission on Wholesale-doc, the admin shows "Wholesale Doc" in the sidebar (because the user has some permission) but the list API requires READ and returns 403, which can break the UI.

## ⚙️ Deployment

Strapi gives you many possible deployment options for your project including [Strapi Cloud](https://cloud.strapi.io). Browse the [deployment section of the documentation](https://docs.strapi.io/dev-docs/deployment) to find the best solution for your use case.

```
yarn strapi deploy
```

## 📚 Learn more

- [Resource center](https://strapi.io/resource-center) - Strapi resource center.
- [Strapi documentation](https://docs.strapi.io) - Official Strapi documentation.
- [Strapi tutorials](https://strapi.io/tutorials) - List of tutorials made by the core team and the community.
- [Strapi blog](https://strapi.io/blog) - Official Strapi blog containing articles made by the Strapi team and the community.
- [Changelog](https://strapi.io/changelog) - Find out about the Strapi product updates, new features and general improvements.

Feel free to check out the [Strapi GitHub repository](https://github.com/strapi/strapi). Your feedback and contributions are welcome!

## ✨ Community

- [Discord](https://discord.strapi.io) - Come chat with the Strapi community including the core team.
- [Forum](https://forum.strapi.io/) - Place to discuss, ask questions and find answers, show your Strapi project and get feedback or just talk with other Community members.
- [Awesome Strapi](https://github.com/strapi/awesome-strapi) - A curated list of awesome things related to Strapi.

---

<sub>🤫 Psst! [Strapi is hiring](https://strapi.io/careers).</sub>

# strapii-multi-tanent
