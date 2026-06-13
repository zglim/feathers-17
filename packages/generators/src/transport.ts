/**
 * Centralized transport / framework configuration.
 *
 * All framework-specific differences (Express vs Koa) and transport wiring
 * (REST, Socket.io, channels) are described here so that templates and
 * generator pipelines no longer need scattered if/else branches.
 */

import type { FeathersAppInfo, Framework, Transport } from './commons.js'

// Re-export for convenience — consumers can import directly from transport.ts
export type { Framework, Transport }

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Resolved transport configuration used by templates and dependency lists. */
export interface TransportConfig {
  framework: Framework
  transports: Transport[]
  hasSocketio: boolean
  hasRest: boolean
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Build a `TransportConfig` from the existing `FeathersAppInfo` shape. */
export function resolveTransportConfig(info: Pick<FeathersAppInfo, 'framework' | 'transports'>): TransportConfig {
  return {
    framework: info.framework,
    transports: info.transports,
    hasSocketio: info.transports.includes('websockets'),
    hasRest: info.transports.includes('rest')
  }
}

// ---------------------------------------------------------------------------
// npm dependencies
// ---------------------------------------------------------------------------

/**
 * Framework-specific runtime dependencies.
 * Always includes the core `@feathersjs/<framework>` package.
 */
export function frameworkDependencies(framework: Framework): string[] {
  if (framework === 'express') return ['@feathersjs/express', 'compression']
  return ['@feathersjs/koa']
}

/** Transport-specific runtime dependencies (Socket.io only, REST is built-in). */
export function transportDependencies(transports: Transport[]): string[] {
  return transports.includes('websockets') ? ['@feathersjs/socketio'] : []
}

// ---------------------------------------------------------------------------
// Import statements
// ---------------------------------------------------------------------------

/** The primary framework import line (the `import … from '@feathersjs/<framework>'` statement). */
export function frameworkImport(framework: Framework): string {
  if (framework === 'express') {
    return `import express, {
  rest, json, urlencoded, cors,
  serveStatic, notFound, errorHandler
} from '@feathersjs/express'`
  }
  return `import {
  koa, rest, bodyParser, errorHandler, parseAuthentication, cors, serveStatic
} from '@feathersjs/koa'`
}

/** Socket.io import — only emitted when websockets transport is selected. */
export function socketioImport(hasSocketio: boolean): string {
  return hasSocketio ? `import socketio from '@feathersjs/socketio'` : ''
}

/** Channels import — only emitted when websockets transport is selected. */
export function channelsImport(hasSocketio: boolean): string {
  return hasSocketio ? `import { channels } from './channels'` : ''
}

// ---------------------------------------------------------------------------
// App bootstrap expressions
// ---------------------------------------------------------------------------

/** The expression that wraps `feathers()` to create the app instance. */
export function appBootstrap(framework: Framework): string {
  return framework === 'express' ? 'express(feathers())' : 'koa(feathers())'
}

// ---------------------------------------------------------------------------
// Middleware blocks
// ---------------------------------------------------------------------------

/** Koa-specific middleware stack (cors → serveStatic → errorHandler → parseAuthentication → bodyParser). */
function koaMiddleware(): string {
  return `// Set up Koa middleware
app.use(cors())
app.use(serveStatic(app.get('public')))
app.use(errorHandler())
app.use(parseAuthentication())
app.use(bodyParser())`
}

/** Express-specific middleware stack (cors → json → urlencoded → serveStatic). */
function expressMiddleware(): string {
  return `app.use(cors())
app.use(json())
app.use(urlencoded({ extended: true }))
// Host the public folder
app.use('/', serveStatic(app.get('public')))`
}

export function middlewareBlock(framework: Framework): string {
  return framework === 'express' ? expressMiddleware() : koaMiddleware()
}

// ---------------------------------------------------------------------------
// Transport configure blocks
// ---------------------------------------------------------------------------

/** The `app.configure(rest())` line (always emitted — REST is always supported). */
export function restConfigureBlock(): string {
  return `app.configure(rest())`
}

/** Socket.io configure block — only when websockets are selected. */
export function socketioConfigureBlock(hasSocketio: boolean): string {
  if (!hasSocketio) return ''
  return `app.configure(socketio({
  cors: {
    origin: app.get('origins')
  }
}))`
}

/** Channels configure line — only when websockets are selected. */
export function channelsConfigureBlock(hasSocketio: boolean): string {
  return hasSocketio ? 'app.configure(channels)' : ''
}

// ---------------------------------------------------------------------------
// Error handler (Express only, Koa puts it in the middleware stack)
// ---------------------------------------------------------------------------

/** Express needs a trailing notFound + errorHandler after services. Koa does not. */
export function errorHandlerBlock(framework: Framework): string {
  if (framework === 'express') {
    return `// Configure a middleware for 404s and the error handler
app.use(notFound())
app.use(errorHandler({ logger }))`
  }
  return ''
}

// ---------------------------------------------------------------------------
// Hooks block (identical for both frameworks)
// ---------------------------------------------------------------------------

export function hooksBlock(): string {
  return `// Register hooks that run on all service methods
app.hooks({
  around: {
    all: [ logError ]
  },
  before: {},
  after: {},
  error: {}
})
// Register application setup and teardown hooks here
app.hooks({
  setup: [],
  teardown: []
})`
}
