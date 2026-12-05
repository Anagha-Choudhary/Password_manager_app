# Privacy Guard 🔐
**Group:** Crypton | Local-First Password Manager

---

## Tech Stack

| Layer | Tool |
|---|---|
| Mobile UI | React Native + Expo |
| Secure Storage | `expo-secure-store` (Keychain / Keystore) |
| Encryption | `crypto-js` — AES-256 + PBKDF2 + SHA-256 |
| Logic Prototyping | Python 3 (`python_utils/`) |

---

## Project Structure

```
privacy-guard/
├── App.js                        # Entry point + navigation
├── app.json                      # Expo config
├── package.json
│
├── src/
│   ├── screens/
│   │   ├── SetupScreen.js        # ✅ First-time master password setup
│   │   ├── LoginScreen.js        # ✅ Login with lockout protection
│   │   ├── DashboardScreen.js    # 🔜 Vault credential list
│   │   ├── GeneratorScreen.js    # 🔜 Password generator
│   │   └── AuditScreen.js        # 🔜 Security audit
│   │
│   ├── components/
│   │   ├── Button.js             # Reusable button
│   │   ├── PasswordInput.js      # Input with show/hide toggle
│   │   └── StrengthMeter.js      # Visual password strength bar
│   │
│   ├── utils/
│   │   └── authUtils.js          # ✅ Core crypto: hash, PBKDF2, AES vault
│   │
│   └── styles/
│       └── theme.js              # Colours, spacing, typography tokens
│
└── python_utils/
    └── password_audit.py         # ✅ Standalone Python audit (demo/prototype)
```

---

## Setup & Run

### Prerequisites
- Node.js 18+
- Expo CLI: `npm install -g expo-cli`
- Android/iOS device with **Expo Go** app  
  OR an Android/iOS emulator

### Install & Start

```bash
# 1. Install dependencies
npm install

# 2. Start the dev server
npx expo start

# 3. Scan the QR code with Expo Go on your phone
#    OR press 'a' for Android emulator / 'i' for iOS simulator
```

### Run Python Utilities

```bash
# Requires Python 3.8+
python python_utils/password_audit.py
```

---

## Module Status

| Module | Status | File |
|---|---|---|
| Master Password Setup | ✅ Done | `SetupScreen.js` + `authUtils.js` |
| Login + Lockout | ✅ Done | `LoginScreen.js` |
| Vault Dashboard | ✅ Done | `DashboardScreen.js` + `vaultUtils.js` |
| Password Generator | ✅ Done | `GeneratorScreen.js` + `passwordGenerator.js` |
| Security Audit | ✅ Done | `AuditScreen.js` + `auditUtils.js` + `password_audit.py` |

---

## Security Design

1. **Master password is never stored.** Only a salted SHA-256 hash is saved.
2. **Encryption key is derived at runtime** using PBKDF2 (10,000 iterations).
3. **Vault is AES-256 encrypted.** Decrypted only in memory, never written to disk as plaintext.
4. **Session lifecycle:** On lock or app close, the encryption key is discarded.
5. **Lockout:** 5 failed attempts triggers a 30-second lockout.
6. **Breach detection (Audit):** Uses k-anonymity — only a SHA-1 prefix is sent to HIBP API; plaintext never leaves the device.
