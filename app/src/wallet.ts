import {
  BreezSdkInterface,
  connect,
  defaultConfig,
  PaymentRequest,
  ReceivePaymentMethod,
  Seed,
} from '@breeztech/breez-sdk-spark-react-native';
import { Directory, Paths } from 'expo-file-system';
import { BREEZ_API_KEY, LNURL_DOMAIN, NETWORK, NETWORK_NAME } from './config';

let sdk: BreezSdkInterface | null = null;

function storageDir(): string {
  const dir = new Directory(Paths.document, `breez-${NETWORK_NAME}`);
  dir.create({ idempotent: true, intermediates: true });
  // The SDK wants a plain file path, not a file:// URL.
  return decodeURIComponent(dir.uri.replace(/^file:\/\//, '')).replace(/\/$/, '');
}

export async function startWallet(mnemonic: string): Promise<BreezSdkInterface> {
  if (sdk) return sdk;
  const config = defaultConfig(NETWORK);
  config.apiKey = BREEZ_API_KEY;
  if (LNURL_DOMAIN) config.lnurlDomain = LNURL_DOMAIN;
  const connected = await connect({
    config,
    seed: new Seed.Mnemonic({ mnemonic, passphrase: undefined }),
    storageDir: storageDir(),
  });
  sdk = connected;
  return connected;
}

export async function stopWallet(): Promise<void> {
  if (sdk) await sdk.disconnect();
  sdk = null;
}

function wallet(): BreezSdkInterface {
  if (!sdk) throw new Error('Wallet not started');
  return sdk;
}

export async function getBalanceSats(sync = false): Promise<bigint> {
  const info = await wallet().getInfo({ ensureSynced: sync });
  return info.balanceSats;
}

/** Spark address: free, instant transfers between Spark wallets. Works on regtest. */
export async function receiveSparkAddress(): Promise<string> {
  const res = await wallet().receivePayment({ paymentMethod: new ReceivePaymentMethod.SparkAddress() });
  return res.paymentRequest;
}

/** On-chain Bitcoin address. On regtest, fund it from the Lightspark regtest faucet. */
export async function receiveBitcoinAddress(): Promise<string> {
  const res = await wallet().receivePayment({
    paymentMethod: new ReceivePaymentMethod.BitcoinAddress({ newAddress: undefined }),
  });
  return res.paymentRequest;
}

/** Lightning invoice. Breez regtest has no Lightning, so this is mainnet only. */
export async function receiveInvoice(amountSats: bigint | undefined, description: string): Promise<string> {
  const res = await wallet().receivePayment({
    paymentMethod: new ReceivePaymentMethod.Bolt11Invoice({
      description,
      amountSats,
      expirySecs: 3600,
      paymentHash: undefined,
      receiverIdentityPublicKey: undefined,
      preimage: undefined,
    }),
  });
  return res.paymentRequest;
}

/** Pays any input the SDK understands (Spark address, invoice, Bitcoin address). */
export async function pay(destination: string, amountSats: bigint | undefined) {
  const prepareResponse = await wallet().prepareSendPayment({
    paymentRequest: new PaymentRequest.Input({ input: destination.trim() }),
    amount: amountSats,
    tokenIdentifier: undefined,
    conversionOptions: undefined,
    feePolicy: undefined,
  });
  const res = await wallet().sendPayment({ prepareResponse, options: undefined, idempotencyKey: undefined });
  return res.payment;
}

// ---- Lightning address tied to the phone number (mainnet only) ----

export async function getLightningAddress(): Promise<string | null> {
  const info = await wallet().getLightningAddress();
  return info ? info.lightningAddress : null;
}

export async function registerPhoneAddress(username: string): Promise<string> {
  const available = await wallet().checkLightningAddressAvailable({ username });
  if (!available) throw new Error('That number already has a Lightning address on this domain.');
  const info = await wallet().registerLightningAddress({ username, description: 'Mbani wallet' });
  return info.lightningAddress;
}
