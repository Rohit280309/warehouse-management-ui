---
trigger: always_on
description: Frontend code quality, styling consistency, Tailwind CSS, component architecture, and reusability rules.
---

# Frontend Code Quality, Styling & Reusability Rules

## Approved UI Stack & Libraries
- **Primary UI Component Library**: Shadcn UI with Tailwind CSS.
- **Icons**: Lucide React (`lucide-react`).
- **Data Tables**: TanStack Table (`@tanstack/react-table`).
- **Charts**: Recharts (`recharts`).
- **Notifications / Toasts**: Sonner (`sonner`).

### Stack Constraints
- Do not introduce another competing UI component library.
- Reuse Shadcn UI components instead of creating primitive components from scratch.
- Customize Shadcn UI components through shared design tokens and variants.
- Build reusable application-level components on top of Shadcn UI.
- Keep styling consistent across all pages; avoid inline styles and duplicated Tailwind classes.
- Inspect existing dependencies and versions in `package.json` before installing anything.
- Do not change the existing project configuration unnecessarily.

## 1. Styling Consistency
- Always prefer shared styles, design tokens and common CSS classes.
- Avoid inline styles (`style={{...}}`) wherever possible.
- Do not use arbitrary colors, spacing, font sizes, border radii or shadows.
- Use the project's established Tailwind theme and design tokens.
- Reuse existing utility classes and CSS variables.
- If a style is needed in multiple places, extract it into a reusable class or component.
- Avoid duplicating long Tailwind class combinations across components.
- Never introduce a new styling convention without a good reason.

## 2. Reusable Components
- Always inspect existing components before creating new ones.
- Reuse existing buttons, inputs, dialogs, dropdowns, cards, badges, tables and page layouts.
- Create reusable components when UI patterns appear in multiple places.
- Keep components focused and avoid unnecessarily large components.
- Prefer composition and configurable props over duplicated components.
- Do not create abstractions for one-off elements without a clear reuse benefit.

## 3. Component Architecture
- Keep presentation components separate from business logic.
- Extract reusable business logic into custom hooks.
- Keep API calls inside service modules, not directly inside UI components.
- Use shared TypeScript interfaces and types.
- Avoid the `any` type.
- Follow the existing folder structure and naming conventions.

## 4. Tailwind CSS Guidelines
- Use Tailwind CSS for layout and styling.
- Prefer existing design tokens over hardcoded values.
- Use conditional class utilities consistently (such as `clsx` or `cn` if already installed).
- Avoid excessive arbitrary values such as `w-[347px]` or `mt-[19px]`.
- Avoid mixing inline CSS, CSS modules and Tailwind without a specific reason.

## 5. UI/UX Consistency
- All pages must share consistent page headers, spacing, containers and typography.
- All forms must use common form components and validation patterns.
- All tables must follow a consistent design.
- Use consistent loading, error, empty and success states.
- Use consistent modal and confirmation dialog patterns.
- Interactive components must be accessible and keyboard-friendly.

## 6. Code Quality
- Use React functional components with TypeScript.
- Avoid unnecessary dependencies.
- Avoid duplicated logic and dead code.
- Avoid unnecessary `useEffect` hooks and excessive state.
- Do not modify unrelated components while implementing a feature.
- Do not rewrite existing architecture without approval.

## 7. Before Creating or Modifying UI
1. Inspect existing components and design tokens.
2. Identify reusable components.
3. Reuse existing styles wherever possible.
4. Create new shared components only when justified.
5. Verify visual consistency with existing screens.
6. Run TypeScript checks and linting where available.

## 8. Important
Consistency and maintainability are more important than generating code quickly. Do not sacrifice reusable architecture for one-off visual implementations.
