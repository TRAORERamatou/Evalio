# 19 — Signed Release APK (`v1.0.0`)

**Task:** T50  
**Goal:** Produce a signed Android APK (API 26+) attached to GitHub Release `v1.0.0` via CI.

---

## 1. One-time setup (local)

### 1.1 Generate the release keystore

```powershell
keytool -genkeypair `
  -v `
  -keystore evalio-release.jks `
  -storetype JKS `
  -keyalg RSA `
  -keysize 2048 `
  -validity 10000 `
  -alias evalio `
  -dname "CN=Evalio, OU=Mobile, O=Evalio, L=Ouagadougou, ST=BF, C=BF"
```

> [!CAUTION]
> **Never commit `evalio-release.jks` or `key.properties`.** Both are ignored by `.gitignore`.

### 1.2 Encode the keystore to Base64

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("evalio-release.jks")) | Set-Clipboard
```

### 1.3 Add GitHub Actions secrets & variable

In **TRAORERamatou/Evalio → Settings → Secrets and variables → Actions**:

| Kind | Name | Value |
|------|------|-------|
| Secret | `KEYSTORE_BASE64` | Base64 string from step 1.2 |
| Secret | `KEYSTORE_PASSWORD` | Keystore password |
| Secret | `KEY_ALIAS` | `evalio` |
| Secret | `KEY_PASSWORD` | Key password |
| Variable | `PROD_API_URL` | `https://<service>.onrender.com` |

---

## 2. CI behaviour on `git tag v1.0.0`

The `release` job in `.github/workflows/ci.yml`:
1. Verifies that the tag points to a commit on `main`.
2. Fails immediately if any signing secret or `PROD_API_URL` is missing (never falls back to debug signing in CI).
3. Decodes `KEYSTORE_BASE64` to `app/android/release.jks` and writes `app/android/key.properties` (`storeFile=release.jks`).
4. Runs `flutter build apk --release --dart-define="API_URL=..." --build-name="1.0.0"` (stripping the `v` prefix), with `minSdk = 26`, `isMinifyEnabled = true`, and `isShrinkResources = true`.
5. Verifies the signature with `apksigner verify --print-certs`.
6. Creates the GitHub Release and attaches `evalio-v1.0.0.apk`.

---

## 3. Local verification

```powershell
# Copy app/android/key.properties.example -> app/android/key.properties and place release.jks in app/android/
cd app
flutter build apk --release --dart-define=API_URL=https://your-api.onrender.com
apksigner verify --print-certs build/app/outputs/flutter-apk/app-release.apk
```
