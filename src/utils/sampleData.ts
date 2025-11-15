import { database } from '../database/db';
import { subDays, subHours, addHours } from 'date-fns';

/**
 * Generate sample data for testing the application
 * This creates realistic food logs, glucose readings, and insulin doses
 */
export async function generateSampleData() {
  const now = new Date();

  // Sample food items
  const sampleFoods = [
    { name: 'Oatmeal', servingSize: '1', servingUnit: 'cup', carbsPerServing: 27, category: 'Breakfast' },
    { name: 'Banana', servingSize: '1', servingUnit: 'medium', carbsPerServing: 27, category: 'Fruit' },
    { name: 'Whole Wheat Bread', servingSize: '2', servingUnit: 'slices', carbsPerServing: 24, category: 'Grain' },
    { name: 'Apple', servingSize: '1', servingUnit: 'medium', carbsPerServing: 25, category: 'Fruit' },
    { name: 'Brown Rice', servingSize: '1', servingUnit: 'cup', carbsPerServing: 45, category: 'Grain' },
    { name: 'Chicken Breast', servingSize: '4', servingUnit: 'oz', carbsPerServing: 0, category: 'Protein' },
    { name: 'Sweet Potato', servingSize: '1', servingUnit: 'medium', carbsPerServing: 24, category: 'Vegetable' },
    { name: 'Greek Yogurt', servingSize: '1', servingUnit: 'cup', carbsPerServing: 12, category: 'Dairy' },
    { name: 'Pasta', servingSize: '1', servingUnit: 'cup', carbsPerServing: 43, category: 'Grain' },
    { name: 'Orange Juice', servingSize: '8', servingUnit: 'oz', carbsPerServing: 26, category: 'Beverage' },
  ];

  // Create food items
  console.log('Creating sample food items...');
  for (const food of sampleFoods) {
    await database.createFoodItem({
      ...food,
      glycemicIndex: 'medium',
      isFavorite: Math.random() > 0.7,
    });
  }

  // Generate data for last 7 days
  console.log('Generating sample logs for last 7 days...');
  for (let day = 0; day < 7; day++) {
    const date = subDays(now, day);

    // Breakfast
    const breakfastTime = new Date(date);
    breakfastTime.setHours(8, 0, 0, 0);

    const breakfastGlucose = 95 + Math.random() * 30; // 95-125
    await database.createGlucoseReading({
      userId: 1,
      timestamp: subHours(breakfastTime, 0.5).toISOString(),
      value: breakfastGlucose,
      unit: 'mg/dL',
      context: 'pre-meal',
    });

    const breakfastCarbs = 45 + Math.random() * 15; // 45-60g
    const breakfastMealId = await database.createMealLog({
      userId: 1,
      timestamp: breakfastTime.toISOString(),
      mealType: 'breakfast',
      totalCarbs: breakfastCarbs,
    });

    await database.addMealFoodEntry({
      mealLogId: breakfastMealId,
      foodName: 'Oatmeal',
      servings: 1,
      carbsEstimate: 27,
    });

    await database.addMealFoodEntry({
      mealLogId: breakfastMealId,
      foodName: 'Banana',
      servings: 0.5,
      carbsEstimate: 13.5,
    });

    const breakfastDose = breakfastCarbs / 15; // 1:15 ratio
    await database.createInsulinDose({
      userId: 1,
      timestamp: breakfastTime.toISOString(),
      mealLogId: breakfastMealId,
      totalDose: Math.round(breakfastDose * 10) / 10,
      carbCoverage: Math.round(breakfastDose * 10) / 10,
      correction: 0,
      currentGlucose: breakfastGlucose,
      targetGlucose: 100,
      calculationMethod: 'Calculator',
    });

    // Post-breakfast glucose
    await database.createGlucoseReading({
      userId: 1,
      timestamp: addHours(breakfastTime, 2).toISOString(),
      value: 120 + Math.random() * 40,
      unit: 'mg/dL',
      context: 'post-meal',
      mealLogId: breakfastMealId,
      minutesAfterMeal: 120,
    });

    // Lunch
    const lunchTime = new Date(date);
    lunchTime.setHours(12, 30, 0, 0);

    const lunchGlucose = 100 + Math.random() * 30;
    await database.createGlucoseReading({
      userId: 1,
      timestamp: subHours(lunchTime, 0.5).toISOString(),
      value: lunchGlucose,
      unit: 'mg/dL',
      context: 'pre-meal',
    });

    const lunchCarbs = 50 + Math.random() * 20;
    const lunchMealId = await database.createMealLog({
      userId: 1,
      timestamp: lunchTime.toISOString(),
      mealType: 'lunch',
      totalCarbs: lunchCarbs,
    });

    await database.addMealFoodEntry({
      mealLogId: lunchMealId,
      foodName: 'Whole Wheat Bread',
      servings: 1,
      carbsEstimate: 24,
    });

    await database.addMealFoodEntry({
      mealLogId: lunchMealId,
      foodName: 'Apple',
      servings: 1,
      carbsEstimate: 25,
    });

    const lunchDose = lunchCarbs / 12;
    await database.createInsulinDose({
      userId: 1,
      timestamp: lunchTime.toISOString(),
      mealLogId: lunchMealId,
      totalDose: Math.round(lunchDose * 10) / 10,
      carbCoverage: Math.round(lunchDose * 10) / 10,
      correction: 0,
      currentGlucose: lunchGlucose,
      targetGlucose: 100,
      calculationMethod: 'Calculator',
    });

    await database.createGlucoseReading({
      userId: 1,
      timestamp: addHours(lunchTime, 2).toISOString(),
      value: 115 + Math.random() * 45,
      unit: 'mg/dL',
      context: 'post-meal',
      mealLogId: lunchMealId,
      minutesAfterMeal: 120,
    });

    // Dinner
    const dinnerTime = new Date(date);
    dinnerTime.setHours(18, 30, 0, 0);

    const dinnerGlucose = 105 + Math.random() * 35;
    await database.createGlucoseReading({
      userId: 1,
      timestamp: subHours(dinnerTime, 0.5).toISOString(),
      value: dinnerGlucose,
      unit: 'mg/dL',
      context: 'pre-meal',
    });

    const dinnerCarbs = 55 + Math.random() * 25;
    const dinnerMealId = await database.createMealLog({
      userId: 1,
      timestamp: dinnerTime.toISOString(),
      mealType: 'dinner',
      totalCarbs: dinnerCarbs,
    });

    await database.addMealFoodEntry({
      mealLogId: dinnerMealId,
      foodName: 'Brown Rice',
      servings: 0.75,
      carbsEstimate: 33.75,
    });

    await database.addMealFoodEntry({
      mealLogId: dinnerMealId,
      foodName: 'Sweet Potato',
      servings: 1,
      carbsEstimate: 24,
    });

    const dinnerDose = dinnerCarbs / 12;
    await database.createInsulinDose({
      userId: 1,
      timestamp: dinnerTime.toISOString(),
      mealLogId: dinnerMealId,
      totalDose: Math.round(dinnerDose * 10) / 10,
      carbCoverage: Math.round(dinnerDose * 10) / 10,
      correction: 0,
      currentGlucose: dinnerGlucose,
      targetGlucose: 100,
      calculationMethod: 'Calculator',
    });

    await database.createGlucoseReading({
      userId: 1,
      timestamp: addHours(dinnerTime, 2).toISOString(),
      value: 125 + Math.random() * 35,
      unit: 'mg/dL',
      context: 'post-meal',
      mealLogId: dinnerMealId,
      minutesAfterMeal: 120,
    });

    // Bedtime
    const bedtimeTime = new Date(date);
    bedtimeTime.setHours(22, 0, 0, 0);

    await database.createGlucoseReading({
      userId: 1,
      timestamp: bedtimeTime.toISOString(),
      value: 110 + Math.random() * 30,
      unit: 'mg/dL',
      context: 'bedtime',
    });
  }

  console.log('Sample data generation complete!');
}
