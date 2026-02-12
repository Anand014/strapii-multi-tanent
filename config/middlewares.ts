export default [
  'strapi::logger',
  'strapi::errors',
  'strapi::security',
  'strapi::cors',
  'strapi::poweredBy',
  'strapi::query',
  'strapi::body',
  'strapi::session',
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
  'strapi::favicon',
  'strapi::public',
];
