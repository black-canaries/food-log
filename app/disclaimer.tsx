import { useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, Button, Checkbox } from 'react-native-paper';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function Disclaimer() {
  const router = useRouter();
  const [accepted, setAccepted] = useState(false);

  async function handleAccept() {
    if (!accepted) return;

    try {
      await AsyncStorage.setItem('hasSeenDisclaimer', 'true');
      router.replace('/onboarding');
    } catch (error) {
      console.error('Error saving disclaimer acceptance:', error);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="headlineMedium" style={styles.title}>
          Medical Disclaimer
        </Text>

        <Text variant="bodyLarge" style={styles.section}>
          This application is a personal tracking tool designed to help you log and analyze your
          food intake, blood glucose levels, and insulin doses. It is NOT a substitute for
          professional medical advice, diagnosis, or treatment.
        </Text>

        <Text variant="titleMedium" style={styles.sectionTitle}>
          Important Warnings:
        </Text>

        <View style={styles.warningBox}>
          <Text variant="bodyMedium" style={styles.warningText}>
            • Always consult your healthcare provider before making changes to your insulin regimen
          </Text>
          <Text variant="bodyMedium" style={styles.warningText}>
            • Verify all insulin dose calculations before administration
          </Text>
          <Text variant="bodyMedium" style={styles.warningText}>
            • This app's recommendations are based on your input and may not account for all factors
            affecting blood glucose
          </Text>
          <Text variant="bodyMedium" style={styles.warningText}>
            • Never rely solely on this app for diabetes management decisions
          </Text>
          <Text variant="bodyMedium" style={styles.warningText}>
            • In case of hypoglycemia, hyperglycemia, or any medical emergency, seek immediate
            medical attention
          </Text>
          <Text variant="bodyMedium" style={styles.warningText}>
            • The developers and distributors of this application assume no liability for any
            medical outcomes resulting from its use
          </Text>
        </View>

        <Text variant="titleMedium" style={styles.sectionTitle}>
          Your Responsibilities:
        </Text>

        <Text variant="bodyMedium" style={styles.section}>
          By using this application, you acknowledge that you are responsible for:
        </Text>

        <Text variant="bodyMedium" style={styles.bulletPoint}>
          • Entering accurate data into the application
        </Text>
        <Text variant="bodyMedium" style={styles.bulletPoint}>
          • Consulting with your diabetes care team regularly
        </Text>
        <Text variant="bodyMedium" style={styles.bulletPoint}>
          • Understanding your individual insulin needs and glucose targets
        </Text>
        <Text variant="bodyMedium" style={styles.bulletPoint}>
          • Monitoring your blood glucose levels as directed by your healthcare provider
        </Text>
        <Text variant="bodyMedium" style={styles.bulletPoint}>
          • Following your prescribed diabetes management plan
        </Text>

        <View style={styles.checkboxContainer}>
          <Checkbox
            status={accepted ? 'checked' : 'unchecked'}
            onPress={() => setAccepted(!accepted)}
          />
          <Text
            variant="bodyMedium"
            style={styles.checkboxLabel}
            onPress={() => setAccepted(!accepted)}
          >
            I have read and understand this disclaimer. I acknowledge that this app is a personal
            tracking tool and not a substitute for professional medical advice.
          </Text>
        </View>

        <Button
          mode="contained"
          onPress={handleAccept}
          disabled={!accepted}
          style={styles.button}
        >
          Accept and Continue
        </Button>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    padding: 20,
  },
  title: {
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#c62828',
    textAlign: 'center',
  },
  sectionTitle: {
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 10,
    color: '#1976d2',
  },
  section: {
    marginBottom: 15,
    lineHeight: 22,
  },
  warningBox: {
    backgroundColor: '#fff3e0',
    padding: 15,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#f57c00',
    marginBottom: 15,
  },
  warningText: {
    marginBottom: 8,
    lineHeight: 20,
  },
  bulletPoint: {
    marginLeft: 20,
    marginBottom: 8,
    lineHeight: 20,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 20,
    marginBottom: 20,
  },
  checkboxLabel: {
    flex: 1,
    marginLeft: 8,
    marginTop: 8,
    lineHeight: 20,
  },
  button: {
    marginTop: 10,
    marginBottom: 30,
  },
});
