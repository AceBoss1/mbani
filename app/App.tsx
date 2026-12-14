import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Clipboard from 'expo-clipboard';
import { LIGHTNING_ENABLED, NETWORK_NAME } from './src/config';
import { COUNTRIES, Country, formatPhone, normalizePhone, usernameForPhone } from './src/phone';
import { createMnemonic, loadMnemonic, loadPhone, resetWallet, savePhone } from './src/seed';
import {
  getBalanceSats,
  getLightningAddress,
  pay,
  receiveBitcoinAddress,
  receiveSparkAddress,
  registerPhoneAddress,
  startWallet,
  stopWallet,
} from './src/wallet';

const GOLD = '#fab905';

type Stage = 'loading' | 'onboarding' | 'home' | 'error';

export default function App() {
  const [stage, setStage] = useState<Stage>('loading');
  const [phone, setPhone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const boot = useCallback(async () => {
    try {
      const [words, savedPhone] = await Promise.all([loadMnemonic(), loadPhone()]);
      if (!words || !savedPhone) return setStage('onboarding');
      await startWallet(words);
      setPhone(savedPhone);
      setStage('home');
    } catch (e) {
      setError(String(e));
      setStage('error');
    }
  }, []);

  useEffect(() => {
    boot();
  }, [boot]);

  return (
    <SafeAreaView style={s.screen}>
      <StatusBar style="light" />
      <View style={s.header}>
        <Image source={require('./assets/icon.png')} style={s.logo} />
        <Text style={s.title}>Mbani</Text>
        <Text style={s.badge}>{NETWORK_NAME === 'mainnet' ? 'REAL MONEY' : `${NETWORK_NAME} test money`}</Text>
      </View>
      {stage === 'loading' && <ActivityIndicator color={GOLD} style={{ marginTop: 40 }} />}
      {stage === 'error' && (
        <View style={s.card}>
          <Text style={s.errorText}>{error}</Text>
          <Button label="Try again" onPress={boot} />
        </View>
      )}
      {stage === 'onboarding' && (
        <Onboarding
          onDone={async (international) => {
            setStage('loading');
            try {
              const words = (await loadMnemonic()) ?? (await createMnemonic());
              await savePhone(international);
              await startWallet(words);
              setPhone(international);
              setStage('home');
            } catch (e) {
              setError(String(e));
              setStage('error');
            }
          }}
        />
      )}
      {stage === 'home' && phone && (
        <Home
          phone={phone}
          onReset={async () => {
            await stopWallet();
            await resetWallet();
            setPhone(null);
            setStage('onboarding');
          }}
        />
      )}
    </SafeAreaView>
  );
}

function Onboarding({ onDone }: { onDone: (international: string) => void }) {
  const [country, setCountry] = useState<Country>(COUNTRIES[0]);
  const [input, setInput] = useState('');
  const normalized = normalizePhone(input, country);

  return (
    <ScrollView contentContainerStyle={s.body}>
      <Text style={s.h1}>Your phone number is your wallet address</Text>
      <Text style={s.muted}>
        Pick your country and enter your number. In this prototype nothing checks that the number is yours.
      </Text>
      <View style={s.row}>
        {COUNTRIES.map((c) => (
          <Pressable key={c.code} onPress={() => setCountry(c)} style={[s.pill, c.code === country.code && s.pillOn]}>
            <Text style={[s.pillText, c.code === country.code && s.pillTextOn]}>
              {c.name} +{c.dial}
            </Text>
          </Pressable>
        ))}
      </View>
      <TextInput
        style={s.input}
        value={input}
        onChangeText={setInput}
        keyboardType="phone-pad"
        placeholder={country.code === 'NG' ? '0803 123 4567' : '082 123 4567'}
        placeholderTextColor="#777"
      />
      <Text style={s.muted}>{normalized ? `Address: ${usernameForPhone(normalized)}@…` : ' '}</Text>
      <Button label="Create my wallet" disabled={!normalized} onPress={() => normalized && onDone(normalized)} />
    </ScrollView>
  );
}

function Home({ phone, onReset }: { phone: string; onReset: () => void }) {
  const [balance, setBalance] = useState<bigint | null>(null);
  const [lnAddress, setLnAddress] = useState<string | null>(null);
  const [receive, setReceive] = useState<{ label: string; value: string } | null>(null);
  const [dest, setDest] = useState('');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setNote(null);
    try {
      await fn();
    } catch (e) {
      setNote(String(e));
    } finally {
      setBusy(false);
    }
  };

  const refresh = useCallback(async (sync = false) => {
    setBalance(await getBalanceSats(sync));
    if (LIGHTNING_ENABLED) setLnAddress(await getLightningAddress());
  }, []);

  useEffect(() => {
    run(() => refresh(true));
  }, [refresh]);

  return (
    <ScrollView contentContainerStyle={s.body}>
      <View style={s.card}>
        <Text style={s.muted}>{formatPhone(phone)}</Text>
        <Text style={s.balance}>{balance === null ? '…' : `${balance.toString()} sats`}</Text>
        <Button label="Refresh" small onPress={() => run(() => refresh(true))} />
      </View>

      <View style={s.card}>
        <Text style={s.h2}>Lightning address</Text>
        {LIGHTNING_ENABLED ? (
          lnAddress ? (
            <Copyable value={lnAddress} />
          ) : (
            <Button
              label="Claim my phone-number address"
              onPress={() => run(async () => setLnAddress(await registerPhoneAddress(usernameForPhone(phone))))}
            />
          )
        ) : (
          <Text style={s.muted}>
            {usernameForPhone(phone)}@… will be your address. Breez's test network has no Lightning, so claiming it
            is switched on only with a mainnet build.
          </Text>
        )}
      </View>

      <View style={s.card}>
        <Text style={s.h2}>Receive</Text>
        <View style={s.row}>
          <Button
            label="Spark address"
            small
            onPress={() => run(async () => setReceive({ label: 'Spark address', value: await receiveSparkAddress() }))}
          />
          <Button
            label="Bitcoin address"
            small
            onPress={() =>
              run(async () => setReceive({ label: 'Bitcoin address', value: await receiveBitcoinAddress() }))
            }
          />
        </View>
        {receive && (
          <>
            <Text style={s.muted}>{receive.label}</Text>
            <Copyable value={receive.value} />
          </>
        )}
        {NETWORK_NAME === 'regtest' && (
          <Text style={s.muted}>Test money: send to the Bitcoin address from the Lightspark regtest faucet.</Text>
        )}
      </View>

      <View style={s.card}>
        <Text style={s.h2}>Send</Text>
        <TextInput
          style={s.input}
          value={dest}
          onChangeText={setDest}
          placeholder="Spark address, invoice or Bitcoin address"
          placeholderTextColor="#777"
          autoCapitalize="none"
        />
        <TextInput
          style={s.input}
          value={amount}
          onChangeText={setAmount}
          keyboardType="number-pad"
          placeholder="Amount in sats (blank if the invoice has one)"
          placeholderTextColor="#777"
        />
        <Button
          label="Send"
          disabled={!dest}
          onPress={() =>
            run(async () => {
              const p = await pay(dest, amount ? BigInt(amount) : undefined);
              setNote(`Sent. Status: ${String(p.status)}`);
              setDest('');
              setAmount('');
              await refresh();
            })
          }
        />
      </View>

      {busy && <ActivityIndicator color={GOLD} />}
      {note && <Text style={s.note}>{note}</Text>}

      <Pressable onPress={onReset}>
        <Text style={s.reset}>Reset this test wallet</Text>
      </Pressable>
    </ScrollView>
  );
}

