import { useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, TextInput, Button, SegmentedButtons, Card } from 'react-native-paper';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { database } from '../src/database/db';
import type { GlucoseUnit } from '../src/types';

export default function Onboarding() {
  const router = useRouter();
  const [glucoseUnit, setGlucoseUnit] = useState<GlucoseUnit>('mg/dL');
  const [targetLow, setTargetLow] = useState('80');
  const [targetHigh, setTargetHigh] = useState('120');
  const [insulinType, setInsulinType] = useState('Rapid-Acting');

  // Carb ratios for different meals
  const [breakfastRatio, setBreakfastRatio] = useState('15'); // 1:15 ratio
  const [lunchRatio, setLunchRatio] = useState('12');
  const [dinnerRatio, setDinnerRatio] = useState('12');
  const [snackRatio, setSnackRatio] = useState('10');

  // Insulin sensitivity factor (ISF)
  const [sensitivityFactor, setSensitivityFactor] = useState('50');

  const [loading, setLoading] = useState(false);

  async function handleComplete() {
    setLoading(true);
    try {
      // Update user settings
      await database.updateUserSettings({
        glucoseUnit,
        targetGlucoseLow: parseFloat(targetLow),
        targetGlucoseHigh: parseFloat(targetHigh),
        insulinType,
      });

      // Update carb ratios (convert from ratio to decimal)
      await database.updateInsulinCarbRatio('breakfast', 1 / parseFloat(breakfastRatio));
      await database.updateInsulinCarbRatio('lunch', 1 / parseFloat(lunchRatio));
      await database.updateInsulinCarbRatio('dinner', 1 / parseFloat(dinnerRatio));
      await database.updateInsulinCarbRatio('snack', 1 / parseFloat(snackRatio));

      // Update insulin sensitivity factor
      await database.updateInsulinSensitivityFactor(parseFloat(sensitivityFactor));

      // Mark onboarding as completed
      await AsyncStorage.setItem('hasCompletedOnboarding', 'true');

      router.replace('/(tabs)');
    } catch (error) {
      console.error('Error saving onboarding data:', error);
      alert('Failed to save settings. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const isValid = () => {
    return (
      parseFloat(targetLow) > 0 &&
      parseFloat(targetHigh) > parseFloat(targetLow) &&
      parseFloat(breakfastRatio) > 0 &&
      parseFloat(lunchRatio) > 0 &&
      parseFloat(dinnerRatio) > 0 &&
      parseFloat(snackRatio) > 0 &&
      parseFloat(sensitivityFactor) > 0
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="headlineMedium" style={styles.title}>
          Welcome to Food Log
        </Text>

        <Text variant="bodyLarge" style={styles.subtitle}>
          Let's set up your diabetes management profile. You can change these settings later.
        </Text>

        <Card style={styles.card}>
          <Card.Content>
            <Text variant="titleMedium" style={styles.cardTitle}>
              Glucose Preferences
            </Text>

            <Text variant="bodyMedium" style={styles.label}>
              Glucose Unit
            </Text>
            <SegmentedButtons
              value={glucoseUnit}
              onValueChange={(value) => setGlucoseUnit(value as GlucoseUnit)}
              buttons={[
                { value: 'mg/dL', label: 'mg/dL' },
                { value: 'mmol/L', label: 'mmol/L' },
              ]}
              style={styles.segmented}
            />

            <Text variant="bodyMedium" style={styles.label}>
              Target Glucose Range
            </Text>
            <View style={styles.row}>
              <TextInput
                label="Low"
                value={targetLow}
                onChangeText={setTargetLow}
                keyboardType="numeric"
                style={styles.halfInput}
                right={<TextInput.Affix text={glucoseUnit} />}
              />
              <TextInput
                label="High"
                value={targetHigh}
                onChangeText={setTargetHigh}
                keyboardType="numeric"
                style={styles.halfInput}
                right={<TextInput.Affix text={glucoseUnit} />}
              />
            </View>
          </Card.Content>
        </Card>

        <Card style={styles.card}>
          <Card.Content>
            <Text variant="titleMedium" style={styles.cardTitle}>
              Insulin Parameters
            </Text>

            <TextInput
              label="Insulin Type"
              value={insulinType}
              onChangeText={setInsulinType}
              style={styles.input}
              placeholder="e.g., Humalog, NovoLog, Apidra"
            />

            <Text variant="bodyMedium" style={styles.sectionLabel}>
              Insulin-to-Carb Ratios (I:C)
            </Text>
            <Text variant="bodySmall" style={styles.helperText}>
              Enter the number of grams of carbs covered by 1 unit of insulin
            </Text>

            <TextInput
              label="Breakfast Ratio (1:X)"
              value={breakfastRatio}
              onChangeText={setBreakfastRatio}
              keyboardType="numeric"
              style={styles.input}
              placeholder="e.g., 15 for 1:15 ratio"
            />

            <TextInput
              label="Lunch Ratio (1:X)"
              value={lunchRatio}
              onChangeText={setLunchRatio}
              keyboardType="numeric"
              style={styles.input}
              placeholder="e.g., 12 for 1:12 ratio"
            />

            <TextInput
              label="Dinner Ratio (1:X)"
              value={dinnerRatio}
              onChangeText={setDinnerRatio}
              keyboardType="numeric"
              style={styles.input}
              placeholder="e.g., 12 for 1:12 ratio"
            />

            <TextInput
              label="Snack Ratio (1:X)"
              value={snackRatio}
              onChangeText={setSnackRatio}
              keyboardType="numeric"
              style={styles.input}
              placeholder="e.g., 10 for 1:10 ratio"
            />

            <Text variant="bodyMedium" style={styles.sectionLabel}>
              Insulin Sensitivity Factor (ISF)
            </Text>
            <Text variant="bodySmall" style={styles.helperText}>
              How much 1 unit of insulin lowers your blood glucose
            </Text>

            <TextInput
              label="Sensitivity Factor"
              value={sensitivityFactor}
              onChangeText={setSensitivityFactor}
              keyboardType="numeric"
              style={styles.input}
              right={<TextInput.Affix text={glucoseUnit} />}
              placeholder="e.g., 50"
            />
          </Card.Content>
        </Card>

        <Button
          mode="contained"
          onPress={handleComplete}
          disabled={!isValid() || loading}
          loading={loading}
          style={styles.button}
        >
          Complete Setup
        </Button>

        <Text variant="bodySmall" style={styles.disclaimer}>
          These values should be provided by your healthcare team. If you're unsure, consult
          your diabetes educator or endocrinologist.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    padding: 20,
  },
  title: {
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#1976d2',
    textAlign: 'center',
  },
  subtitle: {
    marginBottom: 20,
    textAlign: 'center',
    color: '#666',
  },
  card: {
    marginBottom: 20,
  },
  cardTitle: {
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#1976d2',
  },
  label: {
    marginTop: 10,
    marginBottom: 8,
    fontWeight: '500',
  },
  sectionLabel: {
    marginTop: 20,
    marginBottom: 5,
    fontWeight: '500',
  },
  helperText: {
    marginBottom: 10,
    color: '#666',
  },
  input: {
    marginBottom: 15,
    backgroundColor: '#fff',
  },
  halfInput: {
    flex: 1,
    marginHorizontal: 5,
    backgroundColor: '#fff',
  },
  row: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  segmented: {
    marginBottom: 15,
  },
  button: {
    marginTop: 10,
    marginBottom: 15,
  },
  disclaimer: {
    textAlign: 'center',
    color: '#666',
    fontStyle: 'italic',
    marginBottom: 30,
  },
});
