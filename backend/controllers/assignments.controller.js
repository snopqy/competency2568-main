// controllers/assignments.controller.js
const db = require('../db/knex');

exports.list = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize || 10)));
    const q = (req.query.q || '').trim();
    const sortRaw = (req.query.sort || 'id:desc').split(':');
    const allowed = new Set(['id','period_id','evaluator_id','evaluatee_id','dept_id','created_at']);
    const sortCol = allowed.has(sortRaw[0]) ? sortRaw[0] : 'a.id';
    const sortDir = sortRaw[1] === 'asc' ? 'asc' : 'desc';
    const offset = (page - 1) * pageSize;
    const { period_id, evaluator_id, evaluatee_id, dept_id, status } = req.query;

    let base = db('assignments as a')
      .leftJoin('users as evaluator', 'evaluator.id', 'a.evaluator_id')
      .leftJoin('users as evaluatee', 'evaluatee.id', 'a.evaluatee_id')
      .leftJoin('evaluation_periods as p', 'p.id', 'a.period_id')
      .leftJoin('departments as d', 'd.id', 'a.dept_id');

    // Role-based filtering
    if (req.user.role === 'evaluator') {
      base = base.where('a.evaluator_id', req.user.id);
    } else if (req.user.role === 'evaluatee') {
      base = base.where('a.evaluatee_id', req.user.id);
    }

    if (period_id) base = base.where('a.period_id', period_id);
    if (evaluator_id) base = base.where('a.evaluator_id', evaluator_id);
    if (evaluatee_id) base = base.where('a.evaluatee_id', evaluatee_id);
    if (dept_id) base = base.where('a.dept_id', dept_id);

    if (q) base = base.where(function() {
      this.where('evaluator.name_th','like',`%${q}%`)
        .orWhere('evaluatee.name_th','like',`%${q}%`);
    });

    const [{ cnt }] = await base.clone().count({ cnt: '*' });
    const items = await base.clone()
      .select(
        'a.id','a.period_id','a.evaluator_id','a.evaluatee_id','a.dept_id','a.created_at',
        'evaluator.name_th as evaluator_name','evaluator.email as evaluator_email',
        'evaluatee.name_th as evaluatee_name','evaluatee.email as evaluatee_email',
        'p.name_th as period_name','p.code as period_code',
        'd.name_th as dept_name'
      )
      .orderBy(sortCol.startsWith('a.') ? sortCol : `a.${sortCol}`, sortDir)
      .limit(pageSize).offset(offset);

    res.json({ success: true, items, meta: { total: Number(cnt), page, pageSize } });
  } catch (e) { next(e); }
};

exports.get = async (req, res, next) => {
  try {
    const row = await db('assignments as a')
      .leftJoin('users as evaluator', 'evaluator.id', 'a.evaluator_id')
      .leftJoin('users as evaluatee', 'evaluatee.id', 'a.evaluatee_id')
      .leftJoin('evaluation_periods as p', 'p.id', 'a.period_id')
      .leftJoin('departments as d', 'd.id', 'a.dept_id')
      .select(
        'a.*',
        'evaluator.name_th as evaluator_name','evaluatee.name_th as evaluatee_name',
        'p.name_th as period_name','d.name_th as dept_name'
      )
      .where('a.id', req.params.id).first();
    if (!row) return res.status(404).json({ success: false, message: 'Assignment not found' });
    res.json({ success: true, data: row });
  } catch (e) { next(e); }
};

// POST /api/assignments — with DUPLICATE CHECK
exports.create = async (req, res, next) => {
  try {
    const { evaluator_id, evaluatee_id, period_id, dept_id } = req.body || {};
    if (!evaluator_id || !evaluatee_id || !period_id)
      return res.status(400).json({ success: false, message: 'evaluator_id, evaluatee_id, period_id required' });

    // Duplicate check
    const dup = await db('assignments')
      .where({ evaluator_id, evaluatee_id, period_id }).first();
    if (dup) return res.status(409).json({ success: false, error: 'DUPLICATE_ASSIGNMENT' });

    const [id] = await db('assignments').insert({
      evaluator_id, evaluatee_id, period_id, dept_id: dept_id || null
    });
    const created = await db('assignments as a')
      .leftJoin('users as evaluator', 'evaluator.id', 'a.evaluator_id')
      .leftJoin('users as evaluatee', 'evaluatee.id', 'a.evaluatee_id')
      .select('a.*', 'evaluator.name_th as evaluator_name', 'evaluatee.name_th as evaluatee_name')
      .where('a.id', id).first();
    res.status(201).json({ success: true, data: created });
  } catch (e) { next(e); }
};

exports.update = async (req, res, next) => {
  try {
    const { evaluator_id, evaluatee_id, period_id, dept_id } = req.body || {};
    const payload = {};
    if (evaluator_id != null) payload.evaluator_id = evaluator_id;
    if (evaluatee_id != null) payload.evaluatee_id = evaluatee_id;
    if (period_id != null) payload.period_id = period_id;
    if (dept_id != null) payload.dept_id = dept_id;

    // Duplicate check on update
    const checkEr = payload.evaluator_id || (await db('assignments').where({ id: req.params.id }).first())?.evaluator_id;
    const checkEe = payload.evaluatee_id || (await db('assignments').where({ id: req.params.id }).first())?.evaluatee_id;
    const checkP  = payload.period_id || (await db('assignments').where({ id: req.params.id }).first())?.period_id;
    if (checkEr && checkEe && checkP) {
      const dup = await db('assignments')
        .where({ evaluator_id: checkEr, evaluatee_id: checkEe, period_id: checkP })
        .andWhereNot({ id: req.params.id }).first();
      if (dup) return res.status(409).json({ success: false, error: 'DUPLICATE_ASSIGNMENT' });
    }

    const affected = await db('assignments').where({ id: req.params.id }).update(payload);
    if (!affected) return res.status(404).json({ success: false, message: 'Assignment not found' });
    const updated = await db('assignments').where({ id: req.params.id }).first();
    res.json({ success: true, data: updated });
  } catch (e) { next(e); }
};

exports.remove = async (req, res, next) => {
  try {
    const affected = await db('assignments').where({ id: req.params.id }).del();
    if (!affected) return res.status(404).json({ success: false, message: 'Assignment not found' });
    res.json({ success: true });
  } catch (e) { next(e); }
};
