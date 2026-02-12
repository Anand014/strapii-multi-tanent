/**
 * doc router
 */

import { factories } from '@strapi/strapi';

export default factories.createCoreRouter('api::doc.doc', {
  config: {
    find: {
      policies: ['global::restrict-by-group'],
      auth: {
        scope: ['authenticated'],
      },
    },
    findOne: {
      policies: ['global::restrict-by-group'],
      auth: {
        scope: ['authenticated'],
      },
    },
  },
});

