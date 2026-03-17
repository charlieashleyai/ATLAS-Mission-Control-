import { config } from 'dotenv';
import { existsSync } from 'fs';
import path from 'path';
import os from 'os';

const vaultPath = path.join(os.homedir(), '.hubautomation', 'vault', '.env.webinar');

export function loadEnv() {
  if (existsSync(vaultPath)) {
    config({ path: vaultPath });
  } else {
    console.warn(`WARNING: Vault file not found at ${vaultPath}`);
    console.warn('Create it from .env.example and populate credentials.');
  }
}

export function requireEnv(key) {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}. Check ${vaultPath}`);
  }
  return value;
}

export function getEnv(key, defaultValue = '') {
  return process.env[key] || defaultValue;
}

/**
 * Wrap an async API call so that in dry-run mode, network errors
 * return a fallback value instead of crashing the script.
 * Uses a 3-second timeout to avoid long DNS waits when offline.
 */
export async function offlineSafe(asyncFn, fallback, isDryRun) {
  if (!isDryRun) return asyncFn();

  try {
    const timeout = new Promise((_, reject) =>
      setTimeout(() => reject(Object.assign(new Error('Offline timeout'), { code: 'ETIMEDOUT' })), 3000)
    );
    return await Promise.race([asyncFn(), timeout]);
  } catch (err) {
    const isNetworkError = ['EAI_AGAIN', 'ENOTFOUND', 'ECONNREFUSED', 'ETIMEDOUT', 'ENETUNREACH']
      .includes(err.code) || err.message?.includes('getaddrinfo');
    if (isNetworkError) {
      console.log('  [OFFLINE] No network — assuming empty existing state for dry run');
      return fallback;
    }
    throw err;
  }
}

export { vaultPath };
