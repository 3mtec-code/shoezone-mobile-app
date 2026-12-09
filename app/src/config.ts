import { NativeModules, Platform } from 'react-native';

/**
 * Fallback PC IPv4 address from `ipconfig` (used if Metro host auto-detection
 * is unavailable, e.g. when running over Expo tunnel).
 */
const FALLBACK_HOST = Platform.OS === 'android' ? '10.139.58.163' : '10.139.58.163';

interface SourceCodeNativeModule {
  scriptURL?: string;
  getConstants?: () => { scriptURL?: string };
}

function detectMetroHostIp(): string {
  try {
    const sourceCode = NativeModules.SourceCode as SourceCodeNativeModule | undefined;
    const scriptUrl =
      sourceCode?.getConstants?.()?.scriptURL ?? sourceCode?.scriptURL ?? '';
    const match = /^https?:\/\/([^/:]+)(?::\d+)?\//i.exec(scriptUrl);
    const host = match?.[1] ?? '';

    // Only use detected host if it is a direct LAN IPv4 address (not exp.direct tunnel)
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) && host !== '127.0.0.1') {
      return host;
    }
  } catch {
    // Fallback to configured LAN IP
  }
  return FALLBACK_HOST;
}

const SERVER_HOST = detectMetroHostIp();

export const BASE_URL = `http://${SERVER_HOST}/shoezone/api/`;
export const IMAGE_BASE = `http://${SERVER_HOST}/shoezone/uploads/products/`;

export const DELIVERY_FEE_ETB = 150;
export const REQUEST_TIMEOUT_MS = 15000;
