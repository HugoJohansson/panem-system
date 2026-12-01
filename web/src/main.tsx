import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/libertinus-serif/400.css";
import "@fontsource/libertinus-serif/400-italic.css";
import "@fontsource/libertinus-serif/600.css";
import "@fontsource/libertinus-serif/600-italic.css";
import "katex/dist/katex.min.css";
import { App } from "./App";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
