import crypto from 'crypto';
import { pool } from '../config/mysql.js';

const generateObjectId = () => crypto.randomBytes(12).toString('hex');

const toMysqlDateTime = (val) => {
  if (!val) return null;
  const d = val instanceof Date ? val : new Date(val);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 19).replace('T', ' ');
};

const getByPath = (obj, pathStr) => {
  if (!obj || !pathStr) return undefined;
  if (!pathStr.includes('.')) return obj[pathStr];
  return pathStr.split('.').reduce((acc, part) => (acc != null ? acc[part] : undefined), obj);
};

const matchCondition = (docVal, cond) => {
  if (cond instanceof RegExp) {
    if (Array.isArray(docVal)) return docVal.some((v) => cond.test(String(v)));
    return docVal != null && cond.test(String(docVal));
  }

  if (cond !== null && typeof cond === 'object' && !Array.isArray(cond) && !(cond instanceof Date)) {
    const keys = Object.keys(cond);
    if (keys.some((k) => k.startsWith('$'))) {
      for (const op of keys) {
        const target = cond[op];
        if (op === '$regex') {
          const flags = cond.$options || '';
          const re = target instanceof RegExp ? target : new RegExp(target, flags);
          if (Array.isArray(docVal)) {
            if (!docVal.some((v) => re.test(String(v)))) return false;
          } else if (docVal == null || !re.test(String(docVal))) {
            return false;
          }
        } else if (op === '$options') {
          continue;
        } else if (op === '$in') {
          const list = Array.isArray(target) ? target : [];
          if (Array.isArray(docVal)) {
            if (!docVal.some((v) => list.some((t) => String(t) === String(v)))) return false;
          } else if (!list.some((t) => String(t) === String(docVal))) {
            return false;
          }
        } else if (op === '$nin') {
          const list = Array.isArray(target) ? target : [];
          if (Array.isArray(docVal)) {
            if (docVal.some((v) => list.some((t) => String(t) === String(v)))) return false;
          } else if (list.some((t) => String(t) === String(docVal))) {
            return false;
          }
        } else if (op === '$ne') {
          if (Array.isArray(docVal)) {
            if (docVal.some((v) => v === target)) return false;
          } else if (docVal === target || (target === null && docVal == null)) {
            return false;
          }
        } else if (op === '$gt') {
          if (!(docVal > target)) return false;
        } else if (op === '$gte') {
          if (!(docVal >= target)) return false;
        } else if (op === '$lt') {
          if (!(docVal < target)) return false;
        } else if (op === '$lte') {
          if (!(docVal <= target)) return false;
        } else if (op === '$exists') {
          const exists = docVal !== undefined && docVal !== null;
          if (Boolean(target) !== exists) return false;
        }
      }
      return true;
    }
  }

  if (Array.isArray(docVal)) {
    return docVal.some((v) => String(v) === String(cond));
  }
  if (cond === null) return docVal === null || docVal === undefined;
  return docVal === cond || (typeof docVal === 'number' && String(docVal) === String(cond));
};

const matchesFilter = (doc, filter = {}) => {
  if (!filter || Object.keys(filter).length === 0) return true;
  for (const [key, val] of Object.entries(filter)) {
    if (key === '$and') {
      if (!Array.isArray(val) || !val.every((sub) => matchesFilter(doc, sub))) return false;
    } else if (key === '$or') {
      if (!Array.isArray(val) || !val.some((sub) => matchesFilter(doc, sub))) return false;
    } else if (key === '$nor') {
      if (Array.isArray(val) && val.some((sub) => matchesFilter(doc, sub))) return false;
    } else {
      const docVal = getByPath(doc, key);
      if (!matchCondition(docVal, val)) return false;
    }
  }
  return true;
};

