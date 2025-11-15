import type { BolusCalculatorInput, BolusCalculatorResult, GlucoseUnit } from '../types';

/**
 * Calculate insulin bolus dose based on carbs and blood glucose
 */
export function calculateBolusDose(input: BolusCalculatorInput): BolusCalculatorResult {
  const { currentGlucose, targetGlucose, totalCarbs, carbRatio, sensitivityFactor, activeInsulin = 0 } = input;

  // Calculate insulin needed to cover carbs
  // carbRatio is in units per gram (e.g., 1:10 ratio = 0.1)
  const carbCoverage = totalCarbs * carbRatio;

  // Calculate correction dose for high blood glucose
  let correction = 0;
  if (currentGlucose > targetGlucose) {
    correction = (currentGlucose - targetGlucose) / sensitivityFactor;
  }

  // Adjust for active insulin (insulin on board)
  const activeInsulinAdjustment = activeInsulin;

  // Total dose (round to 1 decimal place)
  const totalDose = Math.max(0, Math.round((carbCoverage + correction - activeInsulinAdjustment) * 10) / 10);

  // Generate recommendation
  let recommendation = '';
  if (totalDose === 0) {
    recommendation = 'No insulin needed at this time.';
  } else if (totalDose > 15) {
    recommendation = 'Large dose detected. Please verify your calculations and consult your healthcare provider if unsure.';
  } else if (currentGlucose < targetGlucose && totalCarbs === 0) {
    recommendation = 'Blood glucose is below target. Consider consuming carbohydrates instead of insulin.';
  } else {
    recommendation = `Recommended dose: ${totalDose} units`;
  }

  return {
    carbCoverage: Math.round(carbCoverage * 10) / 10,
    correction: Math.round(correction * 10) / 10,
    totalDose,
    activeInsulinAdjustment,
    recommendation,
  };
}

/**
 * Convert glucose value between mg/dL and mmol/L
 */
export function convertGlucose(value: number, fromUnit: GlucoseUnit, toUnit: GlucoseUnit): number {
  if (fromUnit === toUnit) return value;

  if (fromUnit === 'mg/dL' && toUnit === 'mmol/L') {
    return Math.round((value / 18) * 10) / 10;
  } else {
    return Math.round((value * 18) * 10) / 10;
  }
}

/**
 * Calculate time in range percentage
 */
export function calculateTimeInRange(
  readings: number[],
  targetLow: number,
  targetHigh: number
): number {
  if (readings.length === 0) return 0;

  const inRange = readings.filter(r => r >= targetLow && r <= targetHigh).length;
  return Math.round((inRange / readings.length) * 100);
}

/**
 * Calculate average glucose
 */
export function calculateAverageGlucose(readings: number[]): number {
  if (readings.length === 0) return 0;
  const sum = readings.reduce((acc, val) => acc + val, 0);
  return Math.round((sum / readings.length) * 10) / 10;
}

/**
 * Calculate glucose standard deviation (variability)
 */
export function calculateGlucoseStdDev(readings: number[]): number {
  if (readings.length === 0) return 0;

  const avg = calculateAverageGlucose(readings);
  const squaredDiffs = readings.map(r => Math.pow(r - avg, 2));
  const variance = squaredDiffs.reduce((acc, val) => acc + val, 0) / readings.length;

  return Math.round(Math.sqrt(variance) * 10) / 10;
}

/**
 * Estimate carbohydrate adjustment based on glucose response
 */
export function suggestCarbAdjustment(
  originalCarbs: number,
  expectedGlucoseIncrease: number,
  actualGlucoseIncrease: number,
  sensitivityFactor: number
): { adjustedCarbs: number; reason: string } {
  // Calculate the difference in glucose response
  const glucoseDifference = actualGlucoseIncrease - expectedGlucoseIncrease;

  // Estimate how many extra carbs would cause this glucose increase
  // Using the sensitivity factor: 1 unit of insulin lowers glucose by sensitivityFactor
  // And assuming the carb ratio, we can estimate carbs

  const insulinEquivalent = glucoseDifference / sensitivityFactor;

  // Assuming a typical ratio of 1:10 (can be adjusted)
  const carbDifference = insulinEquivalent * 10;

  const adjustedCarbs = Math.round((originalCarbs + carbDifference) * 10) / 10;

  let reason = '';
  if (glucoseDifference > 30) {
    reason = `Blood glucose increased ${Math.round(glucoseDifference)}mg/dL more than expected. ` +
             `Consider increasing carb estimate by approximately ${Math.round(carbDifference)}g.`;
  } else if (glucoseDifference < -30) {
    reason = `Blood glucose increased ${Math.round(Math.abs(glucoseDifference))}mg/dL less than expected. ` +
             `Consider decreasing carb estimate by approximately ${Math.round(Math.abs(carbDifference))}g.`;
  } else {
    reason = 'Carbohydrate estimate appears accurate based on glucose response.';
  }

  return {
    adjustedCarbs: Math.max(0, adjustedCarbs),
    reason,
  };
}

/**
 * Format glucose value with unit
 */
export function formatGlucose(value: number, unit: GlucoseUnit): string {
  if (unit === 'mmol/L') {
    return `${value.toFixed(1)} ${unit}`;
  }
  return `${Math.round(value)} ${unit}`;
}

/**
 * Determine if glucose is in range
 */
export function isGlucoseInRange(value: number, targetLow: number, targetHigh: number): 'low' | 'normal' | 'high' {
  if (value < targetLow) return 'low';
  if (value > targetHigh) return 'high';
  return 'normal';
}
