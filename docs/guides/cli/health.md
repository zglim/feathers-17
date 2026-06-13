---
outline: deep
---

# Health Check

A generated Feathers application includes a built-in health check service at `src/services/health/health.ts`. This service provides a lightweight endpoint for verifying that the application is running and responsive.

## Endpoint

The health check is available at `/health` via REST:

```
GET http://localhost:3030/health
```

It returns a JSON response:

```json
{
  "status": "ok",
  "uptime": 123.456
}
```

- `status`: Always `"ok"` when the application is running.
- `uptime`: The number of seconds the Node.js process has been running, as reported by `process.uptime()`.

## Use Cases

The health endpoint is designed for:

- **Load balancers** that need a simple HTTP check to route traffic.
- **Container orchestrators** (e.g. Kubernetes liveness/readiness probes) that periodically verify the application is alive.
- **Monitoring tools** that track application availability.

## How It Works

The health service is a standard Feathers custom service registered in `src/services/index.ts`:

```ts
import { health } from './health/health'

export const services = (app: Application) => {
  app.configure(health)
  // All services will be registered here
}
```

The service itself is a simple class that exposes a `find` method:

```ts
export class HealthService {
  async find() {
    return {
      status: 'ok',
      uptime: process.uptime()
    }
  }
}
```

Because it is a Feathers service, it is automatically available via any configured transport (REST, Socket.io, etc.).

## Testing

The generator creates a test file at `test/health.test.ts` that verifies:

1. The service is registered on the application.
2. The REST endpoint returns the expected health status.

Run the tests with:

```
npm test
```

## Extending the Health Check

You can modify `src/services/health/health.ts` to include additional checks, such as database connectivity or external service availability:

```ts
export class HealthService {
  app: Application

  constructor(app: Application) {
    this.app = app
  }

  async find() {
    let dbStatus = 'ok'

    try {
      // Example: check database connection
      await this.app.service('users').find({ paginate: false, query: { $limit: 0 } })
    } catch {
      dbStatus = 'error'
    }

    return {
      status: dbStatus === 'ok' ? 'ok' : 'degraded',
      uptime: process.uptime(),
      checks: {
        database: dbStatus
      }
    }
  }
}
```

<BlockQuote type="info">

The health endpoint does not require authentication by default. This is intentional so that infrastructure tools can access it without credentials. If you need to restrict access, add authentication hooks to the service in `src/services/health/health.ts`.

</BlockQuote>
