import { toFile } from '@featherscloud/pinion'
import { renderSource } from '../../commons.js'
import { AppGeneratorContext } from '../index.js'
import {
  frameworkImport,
  socketioImport,
  channelsImport,
  appBootstrap,
  middlewareBlock,
  restConfigureBlock,
  socketioConfigureBlock,
  channelsConfigureBlock,
  errorHandlerBlock,
  hooksBlock
} from '../../transport.js'

/**
 * Unified app template.
 *
 * Framework and transport differences are fully delegated to the `transport`
 * module so that this template has no inline if/else for Express vs Koa.
 */
const template = ({
  framework,
  transports,
  schema
}: AppGeneratorContext) => {
  const hasSocketio = transports.includes('websockets')
  const schemaConfigArg = schema !== false ? 'configurationValidator' : ''

  return /* ts */ `// For more information about this file see https://dove.feathersjs.com/guides/cli/application.html
import { feathers } from '@feathersjs/feathers'
${frameworkImport(framework)}
import configuration from '@feathersjs/configuration'
${socketioImport(hasSocketio)}

import type { Application } from './declarations'
${schema !== false ? `import { configurationValidator } from './configuration'` : ''}
${framework === 'express' ? `import { logger } from './logger'` : ''}
import { logError } from './hooks/log-error'
import { services } from './services/index'
${channelsImport(hasSocketio)}

const app: Application = ${appBootstrap(framework)}

// Load our app configuration (see config/ folder)
app.configure(configuration(${schemaConfigArg}))

${middlewareBlock(framework)}

// Configure services and transports
${restConfigureBlock()}
${socketioConfigureBlock(hasSocketio)}
app.configure(services)
${channelsConfigureBlock(hasSocketio)}

${errorHandlerBlock(framework)}

${hooksBlock()}

export { app }
`
}

export const generate = (ctx: AppGeneratorContext) =>
  Promise.resolve(ctx).then(
    renderSource(
      template,
      toFile<AppGeneratorContext>(({ lib }) => lib, 'app')
    )
  )
