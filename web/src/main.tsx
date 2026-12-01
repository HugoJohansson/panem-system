import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/libertinus-serif/400.css";
import "@fontsource/libertinus-serif/400-italic.css";
import "@fontsource/libertinus-serif/600.css";
import "@fontsource/libertinus-serif/600-italic.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/caveat/500.css";
import "@fontsource/caveat/700.css";
import "katex/dist/katex.min.css";
import { App } from "./App";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
