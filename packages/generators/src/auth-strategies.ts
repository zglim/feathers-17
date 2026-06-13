/**
 * Authentication-strategy-aware template helpers.
 *
 * These conditionally render a block of generated code depending on which
 * auth strategies the user selected (e.g. `local`, `google`, `github`).
 *
 * Used by both the authentication generator (authentication.tpl.ts) and the
 * service schema generators (schema.typebox.tpl.ts / schema.json.tpl.ts) so
 * that strategy-specific imports, fields and resolvers stay consistent across
 * templates without each one re-implementing the same filter logic.
 */

/**
 * Render `content` only when the `local` strategy is present.
 * Falls back to `alt` (defaults to empty string) otherwise.
 *
 * @example
 * ```ts
 * localTemplate(strategies, `import { LocalStrategy } from '@feathersjs/authentication-local'`)
 * ```
 */
export const localTemplate = (authStrategies: string[], content: string, alt = ''): string =>
  authStrategies.includes('local') ? content : alt

/**
 * Render `content` only when at least one OAuth strategy is present
 * (i.e. any strategy that is not `local`).
 *
 * @example
 * ```ts
 * oauthTemplate(strategies, `import { oauth, OAuthStrategy } from '@feathersjs/authentication-oauth'`)
 * ```
 */
export const oauthTemplate = (authStrategies: string[], content: string): string =>
  authStrategies.filter((s) => s !== 'local').length > 0 ? content : ''
