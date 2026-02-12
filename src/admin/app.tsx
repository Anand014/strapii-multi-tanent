import type { StrapiApp } from '@strapi/strapi/admin';

export default {
  config: {
    locales: [],
  },
  bootstrap(app: StrapiApp) {
    app.addSettingsLink('global', {
      id: 'user-groups',
      to: '/settings/user-groups',
      intlLabel: {
        id: 'user-groups.settings.link',
        defaultMessage: 'User groups',
      },
      Component: () =>
        import(
          /* webpackChunkName: "user-groups-settings-page" */ './pages/UserGroups'
        ),
      permissions: [],
    });
  },
};
