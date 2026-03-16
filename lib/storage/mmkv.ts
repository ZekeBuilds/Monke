import AsyncStorage from '@react-native-async-storage/async-storage';
import type { StateStorage } from 'zustand/middleware';

// Zustand persist adapter — backed by AsyncStorage for Expo Go compatibility.
// Swap this to MMKV once running on an EAS dev build:
//   import { createMMKV } from 'react-native-mmkv';
//   const storage = createMMKV({ id: 'spent-storage' });
//   export const mmkvStorage: StateStorage = {
//     setItem:    (name, value) => storage.set(name, value),
//     getItem:    (name) => storage.getString(name) ?? null,
//     removeItem: (name) => storage.remove(name),
//   };

export const mmkvStorage: StateStorage = {
  setItem:    (name, value) => AsyncStorage.setItem(name, value),
  getItem:    (name) => AsyncStorage.getItem(name),
  removeItem: (name) => AsyncStorage.removeItem(name),
};
