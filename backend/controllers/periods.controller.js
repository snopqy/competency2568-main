// controllers/periods.controller.js
const db = require('../db/knex');

exports.list = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize || 10)));
    const q = (req.query.q || '').trim();
    const sortRaw = (req.query.sort || 'id:desc').split(':');
    const allowed = new Set(['id','code','name_th','buddhist_year','start_date','end_date','is_active','created_at']);
    const sortCol = allowed.has(sortRaw[0]) ? sortRaw[0] : 'id';
    const sortDir = sortRaw[1] === 'asc' ? 'asc' : 'desc';
    const offset = (page - 1) * pageSize;

    let base = db('evaluation_periods');
    if (q) base = base.where(function() {
      this.where('code','like',`%${q}%`).orWhere('name_th','like',`%${q}%`);
    });

    const [{ cnt }] = await base.clone().count({ cnt: '*' });
    const items = await base.clone()
      .select('*')
      .orderBy(sortCol, sortDir).limit(pageSize).offset(offset);

    res.json({ success: true, items, meta: { total: Number(cnt), page, pageSize } });
  } catch (e) { next(e); }
};

exports.get = async (req, res, next) => {
  try {
    const row = await db('evaluation_periods').where({ id: req.params.id }).first();
    if (!row) return res.status(404).json({ success: false, message: 'Period not found' });
    res.json({ success: true, data: row });
  } catch (e) { next(e); }
};

exports.create = async (req, res, next) => {
  try {
    const { code, name_th, buddhist_year, start_date, end_date, is_active } = req.body || {};
    if (!code || !name_th || !buddhist_year || !start_date || !end_date)
      return res.status(400).json({ success: false, message: 'code, name_th, buddhist_year, start_date, end_date required' });

    const dup = await db('evaluation_periods').where({ code }).first();
    if (dup) return res.status(409).json({ success: false, message: 'Code already exists' });

    const [id] = await db('evaluation_periods').insert({
      code, name_th, buddhist_year, start_date, end_date,
      is_active: is_active !== undefined ? is_active : 1
    });
    const created = await db('evaluation_periods').where({ id }).first();
    res.status(201).json({ success: true, data: created });
  } catch (e) { next(e); }
};

exports.update = async (req, res, next) => {
  try {
    const { code, name_th, buddhist_year, start_date, end_date, is_active } = req.body || {};
    const payload = {};
    if (code != null) payload.code = code;
    if (name_th != null) payload.name_th = name_th;
    if (buddhist_year != null) payload.buddhist_year = buddhist_year;
    if (start_date != null) payload.start_date = start_date;
    if (end_date != null) payload.end_date = end_date;
    if (is_active != null) payload.is_active = is_active;

    if (payload.code) {
      const dup = await db('evaluation_periods').where({ code: payload.code }).andWhereNot({ id: req.params.id }).first();
      if (dup) return res.status(409).json({ success: false, message: 'Code already exists' });
    }

    const affected = await db('evaluation_periods').where({ id: req.params.id }).update(payload);
    if (!affected) return res.status(404).json({ success: false, message: 'Period not found' });
    const updated = await db('evaluation_periods').where({ id: req.params.id }).first();
    res.json({ success: true, data: updated });
  } catch (e) { next(e); }
};

exports.remove = async (req, res, next) => {
  try {
    const affected = await db('evaluation_periods').where({ id: req.params.id }).del();
    if (!affected) return res.status(404).json({ success: false, message: 'Period not found' });
    res.json({ success: true });
  } catch (e) { next(e); }
};
