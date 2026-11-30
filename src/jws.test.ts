import { describe, it } from 'node:test';
import { expect } from '@std/expect';
import { decodeJWS, encodeJWS } from '@smujdev/fresh-token/jws';
import { FakeTime } from 'jsr:@std/testing/time';

const secret = new Uint8Array([1, 2, 3, 4]);

describe('encodeJWS', () => {
	it('should sign and expire', async () => {
		using _time = new FakeTime(100);
		expect(await encodeJWS('mock', secret, 10)).toEqual(
			'bW9jazAwMDAwMGE.Fk7F_stz-UkB2LT9LlW2ZwuBJD5iMdDTOXR3e52ML90',
		);
	});
});

describe('decodeJWS', () => {
	it('should sign and expire', async () => {
		using _time = new FakeTime(100);
		expect(
			await decodeJWS(
				'bW9jazAwMDAwMGE.Fk7F_stz-UkB2LT9LlW2ZwuBJD5iMdDTOXR3e52ML90',
				secret,
			),
		).toEqual('mock');
		await expect(
			decodeJWS(
				'bW9jazAwMDAwMGE.Fk7F_stz-UkB2LT9LlW2ZwuBJD5iMdDTOXR3e52ML91',
				secret,
			),
		).rejects.toThrow();
	});
});
