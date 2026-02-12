/**
 * For requests to given API path prefixes, populate ctx.state.user with the admin user
 * when the request has a valid admin Bearer token (same token the admin panel uses).
 * Used for /api/admin-user-groups and for /api/groups, /api/docs, /api/doc-types so
 * the document-service group filter can identify the admin user.
 */
import type { Context, Next } from "koa";

// eslint-disable-next-line @typescript-eslint/no-var-requires
const jwt = require("jsonwebtoken");

function getPathPrefixes(config: { pathPrefix?: string; pathPrefixes?: string[] }): string[] {
  if (Array.isArray(config.pathPrefixes)) return config.pathPrefixes;
  if (typeof config.pathPrefix === "string") return [config.pathPrefix];
  return [];
}

export default (config: { pathPrefix?: string; pathPrefixes?: string[] }, { strapi }: { strapi: any }) => {
  const prefixes = getPathPrefixes(config);
  return async (ctx: Context, next: Next) => {
    try {
      const path = ctx.request.path || "";
      const matches = prefixes.length > 0 && prefixes.some((prefix) => path.startsWith(prefix));
      if (!matches) {
        return next();
      }
      const existing = (ctx.state as any).user;
      if (existing) {
        return next();
      }
      const authHeader = ctx.request.get("Authorization");
      const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
      if (token && strapi) {
        const secret = strapi.config?.get?.("admin.auth.secret");
        if (secret) {
          try {
            const decoded = jwt.verify(token, secret) as { id?: number; userId?: number };
            const adminId = decoded?.id ?? decoded?.userId;
            if (adminId) {
              const user = await strapi.db.query("admin::user").findOne({
                where: { id: Number(adminId) },
                populate: ["roles"],
              });
              if (user) {
                (ctx.state as any).user = user;
              }
            }
          } catch (_) {
            // ignore invalid token
          }
        }
      }
    } catch (_) {
      // never throw; let policy or controller handle
    }
    return next();
  };
};
