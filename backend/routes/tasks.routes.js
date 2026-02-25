const router = require('express').Router();
const auth = require('../middlewares/auth');
const ctrl = require('../controllers/tasks.controller');

// Task 1: IDOR Guard
router.get('/task1/evaluation-results', auth('admin','evaluator','evaluatee'), ctrl.task1);

// Task 2: Evidence Submit Rule
router.patch('/task2/results/:id/submit', auth('admin','evaluator'), ctrl.task2);

// Task 3: Normalized /60
router.get('/task3/reports/normalized', auth('admin','evaluator','evaluatee'), ctrl.task3);

// Task 4: Unique Assignment
router.post('/task4/assignments', auth('admin'), ctrl.task4);

// Task 5: Progress by Department
router.get('/task5/reports/progress', auth('admin','evaluator','evaluatee'), ctrl.task5);

module.exports = router;
