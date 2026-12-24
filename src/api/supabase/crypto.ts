import {
  CryptoDigestAlgorithm,
  digest,
  getRandomValues,
  randomUUID,
} from "expo-crypto";

/**
 * React Native has no Web Crypto. Without it Supabase makes the secrets of a
 * sign-in with `Math.random`, and sends them unhashed.
 */
if (typeof globalThis.crypto?.subtle === "undefined") {
  Object.defineProperty(globalThis, "crypto", {
    configurable: true,
    value: {
      getRandomValues,
      randomUUID,
      subtle: {
        digest: (_algorithm: string, data: BufferSource) =>
          digest(CryptoDigestAlgorithm.SHA256, data),
      },
    },
  });
}
