import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.scriptorium.bible",
  appName: "Scriptorium",
  webDir: "dist",
  android: {
    backgroundColor: "#F7F3EA",
    allowMixedContent: false,
  },
  server: {
    androidScheme: "https",
  },
};

export default config;
