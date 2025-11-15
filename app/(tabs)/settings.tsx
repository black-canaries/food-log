import { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, Alert, Share } from 'react-native';
import {
  Text,
  Card,
  TextInput,
  Button,
  SegmentedButtons,
  Divider,
  List,
} from 'react-native-paper';
import { database } from '../../src/database/db';
import { getDateRange } from '../../src/utils/formatting';
import type { UserSettings, GlucoseUnit, MealType } from '../../src/types';

export default function Settings() {
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [glucoseUnit, setGlucoseUnit] = useState<GlucoseUnit>('mg/dL');
  const [targetLow, setTargetLow] = useState('');
  const [targetHigh, setTargetHigh] = useState('');
  const [insulinType, setInsulinType] = useState('');

  const [breakfastRatio, setBreakfastRatio] = useState('');
  const [lunchRatio, setLunchRatio] = useState('');
  const [dinnerRatio, setDinnerRatio] = useState('');
  const [snackRatio, setSnackRatio] = useState('');
  const [sensitivityFactor, setSensitivityFactor] = useState('');

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const [userSettings, carbRatios, isf] = await Promise.all([
      database.getUserSettings(),
      database.getInsulinCarbRatios(),
      database.getInsulinSensitivityFactor(),
    ]);

    if (userSettings) {
      setSettings(userSettings);
      setGlucoseUnit(userSettings.glucoseUnit);
      setTargetLow(userSettings.targetGlucoseLow.toString());
      setTargetHigh(userSettings.targetGlucoseHigh.toString());
      setInsulinType(userSettings.insulinType || '');
    }

    carbRatios.forEach((ratio) => {
      const ratioValue = Math.round(1 / ratio.ratio).toString();
      switch (ratio.mealType) {
        case 'breakfast':
          setBreakfastRatio(ratioValue);
          break;
        case 'lunch':
          setLunchRatio(ratioValue);
          break;
        case 'dinner':
          setDinnerRatio(ratioValue);
          break;
        case 'snack':
          setSnackRatio(ratioValue);
          break;
      }
    });

    setSensitivityFactor(isf.toString());
  };

  const saveSettings = async () => {
    setLoading(true);
    try {
      await database.updateUserSettings({
        glucoseUnit,
        targetGlucoseLow: parseFloat(targetLow),
        targetGlucoseHigh: parseFloat(targetHigh),
        insulinType,
      });

      await database.updateInsulinCarbRatio('breakfast', 1 / parseFloat(breakfastRatio));
      await database.updateInsulinCarbRatio('lunch', 1 / parseFloat(lunchRatio));
      await database.updateInsulinCarbRatio('dinner', 1 / parseFloat(dinnerRatio));
      await database.updateInsulinCarbRatio('snack', 1 / parseFloat(snackRatio));

      await database.updateInsulinSensitivityFactor(parseFloat(sensitivityFactor));

      Alert.alert('Success', 'Settings saved successfully');
      await loadSettings();
    } catch (error) {
      console.error('Error saving settings:', error);
      Alert.alert('Error', 'Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  const exportData = async (days: number) => {
    try {
      const range = getDateRange(days);
      const [meals, glucose, insulin] = await Promise.all([
        database.getMealLogs(range.start, range.end),
        database.getGlucoseReadings(range.start, range.end),
        database.getInsulinDoses(range.start, range.end),
      ]);

      const exportData = {
        exportDate: new Date().toISOString(),
        dateRange: {
          start: range.start,
          end: range.end,
        },
        meals,
        glucoseReadings: glucose,
        insulinDoses: insulin,
      };

      const jsonString = JSON.stringify(exportData, null, 2);

      // For mobile, we can share the data
      await Share.share({
        message: jsonString,
        title: `Food Log Export - Last ${days} Days`,
      });

      Alert.alert('Success', 'Data exported successfully');
    } catch (error) {
      console.error('Error exporting data:', error);
      Alert.alert('Error', 'Failed to export data');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text variant="headlineSmall" style={styles.title}>
        Settings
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

          <TextInput
            label="Insulin Type"
            value={insulinType}
            onChangeText={setInsulinType}
            style={styles.input}
          />
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleMedium" style={styles.cardTitle}>
            Insulin Parameters
          </Text>

          <Text variant="bodyMedium" style={styles.sectionLabel}>
            Insulin-to-Carb Ratios (1:X)
          </Text>

          <TextInput
            label="Breakfast Ratio"
            value={breakfastRatio}
            onChangeText={setBreakfastRatio}
            keyboardType="numeric"
            style={styles.input}
            placeholder="e.g., 15 for 1:15"
          />

          <TextInput
            label="Lunch Ratio"
            value={lunchRatio}
            onChangeText={setLunchRatio}
            keyboardType="numeric"
            style={styles.input}
            placeholder="e.g., 12 for 1:12"
          />

          <TextInput
            label="Dinner Ratio"
            value={dinnerRatio}
            onChangeText={setDinnerRatio}
            keyboardType="numeric"
            style={styles.input}
            placeholder="e.g., 12 for 1:12"
          />

          <TextInput
            label="Snack Ratio"
            value={snackRatio}
            onChangeText={setSnackRatio}
            keyboardType="numeric"
            style={styles.input}
            placeholder="e.g., 10 for 1:10"
          />

          <Text variant="bodyMedium" style={styles.sectionLabel}>
            Insulin Sensitivity Factor
          </Text>

          <TextInput
            label="Sensitivity Factor"
            value={sensitivityFactor}
            onChangeText={setSensitivityFactor}
            keyboardType="numeric"
            style={styles.input}
            right={<TextInput.Affix text={glucoseUnit} />}
          />
        </Card.Content>
      </Card>

      <Button mode="contained" onPress={saveSettings} loading={loading} style={styles.saveButton}>
        Save Settings
      </Button>

      <Divider style={styles.divider} />

      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleMedium" style={styles.cardTitle}>
            Data Export
          </Text>

          <Text variant="bodySmall" style={styles.helperText}>
            Export your data to share with your healthcare provider or for backup purposes.
          </Text>

          <Button
            mode="outlined"
            onPress={() => exportData(7)}
            style={styles.exportButton}
            icon="download"
          >
            Export Last 7 Days
          </Button>

          <Button
            mode="outlined"
            onPress={() => exportData(30)}
            style={styles.exportButton}
            icon="download"
          >
            Export Last 30 Days
          </Button>

          <Button
            mode="outlined"
            onPress={() => exportData(90)}
            style={styles.exportButton}
            icon="download"
          >
            Export Last 90 Days
          </Button>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleMedium" style={styles.cardTitle}>
            About
          </Text>

          <List.Item
            title="Version"
            description="1.0.0"
            left={(props) => <List.Icon {...props} icon="information" />}
          />

          <Divider />

          <List.Item
            title="Medical Disclaimer"
            description="View important medical information"
            left={(props) => <List.Icon {...props} icon="alert" />}
            onPress={() =>
              Alert.alert(
                'Medical Disclaimer',
                'This application is a personal tracking tool and not a substitute for professional medical advice. Always consult your healthcare provider before making changes to your insulin regimen.'
              )
            }
          />
        </Card.Content>
      </Card>

      <Text variant="bodySmall" style={styles.disclaimer}>
        All data is stored locally on your device. No information is transmitted to external
        servers.
      </Text>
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
    paddingBottom: 32,
  },
  title: {
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#1976d2',
  },
  card: {
    marginBottom: 16,
  },
  cardTitle: {
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#1976d2',
  },
  label: {
    marginTop: 8,
    marginBottom: 8,
    fontWeight: '500',
  },
  sectionLabel: {
    marginTop: 16,
    marginBottom: 8,
    fontWeight: '500',
  },
  helperText: {
    marginBottom: 16,
    color: '#666',
  },
  input: {
    marginBottom: 16,
    backgroundColor: '#fff',
  },
  halfInput: {
    flex: 1,
    marginHorizontal: 4,
    marginBottom: 16,
    backgroundColor: '#fff',
  },
  row: {
    flexDirection: 'row',
  },
  segmented: {
    marginBottom: 16,
  },
  saveButton: {
    marginBottom: 16,
  },
  divider: {
    marginVertical: 24,
  },
  exportButton: {
    marginBottom: 12,
  },
  disclaimer: {
    textAlign: 'center',
    color: '#666',
    fontStyle: 'italic',
    marginTop: 16,
  },
});
