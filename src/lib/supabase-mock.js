// Mock Supabase client for local development without a Supabase backend.
// Activated by setting VITE_USE_MOCK=true (see `npm run dev:mock`).

import {
  mockAuthUser,
  mockSession,
  mockUsers,
  mockFlinkProfiles,
  mockSocialLinks,
  mockConnections,
} from "./fixtures";

// Deep clone helper
const clone = (obj) => JSON.parse(JSON.stringify(obj));

// In-memory tables (mutable copies of fixtures)
let tables = {
  users: clone(mockUsers),
  flink_profiles: clone(mockFlinkProfiles),
  social_links: clone(mockSocialLinks),
  connections: clone(mockConnections),
  reserved_handles: [],
  reports: [],
  support_requests: [],
  storefront_settings: [],
  products: [],
  product_collections: [],
  collection_products: [],
  storefront_views: [],
  product_clicks: [],
};

let nextId = 100;
const genId = () => `mock-${++nextId}`;
const genNumericId = () => ++nextId;
// Storefront tables use numeric ids and timestamps like the real schema
const STORE_TABLES = new Set(["products", "product_collections", "storefront_settings", "collection_products"]);

// Auth state
let currentSession = import.meta.env.VITE_MOCK_AUTH === "anonymous"
  ? null
  : clone(mockSession);
const authListeners = new Set();

function notifyAuthListeners(event, session) {
  authListeners.forEach((cb) => cb(event, session));
}

// ---- Query builder that mimics Supabase's chaining API ----

