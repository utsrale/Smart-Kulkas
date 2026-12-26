<div align="center">

# Smart Kulkas

**Local-first smart fridge & grocery inventory manager powered by AI to help you cut food waste and cook with what you already have.**

<sub>Aplikasi mobile & web pintar untuk memantau isi kulkas, melacak tanggal kedaluwarsa, dan membuat resep otomatis dengan AI.</sub>

![Expo](https://img.shields.io/badge/Expo-~54-001F3E?style=flat-square&logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React%20Native-0.81-02A25F?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-0068FF?style=flat-square&logo=typescript&logoColor=white)
![AI](https://img.shields.io/badge/AI-Gemini%20%2B%20OpenRouter-6356E4?style=flat-square)
![Storage](https://img.shields.io/badge/Storage-Local--First-03CA77?style=flat-square)
![i18n](https://img.shields.io/badge/Language-EN%20%2F%20ID-02A25F?style=flat-square)

</div>

---

## About Smart Kulkas / Tentang Aplikasi

**Smart Kulkas** is a cross-platform **mobile (iOS & Android) and web application** built with React Native and Expo for managing your refrigerator inventory, tracking expiration dates, generating AI-powered recipes, and reducing household food waste.

Sering lupa masih punya bahan makanan di kulkas sampai akhirnya basi? Atau bingung mau masak apa dari bahan yang tersisa? **Smart Kulkas** hadir untuk membantu Anda mencatat stok kulkas dengan cepat, memantau kesegaran setiap bahan, dan memanfaatkannya sebelum terbuang. Semua data tersimpan **100% local-first** di perangkat menggunakan `AsyncStorage` — tanpa perlu login, akun, maupun backend. Fitur AI (prediksi kategori & masa simpan, rekomendasi resep, serta tips anti-food waste) ditenagai oleh **Google Gemini** dengan fallback otomatis ke **OpenRouter**.

### How It Works / Cara Kerja

1. **Add & Auto-Predict** — Catat bahan makanan; AI otomatis memprediksi kategori, masa simpan, dan tips penyimpanan terbaik.
2. **Track Freshness** — Pantau status *Fresh*, *Use Soon*, dan *Expired* dengan indikator warna yang jelas dari dashboard kulkas.
3. **Cook with AI** — Pilih bahan yang tersedia di kulkas untuk mendapatkan rekomendasi resep + panduan memasak langkah demi langkah.
4. **Restock & Review** — Bahan yang hampir habis atau kedaluwarsa otomatis muncul di daftar belanja, lengkap dengan laporan penghematan & dampak lingkungan.

---

## Key Features

| Feature | Description |
| :--- | :--- |
| **Fridge Inventory Dashboard** | 3-column freshness overview (*Fresh*, *Use Soon*, *Expired*), instant search, color-coded freshness bars, and an expiry alert popover. |
| **AI Auto-Prediction & Storage Guide** | Automatically predicts the item category, estimated shelf life, and practical storage advice as you type a grocery name. |
| **AI Recipe Generator** | Select available fridge ingredients from a grouped bottom sheet to generate recipes with prep time, difficulty, calories, and step-by-step instructions that deduct used items. |
| **Smart Shopping List** | Automatically surfaces expiring fridge items alongside your personal checklist and quick suggestions; mark items purchased in one tap. |
| **Sustainability Analytics** | Custom SVG donut chart (*Consumed vs. Wasted*), estimated savings and CO₂ impact, top wasted categories, and AI-generated sustainability tips. |
| **Local-First & Bilingual (EN / ID)** | Switch instantly between English and Bahasa Indonesia, with native expiry reminders via `expo-notifications`. |

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | React Native `0.81`, React `19`, Expo `~54` |
| **Navigation** | Expo Router `~6` (file-based & typed routes) |
| **Language** | TypeScript `5.9` |
| **Persistence** | `@react-native-async-storage/async-storage` (100% local-first) |
| **AI Engine** | Google Gemini (`@google/generative-ai`) with OpenRouter fallback (`nvidia/nemotron-nano-9b-v2:free`) |
| **UI & Charts** | Centralized Fresh Super-App Green theme (`constants/theme.ts`), `react-native-svg`, `@expo/vector-icons` |
| **Localization & Alerts** | `i18next`, `react-i18next`, `expo-localization`, `expo-notifications` |

---

## Project Structure

```text
smart-kulkas/
├── app/
│   ├── _layout.tsx              # Root stack, splash overlay, toast & theme provider
│   ├── add.tsx                  # Add item modal with AI shelf-life prediction
│   ├── recipe-detail.tsx        # Recipe view with checklist & cooking steps
│   └── (tabs)/
│       ├── _layout.tsx          # Bottom tab navigation
│       ├── index.tsx            # Fridge inventory dashboard
│       ├── recipes.tsx          # AI recipe generator
│       ├── shop.tsx             # Smart shopping list
│       ├── analytics.tsx        # Sustainability report & donut chart
│       └── settings.tsx         # Profile, language switcher & data management
├── components/
│   ├── splash-screen.tsx        # Branded launch overlay
│   └── ui/                      # Confirm modal, toast, ingredient picker, icons
├── constants/
│   └── theme.ts                 # Centralized Fresh Super-App Green design tokens
└── src/
    ├── i18n/                    # English & Bahasa Indonesia locales
    ├── services/
    │   ├── aiService.ts         # Gemini primary + OpenRouter fallback integration
    │   └── localStore.ts        # AsyncStorage CRUD & profile storage
    └── utils/                   # Category defaults, notifications, helpers
```

---

## Getting Started

### Prerequisites

- **Node.js** `18` or higher
- **npm** (or Yarn / Bun)

### 1. Clone the repository

```bash
git clone https://github.com/utsrale/Smart-Kulkas.git
cd Smart-Kulkas
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy `.env.example` to `.env` in the project root (`.env` is gitignored):

```env
# Required — Google Gemini API key (https://aistudio.google.com/apikey)
EXPO_PUBLIC_GEMINI_API_KEY=

# Optional — OpenRouter fallback key (https://openrouter.ai/keys)
EXPO_PUBLIC_OPENROUTER_API_KEY=
```

### 4. Run the app

```bash
npx expo start
```

Or launch a specific target directly:

```bash
npm run web      # Run in your browser
npm run android  # Open on Android emulator / device
npm run ios      # Open on iOS simulator / device
```

---

## AI Integration & Security

> [!NOTE]
> Smart Kulkas works even without an API key. If neither key is configured — or if Gemini hits its quota — the app automatically falls back to OpenRouter (when set) or displays a friendly fallback message.

> [!WARNING]
> Variables prefixed with `EXPO_PUBLIC_` are inlined into the client bundle at build time and can be extracted from a built app or web bundle. That is fine for personal use, but do not treat them as private server secrets. For production secrecy, proxy AI requests through a backend server.

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm start` | Start the Expo development server |
| `npm run web` | Start the app for web |
| `npm run android` | Start the app on Android |
| `npm run ios` | Start the app on iOS |
| `npm run lint` | Run Expo ESLint checks |
| `npm run lint-check` | Run ESLint strictly with `--max-warnings 0` |

---

## License

Free to use, adapt, and distribute for personal or educational projects. Please follow the licenses of the third-party packages listed in [package.json](package.json).
