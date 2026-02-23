// /**
//  * Converts Base64 string to ArrayBuffer
//  * @param {string} base64
//  * @returns {ArrayBuffer}
//  */
// function base64ToArrayBuffer(base64) {
//   const binaryString = atob(base64);
//   const bytes = new Uint8Array(binaryString.length);
//   for (let i = 0; i < binaryString.length; i++) {
//     bytes[i] = binaryString.charCodeAt(i);
//   }
//   return bytes.buffer;
// }

// /**
//  * Decrypts data encrypted with AES-GCM
//  * @param {string} encryptedData - Base64 encoded string with IV prepended
//  * @returns {Promise<string>} - Decrypted plain text
//  */
// export const decrypt = async (encryptedData) => {
//   try {
//     const ENCRYPTION_KEY = '7xPz!qL3vNc#eRb9Wm@f2Zh8Kd$gYp1B'; // Ensure at least 32 chars for AES-256
    
//     const keyData = new TextEncoder().encode(ENCRYPTION_KEY);
//     const key = await window.crypto.subtle.importKey(
//       "raw",
//       keyData,
//       { name: "AES-GCM" },
//       false,
//       ["decrypt"]
//     );
//     const encryptedBuffer = base64ToArrayBuffer(encryptedData);
//     const encryptedArray = new Uint8Array(encryptedBuffer);
//     const iv = encryptedArray.slice(0, 12);
//     const data = encryptedArray.slice(12);
//     const decrypted = await window.crypto.subtle.decrypt(
//       {
//         name: "AES-GCM",
//         iv: iv
//       },
//       key,
//       data
//     );
//     return new TextDecoder().decode(decrypted);
//   } catch (error) {
//     throw new Error(`Decryption failed: ${error.message}`);
//   }
// };

/**
 * @fileoverview AES-GCM Decryption Utility
 * @module src/utils/decrypt
 * @author
 * @since 1.0.0
 */

/**
 * Converts Base64 string to ArrayBuffer
 * @param {string} base64
 * @returns {ArrayBuffer}
 */
function base64ToArrayBuffer(base64) {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);

  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  return bytes.buffer;
}

/**
 * Decrypts AES-GCM encrypted data
 * The encrypted payload must contain:
 * [12 bytes IV] + [cipher text]
 *
 * @param {string} encryptedData - Base64 encoded encrypted string
 * @returns {Promise<string>} Decrypted plain text
 */
export const decrypt = async (encryptedData) => {
  try {
    // 🔐 Read encryption key from environment
    const ENCRYPTION_KEY = import.meta.env.VITE_AES_GCM_KEY;

    if (!ENCRYPTION_KEY) {
      throw new Error('VITE_AES_GCM_KEY is missing in environment variables');
    }

    // Convert key to ArrayBuffer
    const keyBuffer = new TextEncoder().encode(ENCRYPTION_KEY);

    // Import AES-GCM key
    const cryptoKey = await window.crypto.subtle.importKey(
      'raw',
      keyBuffer,
      { name: 'AES-GCM' },
      false,
      ['decrypt']
    );

    // Decode encrypted data
    const encryptedBuffer = base64ToArrayBuffer(encryptedData);
    const encryptedBytes = new Uint8Array(encryptedBuffer);

    // Extract IV (first 12 bytes)
    const iv = encryptedBytes.slice(0, 12);

    // Extract ciphertext
    const ciphertext = encryptedBytes.slice(12);

    // Perform decryption
    const decryptedBuffer = await window.crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: iv
      },
      cryptoKey,
      ciphertext
    );

    // Convert decrypted data to string
    return new TextDecoder().decode(decryptedBuffer);

  } catch (error) {
    throw new Error(`Decryption failed: ${error.message}`);
  }
};
