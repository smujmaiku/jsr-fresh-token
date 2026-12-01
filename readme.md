# Fresh Token

Magic link your whole app.

## Install

```sh
deno add jsr:@smujdev/fresh-token
```

Or just import it:

```ts
import freshReroute from 'jsr:@smujdev/fresh-token';
```

## Usage

Add the middleware to your app calls:

```ts
app.use(freshTokenMiddleware({
	secret: fromHex(env.SECRET),
	state: 'uid',
	param: 'token',
	cookie: 'authToken',
}));
```

Context recieves the jws value in the state:

```tsx
export default function HomePage((ctx) => {
	return (
		<main>
			{`Logged in as ${ctx.state.uid}`}
		</main>
	);
});
```

Send your user's to your app like:

```ts
const token = await await encodeJWS(
	'mockuserid',
	fromHex(env.SECRET),
	60, // 60 second token
);
console.log(`https://app.smuj.dev?token=${token}`);
```

## License

[Marcline Szmadzinski](https://smuj.dev) - MIT
