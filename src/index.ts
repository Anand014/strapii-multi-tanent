import type { Core } from "@strapi/strapi";
import { SEED_GROUPS } from "./seed/group-config";

const docApi = (strapi: Core.Strapi) => (uid: string) => (strapi as any).documents(uid);

async function deleteAllDocuments(strapi: Core.Strapi, uid: string) {
  const api = docApi(strapi)(uid);
  const docs = await api.findMany();
  for (const doc of docs) {
    await api.delete({ documentId: doc.documentId });
  }
}

async function resetAndSeed(strapi: Core.Strapi) {
  const uids = [
    "api::doc.doc",
    "api::doc-type.doc-type",
    "api::group.group",
  ] as const;

  for (const uid of uids) {
    await deleteAllDocuments(strapi, uid);
  }

  const groupApi = docApi(strapi)("api::group.group");
  const docTypeApi = docApi(strapi)("api::doc-type.doc-type");
  const docApi_ = docApi(strapi)("api::doc.doc");

  for (const groupConfig of SEED_GROUPS) {
    const group = await groupApi.create({
      data: {
        name: groupConfig.name,
        description: groupConfig.description ?? "",
      },
    });

    const docTypeIds: Record<string, string> = {};
    for (const dt of groupConfig.documentTypes) {
      const docType = await docTypeApi.create({
        data: {
          name: dt.name,
          description: dt.description ?? "",
          groups: { connect: [{ documentId: group.documentId }] },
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
          groups: { connect: [{ documentId: group.documentId }] },
        } as any,
        status: "published",
      });
    }
  }
}

const RESTRICTED_UIDS = ["api::doc.doc", "api::doc-type.doc-type", "api::group.group"];

const CONTENT_API_RESTRICTED_PREFIXES = ["/api/groups", "/api/docs", "/api/doc-types"];

function isAdminRequest(ctx: any): boolean {
  const path = ctx?.request?.url?.split("?")[0] ?? "";
  if (path.startsWith("/content-manager") || path.startsWith("/admin")) return true;
  return CONTENT_API_RESTRICTED_PREFIXES.some((prefix) => path.startsWith(prefix));
}

export default {
  register({ strapi }: { strapi: Core.Strapi }) {
    const adminUser = strapi.contentType("admin::user" as any);
    if (adminUser?.attributes) {
      (adminUser.attributes as any).groups = {
        type: "relation",
        relation: "manyToMany",
        target: "api::group.group",
        inversedBy: "adminUsers",
      };
    }

    (strapi.documents as any).use(async (context: any, next: () => Promise<any>) => {
      if (!RESTRICTED_UIDS.includes(context.uid)) return next();

      const reqCtx = (strapi as any).requestContext?.get?.();
      const koaCtx = reqCtx && (typeof (reqCtx as any).ctx !== "undefined" ? (reqCtx as any).ctx : reqCtx);
      if (!koaCtx || !isAdminRequest(koaCtx)) {
        if (process.env.DEBUG_GROUP_FILTER) {
          strapi.log.debug?.("[group-filter] skip: no koaCtx or not admin request");
        }
        return next();
      }

      const user = koaCtx.state?.user;
      if (!user) {
        if (process.env.DEBUG_GROUP_FILTER) {
          strapi.log.debug?.("[group-filter] skip: no ctx.state.user");
        }
        return next();
      }

      const adminUserWithMeta = await (strapi as any).db.query("admin::user").findOne({
        where: { id: user.id },
        populate: ["groups", "roles"],
      });
      if (!adminUserWithMeta) return next();

      const roles = adminUserWithMeta.roles || [];
      const isSuperAdmin = roles.some((r: any) => r?.code === "strapi-super-admin" || r?.name === "Super Admin");
      if (isSuperAdmin) return next();

      const groups = adminUserWithMeta.groups || [];
      const groupDocIds = groups.map((g: any) => g.documentId ?? g.id).filter(Boolean);
      if (process.env.DEBUG_GROUP_FILTER) {
        strapi.log.debug?.(`[group-filter] apply uid=${context.uid} action=${context.action} groupDocIds=${groupDocIds.length}`);
      }

      if (groupDocIds.length === 0) {
        if (context.action === "findMany") {
          context.params = context.params || {};
          context.params.filters = { ...(context.params.filters || {}), id: { $eq: -1 } };
        }
        const result = await next();
        if (context.action === "findOne" && result) {
          const err = new Error("Forbidden") as any;
          err.status = 403;
          throw err;
        }
        return result;
      }

      if (context.action === "findMany") {
        context.params = context.params || {};
        const existing = (context.params.filters || {}) as Record<string, unknown>;
        context.params.filters = {
          ...existing,
          groups: { documentId: { $in: groupDocIds } },
        };
      }

      const result = await next();

      if (context.action === "findOne" && result) {
        const docGroups = result.groups || [];
        const docGroupIdentifiers = new Set<string>();
        for (const g of docGroups) {
          if (g?.documentId != null) docGroupIdentifiers.add(String(g.documentId));
          if (g?.id != null) docGroupIdentifiers.add(String(g.id));
        }
        const hasAccess = groupDocIds.some(
          (id) => docGroupIdentifiers.has(String(id))
        );
        if (!hasAccess) {
          const err = new Error("Forbidden") as any;
          err.status = 403;
          throw err;
        }
      }

      return result;
    });
  },

  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    (global as any).strapi = strapi;
    if (process.env.STRAPI_RESET_AND_SEED === "true") {
      await resetAndSeed(strapi);
      strapi.log.info("Reset and seed completed (STRAPI_RESET_AND_SEED=true).");
    }
  },
};
