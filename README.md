# Mbani

Mbani (from the Zulu *umbani*, "lightning") is a Bitcoin Lightning payments app for Africa. The idea: your phone number is your wallet address, so anyone can pay `2348031234567@<domain>` the way they'd send airtime. Later steps add a USSD menu for feature phones and cash in and out through licensed partners (Bitnob, Yellow Card and similar), starting in Nigeria and South Africa.

**Status:** early prototype on test money. Nothing here handles real funds unless you deliberately build it for mainnet.

## What's in this repo

```
landing/   Static landing page with the pretend-money demo (open index.html)
brand/     Logo, wordmarks, app icons and favicons
app/       Wallet prototype: Expo (React Native) app on the Breez SDK (Spark)
```

## Landing page

Plain HTML, CSS and JavaScript, no build step.

**Live site:** https://aceboss1.github.io/mbani/ (GitHub Pages). The workflow in `.github/workflows/pages.yml` publishes `landing/` whenever something in that folder changes on `main`, and you can run it by hand from the Actions tab (Deploy landing page > Run workflow). One-time set-up: in the repo's **Settings > Pages**, set **Source** to **GitHub Actions**. All asset paths are relative, so the page works under the `/mbani/` subpath.

```sh
cd landing
python3 -m http.server 8080
# then open http://localhost:8080
```

You can also just open `landing/index.html` in a browser. Fonts load from Google Fonts. The "demo login" uses sample users and pretend money; nothing is saved or sent anywhere.

## Wallet prototype (`app/`)

