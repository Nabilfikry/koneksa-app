import { describe, expect, it } from 'bun:test';
import { treaty } from '@elysiajs/eden';
import { app } from 'server';

describe('Eden Treaty End-to-End Type Safety and Integration', () => {
	const client = treaty(app);

	it('calls GET /api/v1/ping with full type safety', async () => {
		const { data, error, status } = await client.api.v1.ping.get();
		expect(status).toBe(200);
		expect(error).toBeNull();
		expect(data?.message).toBe('pong');
		expect(data?.timestamp).toBeDefined();
	});

	it('calls POST /api/v1/ping/echo with typed payload and response', async () => {
		const { data, error, status } = await client.api.v1.ping.echo.post({
			text: 'Eden Treaty Web to Server'
		});
		expect(status).toBe(200);
		expect(error).toBeNull();
		expect(data?.received).toBe('Eden Treaty Web to Server');
		expect(data?.length).toBe(25);
	});

	it('calls GET /api/health with typed response', async () => {
		const { data, status } = await client.api.health.get();
		expect(status).toBe(200);
		expect(data?.status).toBe('ok');
		expect(data?.version).toBe('1.0.0');
	});
});
