import { createTheme, MantineProvider } from "@mantine/core";
import { createRoot } from "react-dom/client";
import "@fontsource/noto-sans/cyrillic-400.css";
import "@fontsource/noto-sans/cyrillic-600.css";
import "@fontsource/noto-sans/latin-400.css";
import "@fontsource/noto-sans/latin-600.css";
import "@mantine/core/styles.css";
import "./styles.css";
import { App } from "./App";

const theme = createTheme({
  fontFamily: "Noto Sans, system-ui, sans-serif",
  headings: { fontFamily: "Noto Sans, system-ui, sans-serif" },
  primaryColor: "lavender",
  primaryShade: { light: 6, dark: 3 },
  defaultRadius: "md",
  colors: {
    lavender: [
      "#f7f2ff",
      "#eae2ff",
      "#d8ccff",
      "#c4b1ff",
      "#b09af8",
      "#9c84e9",
      "#8368cb",
      "#6b51a9",
      "#523b86",
      "#3c2868",
    ],
    dark: [
      "#f4f1ff",
      "#d8d3e9",
      "#bcb9d0",
      "#8e88a8",
      "#57516f",
      "#3a3650",
      "#302c46",
      "#222039",
      "#1d1b32",
      "#151426",
    ],
  },
});

createRoot(document.getElementById("root")!).render(
  <MantineProvider theme={theme} forceColorScheme="dark">
    <App />
  </MantineProvider>,
);
