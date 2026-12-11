/**
 * Nutri7 Pure Calculation Engine (nutritionCalculator.js)
 * Implements Mifflin-St Jeor BMR, TDEE based on daily steps,
 * Goal-adjusted Target Calories, and Activity-Goal Macro Percentages Matrix.
 */

function calculateNutrition(profile) {
  const {
    birthYear,
    gender = 'Male',
    height = 170,
    heightUnit = 'cm',
    weight = 70,
    weightUnit = 'kg',
    dailyStepsGoal = 8000,
    goal = 'Maintain', // 'Weight Loss' | 'Maintain' | 'Weight Gain'
  } = profile;

  // Step A: Data Normalization
  const currentYear = new Date().getFullYear();
  const age = Math.max(10, currentYear - (parseInt(birthYear, 10) || (currentYear - 25)));
  const weight_kg = weightUnit === 'lbs' ? parseFloat(weight) * 0.453592 : parseFloat(weight);
  const height_cm = heightUnit === 'ft' ? parseFloat(height) * 30.48 : parseFloat(height);

  // Step B: BMR Calculation (Mifflin–St Jeor Equation)
  let bmr = (10 * weight_kg) + (6.25 * height_cm) - (5 * age);
  if (gender.toLowerCase() === 'female') {
    bmr -= 161;
  } else {
    bmr += 5;
  }

  // Step C: Activity Factor & TDEE (based on Daily Step Goal)
  let activityFactor = 1.20;
  let activityLevel = 'Sedentary';
  const steps = parseInt(dailyStepsGoal, 10) || 8000;

  if (steps < 3000) {
    activityFactor = 1.20;
    activityLevel = 'Sedentary';
  } else if (steps <= 5999) {
    activityFactor = 1.30;
    activityLevel = 'Lightly active';
  } else if (steps <= 7999) {
    activityFactor = 1.45;
    activityLevel = 'Moderately active';
  } else if (steps <= 9999) {
    activityFactor = 1.55;
    activityLevel = 'Active';
  } else if (steps <= 12499) {
    activityFactor = 1.65;
    activityLevel = 'Very active';
  } else {
    activityFactor = 1.75;
    activityLevel = 'Extremely active';
  }

  const tdee = bmr * activityFactor;

  // Step D: Target Calories
  let targetCalories = tdee;
  const cleanGoal = (goal || 'Maintain').trim();

  if (cleanGoal === 'Weight Loss') {
    targetCalories = tdee * 0.85;
  } else if (cleanGoal === 'Weight Gain') {
    targetCalories = tdee * 1.10;
  } else {
    targetCalories = tdee;
  }

  targetCalories = Math.round(targetCalories);

  // Step E: Macronutrient Percentages Matrix
  // Matrix format: [proteinRatio, carbRatio, fatRatio]
  const macroMatrix = {
    'Sedentary_Weight Loss': [0.30, 0.40, 0.30],
    'Sedentary_Maintain': [0.25, 0.45, 0.30],
    'Sedentary_Weight Gain': [0.25, 0.50, 0.25],

    'Lightly active_Weight Loss': [0.30, 0.45, 0.25],
    'Lightly active_Maintain': [0.25, 0.50, 0.25],
    'Lightly active_Weight Gain': [0.25, 0.50, 0.25],

    'Moderately active_Weight Loss': [0.30, 0.45, 0.25],
    'Moderately active_Maintain': [0.30, 0.45, 0.25],
    'Moderately active_Weight Gain': [0.25, 0.50, 0.25],

    'Active_Weight Loss': [0.30, 0.50, 0.20],
    'Active_Maintain': [0.30, 0.50, 0.20],
    'Active_Weight Gain': [0.30, 0.50, 0.20],

    'Very active_Weight Loss': [0.30, 0.50, 0.20],
    'Very active_Maintain': [0.30, 0.50, 0.20],
    'Very active_Weight Gain': [0.30, 0.50, 0.20],

    'Extremely active_Weight Loss': [0.30, 0.50, 0.20],
    'Extremely active_Maintain': [0.30, 0.55, 0.15],
    'Extremely active_Weight Gain': [0.30, 0.55, 0.15],
  };

  const lookupKey = `${activityLevel}_${cleanGoal}`;
  const defaultRatio = [0.30, 0.45, 0.25];
  const [proteinPct, carbPct, fatPct] = macroMatrix[lookupKey] || defaultRatio;

  // Step F: Grams Conversion
  const proteinGrams = Math.round((targetCalories * proteinPct) / 4);
  const carbGrams = Math.round((targetCalories * carbPct) / 4);
  const fatGrams = Math.round((targetCalories * fatPct) / 9);
  const totalMacroGrams = proteinGrams + carbGrams + fatGrams;

  return {
    age,
    weight_kg: Math.round(weight_kg * 10) / 10,
    height_cm: Math.round(height_cm * 10) / 10,
    bmr: Math.round(bmr),
    activityFactor,
    activityLevel,
    tdee: Math.round(tdee),
    targetCalories,
    macroPercentages: {
      protein: Math.round(proteinPct * 100),
      carbs: Math.round(carbPct * 100),
      fat: Math.round(fatPct * 100),
    },
    macroGrams: {
      proteinGrams,
      carbGrams,
      fatGrams,
      totalMacroGrams,
    },
  };
}

module.exports = { calculateNutrition };
