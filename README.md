# Flexaura — AI-Assisted Physiotherapy Movement Monitoring

Flexaura is a real-time, browser-native clinical exercise monitoring platform designed for physical therapy rehabilitation, biomechanical movement correction, and adherence analytics.

---

## 🛠 Tech Stack

- **Framework**: React 18 with TypeScript (Strict mode enabled)
- **Bundler & Dev Server**: Vite 6
- **Styling**: Tailwind CSS with clinical dark-mode design tokens
- **Icons**: Lucide React
- **Analytics & Charts**: Recharts
- **Testing**: Vitest

---

## 📂 Project Architecture

```
flexaura/
├── public/                  # Static assets & favicon
├── src/
│   ├── components/
│   │   ├── common/          # Reusable UI primitives (Button, Card, Badge, Modal, StatCard, EmptyState)
│   │   └── layout/          # AppShell, Sidebar, Header
│   ├── data/
│   │   └── exerciseDefinitions.ts # Biomechanical exercise protocols with ROM targets & contraindications
│   ├── pages/               # Route views
│   │   ├── DashboardPage.tsx
│   │   ├── ExerciseLibraryPage.tsx
│   │   ├── LiveMonitoringPage.tsx
│   │   ├── SessionHistoryPage.tsx
│   │   ├── ReportsPage.tsx
│   │   ├── DeviceConnectionsPage.tsx
│   │   └── SettingsPage.tsx
│   ├── services/
│   │   ├── biomechanicsService.ts # Vector math, 2D/3D 3-point joint angles, EMA filters
│   │   ├── deviceService.ts       # Browser WebSerial / WebBluetooth / WebRTC capability detection
│   │   └── storageService.ts      # LocalStorage persistence for sessions and settings
│   ├── types/               # Domain TypeScript contracts
│   │   ├── exercise.ts
│   │   ├── session.ts
│   │   ├── device.ts
│   │   ├── settings.ts
│   │   └── navigation.ts
│   ├── App.tsx              # Application router & state sync
│   ├── main.tsx             # Entry point
│   └── index.css            # Tailwind directives and custom scrollbars
├── tests/                   # Vitest unit test suites
│   ├── biomechanicsService.test.ts
│   └── exerciseDefinitions.test.ts
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js**: v18+ (tested on Node v24)
- **Modern Browser**: Google Chrome or Microsoft Edge recommended for WebRTC and Web Serial/Bluetooth capabilities.

### Installation

```bash
# Clone the repository and navigate into the folder
cd "flexaura main"

# Install dependencies
npm install
```

*(Note for Windows PowerShell users: if script execution policy restricts `npm.ps1`, use `npm.cmd`)*

### Development Server

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

### Running Unit Tests

```bash
npm run test
```

### Production Build

```bash
npm run build
```

---

## 🩺 Clinical & Engineering Rules

1. **Zero Mock Hallucination**: Production monitoring components never display fabricated live joint angles or fake AI telemetry. Standby and empty states honestly reflect client hardware status.
2. **Strict Separation of Concerns**: Biomechanical math and device communication are pure services decoupled from presentation views.
3. **Decoupled Hardware Integration**: The ESP32 (MyoWare EMG, MPU6050, OLED, LEDs, buzzer) interface is architected via standard Web Serial & Web Bluetooth APIs ready for physical connection without blocking optical vision tracking.
>>>>>>> af4829c (feat: real-time AI exercise analysis with voice assistance, digital twin and posture correction)
