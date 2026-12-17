import { describe, expect, it } from 'vitest';
import { adjustSchema, emptyQuantities, receiveSchema } from '../stock';

const delivery = (quantities: Partial<ReturnType<typeof emptyQuantities>>, extra = {}) =>
  receiveSchema.safeParse({ productId: 'p-1', colour: ' Navy blue ', quantities: { ...emptyQuantities(), ...quantities }, note: '', ...extra });

describe('receiveSchema', () => {
  it('sends only the sizes that arrived, smallest first, and no empty note', () => {
    expect(delivery({ XL: '5', M: '20', L: '0' }).data).toEqual({
      productId: 'p-1',
      colour: 'Navy blue',
      quantities: [
        { size: 'M', quantity: 20 },
        { size: 'XL', quantity: 5 },
      ],
      note: null,
    });
  });

  it('asks for at least one size, a colour, and at most 10,000 per size', () => {
    expect(delivery({}).error?.issues[0]?.message).toBe('Enter how many arrived for at least one size');
    expect(delivery({ M: '1' }, { colour: '  ' }).error?.issues[0]?.message).toBe('Enter the colour');
    expect(delivery({ M: '10001' }).error?.issues[0]?.message).toBe('At most 10,000 at a time');
  });
});

describe('adjustSchema', () => {
  const adjust = (values: { reason: 'ADJUST' | 'SPOILAGE'; count: string; note?: string }) =>
    adjustSchema(10).safeParse({ note: 'Counted after closing', ...values });

  it('turns a count into the change from what the shop has', () => {
    expect(adjust({ reason: 'ADJUST', count: '7' }).data).toEqual({ reason: 'ADJUST', quantity: -3, note: 'Counted after closing' });
    expect(adjust({ reason: 'ADJUST', count: '12' }).data?.quantity).toBe(2);
  });

  it('takes spoiled shirts as a positive number', () => {
    expect(adjust({ reason: 'SPOILAGE', count: '2' }).data?.quantity).toBe(2);
  });

  it('refuses no change, a blank count and a missing reason note', () => {
    expect(adjust({ reason: 'ADJUST', count: '10' }).error?.issues[0]?.message).toBe('That is already the count (10)');
    expect(adjust({ reason: 'SPOILAGE', count: '0' }).error?.issues[0]?.message).toBe('Enter how many were spoiled');
    expect(adjust({ reason: 'ADJUST', count: '' }).error?.issues[0]?.message).toBe('Enter a number');
    expect(adjust({ reason: 'ADJUST', count: '7', note: 'x' }).error?.issues[0]?.message).toBe('Say why, in at least 3 characters');
  });
});
