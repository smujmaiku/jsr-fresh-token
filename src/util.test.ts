import { describe, it } from 'node:test';
import { expect } from '@std/expect';
import { fromHex, joinTime, splitTime } from './util.ts';

describe('hex', () => {
	it('should create UInt8', () => {
		expect(fromHex('12fF')).toEqual(new Uint8Array([18, 255]));
	});
});

describe('time', () => {
	it('should be accurate', () => {
		expect(splitTime('asdf000123z')[0]).toEqual('asdf');
		expect(splitTime('asdf000123z')[1].getTime() / 1000).toEqual(49391);
		expect(joinTime(...splitTime('asdf000123z'))).toEqual('asdf000123z');
	});
});
