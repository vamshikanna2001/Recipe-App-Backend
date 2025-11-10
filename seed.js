const mongoose = require('mongoose');
const dotenv = require('dotenv');
const axios = require('axios');
const Recipe = require('./models/Recipe');

dotenv.config();

mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    console.log('Connected to DB for seeding');
    
    try {
      // Step 1: Fetch all categories
      const catRes = await axios.get('https://www.themealdb.com/api/json/v1/1/categories.php');
      const categories = catRes.data.categories || [];
      console.log(`Found ${categories.length} categories:`, categories.map(c => c.strCategory));

      let totalSeeded = 0;

      // Step 2: For each category, fetch recipes
      for (const cat of categories) {
        const category = cat.strCategory;
        console.log(`\nSeeding recipes for category: ${category}`);
        
        try {
          const filterUrl = `https://www.themealdb.com/api/json/v1/1/filter.php?c=${encodeURIComponent(category)}`;
          const { data } = await axios.get(filterUrl);
          
          if (data.meals && data.meals.length > 0) {
            console.log(`Found ${data.meals.length} recipes in ${category}`);
            
            // Step 3: For each meal, fetch and store full details
            for (const meal of data.meals) {
              const existing = await Recipe.findOne({ idMeal: meal.idMeal });
              if (!existing) {
                try {
                  const detailUrl = `https://www.themealdb.com/api/json/v1/1/lookup.php?i=${meal.idMeal}`;
                  const detailRes = await axios.get(detailUrl);
                  
                  if (detailRes.data.meals && detailRes.data.meals[0]) {
                    const fullMeal = detailRes.data.meals[0];
                    
                    // Parse ingredients and measures
                    const ingredients = [];
                    const measures = [];
                    for (let i = 1; i <= 20; i++) {
                      if (fullMeal[`strIngredient${i}`]) {
                        ingredients.push(fullMeal[`strIngredient${i}`]);
                        measures.push(fullMeal[`strMeasure${i}`] || '');
                      }
                    }
                    
                    // Create and save recipe
                    const recipe = new Recipe({
                      idMeal: fullMeal.idMeal,
                      strMeal: fullMeal.strMeal,
                      strMealThumb: fullMeal.strMealThumb,
                      strCategory: fullMeal.strCategory,
                      strArea: fullMeal.strArea,
                      strInstructions: fullMeal.strInstructions,
                      strYoutube: fullMeal.strYoutube,
                      ingredients,
                      measures,
                      nutrition: { calories: 500, protein: 30 }, // Placeholder (enhance with real API later)
                      cookTime: 30 // Placeholder
                    });
                    
                    await recipe.save();
                    totalSeeded++;
                    console.log(`Seeded: ${fullMeal.strMeal} (ID: ${fullMeal.idMeal})`);
                  }
                } catch (detailErr) {
                  console.error(`Error fetching details for ${meal.idMeal}:`, detailErr.message);
                }
              } else {
                console.log(`Skipped existing: ${meal.strMeal}`);
              }
            }
          } else {
            console.log(`No recipes found in ${category}`);
          }
        } catch (catErr) {
          console.error(`Error seeding category ${category}:`, catErr.message);
        }
      }
      
      console.log(`\nSeeding complete! Total new recipes seeded: ${totalSeeded}`);
    } catch (err) {
      console.error('Error in seeding process:', err);
    } finally {
      process.exit(0);
    }
  })
  .catch(err => {
    console.error('DB connection error:', err);
    process.exit(1);
  });