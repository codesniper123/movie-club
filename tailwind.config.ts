import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#12141a",
        paper: "#f7f6f2",
        accent: "#d8443c",
      },
    },
  },
  plugins: [],
};

export default config;
