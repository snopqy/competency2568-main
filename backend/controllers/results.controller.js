// controllers/results.controller.js
// IDOR Guard + Score Validation + Evidence Submit Rule
const db = require('../db/knex');

// ─── Helper: check assignment ownership ───
async function checkAccess(user, assignment_id) {
  const asg = await db('assignments').where({ id: assignment_id }).first();
  if (!asg) return { ok: false, status: 404, message: 'Assignment not found' };

  if (user.role === 'admin') return { ok: true, asg };
  if (user.role === 'evaluator' && asg.evaluator_id == user.id) return { ok: true, asg };
  if (user.role === 'evaluatee' && asg.evaluatee_id == user.id) return { ok: true, asg };
  return { ok: false, status: 403, message: 'Forbidden' };
}

// GET /api/results
exports.list = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize || 10)));
    const q = (req.query.q || '').trim();
    const sortRaw = (req.query.sort || 'id:desc').split(':');
    const allowed = new Set(['id','period_id','evaluatee_id','evaluator_id','topic_id','indicator_id','score','status','created_at']);
    const sortCol = allowed.has(sortRaw[0]) ? sortRaw[0] : 'r.id';
    const sortDir = sortRaw[1] === 'asc' ? 'asc' : 'desc';
    const offset = (page - 1) * pageSize;
    const { period_id, evaluatee_id, evaluator_id, assignment_id, topic_id, indicator_id, status } = req.query;

    let base = db('evaluation_results as r')
      .leftJoin('users as evaluatee', 'evaluatee.id', 'r.evaluatee_id')
      .leftJoin('users as evaluator', 'evaluator.id', 'r.evaluator_id')
      .leftJoin('evaluation_topics as t', 't.id', 'r.topic_id')
      .leftJoin('indicators as i', 'i.id', 'r.indicator_id');

    // IDOR guard — role-based filtering
    if (req.user.role === 'evaluator') {
      // evaluator sees only results where they are the evaluator
      base = base.where('r.evaluator_id', req.user.id);
    } else if (req.user.role === 'evaluatee') {
      // evaluatee sees only their own results
      base = base.where('r.evaluatee_id', req.user.id);
    }
    // admin sees all

    if (period_id) base = base.where('r.period_id', period_id);
    if (evaluatee_id) base = base.where('r.evaluatee_id', evaluatee_id);
    if (evaluator_id) base = base.where('r.evaluator_id', evaluator_id);
    if (topic_id) base = base.where('r.topic_id', topic_id);
    if (indicator_id) base = base.where('r.indicator_id', indicator_id);
    if (status) base = base.where('r.status', status);

    // Filter by assignment_id — need to match evaluator+evaluatee+period from assignments
    if (assignment_id) {
      const asg = await db('assignments').where({ id: assignment_id }).first();
      if (asg) {
        base = base.where('r.evaluator_id', asg.evaluator_id)
                   .where('r.evaluatee_id', asg.evaluatee_id)
                   .where('r.period_id', asg.period_id);
      }
    }

    if (q) base = base.where(function() {
      this.where('evaluatee.name_th','like',`%${q}%`)
        .orWhere('evaluator.name_th','like',`%${q}%`)
        .orWhere('i.name_th','like',`%${q}%`);
    });

    const [{ cnt }] = await base.clone().count({ cnt: '*' });
    const items = await base.clone()
      .select(
        'r.*',
        'evaluatee.name_th as evaluatee_name',
        'evaluator.name_th as evaluator_name',
        't.title_th as topic_title', 't.code as topic_code',
        'i.name_th as indicator_name', 'i.code as indicator_code', 'i.type as indicator_type'
      )
      .orderBy(sortCol.startsWith('r.') ? sortCol : `r.${sortCol}`, sortDir)
      .limit(pageSize).offset(offset);

    res.json({ success: true, items, meta: { total: Number(cnt), page, pageSize } });
  } catch (e) { next(e); }
};

// GET /api/results/:id
exports.get = async (req, res, next) => {
  try {
    const row = await db('evaluation_results as r')
      .leftJoin('users as evaluatee', 'evaluatee.id', 'r.evaluatee_id')
      .leftJoin('users as evaluator', 'evaluator.id', 'r.evaluator_id')
      .leftJoin('evaluation_topics as t', 't.id', 'r.topic_id')
      .leftJoin('indicators as i', 'i.id', 'r.indicator_id')
      .select('r.*','evaluatee.name_th as evaluatee_name','evaluator.name_th as evaluator_name',
        't.title_th as topic_title','i.name_th as indicator_name','i.type as indicator_type')
      .where('r.id', req.params.id).first();
    if (!row) return res.status(404).json({ success: false, message: 'Result not found' });

    // IDOR guard
    if (req.user.role === 'evaluator' && row.evaluator_id != req.user.id)
      return res.status(403).json({ success: false, error: 'Forbidden' });
    if (req.user.role === 'evaluatee' && row.evaluatee_id != req.user.id)
      return res.status(403).json({ success: false, error: 'Forbidden' });

    res.json({ success: true, data: row });
  } catch (e) { next(e); }
};

