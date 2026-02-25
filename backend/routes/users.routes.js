const router = require('express').Router();
const auth = require('../middlewares/auth');
const ctrl = require('../controllers/users.controller');

// List/Get: all authenticated users can access
router.get('/server', auth('admin','evaluator','evaluatee'), ctrl.listServer);
router.get('/',       auth('admin','evaluator','evaluatee'), ctrl.list);
router.get('/:id',    auth('admin','evaluator','evaluatee'), ctrl.get);

// Create/Update/Delete: admin only
router.post('/',      auth('admin'), ctrl.create);
router.put('/:id',    auth('admin'), ctrl.update);
router.delete('/:id', auth('admin'), ctrl.remove);

module.exports = router;
