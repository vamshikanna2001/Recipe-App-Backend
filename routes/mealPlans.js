const express = require('express');
const { createMealPlan, generateGroceryList, shareMealPlan } = require('../controllers/mealPlanController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/', protect, createMealPlan);
router.get('/grocery/:planId', protect, generateGroceryList);
router.get('/share/:planId', protect, shareMealPlan);

module.exports = router;