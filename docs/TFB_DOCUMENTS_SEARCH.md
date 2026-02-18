# TFB Documents Search — Full-Text Search Options

This document describes how to search `tfb_documents` so that a single search term matches **title**, **description**, or **any other string field** (contains, case-insensitive). Two approaches are covered: a custom backend `?term=` API (Option A) and client-built Strapi filters (Option B).

---

## Goal

- **Endpoint:** `GET /api/tfb-documents?term=test`
- **Behavior:** Return all documents where `"test"` appears in **title**, **description**, or any other searchable string field (i.e. “contains” across the whole document for those fields).

---

## Option A: Custom Controller with `?term=` (Recommended)

Add a custom `find` in the tfb-document controller that reads `term` from the query and builds a Strapi `$or` filter with `$containsi` for every searchable string attribute. Existing query params (pagination, sort, etc.) and any global filters (e.g. group/creator in `src/index.ts`) continue to apply.

### 1. Define searchable attributes

Choose which string-like fields are included in “search everywhere”. The current implementation uses only **TestField** (the only string field in the schema). When you add `title` and `description`, add them to `SEARCHABLE_ATTRIBUTES` in the controller. For example:

- `title` (string)
- `description` (string or text)
- `TestField` (string)
- Any other short/long text or string attributes you add later.

Rich text (Blocks) and JSON are not included in this list unless you add custom DB-level search (see “Beyond string fields” below).

### 2. Override the controller

Replace or extend the tfb-document controller so that when `term` is present, it merges an `$or` + `$containsi` filter into the request, then calls the core `find`.

**File:** `src/api/tfb-document/controllers/tfb-document.ts`

```ts
/**
 * tfb-document controller
 */

import { factories } from '@strapi/strapi';

// Fields that are searched when ?term= is used (string-like attributes only).
const SEARCHABLE_ATTRIBUTES = ['title', 'description', 'TestField'];

export default factories.createCoreController(
  'api::tfb-document.tfb-document',
  ({ strapi }) => ({
    async find(ctx) {
      const { term, ...restQuery } = ctx.query || {};
      const searchTerm =
        typeof term === 'string' ? term.trim() : Array.isArray(term) ? term[0]?.trim() : '';

      if (searchTerm) {
        ctx.query = {
          ...restQuery,
          filters: {
            ...(typeof restQuery.filters === 'object' && restQuery.filters !== null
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
```

- **Merge with existing filters:** Any `ctx.query.filters` from the client (e.g. `filters[publishedAt][$notNull]=true`) are preserved and combined with the new `$or` (Strapi will AND them together).
- **Pagination/sort:** `restQuery` still includes `page`, `pageSize`, `sort`, etc., so they work as usual.
- **Group/creator:** Your global middleware in `src/index.ts` that adds `createdBy` (or other) filters still runs before the controller, so access control remains.

### 3. Usage

```http
GET /api/tfb-documents?term=test
GET /api/tfb-documents?term=test&page=1&pageSize=10
GET /api/tfb-documents?term=test&sort=title:asc
```

Only documents where at least one of `title`, `description`, or `TestField` contains `"test"` (case-insensitive) are returned.

### 4. When you add new string fields

Add the new attribute name to `SEARCHABLE_ATTRIBUTES`:

```ts
const SEARCHABLE_ATTRIBUTES = ['title', 'description', 'TestField', 'summary', 'tags'];
```

No other change is required.

### 5. How to test

1. **Start the app:** `npm run develop`
2. **Create sample data:** In Strapi Admin → Content Manager → TFB Document, create two documents: one with `TestField` containing the word **test** (e.g. `"this is a test"`), and one without (e.g. `"hello world"`). Publish both.
3. **Call the API:**
   - With search: `curl -s "http://localhost:1337/api/tfb-documents?term=test"` — expect only the document whose `TestField` contains "test" (case-insensitive).
   - Without search: `curl -s "http://localhost:1337/api/tfb-documents"` — expect all published documents (subject to permissions).
   - Empty term: `curl -s "http://localhost:1337/api/tfb-documents?term="` — same as without `term`.
