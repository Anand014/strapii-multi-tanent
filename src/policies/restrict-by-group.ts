/**
 * Stubbed: group filtering disabled until user content type has a groups relation again.
 * Restore full logic from git history or docs/RESTORE_GROUPS.md (§7) when you add the new group schema.
 */
import type { Context } from "koa";

const restrictByGroup = async (ctx: Context, next: () => Promise<unknown>) => {
  await next();
};

export default restrictByGroup;
