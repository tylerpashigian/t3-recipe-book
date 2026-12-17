# @forked/ui

Import components from their public entry points, such as `@forked/ui/button`.
Keep routing, data fetching, and application state in the consuming app.
For example, the web app binds Next.js Link to `createButtonLink` once in
`apps/web/src/components/button-link.tsx`. The design system owns button
variants, sizes, and filtering of style overrides.

## React Server Components

Add `"use client"` at the top of a public component module when its
implementation needs client features such as state, effects, or event
handlers it creates internally. Keep the boundary as small as possible.
If a dependency already declares a client boundary and the wrapper only
passes serializable props, the wrapper can stay shared.

A presentational component like Button can accept an optional onClick
without declaring a boundary. The app component that creates the callback
must run on the client. A Server Component can render the same Button
with serializable props, for example as a form submit button.

When changing primitives, preserve existing Server Component usage.
If the replacement needs hooks in the wrapper, declare the boundary here
so callers can continue using the same imports.

## Import rules

Run `pnpm lint` from the repository root. The root ESLint config restricts
Next.js and app imports in UI source and direct imports of Radix React
primitives, cmdk, and vaul in web source. Extend the rules when introducing
a new underlying component library.
