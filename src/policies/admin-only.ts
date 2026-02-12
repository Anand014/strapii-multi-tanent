/**
 * Policy: allow only authenticated admin users.
 * Uses the request context set by admin auth (session or token).
 */
import type { Context } from "koa";

export default async (ctx: Context, next: () => Promise<unknown>) => {
  try {
    const user = (ctx.state as any).user;
    if (!user || typeof user.id === "undefined") {
      ctx.status = 401;
      ctx.body = { error: { message: "Admin authentication required" } };
      return;
    }
    return await next();
  } catch (err) {
    ctx.status = 500;
    ctx.body = { error: { message: err instanceof Error ? err.message : "Policy error" } };
  }
};
