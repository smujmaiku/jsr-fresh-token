import { CompactSign } from '@panva/jose';
import { joinTime, splitTime } from '@smujdev/fresh-token/util';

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
	ttl = 600,
): Promise<string> {
	const payload = joinTime(value, Date.now() + ttl * 1000);
	return await sign(payload, secret);
}

export async function decodeJWS(
	jws: string,
	secret: Uint8Array,
): Promise<string> {
	const payload = atob(jws.split('.')[0]);

	if (jws !== await sign(payload, secret)) {
		throw new Error('Mismatch signature');
	}

	const [data, expires] = splitTime(payload);
	if (expires.getTime() < Date.now()) throw new Error('Expired data');

	return data;
}
