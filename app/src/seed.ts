import * as SecureStore from 'expo-secure-store';
import { getRandomBytes } from 'expo-crypto';
import { entropyToMnemonic, validateMnemonic } from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english.js';
import { NETWORK_NAME } from './config';

// The wallet's recovery words live only in the phone's secure storage
// (Keychain / Android Keystore), one set per network.
const key = (name: string) => `mbani.${NETWORK_NAME}.${name}`;

export async function loadMnemonic(): Promise<string | null> {
  const words = await SecureStore.getItemAsync(key('mnemonic'));
  return words && validateMnemonic(words, wordlist) ? words : null;
}

export async function createMnemonic(): Promise<string> {
  const words = entropyToMnemonic(getRandomBytes(16), wordlist); // 12 words
  await SecureStore.setItemAsync(key('mnemonic'), words);
  return words;
}

export async function loadPhone(): Promise<string | null> {
  return SecureStore.getItemAsync(key('phone'));
}

export async function savePhone(international: string): Promise<void> {
  await SecureStore.setItemAsync(key('phone'), international);
}

export async function resetWallet(): Promise<void> {
  await SecureStore.deleteItemAsync(key('mnemonic'));
  await SecureStore.deleteItemAsync(key('phone'));
}
