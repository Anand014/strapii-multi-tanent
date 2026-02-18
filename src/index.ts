import type { Core } from "@strapi/strapi";
import { SEED_GROUPS } from "./seed/group-config";

const docApi = (strapi: Core.Strapi) => (uid: string) =>
  (strapi as any).documents(uid);

async function deleteAllDocuments(strapi: Core.Strapi, uid: string) {
  const api = docApi(strapi)(uid);
  const docs = await api.findMany();
  for (const doc of docs) {
    await api.delete({ documentId: doc.documentId });
  }
}

// When you add the new group schema, add "api::group.group" back here and restore full seed (see docs/RESTORE_GROUPS.md).
const RESET_AND_SEED_UIDS = [
  "api::doc.doc",
  "api::doc-type.doc-type",
] as const;

function canResetAndSeed(strapi: Core.Strapi): boolean {
  for (const uid of RESET_AND_SEED_UIDS) {
    const ct = strapi.contentType(uid as any);
    if (!ct?.attributes) return false;
  }
  return true;
}

async function resetAndSeed(strapi: Core.Strapi) {
  if (!canResetAndSeed(strapi)) {
    strapi.log.info(
      "Skipping reset and seed: one or more of api::doc.doc, api::doc-type.doc-type are not present.",
    );
    return;
  }

  for (const uid of RESET_AND_SEED_UIDS) {
    await deleteAllDocuments(strapi, uid);
  }

  const docTypeApi = docApi(strapi)("api::doc-type.doc-type");
  const docApi_ = docApi(strapi)("api::doc.doc");

  // Seed doc-types and docs without group connections. Restore group creation and connections in docs/RESTORE_GROUPS.md.
  for (const groupConfig of SEED_GROUPS) {
    const docTypeIds: Record<string, string> = {};
    for (const dt of groupConfig.documentTypes) {
      const docType = await docTypeApi.create({
        data: {
          name: dt.name,
          description: dt.description ?? "",
        } as any,
        status: "published",
      });
      docTypeIds[dt.name] = docType.documentId;
    }

    for (const d of groupConfig.documents) {
      const docTypeId = docTypeIds[d.docTypeName];
      if (!docTypeId) continue;
      await docApi_.create({
        data: {
          title: d.title,
          body: d.body ?? "",
          docType: { connect: { documentId: docTypeId } },
        } as any,
        status: "published",
      });
    }
  }
}

// Add "api::group.group" back when you restore the group schema (docs/RESTORE_GROUPS.md).
const RESTRICTED_UIDS = [
  "api::doc.doc",
  "api::doc-type.doc-type",
];

/** Load BU groups from Group content type (roleNames per group). Returns empty if none configured. */
async function getBuGroupsFromDb(
  strapi: Core.Strapi,
): Promise<readonly string[][]> {
  const ct = strapi.contentType("api::group.group" as any);
  if (!ct?.attributes?.roleNames) return [];
  try {
    const api = docApi(strapi)("api::group.group");
    const groups = await api.findMany({
      fields: ["roleNames"],
    } as any);
    const list = (Array.isArray(groups) ? groups : []).map((g: any) =>
      Array.isArray(g?.roleNames)
        ? (g.roleNames as string[]).filter((s): s is string => typeof s === "string")
        : [],
    );
    return list.filter((arr) => arr.length > 0);
  } catch {
    return [];
  }
}

/** Ensure Group documents have roleNames from seed config at bootstrap. Idempotent. */
async function ensureBuGroupsSeeded(strapi: Core.Strapi) {
  const ct = strapi.contentType("api::group.group" as any);
  if (!ct?.attributes?.roleNames) return;
  try {
    const api = docApi(strapi)("api::group.group");
    const groups = await api.findMany({
      fields: ["documentId", "name", "roleNames"],
    } as any);
    const list = Array.isArray(groups) ? groups : [];
    for (const groupConfig of SEED_GROUPS) {
      if (!groupConfig.roleNames?.length) continue;
      const roleNames = [...groupConfig.roleNames];
      const groupName = groupConfig.name;
      const existing = list.find((g: any) => g?.name === groupName);
      if (existing) {
        const current =
          Array.isArray(existing.roleNames) && existing.roleNames.length > 0
            ? existing.roleNames
            : null;
        if (!current) {
          await api.update({
            documentId: existing.documentId,
            data: { roleNames },
          } as any);
        }
      } else {
        await api.create({
          data: {
            name: groupName,
            description: groupConfig.description ?? "",
            roleNames,
          },
          status: "published",
        } as any);
      }
    }
  } catch (e) {
    strapi.log.warn?.("ensureBuGroupsSeeded skipped:", e);
  }
}

