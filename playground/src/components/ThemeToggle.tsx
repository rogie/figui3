import SunIcon from "../icons/sun.svg?react";
import MoonIcon from "../icons/moon.svg?react";

interface Props {
  isDark: boolean;
  setTheme: (dark: boolean) => void;
}

export default function ThemeToggle({ isDark, setTheme }: Props) {
  const tooltip = isDark ? "Switch to light mode" : "Switch to dark mode";
  return (
    <fig-tooltip text={tooltip}>
      <fig-button
        variant="ghost"
        icon
        aria-label={tooltip}
        onClick={() => setTheme(!isDark)}
      >
        {isDark ? <MoonIcon /> : <SunIcon />}
      </fig-button>
    </fig-tooltip>
  );
}
