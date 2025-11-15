# Food Log - Diabetes Management Application

A comprehensive mobile application for Type 1 diabetes management that enables users to log food and beverage consumption, calculate mealtime insulin bolus doses, and refine carbohydrate estimations through historical blood glucose response analysis.

## Medical Disclaimer

**IMPORTANT: This application is a personal tracking tool and NOT a substitute for professional medical advice, diagnosis, or treatment.**

- Always consult your healthcare provider before making changes to your insulin regimen
- Verify all insulin dose calculations before administration
- This app's recommendations are based on your input and may not account for all factors affecting blood glucose
- Never rely solely on this app for diabetes management decisions
- In case of hypoglycemia, hyperglycemia, or any medical emergency, seek immediate medical attention
- The developers assume no liability for any medical outcomes resulting from the use of this application

## Features

### Core Functionality

1. **Food & Beverage Logging**
   - Create and maintain a personal food database
   - Quick entry for frequently consumed items
   - Detailed nutritional information tracking
   - Carbohydrate estimation and refinement
   - Meal categorization (breakfast, lunch, dinner, snack)

2. **Blood Glucose Tracking**
   - Log glucose readings with contextual information
   - Track pre-meal, post-meal, fasting, and bedtime readings
   - Visual indicators for glucose levels (low, in-range, high)
   - Historical glucose trend analysis

3. **Insulin Bolus Calculator**
   - Calculate mealtime insulin doses based on:
     - Current blood glucose
     - Total carbohydrates
     - Insulin-to-carb ratios (customizable by meal type)
     - Insulin sensitivity factor
     - Active insulin (insulin on board)
   - Separate breakdown of carb coverage and correction doses
   - Safety warnings for large doses

4. **Analytics & Visualizations**
   - Glucose trend charts
   - Time-in-range metrics
   - Average glucose calculations
   - Glucose variability analysis
   - Meal statistics and carbohydrate patterns
   - Glucose distribution visualization

5. **Personalization**
   - Customizable glucose units (mg/dL or mmol/L)
   - Individual insulin-to-carb ratios for different meal types
   - Adjustable target glucose ranges
   - Insulin sensitivity factor configuration
   - Personal food database with favorites

6. **Data Management**
   - Local SQLite database for secure data storage
   - Data export functionality (JSON format)
   - Export data for 7, 30, or 90-day periods
   - Share data with healthcare providers

## Technology Stack

- **Framework**: React Native with Expo SDK
- **Language**: TypeScript (strict mode)
- **Navigation**: Expo Router
- **UI Components**: React Native Paper
- **Database**: Expo SQLite
- **Storage**: AsyncStorage for preferences
- **Charts**: React Native Chart Kit
- **Date Handling**: date-fns

## Project Structure

```
food-log/
├── app/                          # Expo Router app directory
│   ├── (tabs)/                   # Tab-based navigation
│   │   ├── _layout.tsx          # Tab navigator configuration
│   │   ├── index.tsx            # Dashboard/Home screen
│   │   ├── food.tsx             # Food logging screen
│   │   ├── glucose.tsx          # Glucose tracking screen
│   │   ├── calculator.tsx       # Insulin calculator
│   │   ├── analytics.tsx        # Analytics & trends
│   │   └── settings.tsx         # Settings & preferences
│   ├── _layout.tsx              # Root layout
│   ├── index.tsx                # Entry point
│   ├── disclaimer.tsx           # Medical disclaimer
│   └── onboarding.tsx           # Initial setup
├── src/
│   ├── components/              # Reusable components
│   ├── database/                # Database layer
│   │   ├── db.ts               # Database service
│   │   └── schema.ts           # Table definitions
│   ├── types/                   # TypeScript type definitions
│   │   └── index.ts            # Core types
│   └── utils/                   # Utility functions
│       ├── calculations.ts      # Bolus calculations
│       ├── formatting.ts        # Date/time formatting
│       └── sampleData.ts        # Sample data generator
├── assets/                      # Images and icons
├── package.json
├── tsconfig.json
└── app.json
```

