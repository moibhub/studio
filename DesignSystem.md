Here is the strict `README.md` file translated into English, maintaining the authoritative tone to ensure absolute adherence to your Brand Identity and Design System.

You can copy and paste this directly into your project:

***

# 🎨 Brand Identity & Design System - Personal Portfolio
**Strict Design System Guidelines**

> ⚠️ **CRITICAL WARNING:** This document serves as the visual constitution of the project. **Strict adherence is mandatory.** Any deviation, modification, or ignoring of the rules below will break the visual identity. You must strictly follow the defined spacing, typography, and color systems.

---

## 📐 1. Spacing & Layout System
We utilize a strict **8px Grid System**. All spacing values (Margin, Padding, Gap) must be multiples of 8 (e.g., 8, 16, 24, 32, 40, 48...).

### 🛑 Strict Rule (Padding vs. Margin):
* **External spacing (Margin) must always be greater than or equal to (≥) internal spacing (Padding).**
* Never compress internal content by using larger inner padding with cramped outer margins.

---

## ✍️ 2. Typography System

The typography stack is strictly defined. No other fonts are permitted. All sizing must use `rem` units.

### 🔠 Permitted Fonts:
1.  **Headlines:** `Habibi`
2.  **Body & Content:** `Roboto`
3.  **Fallback & Secondary:** `Quicksand`

### 📏 Sizing & Spacing Matrix:
| Text Type | Font Size (`rem`) | Equivalent (`px`) | Line-height |
| :--- | :--- | :--- | :--- |
| **Titles** | `2rem - 3rem` | `32px - 48px` | **1.2** |
| **Subtitles** | `1.25rem - 1.5rem` | `20px - 24px` | **1.3** |
| **Body Text** | `1rem` | `16px` | **1.5** |

### ⚠️ Mandatory Typography Rules:
1.  **Letter Spacing (Tracking):** The larger the font size, the tighter the letter spacing must be. Large headlines must have reduced tracking to avoid visual clutter.
2.  **Line Length:** Long lines of text destroy readability. The ideal line length is **50–75 characters** (Absolute maximum: ~80 characters).
3.  **Casing:** All headings and titles must be formatted in **`Title Case`** (the first letter of every major word must be capitalized).

---

## 🎨 3. CSS Variables
Copy and paste this code into your primary CSS file. The font variables have been updated to strictly reflect the rules above.

```css
@import url('https://fonts.googleapis.com/css2?family=Habibi&family=Quicksand:wght@400;500;600;700&family=Roboto:wght@400;500;700&display=swap');

:root {
  /* Colors - Light Theme */
  --background: oklch(1 0 0);
  --foreground: oklch(0.145 0 0);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.145 0 0);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.145 0 0);
  --primary: oklch(0.205 0 0);
  --primary-foreground: oklch(0.985 0 0);
  --secondary: oklch(0.97 0 0);
  --secondary-foreground: oklch(0.205 0 0);
  --muted: oklch(0.97 0 0);
  --muted-foreground: oklch(0.556 0 0);
  --accent: oklch(0.97 0 0);
  --accent-foreground: oklch(0.205 0 0);
  --destructive: oklch(0.577 0.245 27.325);
  --border: oklch(0.922 0 0);
  --input: oklch(0.922 0 0);
  --ring: oklch(0.708 0 0);
  --chart-1: oklch(0.646 0.222 41.116);
  --chart-2: oklch(0.6 0.118 184.704);
  --chart-3: oklch(0.398 0.07 227.392);
  --chart-4: oklch(0.828 0.189 84.429);
  --chart-5: oklch(0.769 0.188 70.08);
  --sidebar: oklch(0.985 0 0);
  --sidebar-foreground: oklch(0.145 0 0);
  --sidebar-primary: oklch(0.205 0 0);
  --sidebar-primary-foreground: oklch(0.985 0 0);
  --sidebar-accent: oklch(0.97 0 0);
  --sidebar-accent-foreground: oklch(0.205 0 0);
  --sidebar-border: oklch(0.922 0 0);
  --sidebar-ring: oklch(0.708 0 0);
  
  /* Typography Variables */
  --font-serif: 'Habibi', serif; /* For Headlines/Titles */
  --font-sans: 'Roboto', 'Quicksand', sans-serif; /* For Body Text */
  --font-mono: 'Quicksand', ui-monospace, SFMono-Regular, monospace; /* For Fallback/Specific elements */
  
  --radius: 1rem;
}

.dark {
  /* Colors - Dark Theme */
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.985 0 0);
  --card: oklch(0.205 0 0);
  --card-foreground: oklch(0.985 0 0);
  --popover: oklch(0.269 0 0);
  --popover-foreground: oklch(0.985 0 0);
  --primary: oklch(0.922 0 0);
  --primary-foreground: oklch(0.205 0 0);
  --secondary: oklch(0.269 0 0);
  --secondary-foreground: oklch(0.985 0 0);
  --muted: oklch(0.269 0 0);
  --muted-foreground: oklch(0.708 0 0);
  --accent: oklch(0.371 0 0);
  --accent-foreground: oklch(0.985 0 0);
  --destructive: oklch(0.704 0.191 22.216);
  --border: oklch(1 0 0 / 10%);
  --input: oklch(1 0 0 / 15%);
  --ring: oklch(0.556 0 0);
  --chart-1: oklch(0.488 0.243 264.376);
  --chart-2: oklch(0.696 0.17 162.48);
  --chart-3: oklch(0.769 0.188 70.08);
  --chart-4: oklch(0.627 0.265 303.9);
  --chart-5: oklch(0.645 0.246 16.439);
  --sidebar: oklch(0.205 0 0);
  --sidebar-foreground: oklch(0.985 0 0);
  --sidebar-primary: oklch(0.488 0.243 264.376);
  --sidebar-primary-foreground: oklch(0.985 0 0);
  --sidebar-accent: oklch(0.269 0 0);
  --sidebar-accent-foreground: oklch(0.985 0 0);
  --sidebar-border: oklch(1 0 0 / 10%);
  --sidebar-ring: oklch(0.439 0 0);
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --color-chart-1: var(--chart-1);
  --color-chart-2: var(--chart-2);
  --color-chart-3: var(--chart-3);
  --color-chart-4: var(--chart-4);
  --color-chart-5: var(--chart-5);
  --color-sidebar: var(--sidebar);
  --color-sidebar-foreground: var(--sidebar-foreground);
  --color-sidebar-primary: var(--sidebar-primary);
  --color-sidebar-primary-foreground: var(--sidebar-primary-foreground);
  --color-sidebar-accent: var(--sidebar-accent);
  --color-sidebar-accent-foreground: var(--sidebar-accent-foreground);
  --color-sidebar-border: var(--sidebar-border);
  --color-sidebar-ring: var(--sidebar-ring);

  --font-sans: var(--font-sans);
  --font-mono: var(--font-mono);
  --font-serif: var(--font-serif);

  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) + 4px);
}
```