function createQueryBuilder(tableName) {
  let rows = clone(tables[tableName] || []);
  let filters = [];
  let orFilter = null;
  let orderCol = null;
  let orderAsc = true;
  let limitCount = null;
  let isSingle = false;
  let isMaybeSingle = false;
  let selectFields = "*";
  let operation = "select"; // select | insert | update | delete
  let payload = null;
  let conflictCols = ["id"];

  const applyFilters = () => {
    let result = rows;

    if (orFilter) {
      // Simple or() support: "col1.eq.val1,col2.eq.val2"
      const parts = orFilter.split(",");
      result = result.filter((row) =>
        parts.some((part) => {
          const match = part.match(/^(\w+)\.eq\.(.+)$/);
          if (match) return String(row[match[1]]) === match[2];
          return false;
        })
      );
    }

    for (const { col, op, val } of filters) {
      result = result.filter((row) => {
        switch (op) {
          case "eq":
            return String(row[col]) === String(val);
          case "neq":
            return String(row[col]) !== String(val);
          case "in":
            return val.map(String).includes(String(row[col]));
          case "ilike":
            return String(row[col] || "")
              .toLowerCase()
              .includes(val.replace(/%/g, "").toLowerCase());
          default:
            return true;
        }
      });
    }

    if (orderCol) {
      result.sort((a, b) => {
        if (a[orderCol] < b[orderCol]) return orderAsc ? -1 : 1;
        if (a[orderCol] > b[orderCol]) return orderAsc ? 1 : -1;
        return 0;
      });
    }

    if (limitCount != null) {
      result = result.slice(0, limitCount);
    }

    // Resolve foreign-key-style joins in select fields
    result = resolveJoins(tableName, result, selectFields);

    return result;
  };

  // Resolve join syntax like "*, sender:users!connections_sender_id_fkey(id, name, ...)"
  function resolveJoins(table, rows, fields) {
    if (!fields || fields === "*") return rows;

    // Match patterns like: alias:table!fkey(cols)
    const joinPattern = /(\w+):(\w+)![\w]+\(([^)]+)\)/g;
    let match;
    const joins = [];
    while ((match = joinPattern.exec(fields)) !== null) {
      joins.push({
        alias: match[1],
        joinTable: match[2],
        cols: match[3].split(",").map((c) => c.trim()),
      });
    }

    if (joins.length === 0) return rows;

    return rows.map((row) => {
      const newRow = { ...row };
      for (const join of joins) {
        // Figure out which column links to the join table
        const fkCol = join.alias + "_id"; // e.g. sender_id
        const joinedRow = (tables[join.joinTable] || []).find(
          (r) => r.id === row[fkCol]
        );
        if (joinedRow) {
          const picked = {};
          for (const col of join.cols) {
            // Handle nested joins like flink_profiles(handle, bio, location)
            if (col.includes("(")) {
              const nestedMatch = col.match(/(\w+)\(([^)]+)\)/);
              if (nestedMatch) {
                const nestedTable = nestedMatch[1];
                const nestedCols = nestedMatch[2].split(",").map((c) => c.trim());
                const nestedRows = (tables[nestedTable] || []).filter(
                  (r) => r.user_id === joinedRow.id
                );
                picked[nestedTable] = nestedRows.map((nr) => {
                  const p = {};
                  nestedCols.forEach((nc) => (p[nc] = nr[nc]));
                  return p;
                });
              }
            } else {
              picked[col] = joinedRow[col];
            }
          }
          newRow[join.alias] = picked;
        } else {
          newRow[join.alias] = null;
        }
      }
      return newRow;
    });
  }

  const builder = {
    select(fields) {
      selectFields = fields || "*";
      return builder;
    },
    insert(data) {
      operation = "insert";
      payload = Array.isArray(data) ? data : [data];
      return builder;
    },
    update(data) {
      operation = "update";
      payload = data;
      return builder;
    },
    delete() {
      operation = "delete";
      return builder;
    },
    eq(col, val) {
      filters.push({ col, op: "eq", val });
      return builder;
    },
    neq(col, val) {
      filters.push({ col, op: "neq", val });
      return builder;
    },
    ilike(col, val) {
      filters.push({ col, op: "ilike", val });
      return builder;
    },
    in(col, val) {
      filters.push({ col, op: "in", val });
      return builder;
    },
    upsert(data, opts = {}) {
      operation = "upsert";
      payload = Array.isArray(data) ? data : [data];
      conflictCols = (opts.onConflict || "id").split(",").map((c) => c.trim());
      return builder;
    },
    or(expr) {
      orFilter = expr;
      return builder;
    },
    order(col, opts = {}) {
      orderCol = col;
      orderAsc = opts.ascending !== false;
      return builder;
    },
    limit(n) {
      limitCount = n;
      return builder;
    },
    single() {
      isSingle = true;
      return builder;
    },
    maybeSingle() {
      isMaybeSingle = true;
      return builder;
    },
    // Terminal — returns a promise-like thenable
    // Returns a real promise so chained .then() works like supabase-js
    then(onFulfilled, onRejected) {
      return new Promise((resolve, reject) => builder.execute(resolve, reject)).then(onFulfilled, onRejected);
    },
    execute(resolve, reject) {
      try {
        let result;

        switch (operation) {
          case "select": {
            result = applyFilters();
            break;
          }
          case "insert": {
            const now = new Date().toISOString();
            const inserted = payload.map((item) => ({
              id: item.id || (STORE_TABLES.has(tableName) ? genNumericId() : genId()),
              ...(STORE_TABLES.has(tableName) ? { created_at: now, updated_at: now } : {}),
              ...item,
            }));
            tables[tableName] = [...(tables[tableName] || []), ...inserted];
            rows = inserted;
            filters = []; // clear filters for select after insert
            result = selectFields ? inserted : inserted;
            break;
          }
          case "upsert": {
            const now = new Date().toISOString();
            result = payload.map((item) => {
              const table = tables[tableName];
              const idx = table.findIndex((r) => conflictCols.every((c) => String(r[c]) === String(item[c])));
              if (idx !== -1) {
                table[idx] = { ...table[idx], ...item, updated_at: now };
                return table[idx];
              }
              const row = { id: genNumericId(), created_at: now, updated_at: now, ...item };
              table.push(row);
              return row;
            });
            break;
          }
          case "update": {
            const filtered = applyFilters();
            filtered.forEach((match) => {
              const idx = tables[tableName].findIndex((r) => r.id === match.id);
              if (idx !== -1) {
                tables[tableName][idx] = { ...tables[tableName][idx], ...payload };
              }
            });
            // Re-read updated rows
            result = filtered.map((match) => {
              const updated = tables[tableName].find((r) => r.id === match.id);
              return updated || match;
            });
            break;
          }
          case "delete": {
            const toDelete = applyFilters();
            const deleteIds = new Set(toDelete.map((r) => r.id));
            tables[tableName] = tables[tableName].filter(
              (r) => !deleteIds.has(r.id)
            );
            result = toDelete;
            break;
          }
        }

        if (isSingle || isMaybeSingle) {
          if (result.length === 0) {
            if (isMaybeSingle) {
              resolve({ data: null, error: null });
              return;
            }
            resolve({
              data: null,
              error: { message: "Row not found", code: "PGRST116" },
            });
            return;
          }
          resolve({ data: result[0], error: null });
          return;
        }

        resolve({ data: result, error: null });
      } catch (err) {
        if (reject) reject(err);
        else resolve({ data: null, error: { message: err.message } });
      }
    },
  };

  return builder;
}

