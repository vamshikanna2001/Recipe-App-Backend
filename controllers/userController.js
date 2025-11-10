const User = require('../models/User');

// Update user ingredients (for smart suggestions)
exports.updateIngredients = async (req, res) => {
  try {
    const userId = req.user.id;
    const { ingredients } = req.body;
    const user = await User.findByIdAndUpdate(userId, { ingredients }, { new: true });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get user profile
exports.getProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId).populate('favorites');
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};