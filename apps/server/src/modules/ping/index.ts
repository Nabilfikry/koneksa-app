import { Elysia, t } from "elysia";

export const pingModule = new Elysia({ prefix: "/ping" })
  .get(
    "/",
    () => ({
      message: "pong",
      timestamp: new Date().toISOString(),
    }),
    {
      response: t.Object({
        message: t.String(),
        timestamp: t.String(),
      }),
    }
  )
  .post(
    "/echo",
    ({ body }) => ({
      received: body.text,
      length: body.text.length,
      timestamp: new Date().toISOString(),
    }),
    {
      body: t.Object({
        text: t.String({ minLength: 1 }),
      }),
      response: t.Object({
        received: t.String(),
        length: t.Number(),
        timestamp: t.String(),
      }),
    }
  );
