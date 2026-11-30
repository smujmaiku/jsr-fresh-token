export const TIME_PAD = 7;

export function fromHex(value: string): Uint8Array {
	return new Uint8Array(
		value.match(/.{1,2}/g)!.map((byte) => parseInt(byte, 16)),
	);
}

export function splitTime(value: string): [string, Date] {
	const data = value.slice(0, -TIME_PAD);
	const time = parseInt(value.slice(-TIME_PAD), 36);
	return [data, new Date(time * 1000)];
}

export function joinTime(data: string, date: Date): string {
	const time = Math.floor(date.getTime() / 1000);
	return `${data}${time.toString(36).padStart(TIME_PAD, '0')}`;
}
