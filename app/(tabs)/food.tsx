import { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, Alert } from 'react-native';
import {
  Text,
  FAB,
  Portal,
  Modal,
  TextInput,
  Button,
  Searchbar,
  Card,
  Chip,
  SegmentedButtons,
  IconButton,
} from 'react-native-paper';
import { database } from '../../src/database/db';
import { getCurrentTimestamp, formatDateTime } from '../../src/utils/formatting';
import type { FoodItem, MealType } from '../../src/types';

interface FoodEntry {
  foodItem: FoodItem | null;
  foodName: string;
  servings: string;
  carbs: number;
}

export default function FoodLog() {
  const [modalVisible, setModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [foodItems, setFoodItems] = useState<FoodItem[]>([]);
  const [selectedMealType, setSelectedMealType] = useState<MealType>('breakfast');
  const [foodEntries, setFoodEntries] = useState<FoodEntry[]>([]);
  const [notes, setNotes] = useState('');

  // New food item modal
  const [showNewFoodModal, setShowNewFoodModal] = useState(false);
  const [newFoodName, setNewFoodName] = useState('');
  const [newServingSize, setNewServingSize] = useState('');
  const [newServingUnit, setNewServingUnit] = useState('serving');
  const [newCarbs, setNewCarbs] = useState('');

  useEffect(() => {
    loadFoodItems();
  }, []);

  const loadFoodItems = async () => {
    const items = await database.getAllFoodItems();
    setFoodItems(items);
  };

  const searchFoodItems = async (query: string) => {
    if (query.trim() === '') {
      loadFoodItems();
    } else {
      const results = await database.searchFoodItems(query);
      setFoodItems(results);
    }
  };

  const addFoodEntry = (item: FoodItem) => {
    setFoodEntries([
      ...foodEntries,
      {
        foodItem: item,
        foodName: item.name,
        servings: '1',
        carbs: item.carbsPerServing,
      },
    ]);
  };

  const addCustomFood = () => {
    setFoodEntries([
      ...foodEntries,
      {
        foodItem: null,
        foodName: '',
        servings: '1',
        carbs: 0,
      },
    ]);
  };

  const updateFoodEntry = (index: number, field: keyof FoodEntry, value: any) => {
    const updated = [...foodEntries];
    updated[index] = { ...updated[index], [field]: value };

    // Recalculate carbs if servings changed
    if (field === 'servings' && updated[index].foodItem) {
      const servings = parseFloat(value) || 0;
      updated[index].carbs = updated[index].foodItem!.carbsPerServing * servings;
    }

    setFoodEntries(updated);
  };

  const removeFoodEntry = (index: number) => {
    setFoodEntries(foodEntries.filter((_, i) => i !== index));
  };

  const saveMeal = async () => {
    if (foodEntries.length === 0) {
      Alert.alert('Error', 'Please add at least one food item');
      return;
    }

    try {
      const totalCarbs = foodEntries.reduce((sum, entry) => sum + entry.carbs, 0);

      // Create meal log
      const mealLogId = await database.createMealLog({
        userId: 1,
        timestamp: getCurrentTimestamp(),
        mealType: selectedMealType,
        totalCarbs,
        notes: notes || undefined,
      });

      // Add food entries
      for (const entry of foodEntries) {
        await database.addMealFoodEntry({
          mealLogId,
          foodItemId: entry.foodItem?.id,
          foodName: entry.foodName,
          servings: parseFloat(entry.servings),
          carbsEstimate: entry.carbs,
        });
      }

      Alert.alert('Success', 'Meal logged successfully');
      setModalVisible(false);
      setFoodEntries([]);
      setNotes('');
    } catch (error) {
      console.error('Error saving meal:', error);
      Alert.alert('Error', 'Failed to save meal');
    }
  };

  const saveNewFoodItem = async () => {
    if (!newFoodName || !newServingSize || !newCarbs) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    try {
      const foodId = await database.createFoodItem({
        name: newFoodName,
        servingSize: newServingSize,
        servingUnit: newServingUnit,
        carbsPerServing: parseFloat(newCarbs),
        isFavorite: false,
      });

      const foodItem = await database.getFoodItemById(foodId);
      if (foodItem) {
        addFoodEntry(foodItem);
      }

      setShowNewFoodModal(false);
      setNewFoodName('');
      setNewServingSize('');
      setNewCarbs('');
      loadFoodItems();
    } catch (error) {
      console.error('Error saving food item:', error);
      Alert.alert('Error', 'Failed to save food item');
    }
  };

  const totalCarbs = foodEntries.reduce((sum, entry) => sum + entry.carbs, 0);

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="headlineSmall" style={styles.title}>
          Food Database
        </Text>

        <Searchbar
          placeholder="Search foods..."
          onChangeText={(query) => {
            setSearchQuery(query);
            searchFoodItems(query);
          }}
          value={searchQuery}
          style={styles.searchBar}
        />

        {foodItems.slice(0, 20).map((item) => (
          <Card key={item.id} style={styles.foodCard} onPress={() => addFoodEntry(item)}>
            <Card.Content>
              <View style={styles.foodHeader}>
                <Text variant="titleMedium">{item.name}</Text>
                {item.isFavorite && (
                  <Chip mode="outlined" compact icon="star">
                    Favorite
                  </Chip>
                )}
              </View>
              <Text variant="bodySmall" style={styles.foodDetails}>
                {item.servingSize} {item.servingUnit} = {item.carbsPerServing}g carbs
              </Text>
            </Card.Content>
          </Card>
        ))}

        {foodItems.length === 0 && (
          <Text variant="bodyMedium" style={styles.emptyText}>
            No food items found. Create a new one!
          </Text>
        )}
      </ScrollView>

      <FAB
        icon="plus"
        style={styles.fab}
        onPress={() => setModalVisible(true)}
        label="Log Meal"
      />

      {/* Log Meal Modal */}
      <Portal>
        <Modal
          visible={modalVisible}
          onDismiss={() => setModalVisible(false)}
          contentContainerStyle={styles.modal}
        >
          <ScrollView>
            <Text variant="headlineSmall" style={styles.modalTitle}>
              Log Meal
            </Text>

            <Text variant="bodyMedium" style={styles.label}>
              Meal Type
            </Text>
            <SegmentedButtons
              value={selectedMealType}
              onValueChange={(value) => setSelectedMealType(value as MealType)}
              buttons={[
                { value: 'breakfast', label: 'Breakfast' },
                { value: 'lunch', label: 'Lunch' },
                { value: 'dinner', label: 'Dinner' },
                { value: 'snack', label: 'Snack' },
              ]}
              style={styles.segmented}
            />

            <Text variant="bodyMedium" style={styles.label}>
              Food Items
            </Text>

            {foodEntries.map((entry, index) => (
              <Card key={index} style={styles.entryCard}>
                <Card.Content>
                  <View style={styles.entryHeader}>
                    <TextInput
                      label="Food Name"
                      value={entry.foodName}
                      onChangeText={(text) => updateFoodEntry(index, 'foodName', text)}
                      style={styles.foodNameInput}
                      editable={!entry.foodItem}
                    />
                    <IconButton
                      icon="close"
                      size={20}
                      onPress={() => removeFoodEntry(index)}
                    />
                  </View>
                  <View style={styles.row}>
                    <TextInput
                      label="Servings"
                      value={entry.servings}
                      onChangeText={(text) => updateFoodEntry(index, 'servings', text)}
                      keyboardType="numeric"
                      style={styles.servingsInput}
                    />
                    <TextInput
                      label="Carbs (g)"
                      value={entry.carbs.toFixed(1)}
                      onChangeText={(text) =>
                        updateFoodEntry(index, 'carbs', parseFloat(text) || 0)
                      }
                      keyboardType="numeric"
                      style={styles.carbsInput}
                    />
                  </View>
                </Card.Content>
              </Card>
            ))}

            <View style={styles.addButtonsRow}>
              <Button
                mode="outlined"
                icon="plus"
                onPress={addCustomFood}
                style={styles.addButton}
              >
                Custom Food
              </Button>
              <Button
                mode="outlined"
                icon="database-plus"
                onPress={() => setShowNewFoodModal(true)}
                style={styles.addButton}
              >
                New Food Item
              </Button>
            </View>

            <TextInput
              label="Notes (optional)"
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={3}
              style={styles.notesInput}
            />

            <Card style={styles.totalCard}>
              <Card.Content>
                <Text variant="titleLarge" style={styles.totalText}>
                  Total Carbs: {totalCarbs.toFixed(1)}g
                </Text>
              </Card.Content>
            </Card>

            <View style={styles.buttonRow}>
              <Button mode="outlined" onPress={() => setModalVisible(false)} style={styles.button}>
                Cancel
              </Button>
              <Button mode="contained" onPress={saveMeal} style={styles.button}>
                Save Meal
              </Button>
            </View>
          </ScrollView>
        </Modal>

        {/* New Food Item Modal */}
        <Modal
          visible={showNewFoodModal}
          onDismiss={() => setShowNewFoodModal(false)}
          contentContainerStyle={styles.modal}
        >
          <Text variant="headlineSmall" style={styles.modalTitle}>
            Create New Food Item
          </Text>

          <TextInput
            label="Food Name *"
            value={newFoodName}
            onChangeText={setNewFoodName}
            style={styles.input}
          />

          <View style={styles.row}>
            <TextInput
              label="Serving Size *"
              value={newServingSize}
              onChangeText={setNewServingSize}
              style={styles.halfInput}
              placeholder="e.g., 1 cup, 100g"
            />
            <TextInput
              label="Unit"
              value={newServingUnit}
              onChangeText={setNewServingUnit}
              style={styles.halfInput}
              placeholder="e.g., serving, cup"
            />
          </View>

          <TextInput
            label="Carbs per Serving (g) *"
            value={newCarbs}
            onChangeText={setNewCarbs}
            keyboardType="numeric"
            style={styles.input}
          />

          <View style={styles.buttonRow}>
            <Button
              mode="outlined"
              onPress={() => setShowNewFoodModal(false)}
              style={styles.button}
            >
              Cancel
            </Button>
            <Button mode="contained" onPress={saveNewFoodItem} style={styles.button}>
              Save & Add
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
  content: {
    padding: 16,
  },
  title: {
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#1976d2',
  },
  searchBar: {
    marginBottom: 16,
  },
  foodCard: {
    marginBottom: 8,
  },
  foodHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  foodDetails: {
    color: '#666',
  },
  emptyText: {
    textAlign: 'center',
    color: '#999',
    marginTop: 32,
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
    maxHeight: '90%',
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
  segmented: {
    marginBottom: 16,
  },
  entryCard: {
    marginBottom: 12,
  },
  entryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  foodNameInput: {
    flex: 1,
    backgroundColor: '#fff',
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  servingsInput: {
    flex: 1,
    backgroundColor: '#fff',
  },
  carbsInput: {
    flex: 1,
    backgroundColor: '#fff',
  },
  addButtonsRow: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 12,
  },
  addButton: {
    flex: 1,
  },
  notesInput: {
    marginBottom: 16,
    backgroundColor: '#fff',
  },
  totalCard: {
    marginBottom: 16,
    backgroundColor: '#e3f2fd',
  },
  totalText: {
    fontWeight: 'bold',
    color: '#1976d2',
    textAlign: 'center',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
  },
  button: {
    flex: 1,
  },
  input: {
    marginBottom: 12,
    backgroundColor: '#fff',
  },
  halfInput: {
    flex: 1,
    backgroundColor: '#fff',
  },
});
