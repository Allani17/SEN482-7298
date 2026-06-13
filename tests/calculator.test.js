const { evaluateExpression, myFeature } = require('../src/calculator');

describe('arithmetic', () => {
  it('adds', () => expect(evaluateExpression('2+3')).toBe(5));
  it('precedence', () => expect(evaluateExpression('2+3*4')).toBe(14));
  it('power', () => expect(evaluateExpression('2^3')).toBe(8));
  it('parentheses', () => expect(evaluateExpression('(2+3)*4')).toBe(20));
  it('rejects nonsense', () => expect(() => evaluateExpression('2&3')).toThrow());
});

describe('my feature', () => {
  it('cube root', () => expect(myFeature(27)).toBe(3));
  it('cbrt negative', () => expect(myFeature(-8)).toBe(-2));
});
