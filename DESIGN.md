# Design

## Theme
A clean, premium light-mode visual theme with high contrast, high density, and absolute clarity. Built for task-focused productivity.

## Palette
All colors are defined in OKLCH for precision.

| Role | Color (OKLCH) | Hex / Fallback | Usage |
| :--- | :--- | :--- | :--- |
| **Canvas** | `oklch(100% 0 0)` | `#ffffff` | Primary app and chat background |
| **Surface** | `oklch(98% 0.005 240)` | `#f8fafc` | Sidebar, panels, and muted containers |
| **Surface Hover**| `oklch(96% 0.01 240)` | `#f1f5f9` | Hover states for list items and cards |
| **Ink (Base)** | `oklch(22% 0.04 240)` | `#0f172a` | Primary text and headings |
| **Ink (Muted)** | `oklch(45% 0.03 240)` | `#475569` | Secondary text, labels, and timestamps |
| **Border** | `oklch(92% 0.01 240)` | `#e2e8f0` | Clean dividers and component borders |
| **Accent** | `oklch(65% 0.14 155)` | `#14b8a6` | Primary actions, active navigation, state indicators |
| **Accent Muted**| `oklch(95% 0.04 155)` | `#ccfbf1` | Selection backgrounds, highlighted text |
| **Error** | `oklch(60% 0.18 29)` | `#ef4444` | Destructive actions, validation errors |
| **Success** | `oklch(65% 0.18 140)` | `#10b981` | Completed states, successful auth |

## Typography
Use the system UI font stack for instant load and familiar product feel.

- **Font Family:** `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
- **Scale:**
  - `h1`: `1.5rem` (24px) / Line height: `1.25`
  - `h2`: `1.25rem` (20px) / Line height: `1.3`
  - `h3`: `1.125rem` (18px) / Line height: `1.4`
  - `body` / `label`: `0.875rem` (14px) / Line height: `1.5`
  - `caption`: `0.75rem` (12px) / Line height: `1.4`

## Spacing & Layout
Standard 4px grid system:
- **Component Padding (Compact):** `8px` (`0.5rem`)
- **Panel Padding:** `16px` (`1rem`)
- **Outer Page Padding:** `24px` (`1.5rem`)
- **Gap Scale:** `8px`, `12px`, `16px`, `24px`

## Component Guidelines
- **Border Radii:**
  - Buttons / Inputs / Controls: `6px` (`0.375rem`)
  - Panels / Cards / Modals: `10px` (`0.625rem`)
- **Elevations (Shadows):**
  - Flat surfaces: No shadow, clean `1px` border.
  - Floating elements (Dropdowns, Popovers): `box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -2px rgba(0, 0, 0, 0.05)`
- **Interactions:**
  - Standard duration: `150ms` using `cubic-bezier(0.4, 0, 0.2, 1)` (ease-in-out)
  - Clear keyboard focus outlines: `2px solid var(--accent)` with `2px` offset.
