const mongoose = require('mongoose');

const groceryListSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  plan: { type: mongoose.Schema.Types.ObjectId, ref: 'MealPlan' },
  items: [{
    ingredient: String,
    quantity: String,
    checked: { type: Boolean, default: false }
  }],
  generatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('GroceryList', groceryListSchema);