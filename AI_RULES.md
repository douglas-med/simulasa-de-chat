# AI Rules — TanStack Start Medical Simulation App

## Tech Stack

- **Framework**: TanStack Start (React 19 SSR) with TanStack Router for file-based routing
- **Language**: TypeScript (strict mode, path alias `@/*` → `./src/*`)
- **Styling**: Tailwind CSS v4 with CSS variables; shadcn/ui component library (new-york style)
- **UI primitives**: Radix UI (accessible, unstyled components via shadcn/ui)
- **Icons**: lucide-react
- **Forms**: react-hook-form with @hookform/resolvers and zod for schema validation
- **Data fetching**: @tanstack/react-query (QueryClient created per request in `getRouter()`)
- **Charts**: recharts
- **Notifications**: sonner
- **Testing**: vitest + @testing-library/react + @testing-library/jest-dom
- **Build tool**: Vite with `@lovable.dev/vite-tanstack-config` (do not add duplicate plugins)
- **Package manager**: bun (bun.lock, bunfig.toml)
- **Linting/Formatting**: ESLint + Prettier

## Library Usage Rules

### Routing
- Use **TanStack Router** (`@tanstack/react-router`) with file-based routes in `src/routes/`
- Keep the root route configuration in `src/router.tsx` — do not move it to `src/App.tsx`
- Use `createFileRoute` for route definitions; each route file exports a `Route` constant
- Use `Link` from `@tanstack/react-router` for navigation; use `asChild` pattern on `Button` when wrapping links

### UI Components
- Use **shadcn/ui** components from `src/components/ui/` as the base UI library
- Import from `@/components/ui` (path alias configured in components.json)
- Do not edit shadcn/ui component files directly; create new components in `src/components/` if customization is needed
- Use **lucide-react** for all icons — do not use other icon libraries
- Use **Tailwind CSS** for all styling; use `cn()` from `@/lib/utils` (clsx + tailwind-merge) for conditional classes
- Follow the shadcn/ui variant pattern (cva from class-variance-authority) for component variants

### Forms & Validation
- Use **react-hook-form** for form state management
- Use **zod** for schema validation with `@hookform/resolvers` zod resolver
- Validate at system boundaries (user input, external APIs); trust internal code

### Data Fetching
- Use **@tanstack/react-query** for server state
- Create a new `QueryClient` per request inside `getRouter()` — never use a module-level QueryClient (leaks cached data between SSR requests)
- Set caching defaults on the QueryClient, not on the router (`defaultPreloadStaleTime: 0`)

### Charts & Visualization
- Use **recharts** for charts and graphs

### Notifications
- Use **sonner** for toast notifications

### Date Handling
- Use **date-fns** for date manipulation and formatting

### File Organization
- Pages/routes go in `src/routes/`
- Shared UI components go in `src/components/ui/` (shadcn/ui)
- App-specific components go in `src/components/` (e.g., `src/components/medical/`)
- Hooks go in `src/hooks/`
- Utilities go in `src/lib/`
- Assets go in `src/assets/`

### TypeScript
- Use strict TypeScript; no `any` unless absolutely necessary
- Use path alias `@/*` for imports from `src/`
- Follow existing type patterns in the codebase

### Build & Config
- Do not modify `vite.config.ts` to add plugins already included in `@lovable.dev/vite-tanstack-config` (TanStack devtools, tanstackStart, viteReact, tailwindcss, tsConfigPaths, nitro, etc.)
- Never set `ssr.external` or `resolve.external` in Vite config
- Never add compression plugins (hosting compresses at the edge)