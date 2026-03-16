import Fastify from 'fastify';
import { config } from './config.js';
import { endpointRoutes } from './routes/endpoints.js';
import { eventRoutes } from './routes/events.js';

export function buildApp() {
  const app = Fastify({
    logger: true,
    bodyLimit: 1_048_576, // 1 MB
  });

  // API key auth
  app.addHook('onRequest', async (request, reply) => {
    if (request.url === '/health') return;

    const apiKey = request.headers['x-api-key'];
    if (apiKey !== config.API_KEY) {
      reply.code(401).send({ error: 'Unauthorized' });
    }
  });

  // Health check
  app.get('/health', async () => ({ status: 'ok' }));

  // Routes
  app.register(endpointRoutes, { prefix: '/endpoints' });
  app.register(eventRoutes, { prefix: '/events' });

  return app;
}