// ---- Storage mock ----

const storageBuckets = {};

function createStorageBucket(bucketName) {
  if (!storageBuckets[bucketName]) {
    storageBuckets[bucketName] = {};
  }
  return {
    upload(path, file, _opts = {}) {
      // Keep a blob URL so uploaded images actually render in mock mode
      storageBuckets[bucketName][path] =
        typeof URL !== "undefined" && file instanceof Blob ? URL.createObjectURL(file) : true;
      return Promise.resolve({ data: { path }, error: null });
    },
    getPublicUrl(path) {
      const stored = storageBuckets[bucketName][path];
      return {
        data: { publicUrl: typeof stored === "string" ? stored : `/mock-storage/${bucketName}/${path}` },
      };
    },
    list(path = "") {
      const prefix = path ? `${path}/` : "";
      const data = Object.keys(storageBuckets[bucketName])
        .filter((objectPath) => objectPath.startsWith(prefix))
        .map((objectPath) => objectPath.slice(prefix.length))
        .filter((name) => name && !name.includes("/"))
        .map((name) => ({ id: name, name }));
      return Promise.resolve({ data, error: null });
    },
    remove(paths) {
      paths.forEach((path) => delete storageBuckets[bucketName][path]);
      return Promise.resolve({ data: paths.map((path) => ({ name: path })), error: null });
    },
  };
}

// ---- Storefront RPCs (same rules as supabase/migrations/004_creator_storefront.sql) ----

function storefrontIsPublic(userId) {
  const profile = tables.flink_profiles.find((p) => p.user_id === userId);
  const settings = tables.storefront_settings.find((s) => s.user_id === userId);
  return Boolean(profile && !profile.is_private && settings?.is_enabled);
}

