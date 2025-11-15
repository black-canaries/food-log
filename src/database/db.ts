import * as SQLite from 'expo-sqlite';
import { createTablesSQL, insertDefaultSettings } from './schema';
import type {
  UserSettings,
  InsulinCarbRatio,
  InsulinSensitivityFactor,
  FoodItem,
  MealLog,
  MealFoodEntry,
  GlucoseReading,
  InsulinDose,
  CarbRefinement,
  GlucoseUnit,
  MealType,
} from '../types';

const DB_NAME = 'food_log.db';

class Database {
  private db: SQLite.SQLiteDatabase | null = null;

  async init(): Promise<void> {
    try {
      this.db = await SQLite.openDatabaseAsync(DB_NAME);
      await this.db.execAsync(createTablesSQL);
      await this.db.execAsync(insertDefaultSettings);
      console.log('Database initialized successfully');
    } catch (error) {
      console.error('Error initializing database:', error);
      throw error;
    }
  }

  async getDb(): Promise<SQLite.SQLiteDatabase> {
    if (!this.db) {
      await this.init();
    }
    return this.db!;
  }

  // User Settings Operations
  async getUserSettings(): Promise<UserSettings | null> {
    const db = await this.getDb();
    const result = await db.getFirstAsync<any>(
      'SELECT * FROM user_settings ORDER BY id DESC LIMIT 1'
    );

    if (!result) return null;

    return {
      id: result.id,
      glucoseUnit: result.glucose_unit as GlucoseUnit,
      targetGlucoseLow: result.target_glucose_low,
      targetGlucoseHigh: result.target_glucose_high,
      insulinType: result.insulin_type,
      basalInsulin: result.basal_insulin,
      createdAt: result.created_at,
      updatedAt: result.updated_at,
    };
  }

  async updateUserSettings(settings: Partial<UserSettings>): Promise<void> {
    const db = await this.getDb();
    const updates: string[] = [];
    const values: any[] = [];

    if (settings.glucoseUnit !== undefined) {
      updates.push('glucose_unit = ?');
      values.push(settings.glucoseUnit);
    }
    if (settings.targetGlucoseLow !== undefined) {
      updates.push('target_glucose_low = ?');
      values.push(settings.targetGlucoseLow);
    }
    if (settings.targetGlucoseHigh !== undefined) {
      updates.push('target_glucose_high = ?');
      values.push(settings.targetGlucoseHigh);
    }
    if (settings.insulinType !== undefined) {
      updates.push('insulin_type = ?');
      values.push(settings.insulinType);
    }
    if (settings.basalInsulin !== undefined) {
      updates.push('basal_insulin = ?');
      values.push(settings.basalInsulin);
    }

    updates.push('updated_at = CURRENT_TIMESTAMP');

    await db.runAsync(
      `UPDATE user_settings SET ${updates.join(', ')} WHERE id = 1`,
      ...values
    );
  }

