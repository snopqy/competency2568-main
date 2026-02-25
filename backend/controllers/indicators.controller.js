// controllers/indicators.controller.js
const db = require('../db/knex');

// GET /api/indicators  (full CRUD version with pagination)
exports.list = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize || 10)));
    const q = (req.query.q || '').trim();
    const sortRaw = (req.query.sort || 'id:desc').split(':');
    const allowed = new Set(['id','code','name_th','type','weight','topic_id','active','created_at']);
    const sortCol = allowed.has(sortRaw[0]) ? sortRaw[0] : 'id';
    const sortDir = sortRaw[1] === 'asc' ? 'asc' : 'desc';
    const offset = (page - 1) * pageSize;
    const topicId = req.query.topic_id;

    let base = db('indicators as i')
      .leftJoin('evaluation_topics as t', 't.id', 'i.topic_id');

    if (q) base = base.where(function() {
      this.where('i.code','like',`%${q}%`).orWhere('i.name_th','like',`%${q}%`);
    });
    if (topicId) base = base.where('i.topic_id', topicId);

    const [{ cnt }] = await base.clone().count({ cnt: '*' });
    const items = await base.clone()
      .select('i.id','i.code','i.name_th','i.description','i.type','i.weight',
              'i.min_score','i.max_score','i.active','i.topic_id','i.created_at',
              't.title_th as topic_title','t.code as topic_code')
      .orderBy(`i.${sortCol}`, sortDir).limit(pageSize).offset(offset);

    res.json({ success: true, items, meta: { total: Number(cnt), page, pageSize } });
  } catch (e) { next(e); }
};

// GET /api/indicators/:id
exports.get = async (req, res, next) => {
  try {
    const row = await db('indicators as i')
      .leftJoin('evaluation_topics as t', 't.id', 'i.topic_id')
      .select('i.*', 't.title_th as topic_title', 't.code as topic_code')
      .where('i.id', req.params.id).first();
    if (!row) return res.status(404).json({ success: false, message: 'Indicator not found' });
    res.json({ success: true, data: row });
  } catch (e) { next(e); }
};

// POST /api/indicators
exports.create = async (req, res, next) => {
  try {
    const { topic_id, code, name_th, description, type, weight, min_score, max_score, active } = req.body || {};
    if (!topic_id || !code || !name_th) return res.status(400).json({ success: false, message: 'topic_id, code, name_th required' });

    const dup = await db('indicators').where({ code }).first();
    if (dup) return res.status(409).json({ success: false, message: 'Code already exists' });

    const [id] = await db('indicators').insert({
      topic_id, code, name_th, description: description || null,
      type: type || 'score_1_4', weight: weight || 1,
      min_score: min_score || 1, max_score: max_score || 4,
      active: active !== undefined ? active : 1
    });
    const created = await db('indicators').where({ id }).first();
    res.status(201).json({ success: true, data: created });
  } catch (e) { next(e); }
};

// PUT /api/indicators/:id
exports.update = async (req, res, next) => {
  try {
    const { topic_id, code, name_th, description, type, weight, min_score, max_score, active } = req.body || {};
    const payload = {};
    if (topic_id != null) payload.topic_id = topic_id;
    if (code != null) payload.code = code;
    if (name_th != null) payload.name_th = name_th;
    if (description != null) payload.description = description;
    if (type != null) payload.type = type;
    if (weight != null) payload.weight = weight;
    if (min_score != null) payload.min_score = min_score;
    if (max_score != null) payload.max_score = max_score;
    if (active != null) payload.active = active;

    if (payload.code) {
      const dup = await db('indicators').where({ code: payload.code }).andWhereNot({ id: req.params.id }).first();
      if (dup) return res.status(409).json({ success: false, message: 'Code already exists' });
    }

    const affected = await db('indicators').where({ id: req.params.id }).update(payload);
    if (!affected) return res.status(404).json({ success: false, message: 'Indicator not found' });
    const updated = await db('indicators').where({ id: req.params.id }).first();
    res.json({ success: true, data: updated });
  } catch (e) { next(e); }
};

// DELETE /api/indicators/:id
exports.remove = async (req, res, next) => {
  try {
    const affected = await db('indicators').where({ id: req.params.id }).del();
    if (!affected) return res.status(404).json({ success: false, message: 'Indicator not found' });
    res.json({ success: true });
  } catch (e) { next(e); }
};
