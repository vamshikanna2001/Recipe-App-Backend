const axios = require('axios');
const Recipe = require('../models/Recipe');
const Favorite = require('../models/Favorite');
const User = require('../models/User');

// Internal: Fetch and store from TheMealDB (only for single details, not search - unchanged)
const fetchAndStoreRecipe = async (idMeal) => {
  try {
    const { data } = await axios.get(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${idMeal}`);
    if (data.meals && data.meals[0]) {
      const meal = data.meals[0];
      // Parse ingredients/measures
      const ingredients = [];
      const measures = [];
      for (let i = 1; i <= 20; i++) {
        if (meal[`strIngredient${i}`]) {
          ingredients.push(meal[`strIngredient${i}`]);
          measures.push(meal[`strMeasure${i}`] || '');
        }
      }
      // Mock nutrition and cook time (integrate real APIs later)
      const recipe = new Recipe({
        idMeal: meal.idMeal,
        strMeal: meal.strMeal,
        strMealThumb: meal.strMealThumb,
        strCategory: meal.strCategory,
        strArea: meal.strArea,
        strInstructions: meal.strInstructions,
        strYoutube: meal.strYoutube,
        ingredients,
        measures,
        nutrition: { calories: 500, protein: 30 }, // Placeholder
        cookTime: 30 // Placeholder
      });
      await recipe.save();
      return recipe;
    }
  } catch (err) {
    console.error(err);
  }
  return null;
};

// Search from DB only (filtered by query/type) + pagination
exports.searchRecipes = async (req, res) => {
  try {
    const { query, type = 'name', page = 1, limit = 20 } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    if (pageNum < 1 || limitNum < 1 || limitNum > 100) {
      return res.status(400).json({ error: 'Invalid page or limit parameters' });
    }

    let dbQuery = {};
    if (query && query.trim()) {
      const searchRegex = { $regex: query, $options: 'i' }; // Case-insensitive
      if (type === 'ingredient') {
        // Search in ingredients array
        dbQuery.ingredients = searchRegex;
      } else if (type === 'cuisine') {
        // Exact/case-insensitive cuisine match
        dbQuery.strArea = searchRegex;
      } else {
        // Keyword: Search in meal name, instructions, category, area, ingredients
        dbQuery.$or = [
          { strMeal: searchRegex },
          { strInstructions: searchRegex },
          { strCategory: searchRegex },
          { strArea: searchRegex },
          { ingredients: searchRegex }
        ];
      }
    } // No query: All recipes

    // Count total matching
    const total = await Recipe.countDocuments(dbQuery);

    // Paginated results
    const recipes = await Recipe.find(dbQuery)
      .sort({ strMeal: 1 }) // Alphabetical or { fetchedAt: -1 } for newest
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum);

    res.json({
      recipes,
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum)
    });
  } catch (err) {
    console.error('Search error:', err);
    res.status(500).json({ error: err.message });
  }
};

// Get recipe details (unchanged)
exports.getRecipe = async (req, res) => {
  try {
    const { id } = req.params;
    let recipe = await Recipe.findOne({ idMeal: id });
    if (!recipe) {
      recipe = await fetchAndStoreRecipe(id);
    }
    if (!recipe) return res.status(404).json({ error: 'Recipe not found' });
    res.json(recipe);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Suggestions (unchanged)
exports.getSuggestions = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId).populate('favorites');
    const maxTime = parseInt(req.query.maxTime) || 60;

    const userIngredients = user.ingredients || [];

    let suggestions;
    if (userIngredients.length > 0) {
      suggestions = await Recipe.find({
        ingredients: { $in: userIngredients },
        cookTime: { $lte: maxTime }
      }).limit(5);
    } else {
      suggestions = await Recipe.find({
        cookTime: { $lte: maxTime }
      }).sort({ fetchedAt: -1 }).limit(5);
    }

    res.json(suggestions);
  } catch (err) {
    console.error('Suggestions error:', err);
    res.status(500).json({ error: err.message });
  }
};

// Toggle favorite (unchanged)
exports.toggleFavorite = async (req, res) => {
  try {
    const { recipeId } = req.body;
    const userId = req.user.id;

    const recipe = await Recipe.findOne({ idMeal: recipeId });
    if (!recipe) {
      return res.status(404).json({ error: 'Recipe not found' });
    }
    const actualRecipeId = recipe._id;

    const favorite = await Favorite.findOne({ user: userId, recipe: actualRecipeId });
    if (favorite) {
      await Favorite.deleteOne({ _id: favorite._id });
      await User.findByIdAndUpdate(userId, { $pull: { favorites: actualRecipeId } });
      res.json({ message: 'Removed from favorites' });
    } else {
      const newFav = new Favorite({ user: userId, recipe: actualRecipeId });
      await newFav.save();
      await User.findByIdAndUpdate(userId, { $addToSet: { favorites: actualRecipeId } });
      res.json({ message: 'Added to favorites' });
    }
  } catch (err) {
    console.error('Favorite error:', err);
    if (err.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid recipe ID format' });
    }
    res.status(500).json({ error: err.message });
  }
};