// POST /api/results — Create evaluation result
exports.create = async (req, res, next) => {
  try {
    const { period_id, evaluatee_id, evaluator_id, topic_id, indicator_id, score, value_yes_no, notes } = req.body || {};
    if (!period_id || !evaluatee_id || !topic_id || !indicator_id)
      return res.status(400).json({ success: false, message: 'period_id, evaluatee_id, topic_id, indicator_id required' });

    const actual_evaluator = evaluator_id || req.user.id;

    // Score validation for score_1_4
    const ind = await db('indicators').where({ id: indicator_id }).first();
    if (ind && ind.type === 'score_1_4' && score != null) {
      const s = Number(score);
      if (s < 1 || s > 4) return res.status(400).json({ success: false, message: 'Score must be between 1 and 4' });
    }

    const [id] = await db('evaluation_results').insert({
      period_id, evaluatee_id, evaluator_id: actual_evaluator,
      topic_id, indicator_id,
      score: score != null ? score : null,
      value_yes_no: value_yes_no != null ? value_yes_no : null,
      notes: notes || null, status: 'draft'
    });
    const created = await db('evaluation_results').where({ id }).first();
    res.status(201).json({ success: true, data: created });
  } catch (e) { next(e); }
};

// PUT /api/results/:id
exports.update = async (req, res, next) => {
  try {
    const row = await db('evaluation_results').where({ id: req.params.id }).first();
    if (!row) return res.status(404).json({ success: false, message: 'Result not found' });

    // IDOR guard
    if (req.user.role === 'evaluator' && row.evaluator_id != req.user.id)
      return res.status(403).json({ success: false, error: 'Forbidden' });

    const { score, value_yes_no, notes, status } = req.body || {};
    const payload = {};
    if (score != null) {
      // Score range validation for score_1_4
      const ind = await db('indicators').where({ id: row.indicator_id }).first();
      if (ind && ind.type === 'score_1_4') {
        const s = Number(score);
        if (s < 1 || s > 4) return res.status(400).json({ success: false, message: 'Score must be between 1 and 4' });
      }
      payload.score = score;
    }
    if (value_yes_no != null) payload.value_yes_no = value_yes_no;
    if (notes != null) payload.notes = notes;
    if (status != null) payload.status = status;

    await db('evaluation_results').where({ id: req.params.id }).update(payload);
    const updated = await db('evaluation_results').where({ id: req.params.id }).first();
    res.json({ success: true, data: updated });
  } catch (e) { next(e); }
};

// PATCH /api/results/:id/submit  — Evidence Submit Rule
exports.submit = async (req, res, next) => {
  try {
    const row = await db('evaluation_results').where({ id: req.params.id }).first();
    if (!row) return res.status(404).json({ success: false, message: 'Result not found' });

    // IDOR guard
    if (req.user.role === 'evaluator' && row.evaluator_id != req.user.id)
      return res.status(403).json({ success: false, error: 'Forbidden' });

    // Evidence Submit Rule: if indicator.type='yes_no' and value_yes_no=1, must have attachments
    const ind = await db('indicators').where({ id: row.indicator_id }).first();
    if (ind && ind.type === 'yes_no' && row.value_yes_no === 1) {
      const attCount = await db('attachments')
        .where({ evaluatee_id: row.evaluatee_id, indicator_id: row.indicator_id, period_id: row.period_id })
        .count({ cnt: '*' }).first();
      if (!attCount || Number(attCount.cnt) === 0) {
        return res.status(400).json({ success: false, error: 'EVIDENCE_REQUIRED' });
      }
    }

    await db('evaluation_results').where({ id: req.params.id }).update({
      status: 'submitted', updated_at: db.fn.now()
    });
    const updated = await db('evaluation_results').where({ id: req.params.id }).first();
    res.json({ success: true, data: updated });
  } catch (e) { next(e); }
};

// DELETE /api/results/:id
exports.remove = async (req, res, next) => {
  try {
    const affected = await db('evaluation_results').where({ id: req.params.id }).del();
    if (!affected) return res.status(404).json({ success: false, message: 'Result not found' });
    res.json({ success: true });
  } catch (e) { next(e); }
};
