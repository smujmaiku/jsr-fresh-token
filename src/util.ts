export const TIME_PAD = 7;

/** Convert hex to Uint8Array */
export function fromHex(value: string): Uint8Array {
	return new Uint8Array(
		value.match(/.{1,2}/g)!.map((byte) => parseInt(byte, 16)),
	);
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
