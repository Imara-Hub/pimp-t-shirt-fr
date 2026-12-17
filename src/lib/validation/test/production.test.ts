import { describe, expect, it } from 'vitest';
import { misprintSchema } from '../production';

const schema = misprintSchema([
  { size: 'M', quantity: 2 },
  { size: 'L', quantity: 1 },
]);
const issues = (values: Record<string, string>) =>
  schema.safeParse(values).error?.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);

describe('misprintSchema', () => {
  it('sends the size, how many and why', () => {
    expect(schema.parse({ size: 'L', quantity: '1', reason: ' Ink smudged ' })).toEqual({
      size: 'L',
      quantity: 1,
      reason: 'Ink smudged',
    });
  });

  it('needs at least one and at most the shirts of that size on the order, and a reason', () => {
    expect(issues({ size: 'M', quantity: '0', reason: 'Ink smudged' })).toEqual(['quantity: Enter at least 1']);
    expect(issues({ size: 'M', quantity: '3', reason: 'Ink smudged' })).toEqual(['quantity: The order has only 2 M']);
    expect(issues({ size: 'XL', quantity: '1', reason: 'Ink smudged' })).toEqual(['size: Pick the size']);
    expect(issues({ size: 'M', quantity: '1', reason: 'x' })).toEqual(['reason: Say why, in at least 3 characters']);
  });
});
