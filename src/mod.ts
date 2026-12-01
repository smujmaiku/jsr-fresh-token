import { Cookie, deleteCookie, getCookies, setCookie } from '@std/http/cookie';
import { decodeJWS } from './jws.ts';

/** Fresh-ish Context */
export interface Context<S> {
	url: URL;
	req: Request;
	state: S;
	next: () => Promise<Response> | Response;
}

export type Middleware<S> = (ctx: Context<S>) => Promise<Response>;

export type TokenType = 'jws';

/** Decode cookie from type */
async function decodeCookie(
	value: string,
	secret: Uint8Array,
	type: 'jws',
): Promise<string | undefined> {
	switch (type) {
		case 'jws':
			return await decodeJWS(value, secret).catch(() => undefined);
	}
}

export interface TokenOptions {
	/** Jose Secret */
	secret: Uint8Array;
	/** State key */
	state: string;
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
}

/** Token middleware */
export function tokenMiddleware<
	K extends PropertyKey,
	S extends Partial<Record<K, string>> & Record<PropertyKey, never>,
>(
	opts: TokenOptions,
): Middleware<S> {
	const {
		secret,
		state: stateName,
		param: paramName,
		cookie: cookieName,
		cookieOptions = {},
		type: tokenType = 'jws',
	} = opts;

	return (async (ctx: Context<S>) => {
		const token = ctx.url.searchParams.get(paramName);

		// Set and redirect
		if (token) {
			const url = new URL(ctx.url.toString());
			url.searchParams.delete(paramName);
			const res = new Response(null, {
				status: 303,
				headers: { location: url.pathname + url.search + url.hash },
			});
			setCookie(res.headers, {
				maxAge: 600, // Ten minutes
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
		const payload = await decodeCookie(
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
