import * as SecureStore from "expo-secure-store";

/** A Keychain entry may not take more than about 2048 bytes. */
const PART = 1800;

const partKey = (key: string, index: number) => `${key}.${index}`;

function parts(key: string) {
  return Number(SecureStore.getItem(key)) || 0;
}

/** Keeps the session in the Keychain, in parts: it is longer than one entry. */
export const secureStorage = {
  getItem(key: string): string | null {
    const count = parts(key);
    if (count === 0) return null;
    let value = "";
    for (let index = 0; index < count; index += 1) {
      const part = SecureStore.getItem(partKey(key, index));
      if (part === null) return null;
      value += part;
    }
    return decodeURIComponent(value);
  },
  setItem(key: string, value: string) {
    // Plain ASCII, so that a part's length is its size.
    const text = encodeURIComponent(value);
    const count = Math.ceil(text.length / PART);
    const before = parts(key);
    const options = {
      // Notes are generated with the iPhone locked, too.
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
    };
    for (let index = 0; index < count; index += 1) {
      SecureStore.setItem(
        partKey(key, index),
        text.slice(index * PART, (index + 1) * PART),
        options,
      );
    }
    SecureStore.setItem(key, String(count), options);
    for (let index = count; index < before; index += 1) {
      void SecureStore.deleteItemAsync(partKey(key, index));
    }
  },
  async removeItem(key: string) {
    const count = parts(key);
    await SecureStore.deleteItemAsync(key);
    for (let index = 0; index < count; index += 1) {
      await SecureStore.deleteItemAsync(partKey(key, index));
    }
  },
};
