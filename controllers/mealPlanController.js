const MealPlan = require('../models/MealPlan');
const GroceryList = require('../models/GroceryList');
const Recipe = require('../models/Recipe');
const mongoose = require('mongoose');

// Create weekly meal plan
exports.createMealPlan = async (req, res) => {
  try {
    const { week, meals } = req.body;
    const userId = req.user.id;

    // Validate and resolve recipe strings to ObjectIds 
    const validatedMeals = [];
    for (const meal of meals) {
      const { day, recipe: recipeIdMeal, type } = meal; // recipe is string idMeal (e.g., "52854")
      
      // Find the actual Recipe by idMeal
      const recipe = await Recipe.findOne({ idMeal: recipeIdMeal });
      if (!recipe) {
        return res.status(404).json({ error: `Recipe not found for ID: ${recipeIdMeal}` });
      }
      
      validatedMeals.push({
        day,
        recipe: recipe._id, // Use ObjectId here
        type
      });
    }

    // Create plan with validated meals
    const plan = new MealPlan({ user: userId, week, meals: validatedMeals });
    await plan.save();
    // Populate for response (optional, but nice)
    const populatedPlan = await MealPlan.findById(plan._id).populate('meals.recipe');
    res.status(201).json(populatedPlan);
  } catch (err) {
    console.error('Create MealPlan error:', err);
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: err.message });
    }
    res.status(500).json({ error: err.message });
  }
};

// Generate grocery list from plan
exports.generateGroceryList = async (req, res) => {
  try {
    const { planId } = req.params; // This should be the _id (ObjectId string) from create response
    const userId = req.user.id;

    // Validate planId is a valid ObjectId
    if (!mongoose.Types.ObjectId.isValid(planId)) {
      return res.status(400).json({ error: 'Invalid plan ID format' });
    }

    const plan = await MealPlan.findOne({ _id: planId, user: userId }).populate('meals.recipe');
    if (!plan) return res.status(404).json({ error: 'Plan not found' });

    const items = new Set();
    plan.meals.forEach(meal => {
      if (meal.recipe && meal.recipe.ingredients) {
        meal.recipe.ingredients.forEach(ing => items.add(ing));
      }
    });

    const groceryList = new GroceryList({
      user: userId,
      plan: planId,
      items: Array.from(items).map(ing => ({ ingredient: ing, quantity: '1' })) // Simplify quantities
    });
    await groceryList.save();
    res.json(groceryList);
  } catch (err) {
    console.error('Generate GroceryList error:', err);
    res.status(500).json({ error: err.message });
  }
};

// Share plan (return shareable link or data)
exports.shareMealPlan = async (req, res) => {
  try {
    const { planId } = req.params; // _id string

    // Validate planId is a valid ObjectId
    if (!mongoose.Types.ObjectId.isValid(planId)) {
      return res.status(400).json({ error: 'Invalid plan ID format' });
    }

    const plan = await MealPlan.findById(planId).populate('meals.recipe');
    if (!plan) return res.status(404).json({ error: 'Plan not found' });
    // In production, generate share token; here just return data
    res.json({ shareUrl: `http://localhost:3000/shared/${planId}`, plan });
  } catch (err) {
    console.error('Share MealPlan error:', err);
    res.status(500).json({ error: err.message });
  }
};