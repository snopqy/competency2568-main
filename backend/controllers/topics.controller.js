// controllers/topics.controller.js
const db = require("../db/knex");

// GET /api/topics
exports.list = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const pageSize = Math.min(
      100,
      Math.max(1, Number(req.query.pageSize || 10)),
    );
    const q = (req.query.q || "").trim();
    const sortRaw = (req.query.sort || "id:desc").split(":");
    const allowed = new Set([
      "id",
      "code",
      "title_th",
      "weight",
      "active",
      "created_at",
    ]);
    const sortCol = allowed.has(sortRaw[0]) ? sortRaw[0] : "id";
    const sortDir = sortRaw[1] === "asc" ? "asc" : "desc";
    const offset = (page - 1) * pageSize;

    let base = db("evaluation_topics");
    if (q)
      base = base.where(function () {
        this.where("code", "like", `%${q}%`).orWhere(
          "title_th",
          "like",
          `%${q}%`,
        );
      });

    const [{ cnt }] = await base.clone().count({ cnt: "*" });
    const items = await base
      .clone()
      .select(
        "id",
        "code",
        "title_th",
        "description",
        "weight",
        "active",
        "created_at",
      )
      .orderBy(sortCol, sortDir)
      .limit(pageSize)
      .offset(offset);

    res.json({
      success: true,
      items,
      meta: { total: Number(cnt), page, pageSize },
    });
  } catch (e) {
    next(e);
  }
};

// GET /api/topics/:id
exports.get = async (req, res, next) => {
  try {
    const row = await db("evaluation_topics")
      .where({ id: req.params.id })
      .first();
    if (!row)
      return res
        .status(404)
        .json({ success: false, message: "Topic not found" });
    res.json({ success: true, data: row });
  } catch (e) {
    next(e);
  }
};

// POST /api/topics
exports.create = async (req, res, next) => {
  try {
    const { code, title_th, description, weight, active } = req.body || {};
    if (!code || !title_th)
      return res
        .status(400)
        .json({ success: false, message: "code and title_th required" });

    const dup = await db("evaluation_topics").where({ code }).first();
    if (dup)
      return res
        .status(409)
        .json({ success: false, message: "Code already exists" });

    const [id] = await db("evaluation_topics").insert({
      code,
      title_th,
      description: description || null,
      weight: weight || 0,
      active: active !== undefined ? active : 1,
    });
    const created = await db("evaluation_topics").where({ id }).first();
    res.status(201).json({ success: true, data: created });
  } catch (e) {
    next(e);
  }
};

// PUT /api/topics/:id
exports.update = async (req, res, next) => {
  try {
    const { code, title_th, description, weight, active } = req.body || {};
    const payload = {};
    if (code != null) payload.code = code;
    if (title_th != null) payload.title_th = title_th;
    if (description != null) payload.description = description;
    if (weight != null) payload.weight = weight;
    if (active != null) payload.active = active;

    if (payload.code) {
      const dup = await db("evaluation_topics")
        .where({ code: payload.code })
        .andWhereNot({ id: req.params.id })
        .first();
      if (dup)
        return res
          .status(409)
          .json({ success: false, message: "Code already exists" });
    }

    const affected = await db("evaluation_topics")
      .where({ id: req.params.id })
      .update(payload);
    if (!affected)
      return res
        .status(404)
        .json({ success: false, message: "Topic not found" });
    const updated = await db("evaluation_topics")
      .where({ id: req.params.id })
      .first();
    res.json({ success: true, data: updated });
  } catch (e) {
    next(e);
  }
};

// DELETE /api/topics/:id
exports.remove = async (req, res, next) => {
  try {
    const affected = await db("evaluation_topics")
      .where({ id: req.params.id })
      .del();
    if (!affected)
      return res
        .status(404)
        .json({ success: false, message: "Topic not found" });
    res.json({ success: true });
  } catch (e) {
    next(e);
  }
};
