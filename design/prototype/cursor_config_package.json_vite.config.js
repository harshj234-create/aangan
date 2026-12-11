# AANGAN (आँगन) — Cursor Development Setup: package.json & vite.config.js

Below are the production-ready configuration files tailored specifically for Cursor AI, Vite, Tailwind CSS v3, and PostCSS for the Aangan hyperlocal marketplace codebase.

---

### 1. `package.json`

```json
{
  "name": "aangan-frontend",
  "version": "1.0.0",
  "private": true,
  "description": "Hyperlocal verified home-maker marketplace & RWA operations desk (Dual-script English + Hindi)",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "canvas-confetti": "^1.9.3",
    "lucide": "^0.460.0"
  },
  "devDependencies": {
    "@tailwindcss/forms": "^0.5.9",
    "@tailwindcss/container-queries": "^0.1.1",
    "autoprefixer": "^10.4.20",
    "postcss": "^8.4.49",
    "tailwindcss": "^3.4.16",
    "vite": "^6.0.1"
  },
  "browserslist": [
    "> 0.5%",
    "last 2 versions",
    "Firefox ESR",
    "not dead"
  ]
}
```

---

### 2. `vite.config.js`

Supports multi-page architecture (`index.html` for Mobile App & `admin.html` for 1440px Web Operations Console), local network testing on mobile devices (e.g. testing 360px viewport on real Android phones via Wi-Fi), and clean path aliasing:

```javascript
import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  root: './',
  publicDir: 'public',
  server: {
    port: 3000,
    host: true, // Enables local network access for testing on actual mobile devices via Wi-Fi
    open: true,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        admin: resolve(__dirname, 'admin.html'),
      },
    },
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
});
```

---

### 3. `postcss.config.js`

```javascript
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
```

---

### 4. Quick Start in Cursor Terminal

Run the following commands in your project root:

```bash
# 1. Install dependencies
npm install

# 2. Start local development server (accessible via localhost:3000 and local network IP)
npm run dev

# 3. Build optimized static bundle for production deployment
npm run build
```
