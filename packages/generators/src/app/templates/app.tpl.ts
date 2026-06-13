import { toFile } from '@featherscloud/pinion'
import { renderSource } from '../../commons.js'
import { AppGeneratorContext } from '../index.js'
import {
  resolveTransportConfig,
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
 * Unified app template — delegates all framework/transport differences to
 * the transport layer so there is a single source of truth for the generated
 * `app.ts` / `app.js` file.
 */
const template = (ctx: AppGeneratorContext) => {
  const { framework, transports } = ctx
  const config = resolveTransportConfig({ framework, transports })
  const { hasSocketio } = config

  // -- Framework-specific top-level imports ---------------------------------
  const fwImport = frameworkImport(framework)
  const socketioLine = socketioImport(hasSocketio)
  const channelsLine = channelsImport(hasSocketio)

  // -- Framework-specific configuration validator import --------------------
  const configValidatorImport =
    ctx.schema !== false ? `import { configurationValidator } from './configuration'` : ''

  // -- Framework-specific logger import (Express only) ----------------------
  const loggerImport = framework === 'express' ? `import { logger } from './logger'` : ''

  // -- Bootstrap + configure ------------------------------------------------
  const bootstrap = appBootstrap(framework)
  const middleware = middlewareBlock(framework)
  const restBlock = restConfigureBlock()
  const socketioBlock = socketioConfigureBlock(hasSocketio)
  const channelsBlock = channelsConfigureBlock(hasSocketio)
  const errorHandler = errorHandlerBlock(framework)
  const hooks = hooksBlock()

  const configArg = ctx.schema !== false ? 'configurationValidator' : ''

  return /* ts */ `// For more information about this file see https://dove.feathersjs.com/guides/cli/application.html
import { feathers } from '@feathersjs/feathers'
${fwImport}
import configuration from '@feathersjs/configuration'
${socketioLine}

${configValidatorImport}
import type { Application } from './declarations'
${loggerImport}
import { logError } from './hooks/log-error'
import { services } from './services/index'
${channelsLine}

const app: Application = ${bootstrap}

// Load app configuration
app.configure(configuration(${configArg}))

${middleware}

// Configure services and transports
${restBlock}
${socketioBlock}
app.configure(services)
${channelsBlock}

${errorHandler}

${hooks}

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
