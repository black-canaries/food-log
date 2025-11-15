import { useState, useEffect, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Dimensions } from 'react-native';
import { Text, Card, SegmentedButtons } from 'react-native-paper';
import { LineChart } from 'react-native-chart-kit';
import { useFocusEffect } from 'expo-router';
import { database } from '../../src/database/db';
import { getDateRange, formatDate } from '../../src/utils/formatting';
import {
  calculateAverageGlucose,
  calculateTimeInRange,
  calculateGlucoseStdDev,
  formatGlucose,
} from '../../src/utils/calculations';
import type { GlucoseReading, MealLog, UserSettings } from '../../src/types';
import { parseISO, format } from 'date-fns';

export default function Analytics() {
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [glucoseReadings, setGlucoseReadings] = useState<GlucoseReading[]>([]);
  const [mealLogs, setMealLogs] = useState<MealLog[]>([]);
  const [dateRange, setDateRange] = useState(7);

  const loadData = async () => {
    const range = getDateRange(dateRange);
    const [userSettings, readings, meals] = await Promise.all([
      database.getUserSettings(),
      database.getGlucoseReadings(range.start, range.end),
      database.getMealLogs(range.start, range.end),
    ]);

    setSettings(userSettings);
    setGlucoseReadings(readings);
    setMealLogs(meals);
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [dateRange])
  );

  const glucoseValues = glucoseReadings.map((r) => r.value);
  const avgGlucose = calculateAverageGlucose(glucoseValues);
  const timeInRange = settings
    ? calculateTimeInRange(glucoseValues, settings.targetGlucoseLow, settings.targetGlucoseHigh)
    : 0;
  const stdDev = calculateGlucoseStdDev(glucoseValues);
  const totalCarbs = mealLogs.reduce((sum, meal) => sum + meal.totalCarbs, 0);
  const avgCarbsPerMeal = mealLogs.length > 0 ? totalCarbs / mealLogs.length : 0;

  // Prepare chart data
  const getChartData = () => {
    if (glucoseReadings.length === 0) {
      return {
        labels: ['No Data'],
        datasets: [{ data: [0] }],
      };
    }

    // Group readings by day and calculate daily averages
    const dailyData = new Map<string, number[]>();

    glucoseReadings.forEach((reading) => {
      const date = format(parseISO(reading.timestamp), 'MM/dd');
      if (!dailyData.has(date)) {
        dailyData.set(date, []);
      }
      dailyData.get(date)!.push(reading.value);
    });

    const labels: string[] = [];
    const data: number[] = [];

    Array.from(dailyData.entries())
      .slice(-7) // Last 7 days only for chart
      .forEach(([date, values]) => {
        labels.push(date);
        data.push(calculateAverageGlucose(values));
      });

    return {
      labels,
      datasets: [{ data: data.length > 0 ? data : [0] }],
    };
  };

  const chartData = getChartData();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text variant="headlineSmall" style={styles.title}>
        Analytics & Trends
      </Text>

      <SegmentedButtons
        value={dateRange.toString()}
        onValueChange={(value) => setDateRange(parseInt(value))}
        buttons={[
          { value: '7', label: '7 Days' },
          { value: '14', label: '14 Days' },
          { value: '30', label: '30 Days' },
        ]}
        style={styles.segmented}
      />

      {/* Summary Stats */}
      <View style={styles.statsGrid}>
        <Card style={styles.statCard}>
          <Card.Content>
            <Text variant="bodySmall" style={styles.statLabel}>
              Avg Glucose
            </Text>
            <Text variant="headlineSmall" style={styles.statValue}>
              {glucoseReadings.length > 0
                ? settings
                  ? formatGlucose(avgGlucose, settings.glucoseUnit)
                  : Math.round(avgGlucose)
                : 'N/A'}
            </Text>
          </Card.Content>
        </Card>

        <Card style={styles.statCard}>
          <Card.Content>
            <Text variant="bodySmall" style={styles.statLabel}>
              Time in Range
            </Text>
            <Text variant="headlineSmall" style={styles.statValue}>
              {glucoseReadings.length > 0 ? `${timeInRange}%` : 'N/A'}
            </Text>
          </Card.Content>
        </Card>

        <Card style={styles.statCard}>
          <Card.Content>
            <Text variant="bodySmall" style={styles.statLabel}>
              Glucose Variability
            </Text>
            <Text variant="headlineSmall" style={styles.statValue}>
              {glucoseReadings.length > 0
                ? settings
                  ? formatGlucose(stdDev, settings.glucoseUnit)
                  : Math.round(stdDev)
                : 'N/A'}
            </Text>
          </Card.Content>
        </Card>

        <Card style={styles.statCard}>
          <Card.Content>
            <Text variant="bodySmall" style={styles.statLabel}>
              Total Readings
            </Text>
            <Text variant="headlineSmall" style={styles.statValue}>
              {glucoseReadings.length}
            </Text>
          </Card.Content>
        </Card>

        <Card style={styles.statCard}>
          <Card.Content>
            <Text variant="bodySmall" style={styles.statLabel}>
              Total Meals
            </Text>
            <Text variant="headlineSmall" style={styles.statValue}>
              {mealLogs.length}
            </Text>
          </Card.Content>
        </Card>

        <Card style={styles.statCard}>
          <Card.Content>
            <Text variant="bodySmall" style={styles.statLabel}>
              Avg Carbs/Meal
            </Text>
            <Text variant="headlineSmall" style={styles.statValue}>
              {mealLogs.length > 0 ? `${Math.round(avgCarbsPerMeal)}g` : 'N/A'}
            </Text>
          </Card.Content>
        </Card>
      </View>

      {/* Glucose Trend Chart */}
      <Card style={styles.chartCard}>
        <Card.Content>
          <Text variant="titleMedium" style={styles.chartTitle}>
            Glucose Trend
          </Text>

          {glucoseReadings.length > 0 ? (
            <LineChart
              data={chartData}
              width={Dimensions.get('window').width - 64}
              height={220}
              chartConfig={{
                backgroundColor: '#fff',
                backgroundGradientFrom: '#fff',
                backgroundGradientTo: '#fff',
                decimalPlaces: 0,
                color: (opacity = 1) => `rgba(33, 150, 243, ${opacity})`,
                labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                style: {
                  borderRadius: 16,
                },
                propsForDots: {
                  r: '4',
                  strokeWidth: '2',
                  stroke: '#2196F3',
                },
              }}
              bezier
              style={styles.chart}
            />
          ) : (
            <Text variant="bodyMedium" style={styles.noDataText}>
              No glucose data available for this period
            </Text>
          )}

          {settings && glucoseReadings.length > 0 && (
            <View style={styles.legendContainer}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#4caf50' }]} />
                <Text variant="bodySmall">
                  Target: {formatGlucose(settings.targetGlucoseLow, settings.glucoseUnit)} -{' '}
                  {formatGlucose(settings.targetGlucoseHigh, settings.glucoseUnit)}
                </Text>
              </View>
            </View>
          )}
        </Card.Content>
      </Card>

      {/* Glucose Distribution */}
      {settings && glucoseReadings.length > 0 && (
        <Card style={styles.card}>
          <Card.Content>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              Glucose Distribution
            </Text>

            {(() => {
              const low = glucoseValues.filter((v) => v < settings.targetGlucoseLow).length;
              const inRange = glucoseValues.filter(
                (v) => v >= settings.targetGlucoseLow && v <= settings.targetGlucoseHigh
              ).length;
              const high = glucoseValues.filter((v) => v > settings.targetGlucoseHigh).length;
              const total = glucoseValues.length;

              return (
                <View style={styles.distributionContainer}>
                  <View style={styles.distributionRow}>
                    <View style={[styles.distributionBar, styles.lowBar, { flex: low }]} />
                    <View style={[styles.distributionBar, styles.normalBar, { flex: inRange }]} />
                    <View style={[styles.distributionBar, styles.highBar, { flex: high }]} />
                  </View>

                  <View style={styles.distributionStats}>
                    <View style={styles.distributionItem}>
                      <View style={[styles.distributionDot, { backgroundColor: '#f44336' }]} />
                      <Text variant="bodySmall">Low: {Math.round((low / total) * 100)}%</Text>
                    </View>
                    <View style={styles.distributionItem}>
                      <View style={[styles.distributionDot, { backgroundColor: '#4caf50' }]} />
                      <Text variant="bodySmall">
                        In Range: {Math.round((inRange / total) * 100)}%
                      </Text>
                    </View>
                    <View style={styles.distributionItem}>
                      <View style={[styles.distributionDot, { backgroundColor: '#ff9800' }]} />
                      <Text variant="bodySmall">High: {Math.round((high / total) * 100)}%</Text>
                    </View>
                  </View>
                </View>
              );
            })()}
          </Card.Content>
        </Card>
      )}

      {/* Meal Statistics */}
      {mealLogs.length > 0 && (
        <Card style={styles.card}>
          <Card.Content>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              Meal Statistics
            </Text>

            {(() => {
              const mealTypes = ['breakfast', 'lunch', 'dinner', 'snack'];
              const mealStats = mealTypes.map((type) => {
                const meals = mealLogs.filter((m) => m.mealType === type);
                const totalCarbs = meals.reduce((sum, m) => sum + m.totalCarbs, 0);
                const avgCarbs = meals.length > 0 ? totalCarbs / meals.length : 0;

                return {
                  type,
                  count: meals.length,
                  avgCarbs,
                };
              });

              return mealStats.map((stat) => (
                <View key={stat.type} style={styles.mealStatRow}>
                  <Text variant="bodyMedium" style={styles.mealStatLabel}>
                    {stat.type.charAt(0).toUpperCase() + stat.type.slice(1)}:
                  </Text>
                  <Text variant="bodyMedium" style={styles.mealStatValue}>
                    {stat.count} meals • Avg {Math.round(stat.avgCarbs)}g carbs
                  </Text>
                </View>
              ));
            })()}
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
  title: {
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#1976d2',
  },
  segmented: {
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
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
  chartCard: {
    marginBottom: 16,
  },
  chartTitle: {
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#1976d2',
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  noDataText: {
    textAlign: 'center',
    color: '#999',
    marginVertical: 32,
  },
  legendContainer: {
    marginTop: 12,
    alignItems: 'center',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  card: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#1976d2',
  },
  distributionContainer: {
    marginTop: 8,
  },
  distributionRow: {
    flexDirection: 'row',
    height: 40,
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 16,
  },
  distributionBar: {
    minWidth: 1,
  },
  lowBar: {
    backgroundColor: '#f44336',
  },
  normalBar: {
    backgroundColor: '#4caf50',
  },
  highBar: {
    backgroundColor: '#ff9800',
  },
  distributionStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  distributionItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  distributionDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 6,
  },
  mealStatRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  mealStatLabel: {
    fontWeight: '500',
  },
  mealStatValue: {
    color: '#666',
  },
});
