// controllers/reports.controller.js
const db = require('../db/knex');

/**
 * GET /api/reports/normalized?period_id=1&evaluatee_id=...
 * Normalized /60 calculation
 * score_1_4: r = (score-1)/3
 * yes_no: 0 or 1
 */
exports.normalized = async (req, res, next) => {
  try {
    const { period_id, evaluatee_id, dept_id } = req.query;
    if (!period_id) return res.status(400).json({ success: false, message: 'period_id required' });

    // Get all topics with their weights
    const topics = await db('evaluation_topics').where({ active: 1 }).orderBy('id');

    // Build a base query for results
    let base = db('evaluation_results as r')
      .join('indicators as i', 'i.id', 'r.indicator_id')
      .join('evaluation_topics as t', 't.id', 'r.topic_id')
      .join('users as u', 'u.id', 'r.evaluatee_id')
      .where('r.period_id', period_id);

    if (evaluatee_id) base = base.where('r.evaluatee_id', evaluatee_id);
    if (dept_id) base = base.where('u.department_id', dept_id);

    // Role-based filtering
    if (req.user.role === 'evaluatee') {
      base = base.where('r.evaluatee_id', req.user.id);
    } else if (req.user.role === 'evaluator') {
      base = base.where('r.evaluator_id', req.user.id);
    }

    const results = await base.select(
      'r.evaluatee_id', 'u.name_th as evaluatee_name',
      'r.topic_id', 't.code as topic_code', 't.title_th as topic_title', 't.weight as topic_weight',
      'r.indicator_id', 'i.code as indicator_code', 'i.name_th as indicator_name', 'i.type as indicator_type',
      'r.score', 'r.value_yes_no'
    );

    // Group by evaluatee → topic → compute normalized
    const evaluateeMap = {};
    for (const r of results) {
      if (!evaluateeMap[r.evaluatee_id]) {
        evaluateeMap[r.evaluatee_id] = { evaluatee_id: r.evaluatee_id, evaluatee_name: r.evaluatee_name, topics: {} };
      }
      const em = evaluateeMap[r.evaluatee_id];
      if (!em.topics[r.topic_code]) {
        em.topics[r.topic_code] = { topic_code: r.topic_code, topic_title: r.topic_title, weight: Number(r.topic_weight), indicators: [] };
      }
      // Normalize
      let normalized = 0;
      if (r.indicator_type === 'score_1_4' && r.score != null) {
        normalized = (Number(r.score) - 1) / 3;
      } else if (r.indicator_type === 'yes_no') {
        normalized = r.value_yes_no === 1 ? 1 : 0;
      }
      em.topics[r.topic_code].indicators.push({
        indicator_code: r.indicator_code, indicator_name: r.indicator_name,
        type: r.indicator_type, raw_score: r.score, value_yes_no: r.value_yes_no, normalized
      });
    }

    // Compute totals per topic and grand total /60
    const output = [];
    for (const [eid, em] of Object.entries(evaluateeMap)) {
      const topicScores = {};
      let grandTotal = 0;
      for (const [tcode, topic] of Object.entries(em.topics)) {
        const avgNorm = topic.indicators.length > 0
          ? topic.indicators.reduce((sum, ind) => sum + ind.normalized, 0) / topic.indicators.length
          : 0;
        const weighted = avgNorm * topic.weight * 60;
        topicScores[tcode] = { title: topic.topic_title, weight: topic.weight, avgNormalized: Math.round(avgNorm * 10000) / 10000, weighted: Math.round(weighted * 100) / 100, indicatorCount: topic.indicators.length };
        grandTotal += weighted;
      }
      output.push({
        evaluatee_id: Number(eid), evaluatee_name: em.evaluatee_name,
        topics: topicScores, total: Math.round(grandTotal * 100) / 100
      });
    }

    res.json({ success: true, data: output, period_id: Number(period_id) });
  } catch (e) { next(e); }
};

/**
 * GET /api/reports/progress?period_id=1
 * Progress by department: { department, submitted, total, percent }
 */
exports.progress = async (req, res, next) => {
  try {
    const { period_id } = req.query;
    if (!period_id) return res.status(400).json({ success: false, message: 'period_id required' });

    const rows = await db('assignments as a')
      .join('users as evaluatee', 'evaluatee.id', 'a.evaluatee_id')
      .leftJoin('departments as d', 'd.id', 'evaluatee.department_id')
      .leftJoin('evaluation_results as r', function() {
        this.on('r.evaluator_id', 'a.evaluator_id')
            .andOn('r.evaluatee_id', 'a.evaluatee_id')
            .andOn('r.period_id', 'a.period_id');
      })
      .where('a.period_id', period_id)
      .select(
        'd.name_th as department',
        db.raw('COUNT(DISTINCT r.id) as total_results'),
        db.raw("COUNT(DISTINCT CASE WHEN r.status = 'submitted' THEN r.id END) as submitted")
      )
      .groupBy('d.name_th');

    const data = rows.map(r => {
      const total = Number(r.total_results) || 0;
      const submitted = Number(r.submitted) || 0;
      const percent = total === 0 ? 0 : Math.round(submitted / total * 10000) / 100;
      return { department: r.department || 'ไม่ระบุ', submitted, total, percent };
    });

    res.json({ success: true, data });
  } catch (e) { next(e); }
};
