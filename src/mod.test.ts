import { describe, it } from 'node:test';
import { expect, fn } from '@std/expect';
import { FakeTime } from '@std/testing/time';
import tokenMiddleware, { Context } from './mod.ts';

const secret = new Uint8Array([1, 2, 3, 4]);

async function fromResponse(
	res: Response,
): Promise<{ text: string | null; status: number; headers: {} }> {
	const { text, status, headers } = res;
	return {
		text: await text().catch(() => null),
		status,
		headers: Object.fromEntries(headers.entries()),
	};
}

describe('tokenMiddleware', () => {
	it('should set state', async () => {
		using _time = new FakeTime(1000);
		const url = new URL(
			'https://mock.smuj.dev/path?id=1&_t=bW9jazAwMDAwMGE.Fk7F_stz-UkB2LT9LlW2ZwuBJD5iMdDTOXR3e52ML90',
		);
		const ctx: Context<{ uid?: string }> = {
			url,
			req: new Request(url),
			state: {},
			next: () => new Response(null),
		};

		expect(
			await fromResponse(
				await tokenMiddleware<{ uid?: string }, 'uid'>({
					secret,
					cookie: 'monster',
					param: '_t',
					state: 'uid',
				})(ctx),
			),
		).toEqual(
			{
				text: null,
				status: 303,
				headers: {
					'set-cookie':
						'monster=bW9jazAwMDAwMGE.Fk7F_stz-UkB2LT9LlW2ZwuBJD5iMdDTOXR3e52ML90; Secure; HttpOnly; Max-Age=9; SameSite=Lax; Path=/',
					location: '/path?id=1',
				},
			},
		);
		expect(ctx.state).toEqual({});
	});

	it('should read wsProtocol', async () => {
		using _time = new FakeTime(1000);
		const url = new URL(
			'https://mock.smuj.dev/ws',
		);
		const ctx: Context<{ uid?: string }> = {
			url,
			req: new Request(url, {
				headers: {
					'Upgrade': 'websocket',
					'Sec-WebSocket-Protocol':
						'_t-bW9jazAwMDAwMGE.Fk7F_stz-UkB2LT9LlW2ZwuBJD5iMdDTOXR3e52ML90',
				},
			}),
			state: {},
			next: () => new Response(null),
		};

		expect(
			await fromResponse(
				await tokenMiddleware<{ uid?: string }, 'uid'>({
					secret,
					cookie: 'monster',
					param: '_t',
					state: 'uid',
					wsPrefix: '_t-',
				})(ctx),
			),
		).toEqual(
			{
				text: null,
				status: 200,
				headers: {},
			},
		);
		expect(ctx.state).toEqual({
			uid: 'mock',
		});
	});

	it('should read bearer', async () => {
		using _time = new FakeTime(1000);
		const url = new URL(
			'https://mock.smuj.dev/ws',
		);
		const ctx: Context<{ uid?: string }> = {
			url,
			req: new Request(url, {
				headers: {
					'Authorization':
						'Bearer bW9jazAwMDAwMGE.Fk7F_stz-UkB2LT9LlW2ZwuBJD5iMdDTOXR3e52ML90',
				},
			}),
			state: {},
			next: () => new Response(null),
		};

		expect(
			await fromResponse(
				await tokenMiddleware<{ uid?: string }, 'uid'>({
					secret,
					cookie: 'monster',
					param: '_t',
					state: 'uid',
				})(ctx),
			),
		).toEqual(
			{
				text: null,
				status: 200,
				headers: {},
			},
		);
		expect(ctx.state).toEqual({
			uid: 'mock',
		});
	});

	it('should remint', async () => {
		using _time = new FakeTime(1000);
		const url = new URL(
			'https://mock.smuj.dev/path?id=1&_t=bW9jazAwMDAwMGE.Fk7F_stz-UkB2LT9LlW2ZwuBJD5iMdDTOXR3e52ML90',
		);
		const ctx: Context<{ uid?: string }> = {
			url,
			req: new Request(url),
			state: {},
			next: () => new Response(null),
		};

		expect(
			await fromResponse(
				await tokenMiddleware<{ uid?: string }, 'uid'>({
					secret,
					cookie: 'monster',
					param: '_t',
					state: 'uid',
					remint: (p) => `${p}.more`,
				})(ctx),
			),
		).toEqual(
			{
				text: null,
				status: 303,
				headers: {
					'set-cookie':
						'monster=bW9jay5tb3JlMDAwMDAwYQ.LAoa5_QWfTNq1q7oF_seYGJ3CGPDE_v5Bf_bKJG28XE; Secure; HttpOnly; Max-Age=9; SameSite=Lax; Path=/',
					location: '/path?id=1',
				},
			},
		);
		expect(ctx.state).toEqual({});
	});
});