function mockStorefrontRpc(name, params) {
  const now = Date.now();
  const within = (iso, ms) => now - new Date(iso).getTime() < ms;

  if (name === "record_storefront_view") {
    const profile = tables.flink_profiles.find((p) => String(p.id) === String(params.p_profile_id));
    const visitor = params.p_visitor_id;
    const dup = tables.storefront_views.some(
      (v) => v.visitor_id === visitor && v.profile_id === profile?.id && within(v.viewed_at, 30 * 60_000)
    );
    if (visitor && profile && storefrontIsPublic(profile.user_id) && !dup) {
      tables.storefront_views.push({
        id: genNumericId(), profile_id: profile.id, visitor_id: visitor,
        referrer: params.p_referrer || null, viewed_at: new Date().toISOString(),
      });
    }
    return { data: null, error: null };
  }

  if (name === "record_product_click") {
    const product = tables.products.find((p) => String(p.id) === String(params.p_product_id));
    if (!product || !product.is_published || !storefrontIsPublic(product.user_id)) return { data: [], error: null };
    const type = product.product_type === "affiliate" ? "affiliate" : "regular";
    const url = type === "affiliate" ? product.affiliate_url : product.product_url;
    const collection = tables.product_collections.find((c) => String(c.id) === String(params.p_collection_id));
    const inCollection = collection?.is_published && tables.collection_products.some(
      (cp) => cp.collection_id === collection.id && cp.product_id === product.id
    );
    const visitor = params.p_visitor_id;
    const dup = tables.product_clicks.some(
      (c) => c.visitor_id === visitor && c.product_id === product.id && within(c.clicked_at, 30_000)
    );
    if (visitor && !dup) {
      tables.product_clicks.push({
        id: genNumericId(), product_id: product.id,
        profile_id: tables.flink_profiles.find((p) => p.user_id === product.user_id)?.id,
        collection_id: inCollection ? collection.id : null, visitor_id: visitor,
        referrer: params.p_referrer || null, destination_type: type, clicked_at: new Date().toISOString(),
      });
    }
    return { data: [{ redirect_url: url, link_type: type }], error: null };
  }

  if (name === "get_storefront_analytics") {
    const userId = currentSession?.user?.id;
    if (!userId) return { data: null, error: { message: "permission denied" } };
    const profileId = tables.flink_profiles.find((p) => p.user_id === userId)?.id;
    const inRange = (iso) => iso >= params.p_start && iso < params.p_end;
    const views = tables.storefront_views.filter((v) => v.profile_id === profileId && inRange(v.viewed_at));
    const clicks = tables.product_clicks.filter((c) => c.profile_id === profileId && inRange(c.clicked_at));
    const group = (rows, key) => Object.values(rows.reduce((acc, r) => {
      if (r[key] == null) return acc;
      const g = (acc[r[key]] ||= { [key]: r[key], clicks: 0, visitors: new Set() });
      g.clicks += 1;
      g.visitors.add(r.visitor_id);
      return acc;
    }, {})).map(({ visitors, ...g }) => ({ ...g, unique_clicks: visitors.size })).sort((a, b) => b.clicks - a.clicks);
    const daily = {};
    views.forEach((v) => { const d = v.viewed_at.slice(0, 10); (daily[d] ||= { day: d, views: 0, clicks: 0 }).views += 1; });
    clicks.forEach((c) => { const d = c.clicked_at.slice(0, 10); (daily[d] ||= { day: d, views: 0, clicks: 0 }).clicks += 1; });
    return {
      data: {
        total_views: views.length,
        unique_visitors: new Set(views.map((v) => v.visitor_id)).size,
        total_clicks: clicks.length,
        unique_clickers: new Set(clicks.map((c) => c.visitor_id)).size,
        products: group(clicks, "product_id"),
        collections: group(clicks, "collection_id"),
        daily: Object.values(daily).sort((a, b) => a.day.localeCompare(b.day)),
      },
      error: null,
    };
  }

  return null;
}

// ---- Mock Supabase client ----

