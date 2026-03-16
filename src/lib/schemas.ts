import { Type, type Static } from '@sinclair/typebox';

export const CreateEndpointSchema = Type.Object({
  url: Type.String({ format: 'uri' }),
  secret: Type.String({ minLength: 1 }),
  event_types: Type.Array(Type.String({ minLength: 1 }), { minItems: 1 }),
});
export type CreateEndpointBody = Static<typeof CreateEndpointSchema>;

export const CreateEventSchema = Type.Object({
  type: Type.String({ minLength: 1 }),
  payload: Type.Record(Type.String(), Type.Unknown()),
});
export type CreateEventBody = Static<typeof CreateEventSchema>;

export const UuidParamsSchema = Type.Object({
  id: Type.String({ format: 'uuid' }),
});
export type UuidParams = Static<typeof UuidParamsSchema>;