const applySort = (docs, sortSpec) => {
  if (!sortSpec) return docs;
  const entries = typeof sortSpec === 'string'
    ? sortSpec.trim().split(/\s+/).map((s) => (s.startsWith('-') ? [s.slice(1), -1] : [s, 1]))
    : Object.entries(sortSpec);

  return [...docs].sort((a, b) => {
    for (const [field, dir] of entries) {
      const va = getByPath(a, field);
      const vb = getByPath(b, field);
      if (va === vb) continue;
      if (va == null) return 1 * dir;
      if (vb == null) return -1 * dir;
      if (va instanceof Date || vb instanceof Date) {
        const ta = new Date(va).getTime();
        const tb = new Date(vb).getTime();
        if (ta !== tb) return (ta < tb ? -1 : 1) * dir;
        continue;
      }
      if (typeof va === 'number' && typeof vb === 'number') {
        return (va - vb) * dir;
      }
      const sa = String(va).toLowerCase();
      const sb = String(vb).toLowerCase();
      if (sa !== sb) return (sa < sb ? -1 : 1) * dir;
    }
    return 0;
  });
};

const applySelect = (doc, selectSpec) => {
  if (!selectSpec || !doc) return doc;
  const parts = typeof selectSpec === 'string' ? selectSpec.trim().split(/\s+/) : Object.keys(selectSpec);
  const excludes = parts.filter((p) => p.startsWith('-')).map((p) => p.slice(1));
  const includes = parts.filter((p) => !p.startsWith('-'));

  const copy = { ...doc };
  if (includes.length > 0) {
    const out = { _id: copy._id };
    for (const f of includes) {
      if (copy[f] !== undefined) out[f] = copy[f];
    }
    return out;
  }
  for (const f of excludes) {
    delete copy[f];
  }
  return copy;
};

class QueryBuilder {
  constructor(executor, isSingle = false) {
    this._executor = executor;
    this._isSingle = isSingle;
    this._sort = null;
    this._limit = null;
    this._skip = 0;
    this._select = null;
    this._lean = false;
  }
  sort(s) { this._sort = s; return this; }
  limit(n) { this._limit = Number(n); return this; }
  skip(n) { this._skip = Number(n); return this; }
  select(s) { this._select = s; return this; }
  lean() { this._lean = true; return this; }
  exec() {
    return this._executor({
      sort: this._sort,
      limit: this._limit,
      skip: this._skip,
      select: this._select,
      lean: this._lean,
      isSingle: this._isSingle
    });
  }
  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }
}

