import assert from 'assert'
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
  hooksBlock,
  frameworkDependencies,
  transportDependencies
} from '../lib/transport.js'

describe('transport layer', () => {
  describe('resolveTransportConfig', () => {
    it('detects socketio and rest for koa + websockets', () => {
      const cfg = resolveTransportConfig({ framework: 'koa', transports: ['rest', 'websockets'] })
      assert.strictEqual(cfg.hasSocketio, true)
      assert.strictEqual(cfg.hasRest, true)
      assert.strictEqual(cfg.framework, 'koa')
    })

    it('detects rest-only for express', () => {
      const cfg = resolveTransportConfig({ framework: 'express', transports: ['rest'] })
      assert.strictEqual(cfg.hasSocketio, false)
      assert.strictEqual(cfg.hasRest, true)
      assert.strictEqual(cfg.framework, 'express')
    })
  })

  describe('frameworkDependencies', () => {
    it('returns koa deps', () => {
      assert.deepStrictEqual(frameworkDependencies('koa'), ['@feathersjs/koa'])
    })

    it('returns express deps', () => {
      assert.deepStrictEqual(frameworkDependencies('express'), ['@feathersjs/express', 'compression'])
    })
  })

  describe('transportDependencies', () => {
    it('returns socketio for websockets', () => {
      assert.deepStrictEqual(transportDependencies(['rest', 'websockets']), ['@feathersjs/socketio'])
    })

    it('returns empty for rest-only', () => {
      assert.deepStrictEqual(transportDependencies(['rest']), [])
    })
  })

  describe('frameworkImport', () => {
    it('generates express import', () => {
      const imp = frameworkImport('express')
      assert.ok(imp.includes("from '@feathersjs/express'"))
      assert.ok(imp.includes('notFound'))
      assert.ok(imp.includes('errorHandler'))
    })

    it('generates koa import', () => {
      const imp = frameworkImport('koa')
      assert.ok(imp.includes("from '@feathersjs/koa'"))
      assert.ok(imp.includes('parseAuthentication'))
      assert.ok(imp.includes('bodyParser'))
    })
  })

  describe('socketioImport', () => {
    it('returns import when hasSocketio', () => {
      assert.ok(socketioImport(true).includes("import socketio from '@feathersjs/socketio'"))
    })

    it('returns empty when no socketio', () => {
      assert.strictEqual(socketioImport(false), '')
    })
  })

  describe('channelsImport', () => {
    it('returns import when hasSocketio', () => {
      assert.ok(channelsImport(true).includes("import { channels } from './channels'"))
    })

    it('returns empty when no socketio', () => {
      assert.strictEqual(channelsImport(false), '')
    })
  })

  describe('appBootstrap', () => {
    it('returns express bootstrap', () => {
      assert.strictEqual(appBootstrap('express'), 'express(feathers())')
    })

    it('returns koa bootstrap', () => {
      assert.strictEqual(appBootstrap('koa'), 'koa(feathers())')
    })
  })

  describe('middlewareBlock', () => {
    it('generates koa middleware', () => {
      const block = middlewareBlock('koa')
      assert.ok(block.includes('app.use(cors())'))
      assert.ok(block.includes('app.use(bodyParser())'))
      assert.ok(block.includes('app.use(parseAuthentication())'))
    })

    it('generates express middleware', () => {
      const block = middlewareBlock('express')
      assert.ok(block.includes('app.use(json())'))
      assert.ok(block.includes('app.use(urlencoded('))
    })
  })

  describe('socketioConfigureBlock', () => {
    it('generates block when hasSocketio', () => {
      const block = socketioConfigureBlock(true)
      assert.ok(block.includes('app.configure(socketio('))
    })

    it('returns empty when no socketio', () => {
      assert.strictEqual(socketioConfigureBlock(false), '')
    })
  })

  describe('channelsConfigureBlock', () => {
    it('generates block when hasSocketio', () => {
      assert.ok(channelsConfigureBlock(true).includes('app.configure(channels)'))
    })

    it('returns empty when no socketio', () => {
      assert.strictEqual(channelsConfigureBlock(false), '')
    })
  })

  describe('errorHandlerBlock', () => {
    it('generates block for express', () => {
      const block = errorHandlerBlock('express')
      assert.ok(block.includes('app.use(notFound())'))
      assert.ok(block.includes('app.use(errorHandler({ logger }))'))
    })

    it('returns empty for koa', () => {
      assert.strictEqual(errorHandlerBlock('koa'), '')
    })
  })

  describe('hooksBlock', () => {
    it('generates identical hooks for both frameworks', () => {
      const block = hooksBlock()
      assert.ok(block.includes('app.hooks('))
      assert.ok(block.includes('logError'))
      assert.ok(block.includes('setup: []'))
    })
  })
})
