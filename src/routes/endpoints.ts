import type { FastifyPluginAsync } from 'fastify';
import { CreateEndpointSchema, UuidParamsSchema, type CreateEndpointBody, type UuidParams } from '../lib/schemas.js';
import * as endpointService from '../services/endpoint.service.js';
import * as deliveryService from '../services/delivery.service.js';

export const endpointRoutes: FastifyPluginAsync = async (app) => {
  // POST /endpoints
  app.post<{ Body: CreateEndpointBody }>('/', {
    schema: { body: CreateEndpointSchema },
  }, async (request, reply) => {
    const { url, secret, event_types } = request.body;
    const endpoint = await endpointService.createEndpoint(url, secret, event_types);
    reply.code(201).send(endpoint);
  });

  // GET /endpoints
  app.get('/', async () => {
    return endpointService.listEndpoints();
  });

  // DELETE /endpoints/:id
  app.delete<{ Params: UuidParams }>('/:id', {
    schema: { params: UuidParamsSchema },
  }, async (request, reply) => {
    const deleted = await endpointService.deleteEndpoint(request.params.id);
    if (!deleted) {
      reply.code(404).send({ error: 'Endpoint not found' });
      return;
    }
    reply.code(204).send();
  });

  // GET /endpoints/:id/deliveries
  app.get<{ Params: UuidParams }>('/:id/deliveries', {
    schema: { params: UuidParamsSchema },
  }, async (request) => {
    return deliveryService.getDeliveriesByEndpointId(request.params.id);
  });
};
