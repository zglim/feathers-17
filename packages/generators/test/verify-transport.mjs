/**
 * Quick smoke test: verify the unified app template generates correct output
 * for both Express and Koa frameworks, with and without websockets.
 */
import { resolveTransportConfig, frameworkImport, socketioImport, channelsImport, appBootstrap, middlewareBlock, restConfigureBlock, socketioConfigureBlock, channelsConfigureBlock, errorHandlerBlock, hooksBlock, frameworkDependencies, transportDependencies } from '../lib/transport.js'

function generateAppOutput(ctx) {
  const { framework, transports, schema } = ctx
  const config = resolveTransportConfig({ framework, transports })
  const { hasSocketio } = config

  const fwImport = frameworkImport(framework)
  const socketioLine = socketioImport(hasSocketio)
  const channelsLine = channelsImport(hasSocketio)
  const configValidatorImport = schema !== false ? `import { configurationValidator } from './configuration'` : ''
  const loggerImport = framework === 'express' ? `import { logger } from './logger'` : ''
  const bootstrap = appBootstrap(framework)
  const middleware = middlewareBlock(framework)
  const restBlock = restConfigureBlock()
  const socketioBlock = socketioConfigureBlock(hasSocketio)
  const channelsBlock = channelsConfigureBlock(hasSocketio)
  const errorHandler = errorHandlerBlock(framework)
  const hooks = hooksBlock()
  const configArg = schema !== false ? 'configurationValidator' : ''

  return `// For more information about this file see https://dove.feathersjs.com/guides/cli/application.html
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

// --- Test cases ---
import assert from 'assert'

// 1. Koa + REST + WebSockets + typebox
const koaFull = generateAppOutput({ framework: 'koa', transports: ['rest', 'websockets'], schema: 'typebox' })
assert.ok(koaFull.includes("import {\n  koa, rest, bodyParser, errorHandler, parseAuthentication, cors, serveStatic\n} from '@feathersjs/koa'"), 'Koa import missing')
assert.ok(koaFull.includes("import socketio from '@feathersjs/socketio'"), 'Socket.io import missing for Koa')
assert.ok(koaFull.includes('koa(feathers())'), 'Koa bootstrap missing')
assert.ok(koaFull.includes('app.use(cors())'), 'Koa middleware missing')
assert.ok(koaFull.includes('app.configure(rest())'), 'REST configure missing')
assert.ok(koaFull.includes('app.configure(socketio('), 'Socket.io configure missing')
assert.ok(koaFull.includes('app.configure(channels)'), 'Channels configure missing')
assert.ok(!koaFull.includes('notFound()'), 'Koa should NOT have notFound')
assert.ok(koaFull.includes('configurationValidator'), 'Schema validator missing')
console.log('✅ Koa + REST + WS + typebox')

// 2. Express + REST + WebSockets + typebox
const expressFull = generateAppOutput({ framework: 'express', transports: ['rest', 'websockets'], schema: 'typebox' })
assert.ok(expressFull.includes("import express, {"), 'Express import missing')
assert.ok(expressFull.includes("from '@feathersjs/express'"), 'Express import source wrong')
assert.ok(expressFull.includes("import socketio from '@feathersjs/socketio'"), 'Socket.io import missing for Express')
assert.ok(expressFull.includes('express(feathers())'), 'Express bootstrap missing')
assert.ok(expressFull.includes('app.use(json())'), 'Express json middleware missing')
assert.ok(expressFull.includes('app.use(urlencoded('), 'Express urlencoded middleware missing')
assert.ok(expressFull.includes('app.configure(rest())'), 'REST configure missing')
assert.ok(expressFull.includes('app.configure(socketio('), 'Socket.io configure missing')
assert.ok(expressFull.includes('app.use(notFound())'), 'Express notFound missing')
assert.ok(expressFull.includes('app.use(errorHandler({ logger }))'), 'Express error handler missing')
assert.ok(expressFull.includes("import { logger } from './logger'"), 'Logger import missing for Express')
console.log('✅ Express + REST + WS + typebox')

// 3. Koa + REST only (no websockets) + no schema
const koaRestOnly = generateAppOutput({ framework: 'koa', transports: ['rest'], schema: false })
assert.ok(!koaRestOnly.includes('socketio'), 'Should NOT have socketio when no websockets')
assert.ok(!koaRestOnly.includes('channels'), 'Should NOT have channels when no websockets')
assert.ok(!koaRestOnly.includes('configurationValidator'), 'Should NOT have validator when schema=false')
assert.ok(koaRestOnly.includes('koa(feathers())'), 'Koa bootstrap missing')
console.log('✅ Koa + REST only + no schema')

// 4. Express + REST only + json schema
const expressRestOnly = generateAppOutput({ framework: 'express', transports: ['rest'], schema: 'json' })
assert.ok(!expressRestOnly.includes('socketio'), 'Should NOT have socketio when no websockets')
assert.ok(!expressRestOnly.includes('channels'), 'Should NOT have channels when no websockets')
assert.ok(expressRestOnly.includes('express(feathers())'), 'Express bootstrap missing')
assert.ok(expressRestOnly.includes('app.use(notFound())'), 'Express notFound missing')
console.log('✅ Express + REST only + json schema')

// 5. Dependency helpers
const koaDeps = frameworkDependencies('koa')
assert.deepStrictEqual(koaDeps, ['@feathersjs/koa'], 'Koa deps wrong')

const expressDeps = frameworkDependencies('express')
assert.deepStrictEqual(expressDeps, ['@feathersjs/express', 'compression'], 'Express deps wrong')

const wsTransportDeps = transportDependencies(['rest', 'websockets'])
assert.deepStrictEqual(wsTransportDeps, ['@feathersjs/socketio'], 'WS transport deps wrong')

const restTransportDeps = transportDependencies(['rest'])
assert.deepStrictEqual(restTransportDeps, [], 'REST-only transport deps should be empty')
console.log('✅ frameworkDependencies / transportDependencies')

// 6. resolveTransportConfig
const cfg = resolveTransportConfig({ framework: 'koa', transports: ['rest', 'websockets'] })
assert.strictEqual(cfg.hasSocketio, true)
assert.strictEqual(cfg.hasRest, true)
assert.strictEqual(cfg.framework, 'koa')

const cfg2 = resolveTransportConfig({ framework: 'express', transports: ['rest'] })
assert.strictEqual(cfg2.hasSocketio, false)
assert.strictEqual(cfg2.hasRest, true)
assert.strictEqual(cfg2.framework, 'express')
console.log('✅ resolveTransportConfig')

console.log('\n🎉 All transport layer verification tests passed!')