## Installation & Setup

### Prerequisites

- Node.js (v18 or later)
- npm or yarn
- Expo CLI
- iOS Simulator (Mac only) or Android Emulator

### Installation Steps

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd food-log
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm start
   ```

4. **Run on a device**
   - iOS: Press `i` in the terminal or run `npm run ios`
   - Android: Press `a` in the terminal or run `npm run android`
   - Web: Press `w` in the terminal or run `npm run web`

## First-Time Setup

When you first launch the application:

1. **Accept Medical Disclaimer**
   - Read and understand the medical disclaimer
   - Check the acknowledgment box
   - Click "Accept and Continue"

2. **Complete Onboarding**
   - Set glucose unit preference (mg/dL or mmol/L)
   - Configure target glucose range
   - Enter insulin type
   - Set insulin-to-carb ratios for each meal type
   - Configure insulin sensitivity factor
   - Click "Complete Setup"

3. **Start Using the App**
   - You'll be taken to the Dashboard
   - Begin logging meals, glucose readings, and insulin doses

## Data Models

### Core Entities

#### UserSettings
- Glucose unit preference
- Target glucose range (low/high)
- Insulin type
- Basal insulin (optional)

#### InsulinCarbRatio
- Meal type (breakfast, lunch, dinner, snack)
- Ratio (units of insulin per gram of carbs)
- Time-based scheduling (optional)

#### InsulinSensitivityFactor
- How much 1 unit of insulin lowers blood glucose
- Can vary by time of day

#### FoodItem
- Name, description
- Serving size and unit
- Carbs per serving
- Category, glycemic index
- Favorite flag
- Preparation method, notes

#### MealLog
- Timestamp, meal type
- Total carbohydrates
- Associated food entries
- Link to insulin dose
- Notes

#### GlucoseReading
- Timestamp, value, unit
- Context (fasting, pre-meal, post-meal, bedtime)
- Link to meal (for post-meal readings)
- Minutes after meal
- Notes

#### InsulinDose
- Timestamp
- Total dose (carb coverage + correction)
- Calculation methodology
- Current glucose, target glucose
- Link to meal
- Notes

## Usage Guide

### Logging a Meal

1. Navigate to the "Food Log" tab
2. Tap the "Log Meal" button
3. Select meal type (breakfast, lunch, dinner, snack)
4. Add food items:
   - Select from your food database, or
   - Add custom food with carb estimate, or
   - Create new food item to add to database
5. Adjust servings as needed
6. Review total carbohydrates
7. Add notes (optional)
8. Tap "Save Meal"

### Recording Glucose

1. Navigate to the "Glucose" tab
2. Tap "Add Reading"
3. Enter glucose value
4. Select context (fasting, pre-meal, post-meal, etc.)
5. Add notes (optional)
6. Tap "Save"

### Calculating Insulin Dose

1. Navigate to the "Calculator" tab
2. Enter current blood glucose
3. Enter total carbohydrates from meal
4. Select meal type (uses appropriate ratio)
5. Enter active insulin if applicable
6. Review current settings
7. Tap "Calculate"
8. Review recommended dose breakdown
9. Verify calculation before administering
10. Tap "Log This Dose" to record

### Viewing Analytics

1. Navigate to the "Analytics" tab
2. Select time period (7, 14, or 30 days)
3. Review:
   - Average glucose
   - Time in range percentage
   - Glucose variability
   - Glucose trend chart
   - Glucose distribution
   - Meal statistics

### Modifying Settings

1. Navigate to the "Settings" tab
2. Update any parameters:
   - Glucose preferences
   - Target ranges
   - Insulin ratios
   - Sensitivity factor
3. Tap "Save Settings"

### Exporting Data

1. Navigate to the "Settings" tab
2. Scroll to "Data Export" section
3. Choose time period:
   - Last 7 days
   - Last 30 days
   - Last 90 days
4. Data will be exported as JSON
5. Share with healthcare provider or save for backup

## Calculation Methodologies

### Insulin Bolus Calculation

The app uses the standard bolus calculation formula:

```
Total Dose = Carb Coverage + Correction - Active Insulin

