import type { NavigationStackProps } from "./NavigationStack.types";

function NavigationStack(_props: NavigationStackProps) {
  throw new Error("NavigationStack is not available on the web platform.");
}

function Header() {
  throw new Error("NavigationStack.Header is not available on the web platform.");
}

function Toolbar() {
  throw new Error("NavigationStack.Toolbar is not available on the web platform.");
}

export const NavigationStackView = Object.assign(NavigationStack, {
  Header,
  Toolbar,
});