**Stack:** Expo SDK 58 + React Native + TypeScript, with [`@breeztech/breez-sdk-spark-react-native`](https://sdk-doc-spark.breez.technology/guide/install_react_native.html) (Breez SDK, Spark implementation). Breez ships official React Native/Expo bindings for it, and the SDK has Lightning addresses built in (`registerLightningAddress`), which is what the phone-number address needs.

What it does now:

- Onboarding: pick Nigeria (+234) or South Africa (+27), enter a number, and the app creates a wallet.
- Recovery words (12-word BIP39) are generated on the phone and kept in secure storage (Keychain / Android Keystore). They never leave the device.
- Home: balance, receive to a Spark address or an on-chain Bitcoin address, send to a Spark address, invoice or Bitcoin address.
- Lightning address: the username is the phone number in international digits. On mainnet the app can claim `<number>@<domain>`.

### Test network: what works where

The app defaults to **regtest**. Per Breez's [testing guide](https://sdk-doc-spark.breez.technology/guide/testing.html), regtest needs no API key and supports Spark payments plus on-chain deposits and withdrawals, but **not Lightning**. So on regtest:

- Fund the wallet by sending test bitcoin from the Lightspark regtest faucet to the wallet's Bitcoin address.
- Move money between two test phones with Spark addresses.
- The Lightning address is shown as a preview only; claiming it is switched on only in a mainnet build.

Lightning and the phone-number address need a mainnet build with small real amounts, which also needs a Breez API key.

### Run it on an Android phone

The Breez SDK has native code, so **Expo Go won't work**. You need your own build of the app (an APK). There are two ways; the first needs no Android Studio.

**You need on your computer:** Node.js 20 or newer, and Git.

```sh
git clone https://github.com/AceBoss1/mbani
cd mbani/app
npm install
```

#### Option A: cloud build with EAS (no Android Studio)

Expo's EAS Build makes the APK on their servers. The free plan includes up to 15 Android builds; free builds can wait in a queue at busy times.

1. Make a free account at expo.dev.
2. Install the EAS tool and sign in:
   ```sh
   npm install -g eas-cli
   eas login
   ```
3. Link the app to your Expo account (once). This adds a project id to `app.json`; commit that change.
   ```sh
   eas init
   ```
4. Build the test-money APK:
   ```sh
   eas build -p android --profile preview
   ```
5. When it finishes, EAS shows a link and a QR code. Open it on the Android phone, download the APK and install it. Android will ask you to allow installs from your browser; Play Protect may warn that the app is unknown, which is expected for a test build.

The `preview` build runs on regtest and needs **no Breez API key**. Share the same link with your test users so they can install it too.

#### Option B: build on your own computer

Install Android Studio (it brings the Android SDK and Java), switch on **Developer options > USB debugging** on the phone, plug it in, then:

```sh
cp .env.example .env
npx expo run:android
```

This makes a development build and installs it on the phone. Keep the terminal open: the app loads its code from your computer, so phone and computer must be on the same Wi-Fi.

#### Try it with sample users on test money

Use two or three Android phones, one wallet per phone. "Reset this test wallet" deletes that phone's wallet and its test coins, so don't use it to switch users.

1. **Phone A:** open Mbani, pick the country, enter a number, tap **Create my wallet**.
2. **Get test coins:** tap **Receive > Bitcoin address** and copy it. Send test bitcoin to it from the Lightspark regtest faucet (linked from Breez's [testing guide](https://sdk-doc-spark.breez.technology/guide/testing.html)). Breez credits a regtest deposit after 1 confirmation; tap **Refresh** after a few minutes.
3. **Phone B:** create a wallet the same way, tap **Receive > Spark address** and share it with phone A.
4. **Phone A:** paste it under **Send**, enter an amount in sats, tap **Send**. Refresh both phones and check the balances moved.
5. Note anything confusing in the screens; that's what this round is for.

Lightning invoices and the phone-number Lightning address don't work on regtest (Breez's test network has no Lightning). They need the `mainnet` build below.

#### Live build (real money, small amounts)

Add the Breez key to Expo as an environment variable for the `production` environment, either on expo.dev (your project > Environment variables) or with:

```sh
eas env:create --name EXPO_PUBLIC_BREEZ_API_KEY --environment production
```

It asks for the value; choose "sensitive" visibility. Then build with `eas build -p android --profile mainnet`. This wallet holds real bitcoin, so use small amounts. For Option B, put the key and `EXPO_PUBLIC_MBANI_NETWORK=mainnet` in `app/.env` instead.

After the first native build, `npm start` starts the bundler for an installed development build, and `npm run typecheck` checks the TypeScript.

### Where the Breez API key goes

Put it in `app/.env` as `EXPO_PUBLIC_BREEZ_API_KEY=...` (request one through the form in Breez's [Getting Started](https://sdk-doc-spark.breez.technology/guide/getting_started.html) guide). `.env` is git-ignored; never commit a key. Note that `EXPO_PUBLIC_` values are built into the app itself, so treat the key as visible to anyone with the app, and keep real server-side secrets out of the app entirely.

Cloud builds on EAS don't read `app/.env` (it isn't uploaded because git ignores it). For those, store the key as an Expo environment variable, as in "Live build" above. Regtest builds need no key.

Settings in `app/.env`:

| Variable | Meaning |
| --- | --- |
| `EXPO_PUBLIC_MBANI_NETWORK` | `regtest` (default), `signet` or `mainnet` |
| `EXPO_PUBLIC_BREEZ_API_KEY` | Breez API key; required for mainnet |
| `EXPO_PUBLIC_MBANI_LNURL_DOMAIN` | Optional own domain for Lightning addresses (needs Breez set-up) |

### Code map

```
app/eas.json        Cloud build profiles: preview (regtest), development, mainnet
app/App.tsx         Screens: onboarding, home (balance, Lightning address, receive, send)
app/src/config.ts   Network and key settings from .env
app/src/phone.ts    Phone number -> international digits -> Lightning address username
app/src/seed.ts     Recovery words and phone number in secure storage
app/src/wallet.ts   Breez SDK calls: connect, balance, receive, send, Lightning address
```

### Known gaps (by design, for later steps)

- **No phone ownership check.** A real launch needs a server that sends an OTP and only then registers `<number>@domain`, so nobody can claim someone else's number.
- **No backup screen yet.** The recovery words exist but the app doesn't show them; add a backup flow before any real money.
- **No USSD, no cash in/out.** Partner integrations (Bitnob, Yellow Card, etc.) come after the test-money stage, in their sandbox setups.
- Breez's username rules for Lightning addresses (for example, whether an all-digits name is accepted) haven't been tested yet on mainnet.
- The app has been type-checked and bundled, but not yet run on a phone.

## Roadmap

1. Repo with landing page and brand files (done)
2. Wallet prototype on a test network (started here)
3. Test with sample users on test money
4. Cash in and out with a licensed partner, in their test setup
5. Small pilot in Nigeria and South Africa, then grant applications (HRF, Btrust, OpenSats) with the working demo
