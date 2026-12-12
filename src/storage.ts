// Tiny JSON key-value store on top of AsyncStorage. Never throws:
// a miss or a parse error returns `fallback`, a failed write returns false.
import AsyncStorage from "@react-native-async-storage/async-storage";

export const storage = {
  async getItem<T>(key: string, fallback: T): Promise<T> {
    try {
      const raw = await AsyncStorage.getItem(key);
      return raw == null ? fallback : (JSON.parse(raw) as T);
    } catch {
      return fallback;
    }
  },
  async setItem(key: string, value: unknown): Promise<boolean> {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },
};
