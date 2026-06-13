---
outline: deep
---

### Health Test

The `test/health.test.ts` file tests the built-in [health check](./health.md) service. It verifies that the health service is registered and that the REST endpoint returns the expected response.

```ts
import assert from 'assert'
import axios from 'axios'
import type { Server } from 'http'
import { app } from '../src/app'

const port = app.get('port')
const appUrl = `http://${app.get('host')}:${port}`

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
    const { data } = await axios.get(`${appUrl}/health`, {
      responseType: 'json'
    })
    assert.strictEqual(data.status, 'ok')
    assert.strictEqual(typeof data.uptime, 'number')
  })
})
```

The test starts the application server, confirms the service is registered, then makes an HTTP request to the `/health` endpoint to verify the response. Run it with `npm test`.
