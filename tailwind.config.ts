import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0a0a0a",
        panel: "#171717",
        line: "#262626",
        muted: "#737373",
        accent: "#7c3aed",
      },
    },
  },
  plugins: [],
};
export default config;
