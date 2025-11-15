import { useState, useEffect, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Alert } from 'react-native';
import {
  Text,
  FAB,
  Portal,
  Modal,
  TextInput,
  Button,
  Card,
  Chip,
  SegmentedButtons,
} from 'react-native-paper';
import { useFocusEffect } from 'expo-router';
import { database } from '../../src/database/db';
import { getCurrentTimestamp, formatDateTime, getDateRange } from '../../src/utils/formatting';
import { formatGlucose, isGlucoseInRange } from '../../src/utils/calculations';
import type { GlucoseReading, GlucoseContext, UserSettings } from '../../src/types';

export default function GlucoseLog() {
  const [modalVisible, setModalVisible] = useState(false);
  const [readings, setReadings] = useState<GlucoseReading[]>([]);
  const [settings, setSettings] = useState<UserSettings | null>(null);

  const [glucoseValue, setGlucoseValue] = useState('');
  const [context, setContext] = useState<GlucoseContext>('pre-meal');
  const [notes, setNotes] = useState('');
  const [dateRange, setDateRange] = useState(7); // days

  const loadData = async () => {
    const [userSettings, glucoseReadings] = await Promise.all([
      database.getUserSettings(),
      database.getGlucoseReadings(
        getDateRange(dateRange).start,
        getDateRange(dateRange).end
      ),
    ]);

    setSettings(userSettings);
    setReadings(glucoseReadings);
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [dateRange])
  );

  const saveReading = async () => {
    const value = parseFloat(glucoseValue);

    if (!value || value <= 0) {
      Alert.alert('Error', 'Please enter a valid glucose value');
      return;
    }

    if (!settings) {
      Alert.alert('Error', 'Failed to load settings');
      return;
    }

    try {
      await database.createGlucoseReading({
        userId: 1,
        timestamp: getCurrentTimestamp(),
        value,
        unit: settings.glucoseUnit,
        context,
        notes: notes || undefined,
      });

      Alert.alert('Success', 'Glucose reading saved');
      setModalVisible(false);
      setGlucoseValue('');
      setNotes('');
      loadData();
    } catch (error) {
      console.error('Error saving glucose reading:', error);
      Alert.alert('Error', 'Failed to save reading');
    }
  };

  const getStatusColor = (value: number) => {
    if (!settings) return '#666';

    const status = isGlucoseInRange(value, settings.targetGlucoseLow, settings.targetGlucoseHigh);
    if (status === 'low') return '#f44336';
    if (status === 'high') return '#ff9800';
    return '#4caf50';
  };

  const getStatusLabel = (value: number) => {
    if (!settings) return '';

    const status = isGlucoseInRange(value, settings.targetGlucoseLow, settings.targetGlucoseHigh);
    if (status === 'low') return 'Low';
    if (status === 'high') return 'High';
    return 'In Range';
  };

  return (
    <View style={styles.container}>
      <View style={styles.filterContainer}>
        <SegmentedButtons
          value={dateRange.toString()}
          onValueChange={(value) => setDateRange(parseInt(value))}
          buttons={[
            { value: '1', label: 'Today' },
            { value: '7', label: '7 Days' },
            { value: '30', label: '30 Days' },
          ]}
        />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {settings && (
          <Card style={styles.targetCard}>
            <Card.Content>
              <Text variant="bodyMedium" style={styles.targetText}>
                Target Range: {formatGlucose(settings.targetGlucoseLow, settings.glucoseUnit)} -{' '}
                {formatGlucose(settings.targetGlucoseHigh, settings.glucoseUnit)}
              </Text>
            </Card.Content>
          </Card>
        )}

        {readings.length > 0 ? (
          readings.map((reading) => (
            <Card key={reading.id} style={styles.readingCard}>
              <Card.Content>
                <View style={styles.readingHeader}>
                  <View>
                    <Text
                      variant="headlineSmall"
                      style={[styles.glucoseValue, { color: getStatusColor(reading.value) }]}
                    >
                      {settings ? formatGlucose(reading.value, settings.glucoseUnit) : reading.value}
                    </Text>
                    <Text variant="bodySmall" style={styles.timestamp}>
                      {formatDateTime(reading.timestamp)}
                    </Text>
                  </View>
                  <Chip
                    mode="outlined"
                    textStyle={{ color: getStatusColor(reading.value) }}
                    style={{ borderColor: getStatusColor(reading.value) }}
                  >
                    {getStatusLabel(reading.value)}
                  </Chip>
                </View>

                <View style={styles.contextRow}>
                  <Chip mode="outlined" compact icon="information">
                    {reading.context}
                  </Chip>
                  {reading.minutesAfterMeal && (
                    <Chip mode="outlined" compact>
                      {reading.minutesAfterMeal} min after meal
                    </Chip>
                  )}
                </View>

                {reading.notes && (
                  <Text variant="bodySmall" style={styles.notes}>
                    {reading.notes}
                  </Text>
                )}
              </Card.Content>
            </Card>
          ))
        ) : (
          <Card style={styles.emptyCard}>
            <Card.Content>
              <Text variant="bodyMedium" style={styles.emptyText}>
                No glucose readings for this period
              </Text>
            </Card.Content>
          </Card>
        )}
      </ScrollView>

      <FAB
        icon="plus"
        style={styles.fab}
        onPress={() => setModalVisible(true)}
        label="Add Reading"
      />

      <Portal>
        <Modal
          visible={modalVisible}
          onDismiss={() => setModalVisible(false)}
          contentContainerStyle={styles.modal}
        >
          <Text variant="headlineSmall" style={styles.modalTitle}>
            Add Glucose Reading
          </Text>

          <TextInput
            label={`Glucose Value (${settings?.glucoseUnit || 'mg/dL'})`}
            value={glucoseValue}
            onChangeText={setGlucoseValue}
            keyboardType="numeric"
            style={styles.input}
            autoFocus
          />

          <Text variant="bodyMedium" style={styles.label}>
            Context
          </Text>
          <SegmentedButtons
            value={context}
            onValueChange={(value) => setContext(value as GlucoseContext)}
            buttons={[
              { value: 'fasting', label: 'Fasting' },
              { value: 'pre-meal', label: 'Pre-Meal' },
              { value: 'post-meal', label: 'Post-Meal' },
              { value: 'bedtime', label: 'Bedtime' },
              { value: 'other', label: 'Other' },
            ]}
            style={styles.segmented}
          />

          <TextInput
            label="Notes (optional)"
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
            style={styles.input}
          />

          <View style={styles.buttonRow}>
            <Button mode="outlined" onPress={() => setModalVisible(false)} style={styles.button}>
              Cancel
            </Button>
            <Button mode="contained" onPress={saveReading} style={styles.button}>
              Save
            </Button>
          </View>
        </Modal>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  filterContainer: {
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  content: {
    padding: 16,
  },
  targetCard: {
    marginBottom: 16,
    backgroundColor: '#e3f2fd',
  },
  targetText: {
    textAlign: 'center',
    fontWeight: '500',
    color: '#1976d2',
  },
  readingCard: {
    marginBottom: 12,
  },
  readingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  glucoseValue: {
    fontWeight: 'bold',
  },
  timestamp: {
    color: '#666',
    marginTop: 4,
  },
  contextRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  notes: {
    marginTop: 12,
    fontStyle: 'italic',
    color: '#666',
  },
  emptyCard: {
    marginTop: 32,
  },
  emptyText: {
    textAlign: 'center',
    color: '#999',
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: '#2196F3',
  },
  modal: {
    backgroundColor: 'white',
    padding: 20,
    margin: 20,
    borderRadius: 8,
  },
  modalTitle: {
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#1976d2',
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
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  button: {
    flex: 1,
  },
});
