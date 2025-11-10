const express = require('express');
const { searchRecipes, getRecipe, getSuggestions, toggleFavorite } = require('../controllers/recipeController');
const { protect } = require('../middleware/auth');
console.log(require('../controllers/recipeController'))

const router = express.Router();

router.get('/search', searchRecipes);
router.get('/suggestions', protect, getSuggestions);
router.get('/:id', getRecipe);
router.post('/favorite', protect, toggleFavorite);

module.exports = router;