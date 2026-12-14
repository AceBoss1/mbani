import { Network } from '@breeztech/breez-sdk-spark-react-native';

// Settings come from app/.env (copy .env.example). Values starting with
// EXPO_PUBLIC_ are built into the app, so never put a private server key here.
const networkName = (process.env.EXPO_PUBLIC_MBANI_NETWORK ?? 'regtest').toLowerCase();

export type NetworkName = 'regtest' | 'signet' | 'mainnet';

export const NETWORK_NAME: NetworkName =
  networkName === 'mainnet' || networkName === 'signet' ? networkName : 'regtest';

export const NETWORK: Network =
  NETWORK_NAME === 'mainnet' ? Network.Mainnet : NETWORK_NAME === 'signet' ? Network.Signet : Network.Regtest;

// Breez says regtest needs no API key. Mainnet (and real Lightning) needs one.
export const BREEZ_API_KEY: string | undefined = process.env.EXPO_PUBLIC_BREEZ_API_KEY || undefined;

// Optional custom domain for Lightning addresses (needs Breez set-up, see their
// "Custom Lightning address domain" guide). Empty means the SDK default.
export const LNURL_DOMAIN: string | undefined = process.env.EXPO_PUBLIC_MBANI_LNURL_DOMAIN || undefined;

// Breez documents that regtest covers Spark payments and on-chain deposits but
// not Lightning, so Lightning features stay switched off there.
export const LIGHTNING_ENABLED = NETWORK_NAME === 'mainnet';
