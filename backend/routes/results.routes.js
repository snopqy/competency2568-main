const router = require('express').Router();
const auth = require('../middlewares/auth');
const ctrl = require('../controllers/results.controller');

router.get('/',       auth('admin','evaluator','evaluatee'), ctrl.list);
router.get('/:id',    auth('admin','evaluator','evaluatee'), ctrl.get);
router.post('/',      auth('admin','evaluator'), ctrl.create);
router.put('/:id',    auth('admin','evaluator'), ctrl.update);
router.patch('/:id/submit', auth('admin','evaluator'), ctrl.submit);
router.delete('/:id', auth('admin'), ctrl.remove);

module.exports = router;
