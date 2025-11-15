import { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, Alert } from 'react-native';
import { Text, TextInput, Button, Card, Divider, Chip, SegmentedButtons } from 'react-native-paper';
import { database } from '../../src/database/db';
import { calculateBolusDose, formatGlucose } from '../../src/utils/calculations';
import { getCurrentTimestamp } from '../../src/utils/formatting';
import type { UserSettings, InsulinCarbRatio, MealType, BolusCalculatorInput } from '../../src/types';

export default function Calculator() {
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [carbRatios, setCarbRatios] = useState<InsulinCarbRatio[]>([]);
  const [sensitivityFactor, setSensitivityFactor] = useState(50);

  const [currentGlucose, setCurrentGlucose] = useState('');
  const [totalCarbs, setTotalCarbs] = useState('');
  const [mealType, setMealType] = useState<MealType>('breakfast');
  const [activeInsulin, setActiveInsulin] = useState('0');
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const [userSettings, ratios, isf] = await Promise.all([
      database.getUserSettings(),
      database.getInsulinCarbRatios(),
      database.getInsulinSensitivityFactor(),
    ]);

    setSettings(userSettings);
    setCarbRatios(ratios);
    setSensitivityFactor(isf);
  };

  const calculate = () => {
    const glucose = parseFloat(currentGlucose);
    const carbs = parseFloat(totalCarbs);
    const activeIns = parseFloat(activeInsulin);

    if (!glucose || glucose <= 0) {
      Alert.alert('Error', 'Please enter a valid current glucose value');
      return;
    }

    if (!carbs || carbs < 0) {
      Alert.alert('Error', 'Please enter a valid carbohydrate amount');
      return;
    }

    if (!settings) {
      Alert.alert('Error', 'Settings not loaded');
      return;
    }

    // Get carb ratio for selected meal type
    const ratio = carbRatios.find((r) => r.mealType === mealType);
    if (!ratio) {
      Alert.alert('Error', 'Carb ratio not configured for this meal type');
      return;
    }

    const input: BolusCalculatorInput = {
      currentGlucose: glucose,
      targetGlucose: (settings.targetGlucoseLow + settings.targetGlucoseHigh) / 2,
      totalCarbs: carbs,
      carbRatio: ratio.ratio,
      sensitivityFactor,
      activeInsulin: activeIns,
    };

    const calculationResult = calculateBolusDose(input);
    setResult(calculationResult);
  };

  const logDose = async () => {
    if (!result) return;

    try {
      await database.createInsulinDose({
        userId: 1,
        timestamp: getCurrentTimestamp(),
        totalDose: result.totalDose,
        carbCoverage: result.carbCoverage,
        correction: result.correction,
        currentGlucose: parseFloat(currentGlucose),
        targetGlucose: settings
          ? (settings.targetGlucoseLow + settings.targetGlucoseHigh) / 2
          : undefined,
        calculationMethod: 'Calculator',
      });

      Alert.alert(
        'Success',
        'Insulin dose logged successfully',
        [
          {
            text: 'OK',
            onPress: () => {
              // Clear form
              setCurrentGlucose('');
              setTotalCarbs('');
              setActiveInsulin('0');
              setResult(null);
            },
          },
        ]
      );
    } catch (error) {
      console.error('Error logging insulin dose:', error);
      Alert.alert('Error', 'Failed to log insulin dose');
    }
  };

  const reset = () => {
    setCurrentGlucose('');
    setTotalCarbs('');
    setActiveInsulin('0');
    setResult(null);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Card style={styles.card}>
        <Card.Content>
          <Text variant="headlineSmall" style={styles.title}>
            Insulin Bolus Calculator
          </Text>

          <Text variant="bodySmall" style={styles.warning}>
            Always verify calculations and consult your healthcare provider before administering
            insulin.
          </Text>

          <Divider style={styles.divider} />

          <Text variant="bodyMedium" style={styles.label}>
            Current Blood Glucose *
          </Text>
          <TextInput
            label={`Glucose (${settings?.glucoseUnit || 'mg/dL'})`}
            value={currentGlucose}
            onChangeText={setCurrentGlucose}
            keyboardType="numeric"
            style={styles.input}
            right={<TextInput.Affix text={settings?.glucoseUnit || 'mg/dL'} />}
          />

          <Text variant="bodyMedium" style={styles.label}>
            Total Carbohydrates *
          </Text>
          <TextInput
            label="Carbohydrates"
            value={totalCarbs}
            onChangeText={setTotalCarbs}
            keyboardType="numeric"
            style={styles.input}
            right={<TextInput.Affix text="grams" />}
          />

          <Text variant="bodyMedium" style={styles.label}>
            Meal Type
          </Text>
          <SegmentedButtons
            value={mealType}
            onValueChange={(value) => setMealType(value as MealType)}
            buttons={[
              { value: 'breakfast', label: 'Breakfast' },
              { value: 'lunch', label: 'Lunch' },
              { value: 'dinner', label: 'Dinner' },
              { value: 'snack', label: 'Snack' },
            ]}
            style={styles.segmented}
          />

          <Text variant="bodyMedium" style={styles.label}>
            Active Insulin (IOB)
          </Text>
          <TextInput
            label="Active Insulin"
            value={activeInsulin}
            onChangeText={setActiveInsulin}
            keyboardType="numeric"
            style={styles.input}
            right={<TextInput.Affix text="units" />}
          />

          {settings && (
            <Card style={styles.settingsCard}>
              <Card.Content>
                <Text variant="bodySmall" style={styles.settingsTitle}>
                  Current Settings:
                </Text>
                <Text variant="bodySmall" style={styles.settingsText}>
                  • Target Range: {formatGlucose(settings.targetGlucoseLow, settings.glucoseUnit)}{' '}
                  - {formatGlucose(settings.targetGlucoseHigh, settings.glucoseUnit)}
                </Text>
                <Text variant="bodySmall" style={styles.settingsText}>
                  • I:C Ratio ({mealType}):{' '}
                  {carbRatios.find((r) => r.mealType === mealType)
                    ? `1:${Math.round(1 / carbRatios.find((r) => r.mealType === mealType)!.ratio)}`
                    : 'Not set'}
                </Text>
                <Text variant="bodySmall" style={styles.settingsText}>
                  • ISF: 1 unit lowers glucose by {sensitivityFactor} {settings.glucoseUnit}
                </Text>
              </Card.Content>
            </Card>
          )}

          <View style={styles.buttonRow}>
            <Button mode="outlined" onPress={reset} style={styles.button}>
              Reset
            </Button>
            <Button mode="contained" onPress={calculate} style={styles.button}>
              Calculate
            </Button>
          </View>
        </Card.Content>
      </Card>

      {result && (
        <Card style={styles.resultCard}>
          <Card.Content>
            <Text variant="headlineSmall" style={styles.resultTitle}>
              Recommended Dose
            </Text>

            <View style={styles.resultRow}>
              <Text variant="displaySmall" style={styles.resultValue}>
                {result.totalDose}
              </Text>
              <Text variant="titleLarge" style={styles.resultUnit}>
                units
              </Text>
            </View>

            <Divider style={styles.divider} />

            <View style={styles.breakdownRow}>
              <Text variant="bodyMedium" style={styles.breakdownLabel}>
                Carb Coverage:
              </Text>
              <Text variant="bodyMedium" style={styles.breakdownValue}>
                {result.carbCoverage} units
              </Text>
            </View>

            <View style={styles.breakdownRow}>
              <Text variant="bodyMedium" style={styles.breakdownLabel}>
                Correction Dose:
              </Text>
              <Text variant="bodyMedium" style={styles.breakdownValue}>
                {result.correction} units
              </Text>
            </View>

            {result.activeInsulinAdjustment > 0 && (
              <View style={styles.breakdownRow}>
                <Text variant="bodyMedium" style={styles.breakdownLabel}>
                  Active Insulin:
                </Text>
                <Text variant="bodyMedium" style={styles.breakdownValue}>
                  -{result.activeInsulinAdjustment} units
                </Text>
              </View>
            )}

            <Divider style={styles.divider} />

            {result.totalDose > 15 && (
              <Card style={styles.warningCard}>
                <Card.Content>
                  <Text variant="bodySmall" style={styles.warningText}>
                    Large dose detected! Please verify your inputs and consult your healthcare
                    provider if unsure.
                  </Text>
                </Card.Content>
              </Card>
            )}

            <Text variant="bodyMedium" style={styles.recommendation}>
              {result.recommendation}
            </Text>

            <Button mode="contained" onPress={logDose} style={styles.logButton}>
              Log This Dose
            </Button>

            <Text variant="bodySmall" style={styles.disclaimer}>
              This is a calculated recommendation. Always verify before administering insulin and
              consult your healthcare provider for dosing decisions.
            </Text>
          </Card.Content>
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    padding: 16,
  },
  card: {
    marginBottom: 16,
  },
  title: {
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#1976d2',
  },
  warning: {
    color: '#f57c00',
    marginBottom: 12,
    fontStyle: 'italic',
  },
  divider: {
    marginVertical: 16,
  },
  label: {
    marginTop: 8,
    marginBottom: 8,
    fontWeight: '500',
  },
  input: {
    marginBottom: 16,
    backgroundColor: '#fff',
  },
  segmented: {
    marginBottom: 16,
  },
  settingsCard: {
    marginBottom: 16,
    backgroundColor: '#f0f7ff',
  },
  settingsTitle: {
    fontWeight: 'bold',
    marginBottom: 8,
  },
  settingsText: {
    marginBottom: 4,
    color: '#666',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
  },
  button: {
    flex: 1,
  },
  resultCard: {
    marginBottom: 16,
    backgroundColor: '#e3f2fd',
  },
  resultTitle: {
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#1976d2',
    marginBottom: 16,
  },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'baseline',
    marginBottom: 16,
  },
  resultValue: {
    fontWeight: 'bold',
    color: '#1976d2',
    marginRight: 8,
  },
  resultUnit: {
    color: '#1976d2',
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 4,
  },
  breakdownLabel: {
    color: '#666',
  },
  breakdownValue: {
    fontWeight: 'bold',
  },
  warningCard: {
    marginVertical: 12,
    backgroundColor: '#fff3e0',
  },
  warningText: {
    color: '#e65100',
    fontWeight: '500',
  },
  recommendation: {
    marginTop: 12,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  logButton: {
    marginTop: 16,
  },
  disclaimer: {
    marginTop: 12,
    textAlign: 'center',
    color: '#666',
    fontStyle: 'italic',
  },
});
