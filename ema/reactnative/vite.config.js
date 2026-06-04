/*
 * VCE Vite config for React Native for TM352 Block 2
 *
 * Please modify the line that begins "base" below to configure for your account.
 *
 * This solution is based on the following sources:
 *    https://stereobooster.com/posts/react-native-web-with-vite/#final-config
 *    https://github.com/necolas/react-native-web/discussions/2201
 * 
 * Change log:
 *    13/09/2023 A Thomson, Intial version.
 *    09/09/2024 A Thomson, Change to base varible to auto configure for JupyterHub.
 *    21/07/2025 A Thomson, Updated for Expo 53
 *    18/08/2025 A Thomson, Fixed issue with ExpoCamera
 */

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// Configures the base address for the VCE proxy
let base = process.env.JUPYTERHUB_SERVICE_PREFIX || "/";
let app_path = "http://localhost:5173";
if (process.env.VSCODE_PROXY_URI) {
  const url = new URL(process.env.VSCODE_PROXY_URI);
  app_path = url.protocol + "//" + url.host;
  base = base + "/proxy/absolute/5173";
}
app_path = app_path + base;
console.log("\n\x1b[31m\x1b[1m** Accessing the Development Server **\x1b[0m\n\nThe Server is available at \x1b[36m\x1b[1m" + app_path + "\x1b[0m\n\n\x1b[31m\x1b[1mDo not use the URL starting http://localhost:5173 shown below.\x1b[0m\n");

console.log("\nYou can use ctrl-c to shutdown Vite. To open the browser tab, you can ctrl-click on the link above.\n");

// Needed for rewrite support for ESBuild
const extensions = [
  ".web.tsx",
  ".tsx",
  ".web.ts",
  ".ts",
  ".web.jsx",
  ".jsx",
  ".web.js",
  ".js",
  ".css",
  ".json",
  ".mjs",
];

const development = process.env.NODE_ENV === "development";

// Custom plugin to rewrite 'react-native' imports to 'react-native-web'
function reactNativeToWebPlugin() {
  return {
    name: 'react-native-to-web',
    enforce: 'pre',
    resolveId(source) {
      if (source === 'react-native') {
        return this.resolve('react-native-web', undefined, { skipSelf: true })
      }
      return null
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  // This configures the VCE proxy path
  base: base,
  // Configuration for ESBuild to ensure Expo/React Native Compatibility.
  resolve: {
    extensions: extensions,
    alias: {
      "react-native": "react-native-web",
      '@': path.resolve(__dirname, 'src'),
    },
  },
  optimizeDeps: {
    esbuildOptions: {
      resolveExtensions: extensions,
      jsx: "automatic",
      loader: { ".js": "jsx" },
    },
  },
  // Sets the Node development mode, global variables, and environment variables.
  define: {
    global: "window",
    __DEV__: JSON.stringify(development),
    DEV: JSON.stringify(development),
    "process.env.NODE_ENV": JSON.stringify(process.env.NODE_ENV),
    "process.env.EXPO_OS": JSON.stringify("web"),
  },
  // Prevents the screen from being cleared, so the URL message is visible.
  clearScreen: false, 
  // Configures Vite for React Native
  plugins: [react(), reactNativeToWebPlugin()],
  // Makes sure that Vite allows the website to open
  server: {
    allowedHosts: ['ocl-jhub-tm352.open.ac.uk','user.ocl-dev.open.ac.uk','user.ocl.open.ac.uk'],
  },
  // Configure the server port
  port: 5173,        // The port Vite will use 
  strictPort: true,  // Vite will exit if this port is taken
})

