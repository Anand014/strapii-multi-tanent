/**
 * Admin user groups controller: list admin users with groups, update a user's groups.
 * find/update exist for the placeholder single type so Strapi loads this API.
 */
import type { Context } from "koa";

export default {
  async find(_ctx: Context) {
    // Placeholder single type: no data
    return null;
  },
  async update(_ctx: Context) {
    // Placeholder single type: no-op
    return null;
  },
  async getUsers(ctx: Context) {
    try {
      const strapi = (global as any).strapi;
      if (!strapi) {
        ctx.status = 500;
        ctx.body = { error: { message: "Server not ready" } };
        return;
      }
      const users = await strapi.db.query("admin::user").findMany({
        populate: ["groups", "roles"],
      });
      const list = (users || []).map((u: any) => ({
        id: u.id,
        documentId: u.documentId ?? String(u.id),
        firstname: u.firstname,
        lastname: u.lastname,
        email: u.email,
        username: u.username,
        groups: (u.groups || []).map((g: any) => ({
          id: g.id,
          documentId: g.documentId ?? String(g.id),
          name: g.name,
        })),
      }));
      ctx.body = list;
    } catch (err) {
      ctx.status = 500;
      ctx.body = {
        error: {
          message: err instanceof Error ? err.message : "getUsers failed",
        },
      };
    }
  },

  async getGroups(ctx: Context) {
    try {
      const strapi = (global as any).strapi;
      if (!strapi) {
        ctx.status = 500;
        ctx.body = { error: { message: "Server not ready" } };
        return;
      }
      const list = await strapi.db.query("api::group.group").findMany();
      ctx.body = (list || []).map((g: any) => ({
        id: g.id,
        documentId: g.documentId ?? String(g.id),
        name: g.name,
      }));
    } catch (err) {
      ctx.status = 500;
      ctx.body = {
        error: {
          message: err instanceof Error ? err.message : "getGroups failed",
        },
      };
    }
  },

  async updateUserGroups(ctx: Context) {
    const strapi = (global as any).strapi;
    if (!strapi) {
      ctx.status = 500;
      ctx.body = { error: { message: "Server not ready" } };
      return;
    }
    const { id } = ctx.params;
    const { groups: groupDocumentIds } = ctx.request.body as {
      groups?: string[];
    };
    if (!Array.isArray(groupDocumentIds)) {
      ctx.badRequest("groups must be an array of group documentIds");
      return;
    }
    const user = await strapi.db.query("admin::user").findOne({
      where: { id: Number(id) },
      populate: ["groups"],
    });
    if (!user) {
      ctx.notFound("User not found");
      return;
    }
    const groups = await strapi.db.query("api::group.group").findMany({
      where: { documentId: { $in: groupDocumentIds } },
    });
    const groupIds = groups.map((g: any) => g.id);
    await strapi.db.query("admin::user").update({
      where: { id: Number(id) },
      data: { groups: groupIds },
    });
    const updated = await strapi.db.query("admin::user").findOne({
      where: { id: Number(id) },
      populate: ["groups"],
    });
    ctx.body = {
      id: updated.id,
      groups: (updated.groups || []).map((g: any) => ({
        id: g.id,
        documentId: g.documentId,
        name: g.name,
      })),
    };
  },
};
