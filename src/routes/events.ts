import type { FastifyPluginAsync } from 'fastify';
import { CreateEventSchema, UuidParamsSchema, type CreateEventBody, type UuidParams } from '../lib/schemas.js';
import * as eventService from '../services/event.service.js';
import * as deliveryService from '../services/delivery.service.js';

export const eventRoutes: FastifyPluginAsync = async (app) => {
  // POST /events
  app.post<{ Body: CreateEventBody }>('/', {
    schema: { body: CreateEventSchema },
  }, async (request, reply) => {
    const { type, payload } = request.body;
    const event = await eventService.ingestEvent(type, payload);
    reply.code(202).send(event);
  });

  // GET /events/:id/deliveries
  app.get<{ Params: UuidParams }>('/:id/deliveries', {
    schema: { params: UuidParamsSchema },
  }, async (request) => {
    return deliveryService.getDeliveriesByEventId(request.params.id);
  });
};
