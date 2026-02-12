/**
 * Routes for admin user groups API. Admin-only.
 */
import type { Core } from "@strapi/strapi";

const config: Core.RouterConfig = {
  type: "content-api",
  prefix: "/admin-user-groups",
  routes: [
    {
      method: "GET",
      path: "/users",
      handler: "api::admin-user-groups.admin-user-groups.getUsers",
      config: {
        policies: ["global::admin-only"],
        auth: false,
      },
    },
    {
      method: "GET",
      path: "/groups",
      handler: "api::admin-user-groups.admin-user-groups.getGroups",
      config: {
        policies: ["global::admin-only"],
        auth: false,
      },
    },
    {
      method: "PUT",
      path: "/users/:id",
      handler: "api::admin-user-groups.admin-user-groups.updateUserGroups",
      config: {
        policies: ["global::admin-only"],
        auth: false,
      },
    },
  ],
};

export default config;
