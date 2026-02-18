/**
 * tfb-document controller
 */

import { factories } from "@strapi/strapi";

const SEARCHABLE_ATTRIBUTES = ["TestField", "Description"];

export default factories.createCoreController(
  "api::tfb-document.tfb-document",
  ({ strapi }) => ({
    async find(ctx) {
      const { term, ...restQuery } = ctx.query || {};
      const searchTerm =
        typeof term === "string"
          ? term.trim()
          : Array.isArray(term)
            ? term[0]?.trim()
            : "";

      if (searchTerm) {
        ctx.query = {
          ...restQuery,
          filters: {
            ...(typeof restQuery.filters === "object" &&
            restQuery.filters !== null
              ? restQuery.filters
              : {}),
            $or: SEARCHABLE_ATTRIBUTES.map((attr) => ({
              [attr]: { $containsi: searchTerm },
            })),
          },
        };
      } else {
        ctx.query = restQuery;
      }

      const { data, meta } = await super.find(ctx as any);
      return { data, meta };
    },
  }),
);