/** Returns role names that appear in any BU group that also contains at least one of userRoleNames (case-insensitive). */
function getRoleNamesInSameBus(
  userRoleNames: string[],
  buGroups: readonly string[][],
): string[] {
  const normalized = (name: string) => String(name).toLowerCase();
  const userSet = new Set(userRoleNames.map(normalized));
  const out = new Set<string>();
  for (const group of buGroups) {
    const groupNormalized = new Set(group.map(normalized));
    const userInThisBu = userRoleNames.some((r) => groupNormalized.has(normalized(r)));
    if (userInThisBu) for (const name of group) out.add(name);
  }
  return [...out];
}

function isMultiGroupCollectionType(strapi: Core.Strapi, uid: string): boolean {
  const ct = strapi.contentType(uid as any);
  const enabled = (ct as any)?.pluginOptions?.["multi-group-filter"]?.enabled;
  return enabled === true;
}

function isAdminRequest(ctx: unknown): boolean {
  const path = (ctx as any)?.request?.url?.split("?")[0] ?? "";
  if (path.startsWith("/content-manager") || path.startsWith("/admin"))
    return true;
  return false;
}

/** Get admin user IDs that have any of the given role names. */
async function getAdminUserIdsWithRoles(
  strapi: Core.Strapi,
  roleNames: string[],
): Promise<number[]> {
  if (roleNames.length === 0) return [];
  const roles = await (strapi as any).db.query("admin::role").findMany({
    where: { name: { $in: roleNames } },
    columns: ["id"],
  });
  const roleIds = (roles || []).map((r: any) => r.id).filter(Boolean);
  if (roleIds.length === 0) return [];
  const users = await (strapi as any).db.query("admin::user").findMany({
    where: { roles: { id: { $in: roleIds } } },
    columns: ["id"],
  });
  return (users || []).map((u: any) => u.id).filter(Boolean);
}

export default {
  register({ strapi }: { strapi: Core.Strapi }) {
    // Filter multi-group collection types by creator's BU role (list + findOne).
    (strapi.documents as any).use(
      async (context: any, next: () => Promise<any>) => {
        if (!isMultiGroupCollectionType(strapi, context.uid)) return next();

        const reqCtx = (strapi as any).requestContext?.get?.();
        const koaCtx =
          reqCtx &&
          (typeof (reqCtx as any).ctx !== "undefined"
            ? (reqCtx as any).ctx
            : reqCtx);
        if (!koaCtx || !isAdminRequest(koaCtx)) return next();

        const user = koaCtx.state?.user;
        if (!user) return next();

        const adminUserWithRoles = await (strapi as any).db
          .query("admin::user")
          .findOne({
            where: { id: user.id },
            populate: ["roles"],
          });
        if (!adminUserWithRoles) return next();

        const roles = adminUserWithRoles.roles || [];
        const isSuperAdmin = roles.some(
          (r: any) =>
            r?.code === "strapi-super-admin" || r?.name === "Super Admin",
        );
        if (isSuperAdmin) return next();

        const userRoleNames = (roles as any[]).map((r: any) => r?.name).filter(Boolean);
        const buGroups = await getBuGroupsFromDb(strapi);
        const allowedRoleNames = getRoleNamesInSameBus(
          userRoleNames,
          buGroups,
        );
        const allowedCreatorIds = await getAdminUserIdsWithRoles(
          strapi,
          allowedRoleNames,
        );

        if (context.action === "findMany") {
          context.params = context.params || {};
          const existing = (context.params.filters || {}) as Record<string, unknown>;
          context.params.filters = {
            ...existing,
            ...(allowedCreatorIds.length > 0
              ? { createdBy: { id: { $in: allowedCreatorIds } } }
              : { id: { $eq: -1 } }),
          };
        }

        const result = await next();

        if (context.action === "findOne" && result) {
          const creatorId =
            result.createdBy?.id ??
            (typeof result.createdBy === "number" ? result.createdBy : null);
          if (
            creatorId != null &&
            allowedCreatorIds.length > 0 &&
            !allowedCreatorIds.includes(Number(creatorId))
          ) {
            const err = new Error("Forbidden") as any;
            err.status = 403;
            throw err;
          }
          if (allowedCreatorIds.length === 0 && result != null) {
            const err = new Error("Forbidden") as any;
            err.status = 403;
            throw err;
          }
        }

        return result;
      },
    );

    // Include "name" in Group findMany so relation picker shows TFB/Wholesale instead of documentId.
    (strapi.documents as any).use(
      async (context: any, next: () => Promise<any>) => {
        if (
          context.uid !== "api::group.group" ||
          context.action !== "findMany"
        ) {
          return next();
        }
        context.params = context.params || {};
        const existing = context.params.fields || [];
        context.params.fields = [
          ...new Set([...(Array.isArray(existing) ? existing : []), "name"]),
        ];
        return next();
      },
    );
  },

  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    (global as any).strapi = strapi;
    if (process.env.STRAPI_RESET_AND_SEED === "true") {
      await resetAndSeed(strapi);
      strapi.log.info("Reset and seed completed (STRAPI_RESET_AND_SEED=true).");
    }
    await ensureBuGroupsSeeded(strapi);
  },
};
