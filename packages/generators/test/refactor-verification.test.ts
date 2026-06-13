import { strictEqual, ok } from 'assert'
import {
  resolveTransportConfig,
  frameworkDependencies,
  transportDependencies,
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
} from '../lib/transport.js'
import { localTemplate, oauthTemplate } from '../lib/auth-strategies.js'
import { schemaTypesBlock, schemaReExport, applicationImport } from '../lib/service/templates/base.js'

describe('transport helpers', () => {
  describe('resolveTransportConfig', () => {
    it('computes hasSocketio and hasRest correctly', () => {
      const cfg = resolveTransportConfig({ framework: 'koa', transports: ['rest', 'websockets'] })
      strictEqual(cfg.hasSocketio, true)
      strictEqual(cfg.hasRest, true)
      strictEqual(cfg.framework, 'koa')
    })

    it('handles rest-only config', () => {
      const cfg = resolveTransportConfig({ framework: 'express', transports: ['rest'] })
      strictEqual(cfg.hasSocketio, false)
      strictEqual(cfg.hasRest, true)
    })
  })

  describe('frameworkDependencies', () => {
    it('returns koa deps', () => {
      const deps = frameworkDependencies('koa')
      ok(deps.includes('@feathersjs/koa'))
      ok(!deps.includes('compression'))
    })

    it('returns express deps', () => {
      const deps = frameworkDependencies('express')
      ok(deps.includes('@feathersjs/express'))
      ok(deps.includes('compression'))
    })
  })

  describe('transportDependencies', () => {
    it('includes socketio when websockets present', () => {
      ok(transportDependencies(['rest', 'websockets']).includes('@feathersjs/socketio'))
    })

    it('empty when rest only', () => {
      strictEqual(transportDependencies(['rest']).length, 0)
    })
  })

  describe('frameworkImport', () => {
    it('koa import includes bodyParser', () => {
      ok(frameworkImport('koa').includes('bodyParser'))
      ok(frameworkImport('koa').includes("@feathersjs/koa"))
    })

    it('express import includes json/urlencoded/notFound', () => {
      const imp = frameworkImport('express')
      ok(imp.includes('json'))
      ok(imp.includes('urlencoded'))
      ok(imp.includes('notFound'))
      ok(imp.includes("@feathersjs/express"))
    })
  })

  describe('socketioImport / channelsImport', () => {
    it('returns empty when no websockets', () => {
      strictEqual(socketioImport(false), '')
      strictEqual(channelsImport(false), '')
    })

    it('returns import line when websockets', () => {
      ok(socketioImport(true).includes('socketio'))
      ok(channelsImport(true).includes('channels'))
    })
  })

  describe('appBootstrap', () => {
    it('koa bootstrap', () => {
      strictEqual(appBootstrap('koa'), 'koa(feathers())')
    })

    it('express bootstrap', () => {
      strictEqual(appBootstrap('express'), 'express(feathers())')
    })
  })

  describe('middlewareBlock', () => {
    it('koa includes parseAuthentication', () => {
      ok(middlewareBlock('koa').includes('parseAuthentication'))
      ok(!middlewareBlock('koa').includes('json()'))
    })

    it('express includes json and urlencoded', () => {
      ok(middlewareBlock('express').includes('json()'))
      ok(middlewareBlock('express').includes('urlencoded'))
      ok(!middlewareBlock('express').includes('parseAuthentication'))
    })
  })

  describe('socketioConfigureBlock', () => {
    it('empty when no socketio', () => {
      strictEqual(socketioConfigureBlock(false), '')
    })

    it('emits configure when socketio', () => {
      ok(socketioConfigureBlock(true).includes('app.configure(socketio'))
    })
  })

  describe('errorHandlerBlock', () => {
    it('koa returns empty string', () => {
      strictEqual(errorHandlerBlock('koa'), '')
    })

    it('express returns notFound + errorHandler', () => {
      const block = errorHandlerBlock('express')
      ok(block.includes('notFound'))
      ok(block.includes('errorHandler'))
    })
  })

  describe('hooksBlock', () => {
    it('emits around/before/after/error structure', () => {
      const block = hooksBlock()
      ok(block.includes('around'))
      ok(block.includes('before'))
      ok(block.includes('after'))
      ok(block.includes('error'))
      ok(block.includes('logError'))
    })
  })

  describe('restConfigureBlock', () => {
    it('always returns rest configure', () => {
      ok(restConfigureBlock().includes('app.configure(rest())'))
    })
  })

  describe('channelsConfigureBlock', () => {
    it('empty without websockets', () => {
      strictEqual(channelsConfigureBlock(false), '')
    })

    it('emits channels configure with websockets', () => {
      ok(channelsConfigureBlock(true).includes('app.configure(channels)'))
    })
  })
})

describe('auth-strategies helpers', () => {
  describe('localTemplate', () => {
    it('renders content when local is present', () => {
      strictEqual(localTemplate(['local', 'google'], 'HAS_LOCAL'), 'HAS_LOCAL')
    })

    it('renders alt when local is absent', () => {
      strictEqual(localTemplate(['google'], 'NOPE', 'FALLBACK'), 'FALLBACK')
    })

    it('renders empty string by default when absent', () => {
      strictEqual(localTemplate(['google'], 'NOPE'), '')
    })
  })

  describe('oauthTemplate', () => {
    it('renders content when oauth strategy present', () => {
      strictEqual(oauthTemplate(['local', 'google'], 'HAS_OAUTH'), 'HAS_OAUTH')
    })

    it('renders empty when only local', () => {
      strictEqual(oauthTemplate(['local'], 'NOPE'), '')
    })

    it('renders empty when no strategies', () => {
      strictEqual(oauthTemplate([], 'NOPE'), '')
    })
  })
})

describe('service base template helpers', () => {
  describe('schemaTypesBlock', () => {
    it('emits import when schema is set', () => {
      const result = schemaTypesBlock({ upperName: 'Message', schema: 'typebox', fileName: 'message' })
      ok(result.includes("import type {"))
      ok(result.includes("Message,"))
      ok(result.includes("MessageData"))
      ok(result.includes("./message.schema"))
    })

    it('emits type = any fallback when no schema', () => {
      const result = schemaTypesBlock({ upperName: 'Message', schema: false, fileName: 'message' })
      ok(result.includes('type Message = any'))
      ok(result.includes('type MessageData = any'))
      ok(result.includes('type MessagePatch = any'))
      ok(result.includes('type MessageQuery = any'))
    })
  })

  describe('schemaReExport', () => {
    it('emits re-export line', () => {
      const result = schemaReExport({ upperName: 'Message' })
      strictEqual(result, 'export type { Message, MessageData, MessagePatch, MessageQuery }')
    })
  })

  describe('applicationImport', () => {
    it('emits application import with relative path', () => {
      strictEqual(applicationImport({ relative: '../..' }), "import type { Application } from '../../declarations'")
    })
  })
})
