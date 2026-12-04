import { Linking, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as StoreReview from 'expo-store-review';
import { rateUrls } from './engine/storeLinks';
import { shouldAskForReview } from './engine/reviewPrompt';

const ASKED_KEY = 'divi-review-asked-v1';

/** Settings button: opens the store page so the user can rate Divi Mood. */
export async function rateApp(): Promise<void> {
  if (Platform.OS === 'web') return;
  const { primary, fallback } = rateUrls(Platform.OS);
  try {
    await Linking.openURL(primary);
  } catch {
    Linking.openURL(fallback).catch(() => {});
  }
}

/**
 * After a real moment of use (own mood logged on enough days), show the system review sheet once.
 * Google Play In-App Review on Android, Apple's prompt on iOS. Either store may choose to show nothing.
 */
export async function maybeAskForReview(moodDays: number): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const asked = (await AsyncStorage.getItem(ASKED_KEY)) === '1';
    if (!shouldAskForReview({ moodDays, alreadyAsked: asked, entitledOrFree: true })) return;
    if (!(await StoreReview.isAvailableAsync())) return;
    await AsyncStorage.setItem(ASKED_KEY, '1');
    await StoreReview.requestReview();
  } catch {
    // never block mood logging on the review sheet
  }
}
