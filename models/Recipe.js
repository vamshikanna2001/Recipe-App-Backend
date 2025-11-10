const mongoose = require('mongoose');

const recipeSchema = new mongoose.Schema({
  idMeal: { type: String, required: true, unique: true }, // From TheMealDB
  strMeal: { type: String, required: true },
  strMealThumb: String,
  strCategory: String,
  strArea: String, // Cuisine
  strInstructions: String,
  strYoutube: String, // For video integration
  strIngredient1: String,
  strIngredient2: String,
  // ... up to strIngredient20 (for simplicity, store as array)
  ingredients: [String],
  measures: [String],
  nutrition: {
    calories: Number,
    protein: Number,
    // Mock or from API
  },
  cookTime: Number, // Estimated in minutes
  fetchedAt: { type: Date, default: Date.now }
});

// Text index for search (run once in MongoDB)
recipeSchema.index({ strMeal: 'text', strInstructions: 'text', strArea: 'text', strCategory: 'text', ingredients: 'text' });

module.exports = mongoose.model('Recipe', recipeSchema);