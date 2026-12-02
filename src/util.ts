export const TIME_PAD = 7;

/** Convert hex to Uint8Array */
export function fromHex(value: string): Uint8Array {
	return new Uint8Array(
		value.match(/.{1,2}/g)!.map((byte) => parseInt(byte, 16)),
	);
}

/** Convert ttl in seconds to Date */
export function fromTTL(ttl: number, now: Date = new Date()): Date {
	return new Date(ttl * 1000 + now.getTime());
}

/** Convert Date to ttl seconds */
export function toTTL(value: number | Date, now: Date = new Date()): number {
	if (typeof value === 'number') return toTTL(new Date(value * 1000), now);
	const expires = (value.getTime() - now.getTime()) / 1000;
	return expires > 0 ? Math.floor(expires) : 0;
}

/** Split off time from value */
export function splitTime(value: string): [string, Date] {
	const data = value.slice(0, -TIME_PAD);
	const time = parseInt(value.slice(-TIME_PAD), 36);
	return [data, new Date(time * 1000)];
}

/** Append time in seconds to data */
export function joinTime(
	data: string,
	date = Date.now() as Date | number,
): string {
	const time = Math.floor(new Date(date).getTime() / 1000);
	return `${data}${time.toString(36).padStart(TIME_PAD, '0')}`;
}
