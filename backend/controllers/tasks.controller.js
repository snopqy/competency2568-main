// controllers/tasks.controller.js
// Exam task endpoints: task1-task5
const db = require('../db/knex');

/**
 * TASK 1: GET /task1/evaluation-results?user_id=...&assignment_id=...
 * IDOR Guard:
 * - Admin: sees all
 * - Evaluator: only assignments where they are the evaluator
 * - Evaluatee: only their own assignments
 */
exports.task1 = async (req, res, next) => {
  try {
    const { user_id, assignment_id } = req.query;
    if (!assignment_id) return res.status(400).json({ error: 'assignment_id required' });

    const asg = await db('assignments').where({ id: assignment_id }).first();
    if (!asg) return res.status(404).json({ error: 'Assignment not found' });

    // IDOR check
    if (req.user.role === 'evaluator' && asg.evaluator_id != req.user.id) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    if (req.user.role === 'evaluatee' && asg.evaluatee_id != req.user.id) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    // Admin passes through

    const rows = await db('evaluation_results as r')
      .leftJoin('indicators as i', 'i.id', 'r.indicator_id')
      .leftJoin('evaluation_topics as t', 't.id', 'r.topic_id')
      .where('r.evaluator_id', asg.evaluator_id)
      .where('r.evaluatee_id', asg.evaluatee_id)
      .where('r.period_id', asg.period_id)
      .select('r.*', 'i.name_th as indicator_name', 'i.code as indicator_code',
              'i.type as indicator_type', 't.title_th as topic_title');

    res.json(rows);
  } catch (e) { next(e); }
};

/**
 * TASK 2: PATCH /task2/results/:id/submit
 * Evidence Submit Rule:
 * - If indicator.type='yes_no' and value_yes_no=1, must have attachments
 * - Otherwise update to submitted + set submitted_at
 */
exports.task2 = async (req, res, next) => {
  try {
    const row = await db('evaluation_results').where({ id: req.params.id }).first();
    if (!row) return res.status(404).json({ error: 'Result not found' });

    // Check indicator type
    const ind = await db('indicators').where({ id: row.indicator_id }).first();
    if (ind && ind.type === 'yes_no' && row.value_yes_no === 1) {
      const attCount = await db('attachments')
        .where({ evaluatee_id: row.evaluatee_id, indicator_id: row.indicator_id, period_id: row.period_id })
        .count({ cnt: '*' }).first();
      if (!attCount || Number(attCount.cnt) === 0) {
        return res.status(400).json({ error: 'EVIDENCE_REQUIRED' });
      }
    }

    await db('evaluation_results').where({ id: req.params.id }).update({
      status: 'submitted',
      updated_at: db.fn.now()
    });
    const updated = await db('evaluation_results').where({ id: req.params.id }).first();
    res.json(updated);
  } catch (e) { next(e); }
};

/**
 * TASK 3: GET /task3/reports/normalized?period_id=1
 * Normalized /60 calculation
 * score_1_4: r = (score-1)/3
 * yes_no: 0 or 1
 */
