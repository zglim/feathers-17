/**
 * Shared template helpers for service class files.
 *
 * Every service type (custom / knex / mongodb) emits the same schema-import
 * block, type-fallback block and re-export line. Centralising them here
 * prevents silent drift between the three generators.
 */

import type { ServiceGeneratorContext } from '../index.js'

/**
 * Returns the schema import block *or* the inline `type X = any` fallback
 * when schema generation is disabled.
 *
 * ```ts
 * // schema === 'typebox' | 'json'
 * import type { Foo, FooData, FooPatch, FooQuery } from './foo.schema'
 *
 * // schema === false
 * type Foo = any
 * type FooData = any
 * ...
 * ```
 */
export function schemaTypesBlock({
  upperName,
  schema,
  fileName
}: Pick<ServiceGeneratorContext, 'upperName' | 'schema' | 'fileName'>): string {
  if (schema) {
    return `import type {
  ${upperName},
  ${upperName}Data,
  ${upperName}Patch,
  ${upperName}Query
} from './${fileName}.schema'
`
  }
  return `
type ${upperName} = any
type ${upperName}Data = any
type ${upperName}Patch = any
type ${upperName}Query = any
`
}

/**
 * The `export type { Foo, FooData, FooPatch, FooQuery }` re-export line.
 */
export function schemaReExport({
  upperName
}: Pick<ServiceGeneratorContext, 'upperName'>): string {
  return `export type { ${upperName}, ${upperName}Data, ${upperName}Patch, ${upperName}Query }`
}

/**
 * The `import type { Application } from '...'` line used by every service
 * class file. The `relative` prefix is computed once by the generator and
 * reused verbatim.
 */
export function applicationImport({
  relative
}: Pick<ServiceGeneratorContext, 'relative'>): string {
  return `import type { Application } from '${relative}/declarations'`
}
