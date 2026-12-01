import { CompactSign } from '@panva/jose';
import { fromTTL, joinTime, splitTime } from './util.ts';

const te = new TextEncoder();

async function sign(payload: string, secret: Uint8Array): Promise<string> {
	const jwt = await new CompactSign(te.encode(payload))
		.setProtectedHeader({ alg: 'HS256' })
		.sign(secret);
	return jwt.slice(jwt.indexOf('.') + 1);
}

export async function encodeJWS(
	value: string,
	secret: Uint8Array,
	ttl = 600 as number | Date,
): Promise<string> {
	const expires = ttl instanceof Date ? ttl : fromTTL(ttl);
	const payload = joinTime(value, expires);
	return await sign(payload, secret);
}

export async function decodeJWSWithMeta(
	jws: string,
	secret: Uint8Array,
): Promise<[string, Date]> {
	const payload = atob(jws.split('.')[0]);

	if (jws !== await sign(payload, secret)) {
		throw new Error('Mismatch signature');
	}

	const [data, expires] = splitTime(payload);
	if (expires.getTime() < Date.now()) throw new Error('Expired data');

	return [data, expires];
}

export async function decodeJWS(
	jws: string,
	secret: Uint8Array,
): Promise<string> {
	return (await decodeJWSWithMeta(jws, secret))[0];
}
