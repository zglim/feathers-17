import { toFile } from '@featherscloud/pinion'
import { renderSource } from '../../commons.js'
import { AppGeneratorContext } from '../index.js'

const template = ({
  lib
}: AppGeneratorContext) => /* ts */ `// For more information about this file see https://dove.feathersjs.com/guides/cli/health.html
import assert from 'assert'
import axios from 'axios'
import type { Server } from 'http'
import { app } from '../${lib}/app'

const port = app.get('port')
const appUrl = \`http://\${app.get('host')}:\${port}\`

describe('health service', () => {
  let server: Server

  before(async () => {
    server = await app.listen(port)
  })

  after(async () => {
    await app.teardown()
  })

  it('registered the service', () => {
    const service = app.service('health')

    assert.ok(service, 'Registered the service')
  })

  it('returns health status via REST', async () => {
    const { data } = await axios.get(\`\${appUrl}/health\`, {
      responseType: 'json'
    })

    assert.strictEqual(data.status, 'ok')
    assert.strictEqual(typeof data.uptime, 'number')
  })
})
`

export const generate = (ctx: AppGeneratorContext) =>
  Promise.resolve(ctx).then(
    renderSource(
      template,
      toFile('test', 'health.test')
    )
  )
