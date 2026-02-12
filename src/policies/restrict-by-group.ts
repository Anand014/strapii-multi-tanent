import type { Context } from "koa";

const restrictByGroup = async (ctx: Context, next: () => Promise<unknown>) => {
  const user = ctx.state.user;

  // No authenticated user -> forbid
  if (!user) {
    ctx.unauthorized("You must be authenticated to access this resource");
    return;
  }

  const strapi = (global as any).strapi;

  // Load the user with groups populated
  const fullUser = await strapi
    .query("plugin::users-permissions.user")
    .findOne({
      where: { id: user.id },
      populate: ["groups"],
    });

  const userGroupIds: number[] =
    fullUser?.groups?.map((g: { id: number }) => g.id) ?? [];

  // If user has no groups, they see nothing
  if (!userGroupIds.length) {
    // For list, return empty; for single, 403
    if (ctx.request.method === "GET" && !ctx.params.id) {
      ctx.body = {
        data: [],
        meta: { pagination: { page: 1, pageSize: 25, pageCount: 1, total: 0 } },
      };
      return;
    }

    ctx.forbidden("You are not allowed to access this resource");
    return;
  }

  // For collection queries, inject filter on groups
  // For collection queries, inject filter on groups
  if (ctx.request.method === "GET" && !ctx.params.id) {
    const filters =
      ((ctx.query as any).filters as Record<string, unknown> | undefined) ?? {};

    (ctx.query as any).filters = {
      ...(filters as Record<string, unknown>),
      groups: {
        id: {
          $in: userGroupIds,
        },
      },
    };

    await next();
    return;
  }

  // For single record, check membership after controller ran
  await next();

  const data = (ctx.body as any)?.data;
  if (!data) {
    return;
  }

  const entryGroups = Array.isArray(data.attributes?.groups?.data)
    ? data.attributes.groups.data
    : [];

  const hasAccess = entryGroups.some((g: any) => userGroupIds.includes(g.id));

  if (!hasAccess) {
    ctx.forbidden("You are not allowed to access this resource");
  }
};

export default restrictByGroup;
