import { useState, useEffect, useCallback } from 'react';
import { View, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { Text, Card, FAB, Chip } from 'react-native-paper';
import { useFocusEffect } from 'expo-router';
import { database } from '../../src/database/db';
import { getStartOfDay, getEndOfDay, formatTime, formatMealType } from '../../src/utils/formatting';
import { calculateAverageGlucose, calculateTimeInRange, formatGlucose } from '../../src/utils/calculations';
import type { MealLog, GlucoseReading, InsulinDose, UserSettings } from '../../src/types';

export default function Dashboard() {
  const [todayMeals, setTodayMeals] = useState<MealLog[]>([]);
  const [todayGlucose, setTodayGlucose] = useState<GlucoseReading[]>([]);
  const [todayInsulin, setTodayInsulin] = useState<InsulinDose[]>([]);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    const today = new Date();
    const startOfDay = getStartOfDay(today);
    const endOfDay = getEndOfDay(today);

    const [meals, glucose, insulin, userSettings] = await Promise.all([
      database.getMealLogs(startOfDay, endOfDay),
      database.getGlucoseReadings(startOfDay, endOfDay),
      database.getInsulinDoses(startOfDay, endOfDay),
      database.getUserSettings(),
    ]);

    setTodayMeals(meals);
    setTodayGlucose(glucose);
    setTodayInsulin(insulin);
    setSettings(userSettings);
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const totalCarbs = todayMeals.reduce((sum, meal) => sum + meal.totalCarbs, 0);
  const totalInsulin = todayInsulin.reduce((sum, dose) => sum + dose.totalDose, 0);
  const avgGlucose = calculateAverageGlucose(todayGlucose.map(r => r.value));
  const timeInRange = settings
    ? calculateTimeInRange(
        todayGlucose.map(r => r.value),
        settings.targetGlucoseLow,
        settings.targetGlucoseHigh
      )
    : 0;

  const latestGlucose = todayGlucose.length > 0 ? todayGlucose[0] : null;

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <Text variant="headlineSmall" style={styles.greeting}>
          Today's Summary
        </Text>

        {/* Quick Stats */}
        <View style={styles.statsGrid}>
          <Card style={styles.statCard}>
            <Card.Content>
              <Text variant="bodySmall" style={styles.statLabel}>
                Latest Glucose
              </Text>
              {latestGlucose ? (
                <>
                  <Text variant="headlineSmall" style={styles.statValue}>
                    {settings ? formatGlucose(latestGlucose.value, settings.glucoseUnit) : latestGlucose.value}
                  </Text>
                  <Text variant="bodySmall" style={styles.statTime}>
                    {formatTime(latestGlucose.timestamp)}
                  </Text>
                </>
              ) : (
                <Text variant="bodyMedium" style={styles.noData}>
                  No readings
                </Text>
              )}
            </Card.Content>
          </Card>

          <Card style={styles.statCard}>
            <Card.Content>
              <Text variant="bodySmall" style={styles.statLabel}>
                Average Glucose
              </Text>
              {todayGlucose.length > 0 ? (
                <Text variant="headlineSmall" style={styles.statValue}>
                  {settings ? formatGlucose(avgGlucose, settings.glucoseUnit) : avgGlucose}
                </Text>
              ) : (
                <Text variant="bodyMedium" style={styles.noData}>
                  No data
                </Text>
              )}
            </Card.Content>
          </Card>

          <Card style={styles.statCard}>
            <Card.Content>
              <Text variant="bodySmall" style={styles.statLabel}>
                Time in Range
              </Text>
              {todayGlucose.length > 0 ? (
                <Text variant="headlineSmall" style={styles.statValue}>
                  {timeInRange}%
                </Text>
              ) : (
                <Text variant="bodyMedium" style={styles.noData}>
                  No data
                </Text>
              )}
            </Card.Content>
          </Card>

          <Card style={styles.statCard}>
            <Card.Content>
              <Text variant="bodySmall" style={styles.statLabel}>
                Total Carbs
              </Text>
              <Text variant="headlineSmall" style={styles.statValue}>
                {Math.round(totalCarbs)}g
              </Text>
            </Card.Content>
          </Card>

          <Card style={styles.statCard}>
            <Card.Content>
              <Text variant="bodySmall" style={styles.statLabel}>
                Meals Logged
              </Text>
              <Text variant="headlineSmall" style={styles.statValue}>
                {todayMeals.length}
              </Text>
            </Card.Content>
          </Card>

          <Card style={styles.statCard}>
            <Card.Content>
              <Text variant="bodySmall" style={styles.statLabel}>
                Total Insulin
              </Text>
              <Text variant="headlineSmall" style={styles.statValue}>
                {totalInsulin.toFixed(1)}u
              </Text>
            </Card.Content>
          </Card>
        </View>

        {/* Recent Meals */}
        <Text variant="titleMedium" style={styles.sectionTitle}>
          Today's Meals
        </Text>
        {todayMeals.length > 0 ? (
          todayMeals.map((meal) => (
            <Card key={meal.id} style={styles.entryCard}>
              <Card.Content>
                <View style={styles.entryHeader}>
                  <Chip mode="outlined" compact>
                    {formatMealType(meal.mealType)}
                  </Chip>
                  <Text variant="bodySmall">{formatTime(meal.timestamp)}</Text>
                </View>
                <Text variant="bodyMedium" style={styles.entryDetail}>
                  Carbs: {Math.round(meal.totalCarbs)}g
                </Text>
                {meal.notes && (
                  <Text variant="bodySmall" style={styles.notes}>
                    {meal.notes}
                  </Text>
                )}
              </Card.Content>
            </Card>
          ))
        ) : (
          <Card style={styles.emptyCard}>
            <Card.Content>
              <Text variant="bodyMedium" style={styles.emptyText}>
                No meals logged today
              </Text>
            </Card.Content>
          </Card>
        )}

        {/* Recent Glucose Readings */}
        <Text variant="titleMedium" style={styles.sectionTitle}>
          Recent Glucose Readings
        </Text>
        {todayGlucose.slice(0, 5).length > 0 ? (
          todayGlucose.slice(0, 5).map((reading) => (
            <Card key={reading.id} style={styles.entryCard}>
              <Card.Content>
                <View style={styles.entryHeader}>
                  <Text variant="titleMedium" style={styles.glucoseValue}>
                    {settings ? formatGlucose(reading.value, settings.glucoseUnit) : reading.value}
                  </Text>
                  <Text variant="bodySmall">{formatTime(reading.timestamp)}</Text>
                </View>
                <Text variant="bodySmall" style={styles.context}>
                  {reading.context}
                </Text>
              </Card.Content>
            </Card>
          ))
        ) : (
          <Card style={styles.emptyCard}>
            <Card.Content>
              <Text variant="bodyMedium" style={styles.emptyText}>
                No glucose readings today
              </Text>
            </Card.Content>
          </Card>
        )}
      </ScrollView>
    </View>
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
  greeting: {
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#1976d2',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  statCard: {
    width: '48%',
    marginBottom: 12,
  },
  statLabel: {
    color: '#666',
    marginBottom: 4,
  },
  statValue: {
    fontWeight: 'bold',
    color: '#1976d2',
  },
  statTime: {
    color: '#999',
    marginTop: 4,
  },
  noData: {
    color: '#999',
  },
  sectionTitle: {
    fontWeight: 'bold',
    marginTop: 8,
    marginBottom: 12,
  },
  entryCard: {
    marginBottom: 8,
  },
  entryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  entryDetail: {
    marginTop: 4,
  },
  notes: {
    marginTop: 8,
    fontStyle: 'italic',
    color: '#666',
  },
  glucoseValue: {
    fontWeight: 'bold',
    color: '#2196F3',
  },
  context: {
    color: '#666',
    textTransform: 'capitalize',
  },
  emptyCard: {
    marginBottom: 16,
  },
  emptyText: {
    color: '#999',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});