exports.task3 = async (req, res, next) => {
  try {
    const { period_id } = req.query;
    if (!period_id) return res.status(400).json({ error: 'period_id required' });

    const results = await db('evaluation_results as r')
      .join('indicators as i', 'i.id', 'r.indicator_id')
      .join('evaluation_topics as t', 't.id', 'r.topic_id')
      .join('users as u', 'u.id', 'r.evaluatee_id')
      .leftJoin('departments as d', 'd.id', 'u.department_id')
      .where('r.period_id', period_id)
      .select(
        'r.evaluatee_id', 'u.name_th as evaluatee_name', 'd.name_th as department',
        't.code as topic_code', 't.title_th as topic_title', 't.weight as topic_weight',
        'i.type as indicator_type', 'r.score', 'r.value_yes_no'
      );

    // Group by evaluatee -> topic -> normalize
    const map = {};
    for (const r of results) {
      if (!map[r.evaluatee_id]) {
        map[r.evaluatee_id] = { evaluatee_id: r.evaluatee_id, evaluatee_name: r.evaluatee_name, department: r.department, topics: {} };
      }
      const tc = r.topic_code;
      if (!map[r.evaluatee_id].topics[tc]) {
        map[r.evaluatee_id].topics[tc] = { weight: Number(r.topic_weight), scores: [] };
      }
      let norm = 0;
      if (r.indicator_type === 'score_1_4' && r.score != null) norm = (Number(r.score) - 1) / 3;
      else if (r.indicator_type === 'yes_no') norm = r.value_yes_no === 1 ? 1 : 0;
      map[r.evaluatee_id].topics[tc].scores.push(norm);
    }

    const output = [];
    for (const [eid, em] of Object.entries(map)) {
      const row = { evaluatee_id: Number(eid), evaluatee_name: em.evaluatee_name, department: em.department };
      let grandTotal = 0;
      for (const [tc, td] of Object.entries(em.topics)) {
        const avg = td.scores.length ? td.scores.reduce((a, b) => a + b, 0) / td.scores.length : 0;
        const weighted = avg * td.weight * 60;
        row[tc] = Math.round(weighted * 100) / 100;
        grandTotal += weighted;
      }
      row.total = Math.round(grandTotal * 100) / 100;
      output.push(row);
    }

    res.json(output);
  } catch (e) { next(e); }
};

/**
 * TASK 4: POST /task4/assignments
 * Unique Assignment: If (evaluator_id, evaluatee_id, period_id) exists -> 409 DUPLICATE_ASSIGNMENT
 */
exports.task4 = async (req, res, next) => {
  try {
    const { evaluator_id, evaluatee_id, period_id, dept_id } = req.body || {};
    if (!evaluator_id || !evaluatee_id || !period_id)
      return res.status(400).json({ error: 'evaluator_id, evaluatee_id, period_id required' });

    const dup = await db('assignments')
      .where({ evaluator_id, evaluatee_id, period_id }).first();
    if (dup) return res.status(409).json({ error: 'DUPLICATE_ASSIGNMENT' });

    const [id] = await db('assignments').insert({
      evaluator_id, evaluatee_id, period_id, dept_id: dept_id || null
    });
    const created = await db('assignments').where({ id }).first();
    res.status(201).json(created);
  } catch (e) { next(e); }
};

/**
 * TASK 5: GET /task5/reports/progress?period_id=1
 * Progress by Department
 * Returns: [{ department, submitted, total, percent }]
 * percent = submitted/total*100 (2 decimal places; total=0 -> 0)
 */
exports.task5 = async (req, res, next) => {
  try {
    const { period_id } = req.query;
    if (!period_id) return res.status(400).json({ error: 'period_id required' });

    const rows = await db('assignments as a')
      .join('users as evaluatee', 'evaluatee.id', 'a.evaluatee_id')
      .leftJoin('departments as d', 'd.id', 'evaluatee.department_id')
      .leftJoin('evaluation_results as r', function() {
        this.on('r.evaluator_id', '=', 'a.evaluator_id')
            .andOn('r.evaluatee_id', '=', 'a.evaluatee_id')
            .andOn('r.period_id', '=', 'a.period_id');
      })
      .where('a.period_id', period_id)
      .select(
        'd.name_th as department',
        db.raw('COUNT(DISTINCT r.id) as total'),
        db.raw("COUNT(DISTINCT CASE WHEN r.status = 'submitted' THEN r.id END) as submitted")
      )
      .groupBy('d.name_th');

    const data = rows.map(r => {
      const total = Number(r.total) || 0;
      const submitted = Number(r.submitted) || 0;
      const percent = total === 0 ? 0 : Math.round(submitted / total * 10000) / 100;
      return { department: r.department || 'ไม่ระบุ', submitted, total, percent };
    });

    res.json(data);
  } catch (e) { next(e); }
};