function Copyable({ value }: { value: string }) {
  return (
    <Pressable onPress={() => Clipboard.setStringAsync(value)}>
      <Text style={s.mono} selectable>
        {value}
      </Text>
      <Text style={s.hint}>Tap to copy</Text>
    </Pressable>
  );
}

function Button({
  label,
  onPress,
  disabled,
  small,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  small?: boolean;
}) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[s.button, small && s.buttonSmall, disabled && s.off]}>
      <Text style={s.buttonText}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16 },
  logo: { width: 36, height: 36, borderRadius: 8 },
  title: { color: '#fff', fontSize: 22, fontWeight: '800', fontStyle: 'italic', flex: 1 },
  badge: { color: '#000', backgroundColor: GOLD, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, fontSize: 12 },
  body: { padding: 16, gap: 14 },
  card: { backgroundColor: '#141414', borderRadius: 16, padding: 16, gap: 10 },
  h1: { color: '#fff', fontSize: 24, fontWeight: '800' },
  h2: { color: '#fff', fontSize: 17, fontWeight: '700' },
  muted: { color: '#aaa', fontSize: 14 },
  balance: { color: GOLD, fontSize: 34, fontWeight: '800' },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  pill: { borderColor: '#444', borderWidth: 1, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8 },
  pillOn: { backgroundColor: GOLD, borderColor: GOLD },
  pillText: { color: '#ddd' },
  pillTextOn: { color: '#000', fontWeight: '700' },
  input: { backgroundColor: '#1e1e1e', color: '#fff', borderRadius: 12, padding: 12, fontSize: 16 },
  button: { backgroundColor: GOLD, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 16, alignItems: 'center' },
  buttonSmall: { paddingVertical: 8 },
  buttonText: { color: '#000', fontWeight: '700' },
  off: { opacity: 0.4 },
  mono: { color: '#fff', fontFamily: 'Courier', fontSize: 13 },
  hint: { color: GOLD, fontSize: 12, marginTop: 4 },
  note: { color: '#ddd', textAlign: 'center' },
  errorText: { color: '#ff7a7a' },
  reset: { color: '#777', textAlign: 'center', marginTop: 20, textDecorationLine: 'underline' },
});