Carb Coverage = Total Carbs × Carb Ratio
Correction = (Current Glucose - Target Glucose) / Sensitivity Factor
```

**Example:**
- Current glucose: 150 mg/dL
- Target glucose: 100 mg/dL
- Total carbs: 60g
- Carb ratio: 1:12 (0.0833 units/g)
- Sensitivity factor: 50 mg/dL per unit
- Active insulin: 0 units

```
Carb Coverage = 60 × (1/12) = 5.0 units
Correction = (150 - 100) / 50 = 1.0 units
Total Dose = 5.0 + 1.0 - 0 = 6.0 units
```

### Time in Range

Percentage of glucose readings within target range:

```
Time in Range % = (Readings in Range / Total Readings) × 100
```

### Glucose Variability

Standard deviation of glucose readings:

```
σ = √(Σ(x - μ)² / n)
```

Where:
- x = individual glucose reading
- μ = mean glucose
- n = number of readings

## Safety Features

1. **Dose Verification Warnings**
   - Large dose alerts (>15 units)
   - Low glucose warnings
   - Recommendation to verify all calculations

2. **Medical Disclaimers**
   - Prominent warnings throughout app
   - Emphasis on healthcare provider consultation
   - Clear limitations of app functionality

3. **Data Validation**
   - Input range checking
   - Required field validation
   - Numeric input sanitization

## Privacy & Security

- All data stored locally on device
- No external data transmission
- No user account or authentication required
- Data export under user control
- SQLite database encryption (device-level)

## Development

### Running in Development

```bash
npm start
```

### Building for Production

**iOS:**
```bash
eas build --platform ios
```

**Android:**
```bash
eas build --platform android
```

### Testing

The app includes sample data generation for testing:

```typescript
import { generateSampleData } from './src/utils/sampleData';

// Call this function to populate with realistic test data
await generateSampleData();
```

## Troubleshooting

### Database Issues

If you encounter database errors:
1. Clear app data/cache
2. Reinstall the application
3. Database will reinitialize automatically

### Chart Display Issues

If charts don't render:
1. Ensure you have glucose readings for the selected period
2. Try changing the date range
3. Restart the application

### Calculation Discrepancies

If calculations seem incorrect:
1. Verify your settings (ratios, sensitivity factor)
2. Check that glucose units match your meter
3. Ensure carb estimates are accurate
4. Review active insulin value

## Future Enhancements

Potential features for future versions:
- CGM (Continuous Glucose Monitor) integration
- Insulin pump connectivity
- Machine learning for carb estimation refinement
- Exercise and activity tracking
- Medication logging
- Healthcare provider sharing portal
- Cloud backup and sync
- Pattern recognition and alerts
- A1C estimation
- Bolus on board calculation with insulin action curves

## Contributing

This is a medical application. Any contributions should:
1. Maintain medical accuracy
2. Include appropriate warnings and disclaimers
3. Follow existing code style and TypeScript patterns
4. Include comprehensive testing
5. Update documentation accordingly

## License

This application is provided as-is for personal use. Always consult healthcare professionals for medical decisions.

## Support

For issues, questions, or feedback:
- Review this documentation
- Check troubleshooting section
- Consult your healthcare provider for medical questions
- Contact app developer for technical issues

## Acknowledgments

Developed as a personal tracking tool for diabetes management. Not affiliated with any medical organization. Always follow your healthcare provider's guidance for diabetes management.

---

**Version:** 1.0.0
**Last Updated:** 2025