4. **If you get 403:** The API may require authentication. Send a valid JWT: `curl -H "Authorization: Bearer YOUR_JWT" "http://localhost:1337/api/tfb-documents?term=test"`. Get the token from Admin (e.g. login and copy from the network tab, or create an API token in Settings → API Tokens).

---

## Option B: Client-Built Filters (No Backend Change)

You can get the same “contains in title or description or …” behavior without a custom controller by having the client send Strapi’s filter syntax explicitly. There is no single `?term=test`; the client builds a `$or` of `$containsi` for each field.

### 1. Strapi filter syntax

- **One field contains (case-insensitive):**  
  `filters[title][$containsi]=test`
- **OR across fields:**  
  `filters[$or][0][title][$containsi]=test&filters[$or][1][description][$containsi]=test&...`

Strapi expects `$or` to be an array of conditions (indexed by `0`, `1`, `2`, …).

### 2. URL examples

Search for `"test"` in `title`, `description`, or `TestField`:

```text
GET /api/tfb-documents?filters[$or][0][title][$containsi]=test&filters[$or][1][description][$containsi]=test&filters[$or][2][TestField][$containsi]=test
```

With pagination and sort:

```text
GET /api/tfb-documents?filters[$or][0][title][$containsi]=test&filters[$or][1][description][$containsi]=test&filters[$or][2][TestField][$containsi]=test&page=1&pageSize=10&sort=publishedAt:desc
```

### 3. Building the query in code (JavaScript/TypeScript)

```ts
const searchableAttributes = ['title', 'description', 'TestField'];
const term = 'test';

const params = new URLSearchParams();

searchableAttributes.forEach((attr, i) => {
  params.set(`filters[$or][${i}][${attr}][$containsi]`, term);
});
params.set('page', '1');
params.set('pageSize', '10');

const url = `/api/tfb-documents?${params.toString()}`;
// GET /api/tfb-documents?filters%5B%24or%5D%5B0%5D%5Btitle%5D%5B%24containsi%5D=test&...
fetch(url);
```

Or with a small helper:

```ts
function buildTfbDocumentSearchQuery(term: string, page = 1, pageSize = 10) {
  const searchableAttributes = ['title', 'description', 'TestField'];
  const params: Record<string, string> = {
    page: String(page),
    pageSize: String(pageSize),
  };
  searchableAttributes.forEach((attr, i) => {
    params[`filters[$or][${i}][${attr}][$containsi]`] = term;
  });
  return new URLSearchParams(params).toString();
}

const query = buildTfbDocumentSearchQuery('test');
fetch(`/api/tfb-documents?${query}`);
```

### 4. Pros and cons

- **Pros:** No backend changes; works with current Strapi REST API; full control over which fields are in the OR.
- **Cons:** No single `?term=test`; client must know and maintain the list of searchable fields and the filter structure; URLs can get long.

---

## Comparison

| Aspect              | Option A (Custom controller)     | Option B (Client filters)        |
|---------------------|-----------------------------------|-----------------------------------|
| API shape           | `?term=test`                      | `?filters[$or][0][...]=...`       |
| Backend change      | Yes (override `find`)             | No                                |
| Field list          | Centralized in controller         | In each client                    |
| Pagination/sort     | Same as today                     | Same as today                     |
| Group/creator rules | Applied by existing middleware    | Applied by existing middleware    |

---

## Beyond string fields (Rich text Blocks / JSON)

- **String, Short text, Long text, Rich text (Markdown):** Both options above apply; use the field name in `SEARCHABLE_ATTRIBUTES` or in the client `$or`.
- **Rich text (Blocks) / JSON:** Stored as JSON. Strapi’s default filters do not search inside JSON. To include “anywhere in file” for these:
  - Use DB-specific features (e.g. PostgreSQL `jsonb_path_query` or full-text search on a generated text column), or
  - Add a custom service/route that runs a raw or Knex query and then returns Strapi-shaped results.

That advanced behavior is out of scope for this doc; the two options here cover **title, description, and all other string-like fields** with a simple “contains” search.