export function createMySQLModel({
  table,
  columns,
  jsonFields = [],
  booleanFields = [],
  dateFields = ['createdAt', 'updatedAt'],
  defaults = {},
  beforeSave = null,
  methods = {}
}) {
  const jsonSet = new Set(jsonFields);
  const boolSet = new Set(booleanFields);
  const dateSet = new Set(dateFields);
  const colSet = new Set(columns);

  const deserializeRow = (row) => {
    if (!row) return null;
    const obj = {};
    for (const col of columns) {
      let val = row[col];
      if (val === undefined) continue;
      if (jsonSet.has(col)) {
        if (typeof val === 'string') {
          try { val = JSON.parse(val); } catch { /* keep raw */ }
        }
      } else if (boolSet.has(col)) {
        val = Boolean(val);
      } else if (dateSet.has(col) && val != null) {
        val = val instanceof Date ? val : new Date(val);
      }
      obj[col] = val;
    }
    return wrapDoc(obj);
  };

  const serializeDoc = (doc) => {
    const cols = [];
    const vals = [];
    for (const col of columns) {
      if (doc[col] === undefined) continue;
      let val = doc[col];
      if (jsonSet.has(col)) {
        val = val === null ? null : JSON.stringify(val);
      } else if (boolSet.has(col)) {
        val = val ? 1 : 0;
      } else if (dateSet.has(col)) {
        val = toMysqlDateTime(val);
      }
      cols.push(col);
      vals.push(val);
    }
    return { cols, vals };
  };

  const wrapDoc = (raw) => {
    if (!raw) return null;
    const doc = { ...raw };
    Object.defineProperty(doc, 'toObject', {
      value: () => ({ ...doc }),
      enumerable: false
    });
    Object.defineProperty(doc, 'save', {
      value: async () => {
        if (beforeSave) await beforeSave(doc, false);
        doc.updatedAt = new Date();
        if (!doc.createdAt) doc.createdAt = new Date();
        if (!doc._id) doc._id = generateObjectId();
        const { cols, vals } = serializeDoc(doc);
        const colNames = cols.map((c) => `\`${c}\``).join(', ');
        const placeholders = cols.map(() => '?').join(', ');
        const updates = cols.filter((c) => c !== '_id').map((c) => `\`${c}\` = VALUES(\`${c}\`)`).join(', ');
        await pool.execute(
          `INSERT INTO \`${table}\` (${colNames}) VALUES (${placeholders}) ON DUPLICATE KEY UPDATE ${updates}`,
          vals
        );
        return doc;
      },
      enumerable: false
    });
    for (const [mName, mFn] of Object.entries(methods)) {
      Object.defineProperty(doc, mName, {
        value: (...args) => mFn.apply(doc, args),
        enumerable: false
      });
    }
    return doc;
  };

  class ModelClass {
    constructor(data = {}) {
      const merged = { ...defaults, ...data };
      if (!merged._id) merged._id = generateObjectId();
      if (!merged.createdAt) merged.createdAt = new Date();
      if (!merged.updatedAt) merged.updatedAt = new Date();
      Object.assign(this, wrapDoc(merged));
    }
    async save() {
      if (beforeSave) await beforeSave(this, true);
      this.updatedAt = new Date();
      const { cols, vals } = serializeDoc(this);
      const colNames = cols.map((c) => `\`${c}\``).join(', ');
      const placeholders = cols.map(() => '?').join(', ');
      const updates = cols.filter((c) => c !== '_id').map((c) => `\`${c}\` = VALUES(\`${c}\`)`).join(', ');
      await pool.execute(
        `INSERT INTO \`${table}\` (${colNames}) VALUES (${placeholders}) ON DUPLICATE KEY UPDATE ${updates}`,
        vals
      );
      return this;
    }
  }

  const fetchAll = async () => {
    const [rows] = await pool.execute(`SELECT * FROM \`${table}\``);
    return rows.map(deserializeRow);
  };

  ModelClass.find = (filter = {}) => new QueryBuilder(async (opts) => {
    let docs = await fetchAll();
    docs = docs.filter((d) => matchesFilter(d, filter));
    if (opts.sort) docs = applySort(docs, opts.sort);
    if (opts.skip) docs = docs.slice(opts.skip);
    if (opts.limit != null) docs = docs.slice(0, opts.limit);
    if (opts.select) docs = docs.map((d) => applySelect(d, opts.select));
    return docs;
  });

  ModelClass.findOne = (filter = {}) => new QueryBuilder(async (opts) => {
    // Fast path for simple single-column equality
    const keys = Object.keys(filter);
    if (keys.length === 1 && colSet.has(keys[0]) && typeof filter[keys[0]] === 'string' && !opts.sort) {
      const [rows] = await pool.execute(`SELECT * FROM \`${table}\` WHERE \`${keys[0]}\` = ? LIMIT 1`, [filter[keys[0]]]);
      if (rows.length === 0) return null;
      let doc = deserializeRow(rows[0]);
      if (opts.select) doc = applySelect(doc, opts.select);
      return doc;
    }
    let docs = (await fetchAll()).filter((d) => matchesFilter(d, filter));
    if (opts.sort) docs = applySort(docs, opts.sort);
    let doc = docs[0] || null;
    if (doc && opts.select) doc = applySelect(doc, opts.select);
    return doc;
  }, true);

  ModelClass.findById = (id) => new QueryBuilder(async (opts) => {
    if (!id) return null;
    const [rows] = await pool.execute(`SELECT * FROM \`${table}\` WHERE \`_id\` = ? LIMIT 1`, [String(id)]);
    if (rows.length === 0) return null;
    let doc = deserializeRow(rows[0]);
    if (opts.select) doc = applySelect(doc, opts.select);
    return doc;
  }, true);

  ModelClass.create = async (data) => {
    if (Array.isArray(data)) {
      const created = [];
      for (const item of data) {
        const inst = new ModelClass(item);
        await inst.save();
        created.push(inst);
      }
      return created;
    }
    const inst = new ModelClass(data);
    await inst.save();
    return inst;
  };

  ModelClass.insertMany = async (arr) => ModelClass.create(arr);

  const applyUpdateObj = (doc, update) => {
    const u = update.$set ? { ...update.$set } : { ...update };
    delete u.$set;
    for (const [k, v] of Object.entries(u)) {
      if (colSet.has(k)) doc[k] = v;
    }
    if (update.$inc) {
      for (const [k, v] of Object.entries(update.$inc)) {
        doc[k] = Number(doc[k] || 0) + Number(v);
      }
    }
    doc.updatedAt = new Date();
    return doc;
  };

  ModelClass.findByIdAndUpdate = (id, update, options = {}) => new QueryBuilder(async () => {
    const existing = await ModelClass.findById(id);
    if (!existing) return null;
    const updated = applyUpdateObj(existing, update);
    await updated.save();
    return options.new !== false ? updated : existing;
  }, true);

  ModelClass.findOneAndUpdate = (filter, update, options = {}) => new QueryBuilder(async () => {
    let existing = await ModelClass.findOne(filter);
    if (!existing) {
      if (options.upsert) {
        const base = {};
        for (const [k, v] of Object.entries(filter)) {
          if (colSet.has(k) && typeof v !== 'object') base[k] = v;
        }
        const created = new ModelClass(applyUpdateObj(base, update));
        await created.save();
        return created;
      }
      return null;
    }
    const updated = applyUpdateObj(existing, update);
    await updated.save();
    return options.new !== false ? updated : existing;
  }, true);

  ModelClass.findByIdAndDelete = (id) => new QueryBuilder(async () => {
    const existing = await ModelClass.findById(id);
    if (!existing) return null;
    await pool.execute(`DELETE FROM \`${table}\` WHERE \`_id\` = ?`, [String(id)]);
    return existing;
  }, true);

  ModelClass.findOneAndDelete = (filter) => new QueryBuilder(async () => {
    const existing = await ModelClass.findOne(filter);
    if (!existing) return null;
    await pool.execute(`DELETE FROM \`${table}\` WHERE \`_id\` = ?`, [String(existing._id)]);
    return existing;
  }, true);

  ModelClass.updateMany = async (filter = {}, update = {}) => {
    const docs = (await fetchAll()).filter((d) => matchesFilter(d, filter));
    for (const doc of docs) {
      applyUpdateObj(doc, update);
      await doc.save();
    }
    return { modifiedCount: docs.length, matchedCount: docs.length };
  };

  ModelClass.deleteMany = async (filter = {}) => {
    if (!filter || Object.keys(filter).length === 0) {
      const [res] = await pool.execute(`DELETE FROM \`${table}\``);
      return { deletedCount: res.affectedRows };
    }
    const docs = (await fetchAll()).filter((d) => matchesFilter(d, filter));
    for (const doc of docs) {
      await pool.execute(`DELETE FROM \`${table}\` WHERE \`_id\` = ?`, [String(doc._id)]);
    }
    return { deletedCount: docs.length };
  };

  ModelClass.countDocuments = async (filter = {}) => {
    if (!filter || Object.keys(filter).length === 0) {
      const [rows] = await pool.execute(`SELECT COUNT(*) AS cnt FROM \`${table}\``);
      return Number(rows[0].cnt);
    }
    const docs = (await fetchAll()).filter((d) => matchesFilter(d, filter));
    return docs.length;
  };

  return ModelClass;
}
