import { createRoot } from "react-dom/client";
import App from "./App";
import SandboxApp from "./SandboxApp";
import "./App.css";

type PlaygroundMode = "figui3" | "components" | "popups" | "sandbox";

function normalizePathname(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.slice(0, -1);
  }
  return pathname;
}

function resolveModeFromPath(pathname: string): PlaygroundMode {
  const normalized = normalizePathname(pathname);
  if (normalized === "/popups") return "popups";
  if (normalized === "/components") return "components";
  if (normalized === "/sandbox" || normalized.startsWith("/sandbox/")) {
    return "sandbox";
  }
  return "figui3";
}

function applyTitleForMode(mode: PlaygroundMode) {
  if (mode === "popups") {
    document.title = "Popup tests · FigUI3";
    return;
  }
  if (mode === "components") {
    document.title = "Components · FigUI3";
    return;
  }
  if (mode === "sandbox") {
    document.title = "Sandbox playground: Styled React sample app";
    return;
  }
  document.title = "PropsKit: Figma components and property panels";
}

function ensureSupportedRoute() {
  const pathname = window.location.pathname;
  const normalized = normalizePathname(pathname);
  const search = window.location.search;
  const hash = window.location.hash;
  if (normalized === "/" || normalized === "") {
    window.history.replaceState(null, "", `/propskit${search}${hash}`);
    return;
  }

  if (
    normalized === "/propkit/lab" ||
    normalized.startsWith("/propkit/lab/") ||
    normalized === "/figui3/lab" ||
    normalized.startsWith("/figui3/lab/") ||
    normalized === "/lab" ||
    normalized.startsWith("/lab/") ||
    normalized === "/propskit/lab" ||
    normalized.startsWith("/propskit/lab/")
  ) {
    window.history.replaceState(null, "", `/propskit${search}${hash}`);
    return;
  }

  if (
    normalized === "/propkit" ||
    normalized.startsWith("/propkit/") ||
    normalized === "/figui3" ||
    normalized.startsWith("/figui3/")
  ) {
    window.history.replaceState(null, "", `/propskit${search}${hash}`);
    return;
  }

  const supported =
    normalized === "/components" ||
    normalized === "/popups" ||
    normalized === "/propskit" ||
    normalized.startsWith("/propskit/") ||
    normalized === "/sandbox" ||
    normalized.startsWith("/sandbox/");
  if (!supported) {
    window.history.replaceState(null, "", `/propskit${search}${hash}`);
  }
}

const bootstrap = async () => {
  ensureSupportedRoute();
  const mode = resolveModeFromPath(window.location.pathname);
  const appRoot = document.getElementById("app")!;
  appRoot.dataset.mode = mode;

  if (mode !== "sandbox") {
    await import("@rogieking/figui3/fig.css");
    await import("@rogieking/figui3/fig.js");
  }

  applyTitleForMode(mode);
  if (mode === "popups") {
    const { default: PopupsApp } = await import("./PopupsApp");
    createRoot(appRoot).render(<PopupsApp />);
    return;
  }
  if (mode === "components") {
    const { default: ComponentsApp } = await import("./ComponentsApp");
    createRoot(appRoot).render(<ComponentsApp />);
    return;
  }
  createRoot(appRoot).render(
    mode === "sandbox" ? <SandboxApp /> : <App mode={mode} />,
  );
};

bootstrap();
