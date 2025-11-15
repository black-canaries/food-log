import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function Index() {
  const router = useRouter();

  useEffect(() => {
    checkFirstLaunch();
  }, []);

  async function checkFirstLaunch() {
    try {
      const hasSeenDisclaimer = await AsyncStorage.getItem('hasSeenDisclaimer');
      const hasCompletedOnboarding = await AsyncStorage.getItem('hasCompletedOnboarding');

      if (!hasSeenDisclaimer) {
        router.replace('/disclaimer');
      } else if (!hasCompletedOnboarding) {
        router.replace('/onboarding');
      } else {
        router.replace('/(tabs)');
      }
    } catch (error) {
      console.error('Error checking first launch:', error);
      router.replace('/disclaimer');
    }
  }

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#2196F3" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
});
