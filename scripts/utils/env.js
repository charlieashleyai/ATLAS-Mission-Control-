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

export { vaultPath };
