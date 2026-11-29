import { applyColorMode } from "@/lib/colorMode";
import { useEffect } from "react";
import { useSportSelection } from "@/hooks/useSportSelection";


/** Portaled controls and standalone pages share the same sport as AppShell. */
export default function ConsumerTheme() {
  const { sportKey } = useSportSelection();
  useEffect(() => { applyColorMode(); }, []);
  useEffect(() => {
    const root = document.documentElement;

    root.style.setProperty("--cl-sport-accent", "113 54 164");
    root.style.setProperty("--cl-sport-bright", "208 166 255");
    root.dataset.consumerSport = sportKey;
  }, [sportKey]);
  return null;
}
