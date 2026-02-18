import type { StrapiApp } from "@strapi/strapi/admin";

export default {
  config: {
    locales: [],
  },
  bootstrap(app: StrapiApp) {
    // User Groups link disabled until new group schema + admin-user-groups API exist. Re-add in docs/RESTORE_GROUPS.md.
    // app.addSettingsLink('global', { id: 'user-groups', to: '/settings/user-groups', ... });
  },
};
