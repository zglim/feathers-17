import { toFile } from '@featherscloud/pinion'
import { renderSource } from '../../commons.js'
import { AppGeneratorContext } from '../index.js'

const template = ({
  lib,
  schema
}: AppGeneratorContext) => /* ts */ `// For more information about this file see https://dove.feathersjs.com/guides/cli/health.html
import type { Application } from '../../declarations'

export const healthPath = 'health'

export const healthMethods = ['find'] as const

export class HealthService {
  async find() {
    return {
      status: 'ok',
      uptime: process.uptime()
    }
  }
}

export const health = (app: Application) => {
  app.use(healthPath, new HealthService(), {
    methods: healthMethods,
    events: []
  })
}

// Add this service to the service type index
declare module '../../declarations' {
  interface ServiceTypes {
    [healthPath]: HealthService
  }
}
`

export const generate = (ctx: AppGeneratorContext) =>
  Promise.resolve(ctx).then(
    renderSource(
      template,
      toFile<AppGeneratorContext>(({ lib }) => lib, 'services', 'health', 'health')
    )
  )
