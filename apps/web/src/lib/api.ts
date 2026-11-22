import { treaty } from '@elysiajs/eden';
import type { App } from 'server';

const API_BASE_URL =
	(typeof process !== 'undefined' && process.env?.PUBLIC_API_URL) || 'http://localhost:3000';

/**
 * Eden Treaty typed client for KONEKSA Backend (Elysia).
 * End-to-end type safety between apps/server and apps/web.
 */
export const api = treaty<App>(API_BASE_URL);

export type ApiClient = typeof api;
