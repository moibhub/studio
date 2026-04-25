import { useState, useEffect } from "react"

export const Theme = () => {
  const [activeTheme, setActiveTheme] = useState<string>(
    localStorage.theme || "auto"
  );

  useEffect(() => {
    if (!localStorage.theme) {
      setActiveTheme("auto");
    }
    applyTheme();
  }, []);

  function applyTheme() {
    const html = document.documentElement;
    const isDark =
      localStorage.theme === "dark" ||
      (!("theme" in localStorage) &&
        window.matchMedia("(prefers-color-scheme: dark)").matches);
    html.classList.toggle("dark", isDark);
  }

  function setTheme(mode: string) {
    setActiveTheme(mode);
    if (mode === "dark") {
      localStorage.theme = "dark";
    } else if (mode === "light") {
      localStorage.theme = "light";
    } else {
      localStorage.removeItem("theme"); // system
    }
    applyTheme();
  }

  return (
    <div className="inline-flex items-center w-fit rounded-full border-2 border-primary bg-transparent p-0.5 gap-2">
      {["light", "dark", "auto"].map((mode) => (
        <button
          key={mode}
          onClick={() => setTheme(mode)}
          className={`capitalize cursor-pointer px-4 py-1 rounded-full text-base font-sans transition-colors ${
            activeTheme === mode
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          }`}
        >
          {mode}
        </button>
      ))}
    </div>
  )
}