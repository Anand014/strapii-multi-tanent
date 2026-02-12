/**
 * doc-type router
 */

import { factories } from '@strapi/strapi';

export default factories.createCoreRouter('api::doc-type.doc-type', {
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

