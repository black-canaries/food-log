// Database schema definitions and table creation

export const createTablesSQL = `
-- User Settings Table
CREATE TABLE IF NOT EXISTS user_settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  glucose_unit TEXT NOT NULL DEFAULT 'mg/dL',
  target_glucose_low REAL NOT NULL DEFAULT 80,
  target_glucose_high REAL NOT NULL DEFAULT 120,
  insulin_type TEXT,
  basal_insulin REAL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Insulin to Carb Ratios Table
CREATE TABLE IF NOT EXISTS insulin_carb_ratios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL DEFAULT 1,
  meal_type TEXT NOT NULL,
  ratio REAL NOT NULL,
  start_time TEXT,
  end_time TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Insulin Sensitivity Factors Table
CREATE TABLE IF NOT EXISTS insulin_sensitivity_factors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL DEFAULT 1,
  factor REAL NOT NULL,
  time_of_day TEXT DEFAULT 'all',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Food Items Table
CREATE TABLE IF NOT EXISTS food_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT,
  serving_size TEXT NOT NULL,
  serving_unit TEXT NOT NULL,
  carbs_per_serving REAL NOT NULL,
  category TEXT,
  glycemic_index TEXT,
  is_favorite INTEGER DEFAULT 0,
  preparation_method TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Meal Logs Table
CREATE TABLE IF NOT EXISTS meal_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL DEFAULT 1,
  timestamp TEXT NOT NULL,
  meal_type TEXT NOT NULL,
  total_carbs REAL NOT NULL,
  insulin_dose_id INTEGER,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (insulin_dose_id) REFERENCES insulin_doses(id)
);

-- Meal Food Entries Table (many-to-many relationship)
CREATE TABLE IF NOT EXISTS meal_food_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  meal_log_id INTEGER NOT NULL,
  food_item_id INTEGER,
  food_name TEXT NOT NULL,
  servings REAL NOT NULL,
  carbs_estimate REAL NOT NULL,
  notes TEXT,
  FOREIGN KEY (meal_log_id) REFERENCES meal_logs(id) ON DELETE CASCADE,
  FOREIGN KEY (food_item_id) REFERENCES food_items(id)
);

-- Glucose Readings Table
CREATE TABLE IF NOT EXISTS glucose_readings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL DEFAULT 1,
  timestamp TEXT NOT NULL,
  value REAL NOT NULL,
  unit TEXT NOT NULL,
  context TEXT NOT NULL,
  meal_log_id INTEGER,
  minutes_after_meal INTEGER,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (meal_log_id) REFERENCES meal_logs(id)
);

-- Insulin Doses Table
CREATE TABLE IF NOT EXISTS insulin_doses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL DEFAULT 1,
  timestamp TEXT NOT NULL,
  meal_log_id INTEGER,
  total_dose REAL NOT NULL,
  carb_coverage REAL NOT NULL,
  correction REAL NOT NULL,
  current_glucose REAL,
  target_glucose REAL,
  calculation_method TEXT NOT NULL,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (meal_log_id) REFERENCES meal_logs(id)
);

-- Carb Refinements Table
CREATE TABLE IF NOT EXISTS carb_refinements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  food_item_id INTEGER NOT NULL,
  meal_log_id INTEGER NOT NULL,
  original_carb_estimate REAL NOT NULL,
  refined_carb_estimate REAL NOT NULL,
  reason_for_refinement TEXT NOT NULL,
  baseline_glucose REAL,
  peak_glucose REAL,
  glucose_deviation REAL,
  timestamp TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (food_item_id) REFERENCES food_items(id),
  FOREIGN KEY (meal_log_id) REFERENCES meal_logs(id)
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_meal_logs_timestamp ON meal_logs(timestamp);
CREATE INDEX IF NOT EXISTS idx_glucose_readings_timestamp ON glucose_readings(timestamp);
CREATE INDEX IF NOT EXISTS idx_glucose_readings_meal ON glucose_readings(meal_log_id);
CREATE INDEX IF NOT EXISTS idx_insulin_doses_timestamp ON insulin_doses(timestamp);
CREATE INDEX IF NOT EXISTS idx_meal_food_entries_meal ON meal_food_entries(meal_log_id);
CREATE INDEX IF NOT EXISTS idx_meal_food_entries_food ON meal_food_entries(food_item_id);
CREATE INDEX IF NOT EXISTS idx_food_items_name ON food_items(name);
CREATE INDEX IF NOT EXISTS idx_food_items_favorite ON food_items(is_favorite);
`;

export const insertDefaultSettings = `
INSERT INTO user_settings (glucose_unit, target_glucose_low, target_glucose_high, insulin_type)
SELECT 'mg/dL', 80, 120, 'Rapid-Acting'
WHERE NOT EXISTS (SELECT 1 FROM user_settings LIMIT 1);

INSERT INTO insulin_carb_ratios (meal_type, ratio)
SELECT 'breakfast', 0.0667 WHERE NOT EXISTS (SELECT 1 FROM insulin_carb_ratios WHERE meal_type = 'breakfast');

INSERT INTO insulin_carb_ratios (meal_type, ratio)
SELECT 'lunch', 0.0833 WHERE NOT EXISTS (SELECT 1 FROM insulin_carb_ratios WHERE meal_type = 'lunch');

INSERT INTO insulin_carb_ratios (meal_type, ratio)
SELECT 'dinner', 0.0833 WHERE NOT EXISTS (SELECT 1 FROM insulin_carb_ratios WHERE meal_type = 'dinner');

INSERT INTO insulin_carb_ratios (meal_type, ratio)
SELECT 'snack', 0.1 WHERE NOT EXISTS (SELECT 1 FROM insulin_carb_ratios WHERE meal_type = 'snack');

INSERT INTO insulin_sensitivity_factors (factor, time_of_day)
SELECT 50, 'all' WHERE NOT EXISTS (SELECT 1 FROM insulin_sensitivity_factors);
`;
