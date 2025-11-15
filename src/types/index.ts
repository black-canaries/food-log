// Core type definitions for the Food Log application

export type GlucoseUnit = 'mg/dL' | 'mmol/L';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type GlucoseContext = 'fasting' | 'pre-meal' | 'post-meal' | 'bedtime' | 'other';

// User Settings
export interface UserSettings {
  id: number;
  glucoseUnit: GlucoseUnit;
  targetGlucoseLow: number;
  targetGlucoseHigh: number;
  insulinType: string;
  basalInsulin?: number;
  createdAt: string;
  updatedAt: string;
}

// Insulin to Carb Ratio (can vary by time of day)
export interface InsulinCarbRatio {
  id: number;
  userId: number;
  mealType: MealType;
  ratio: number; // units of insulin per grams of carbs (e.g., 1:10 = 0.1)
  startTime?: string; // e.g., "06:00" for breakfast
  endTime?: string; // e.g., "11:00"
  createdAt: string;
  updatedAt: string;
}

// Insulin Sensitivity Factor (Correction Factor)
export interface InsulinSensitivityFactor {
  id: number;
  userId: number;
  factor: number; // how much 1 unit of insulin lowers blood glucose
  timeOfDay?: 'morning' | 'afternoon' | 'evening' | 'night' | 'all';
  createdAt: string;
  updatedAt: string;
}

// Food Item in personal database
export interface FoodItem {
  id: number;
  name: string;
  description?: string;
  servingSize: string;
  servingUnit: string;
  carbsPerServing: number;
  category?: string;
  glycemicIndex?: 'low' | 'medium' | 'high';
  isFavorite: boolean;
  preparationMethod?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// Individual food entry within a meal
export interface MealFoodEntry {
  id: number;
  mealLogId: number;
  foodItemId?: number; // reference to FoodItem if it exists
  foodName: string;
  servings: number;
  carbsEstimate: number;
  notes?: string;
}

// Meal Log
export interface MealLog {
  id: number;
  userId: number;
  timestamp: string;
  mealType: MealType;
  totalCarbs: number;
  insulinDoseId?: number; // link to insulin dose if administered
  notes?: string;
  createdAt: string;
  updatedAt: string;
  foodEntries?: MealFoodEntry[];
}

// Blood Glucose Reading
export interface GlucoseReading {
  id: number;
  userId: number;
  timestamp: string;
  value: number;
  unit: GlucoseUnit;
  context: GlucoseContext;
  mealLogId?: number; // link to meal if post-meal reading
  minutesAfterMeal?: number; // for post-meal readings
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// Insulin Dose
export interface InsulinDose {
  id: number;
  userId: number;
  timestamp: string;
  mealLogId?: number;
  totalDose: number;
  carbCoverage: number; // portion for covering carbs
  correction: number; // portion for correcting high glucose
  currentGlucose?: number;
  targetGlucose?: number;
  calculationMethod: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// Carbohydrate Refinement History
export interface CarbRefinement {
  id: number;
  foodItemId: number;
  mealLogId: number;
  originalCarbEstimate: number;
  refinedCarbEstimate: number;
  reasonForRefinement: string;
  baselineGlucose?: number;
  peakGlucose?: number;
  glucoseDeviation?: number;
  timestamp: string;
  createdAt: string;
}

// Analytics and Patterns
export interface GlucosePattern {
  date: string;
  avgGlucose: number;
  minGlucose: number;
  maxGlucose: number;
  timeInRange: number; // percentage
  readingsCount: number;
}

export interface FoodResponse {
  foodItemId: number;
  foodName: string;
  instances: number;
  avgCarbEstimate: number;
  avgPeakGlucose: number;
  avgGlucoseIncrease: number;
  consistency: 'high' | 'medium' | 'low'; // how consistent the response is
}

// Bolus Calculator Input
export interface BolusCalculatorInput {
  currentGlucose: number;
  targetGlucose: number;
  totalCarbs: number;
  carbRatio: number;
  sensitivityFactor: number;
  activeInsulin?: number; // insulin on board
}

// Bolus Calculator Result
export interface BolusCalculatorResult {
  carbCoverage: number;
  correction: number;
  totalDose: number;
  activeInsulinAdjustment: number;
  recommendation: string;
}

// Export Data Structure
export interface ExportData {
  exportDate: string;
  dateRange: {
    start: string;
    end: string;
  };
  summary: {
    totalMeals: number;
    totalReadings: number;
    avgGlucose: number;
    timeInRange: number;
  };
  meals: MealLog[];
  glucoseReadings: GlucoseReading[];
  insulinDoses: InsulinDose[];
}
