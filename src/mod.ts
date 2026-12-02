import { Cookie, deleteCookie, getCookies, setCookie } from '@std/http/cookie';
import { decodeJWSWithMeta, encodeJWS } from './jws.ts';
import { toTTL } from '@smujdev/fresh-token/util';

/** Fresh-ish Context */
export interface Context<S> {
	url: URL;
	req: Request;
	state: S;
	next: () => Promise<Response> | Response;
}

export type Middleware<S> = (ctx: Context<S>) => Promise<Response>;

export type TokenType = 'jws';

/** Read header token */
export function readHeaderToken(
	ctx: Context<unknown>,
	name: false | string,
	prefix: string,
): string | undefined {
	if (!name) return undefined;
	const header = ctx.req.headers.get(name);
	if (!header?.startsWith(`${prefix} `)) return undefined;
	return header.slice(prefix.length + 1).trim();
}

/** Decode cookie from type */
async function decodeToken(
	value: string,
	secret: Uint8Array,
	type: 'jws',
): Promise<[string, Date] | undefined> {
	switch (type) {
		case 'jws':
			return await decodeJWSWithMeta(value, secret).catch(() => undefined);
	}
}

async function encodeToken(
	payload: string,
	secret: Uint8Array,
	expires: Date,
	type: 'jws',
): Promise<string | undefined> {
	switch (type) {
		case 'jws':
			return await encodeJWS(payload, secret, expires).catch(() => undefined);
	}
}

export interface TokenOptions<K extends string> {
	/** Jose Secret */
	secret: Uint8Array;
	/** State key */
	state: K;
	/** Param key */
	param: string;
	/** Cookie name */
	cookie: string;
	/**
	 * Optional cookie options
	 * @default 10m httpOnly secure Lax /
	 */
	cookieOptions?: Omit<Cookie, 'name' | 'value'>;
	/**
	 * Token type
	 * @default "jws"
	 */
	type?: TokenType;
	/**
	 * Header name
	 * @default "Authorization"
	 */
	header?: false | string;
	/**
	 * Header prefix
	 * @default "Bearer"
	 */
	headerPrefix?: string;
	/** Remint incoming tokens before they are used and saved */
	remint?: (payload: string) => string | Promise<string>;
}

/** Token middleware */
export function tokenMiddleware<
	S extends object,
	const K extends Extract<keyof S, string>,
>(
	opts: TokenOptions<K>,
): Middleware<S> {
	const {
		secret,
		state: stateName,
		param: paramName,
		cookie: cookieName,
		cookieOptions = {},
		type: tokenType = 'jws',
		header: headerName = 'Authorization',
		headerPrefix = 'Bearer',
		remint: remintCallback,
	} = opts;

	return (async (ctx: Context<S>) => {
		// Read header
		const header = readHeaderToken(ctx, headerName, headerPrefix);
		if (header) {
			let [payload] = await decodeToken(
				header,
				secret,
				tokenType,
			) || [];
			if (payload && remintCallback) {
				payload = await remintCallback(payload);
			}
			Reflect.set(ctx.state, stateName, payload);
			return ctx.next();
		}

		// Set and redirect
		let token = ctx.url.searchParams.get(paramName);
		if (token) {
			const url = new URL(ctx.url.toString());
			url.searchParams.delete(paramName);
			const res = new Response(null, {
				status: 303,
				headers: { location: url.pathname + url.search + url.hash },
			});

			let [payload, expires] = await decodeToken(
				token,
				secret,
				tokenType,
			) || [];
			if (payload && expires && remintCallback) {
				payload = await remintCallback(payload);
				token = await encodeToken(payload, secret, expires, tokenType) || '';
			}

			setCookie(res.headers, {
				maxAge: toTTL(expires || 0),
				httpOnly: true,
				secure: true,
				sameSite: 'Lax',
				path: '/',
				...cookieOptions,
				name: cookieName,
				value: token,
			});
			return res;
		}

		const cookies = getCookies(ctx.req.headers);
		const payload = await decodeToken(
			`${cookies[cookieName]}`,
			secret,
			tokenType,
		);
		Reflect.set(ctx.state, stateName, payload);

		// Render page
		const res = await ctx.next();

		if (!Reflect.get(ctx.state, stateName)) {
			deleteCookie(res.headers, cookieName);
		}
		return res;
	});
}

export default tokenMiddleware;