  // Insulin Carb Ratio Operations
  async getInsulinCarbRatios(): Promise<InsulinCarbRatio[]> {
    const db = await this.getDb();
    const results = await db.getAllAsync<any>(
      'SELECT * FROM insulin_carb_ratios ORDER BY meal_type'
    );

    return results.map(row => ({
      id: row.id,
      userId: row.user_id,
      mealType: row.meal_type as MealType,
      ratio: row.ratio,
      startTime: row.start_time,
      endTime: row.end_time,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  async updateInsulinCarbRatio(mealType: MealType, ratio: number): Promise<void> {
    const db = await this.getDb();
    await db.runAsync(
      'UPDATE insulin_carb_ratios SET ratio = ?, updated_at = CURRENT_TIMESTAMP WHERE meal_type = ?',
      ratio,
      mealType
    );
  }

  // Insulin Sensitivity Factor Operations
  async getInsulinSensitivityFactor(): Promise<number> {
    const db = await this.getDb();
    const result = await db.getFirstAsync<any>(
      'SELECT factor FROM insulin_sensitivity_factors ORDER BY id DESC LIMIT 1'
    );
    return result?.factor || 50;
  }

  async updateInsulinSensitivityFactor(factor: number): Promise<void> {
    const db = await this.getDb();
    await db.runAsync(
      'UPDATE insulin_sensitivity_factors SET factor = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1',
      factor
    );
  }

  // Food Items Operations
  async getAllFoodItems(): Promise<FoodItem[]> {
    const db = await this.getDb();
    const results = await db.getAllAsync<any>(
      'SELECT * FROM food_items ORDER BY is_favorite DESC, name ASC'
    );

    return results.map(row => this.mapFoodItemFromDb(row));
  }

  async searchFoodItems(query: string): Promise<FoodItem[]> {
    const db = await this.getDb();
    const results = await db.getAllAsync<any>(
      'SELECT * FROM food_items WHERE name LIKE ? ORDER BY is_favorite DESC, name ASC',
      `%${query}%`
    );

    return results.map(row => this.mapFoodItemFromDb(row));
  }

  async getFoodItemById(id: number): Promise<FoodItem | null> {
    const db = await this.getDb();
    const result = await db.getFirstAsync<any>(
      'SELECT * FROM food_items WHERE id = ?',
      id
    );

    return result ? this.mapFoodItemFromDb(result) : null;
  }

  async createFoodItem(food: Omit<FoodItem, 'id' | 'createdAt' | 'updatedAt'>): Promise<number> {
    const db = await this.getDb();
    const result = await db.runAsync(
      `INSERT INTO food_items (name, description, serving_size, serving_unit, carbs_per_serving,
       category, glycemic_index, is_favorite, preparation_method, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      food.name,
      food.description || null,
      food.servingSize,
      food.servingUnit,
      food.carbsPerServing,
      food.category || null,
      food.glycemicIndex || null,
      food.isFavorite ? 1 : 0,
      food.preparationMethod || null,
      food.notes || null
    );

    return result.lastInsertRowId;
  }

  async updateFoodItem(id: number, food: Partial<FoodItem>): Promise<void> {
    const db = await this.getDb();
    const updates: string[] = [];
    const values: any[] = [];

    if (food.name !== undefined) {
      updates.push('name = ?');
      values.push(food.name);
    }
    if (food.carbsPerServing !== undefined) {
      updates.push('carbs_per_serving = ?');
      values.push(food.carbsPerServing);
    }
    if (food.isFavorite !== undefined) {
      updates.push('is_favorite = ?');
      values.push(food.isFavorite ? 1 : 0);
    }

    if (updates.length === 0) return;

    updates.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    await db.runAsync(
      `UPDATE food_items SET ${updates.join(', ')} WHERE id = ?`,
      ...values
    );
  }

  // Meal Logs Operations
  async createMealLog(meal: Omit<MealLog, 'id' | 'createdAt' | 'updatedAt'>): Promise<number> {
    const db = await this.getDb();
    const result = await db.runAsync(
      `INSERT INTO meal_logs (user_id, timestamp, meal_type, total_carbs, notes)
       VALUES (?, ?, ?, ?, ?)`,
      meal.userId || 1,
      meal.timestamp,
      meal.mealType,
      meal.totalCarbs,
      meal.notes || null
    );

    return result.lastInsertRowId;
  }

  async addMealFoodEntry(entry: Omit<MealFoodEntry, 'id'>): Promise<number> {
    const db = await this.getDb();
    const result = await db.runAsync(
      `INSERT INTO meal_food_entries (meal_log_id, food_item_id, food_name, servings, carbs_estimate, notes)
       VALUES (?, ?, ?, ?, ?, ?)`,
      entry.mealLogId,
      entry.foodItemId || null,
      entry.foodName,
      entry.servings,
      entry.carbsEstimate,
      entry.notes || null
    );

    return result.lastInsertRowId;
  }

  async getMealLogs(startDate?: string, endDate?: string): Promise<MealLog[]> {
    const db = await this.getDb();
    let query = 'SELECT * FROM meal_logs';
    const params: any[] = [];

    if (startDate && endDate) {
      query += ' WHERE timestamp >= ? AND timestamp <= ?';
      params.push(startDate, endDate);
    }

    query += ' ORDER BY timestamp DESC';

    const results = await db.getAllAsync<any>(query, ...params);

    return results.map(row => ({
      id: row.id,
      userId: row.user_id,
      timestamp: row.timestamp,
      mealType: row.meal_type as MealType,
      totalCarbs: row.total_carbs,
      insulinDoseId: row.insulin_dose_id,
      notes: row.notes,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  async getMealLogWithFoods(mealLogId: number): Promise<MealLog | null> {
    const db = await this.getDb();
    const meal = await db.getFirstAsync<any>(
      'SELECT * FROM meal_logs WHERE id = ?',
      mealLogId
    );

    if (!meal) return null;

    const foodEntries = await db.getAllAsync<any>(
      'SELECT * FROM meal_food_entries WHERE meal_log_id = ?',
      mealLogId
    );

    return {
      id: meal.id,
      userId: meal.user_id,
      timestamp: meal.timestamp,
      mealType: meal.meal_type as MealType,
      totalCarbs: meal.total_carbs,
      insulinDoseId: meal.insulin_dose_id,
      notes: meal.notes,
      createdAt: meal.created_at,
      updatedAt: meal.updated_at,
      foodEntries: foodEntries.map(entry => ({
        id: entry.id,
        mealLogId: entry.meal_log_id,
        foodItemId: entry.food_item_id,
        foodName: entry.food_name,
        servings: entry.servings,
        carbsEstimate: entry.carbs_estimate,
        notes: entry.notes,
      })),
    };
  }

  // Glucose Readings Operations
  async createGlucoseReading(reading: Omit<GlucoseReading, 'id' | 'createdAt' | 'updatedAt'>): Promise<number> {
    const db = await this.getDb();
    const result = await db.runAsync(
      `INSERT INTO glucose_readings (user_id, timestamp, value, unit, context, meal_log_id, minutes_after_meal, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      reading.userId || 1,
      reading.timestamp,
      reading.value,
      reading.unit,
      reading.context,
      reading.mealLogId || null,
      reading.minutesAfterMeal || null,
      reading.notes || null
    );

    return result.lastInsertRowId;
  }

  async getGlucoseReadings(startDate?: string, endDate?: string): Promise<GlucoseReading[]> {
    const db = await this.getDb();
    let query = 'SELECT * FROM glucose_readings';
    const params: any[] = [];

    if (startDate && endDate) {
      query += ' WHERE timestamp >= ? AND timestamp <= ?';
      params.push(startDate, endDate);
    }

    query += ' ORDER BY timestamp DESC';

    const results = await db.getAllAsync<any>(query, ...params);

    return results.map(row => ({
      id: row.id,
      userId: row.user_id,
      timestamp: row.timestamp,
      value: row.value,
      unit: row.unit as GlucoseUnit,
      context: row.context,
      mealLogId: row.meal_log_id,
      minutesAfterMeal: row.minutes_after_meal,
      notes: row.notes,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  // Insulin Dose Operations
  async createInsulinDose(dose: Omit<InsulinDose, 'id' | 'createdAt' | 'updatedAt'>): Promise<number> {
    const db = await this.getDb();
    const result = await db.runAsync(
      `INSERT INTO insulin_doses (user_id, timestamp, meal_log_id, total_dose, carb_coverage, correction,
       current_glucose, target_glucose, calculation_method, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      dose.userId || 1,
      dose.timestamp,
      dose.mealLogId || null,
      dose.totalDose,
      dose.carbCoverage,
      dose.correction,
      dose.currentGlucose || null,
      dose.targetGlucose || null,
      dose.calculationMethod,
      dose.notes || null
    );

    // Update meal log with insulin dose id if meal log exists
    if (dose.mealLogId) {
      await db.runAsync(
        'UPDATE meal_logs SET insulin_dose_id = ? WHERE id = ?',
        result.lastInsertRowId,
        dose.mealLogId
      );
    }

    return result.lastInsertRowId;
  }

  async getInsulinDoses(startDate?: string, endDate?: string): Promise<InsulinDose[]> {
    const db = await this.getDb();
    let query = 'SELECT * FROM insulin_doses';
    const params: any[] = [];

    if (startDate && endDate) {
      query += ' WHERE timestamp >= ? AND timestamp <= ?';
      params.push(startDate, endDate);
    }

    query += ' ORDER BY timestamp DESC';

    const results = await db.getAllAsync<any>(query, ...params);

    return results.map(row => ({
      id: row.id,
      userId: row.user_id,
      timestamp: row.timestamp,
      mealLogId: row.meal_log_id,
      totalDose: row.total_dose,
      carbCoverage: row.carb_coverage,
      correction: row.correction,
      currentGlucose: row.current_glucose,
      targetGlucose: row.target_glucose,
      calculationMethod: row.calculation_method,
      notes: row.notes,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  // Carb Refinement Operations
  async createCarbRefinement(refinement: Omit<CarbRefinement, 'id' | 'createdAt'>): Promise<number> {
    const db = await this.getDb();
    const result = await db.runAsync(
      `INSERT INTO carb_refinements (food_item_id, meal_log_id, original_carb_estimate,
       refined_carb_estimate, reason_for_refinement, baseline_glucose, peak_glucose,
       glucose_deviation, timestamp)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      refinement.foodItemId,
      refinement.mealLogId,
      refinement.originalCarbEstimate,
      refinement.refinedCarbEstimate,
      refinement.reasonForRefinement,
      refinement.baselineGlucose || null,
      refinement.peakGlucose || null,
      refinement.glucoseDeviation || null,
      refinement.timestamp
    );

    return result.lastInsertRowId;
  }

  // Helper method to map database row to FoodItem
  private mapFoodItemFromDb(row: any): FoodItem {
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      servingSize: row.serving_size,
      servingUnit: row.serving_unit,
      carbsPerServing: row.carbs_per_serving,
      category: row.category,
      glycemicIndex: row.glycemic_index,
      isFavorite: row.is_favorite === 1,
      preparationMethod: row.preparation_method,
      notes: row.notes,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}

export const database = new Database();
