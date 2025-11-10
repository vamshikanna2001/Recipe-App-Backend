const mongoose = require('mongoose');

const mealPlanSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  week: { type: Number, required: true }, // e.g., week number
  year: { type: Number, default: new Date().getFullYear() },
  meals: [{
    day: { type: String, enum: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
    recipe: { type: mongoose.Schema.Types.ObjectId, ref: 'Recipe' },
    type: { type: String, enum: ['breakfast', 'lunch', 'dinner'] }
  }],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('MealPlan', mealPlanSchema);