export const supabase = {
  from(table) {
    return createQueryBuilder(table);
  },

  storage: {
    from(bucket) {
      return createStorageBucket(bucket);
    },
  },

  async rpc(functionName, params = {}) {
    if (functionName === "upsert_social_links") {
      if (!currentSession?.user || currentSession.user.id !== params.p_user_id) {
        return { data: null, error: { message: "Not authorized" } };
      }

      tables.social_links = tables.social_links.filter(
        (link) => link.user_id !== params.p_user_id
      );
      const links = Array.isArray(params.p_links) ? params.p_links : [];
      tables.social_links.push(
        ...links
          .filter((link) => link.url)
          .map((link) => ({
            id: genId(),
            user_id: params.p_user_id,
            ...clone(link),
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }))
      );
      return { data: null, error: null };
    }

    if (functionName === "delete_user_account") {
      const userId = currentSession?.user?.id;
      if (!userId) {
        return { data: null, error: { message: "Not authorized" } };
      }
      tables.users = tables.users.filter((row) => row.id !== userId);
      tables.flink_profiles = tables.flink_profiles.filter((row) => row.user_id !== userId);
      tables.social_links = tables.social_links.filter((row) => row.user_id !== userId);
      currentSession = null;
      notifyAuthListeners("SIGNED_OUT", null);
      return { data: null, error: null };
    }

    if (functionName === "submit_support_request") {
      const userId = currentSession?.user?.id;
      if (!userId) {
        return { data: null, error: { message: "Not authorized" } };
      }
      const cutoff = Date.now() - 60_000;
      const submittedRecently = tables.support_requests.some(
        (request) =>
          request.user_id === userId &&
          new Date(request.created_at).getTime() > cutoff
      );
      if (submittedRecently) {
        return {
          data: null,
          error: { message: "Please wait before sending another message" },
        };
      }
      const request = {
        id: genId(),
        user_id: userId,
        category: params.p_type,
        subject: params.p_subject,
        message: params.p_message,
        priority: params.p_priority || "medium",
        status: "open",
        created_at: new Date().toISOString(),
      };
      tables.support_requests.push(request);
      return { data: request.id, error: null };
    }

    const storeRpc = mockStorefrontRpc(functionName, params);
    if (storeRpc) return storeRpc;

    return {
      data: null,
      error: { message: `Mock RPC not implemented: ${functionName}` },
    };
  },

  auth: {
    async getSession() {
      return { data: { session: currentSession }, error: null };
    },

    async getUser() {
      return currentSession
        ? { data: { user: currentSession.user }, error: null }
        : { data: { user: null }, error: { message: "Not authenticated" } };
    },

    async signUp({ email, password: _password, options }) {
      const newUser = {
        ...clone(mockAuthUser),
        id: genId(),
        email,
        user_metadata: { ...mockAuthUser.user_metadata, ...options?.data },
      };
      const session = { ...clone(mockSession), user: newUser };
      currentSession = session;
      notifyAuthListeners("SIGNED_UP", session);
      return { data: { user: newUser, session }, error: null };
    },

    async signInWithPassword({ email, password: _password }) {
      // Accept any credentials in mock mode
      const matchedUser = tables.users.find((u) => u.email === email);
      const authUser = matchedUser
        ? { ...clone(mockAuthUser), id: matchedUser.id, email: matchedUser.email }
        : clone(mockAuthUser);
      const session = { ...clone(mockSession), user: authUser };
      currentSession = session;
      notifyAuthListeners("SIGNED_IN", session);
      return { data: { user: authUser, session }, error: null };
    },

    async signInWithOAuth({ provider: _provider, options: _options }) {
      // Simulate OAuth by signing in as the demo user
      currentSession = clone(mockSession);
      notifyAuthListeners("SIGNED_IN", currentSession);
      return { data: { url: null }, error: null };
    },

    async signOut() {
      currentSession = null;
      notifyAuthListeners("SIGNED_OUT", null);
      return { error: null };
    },

    async resetPasswordForEmail(email, _options) {
      console.log("[Mock] Password reset email would be sent to:", email);
      return { data: {}, error: null };
    },

    async updateUser({ password: _password }) {
      console.log("[Mock] Password updated");
      return { data: { user: currentSession?.user }, error: null };
    },

    onAuthStateChange(callback) {
      authListeners.add(callback);
      // Immediately fire with current session
      setTimeout(() => {
        if (currentSession) {
          callback("SIGNED_IN", currentSession);
        }
      }, 0);
      return {
        data: {
          subscription: {
            unsubscribe() {
              authListeners.delete(callback);
            },
          },
        },
      };
    },
  },
};
