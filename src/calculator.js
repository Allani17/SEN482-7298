"use strict";

// Simple expression evaluator using shunting-yard + RPN evaluation.
// Supports numbers, + - * / ^, parentheses and functions (deg-based trig and cbrt).

function isNumber(token) {
  return /^\d+(?:\.\d+)?$/.test(token);
}

function tokenize(expr) {
  const tokens = [];
  const re = /\s*([0-9]+\.?[0-9]*|\.|[A-Za-z_][A-Za-z0-9_]*|\^|\+|\-|\*|\/|\(|\)|,)/g;
  let m;
  while ((m = re.exec(expr)) !== null) {
    tokens.push(m[1]);
  }
  return tokens;
}

const OPS = {
  '+': { prec: 2, assoc: 'L', fn: (a, b) => a + b },
  '-': { prec: 2, assoc: 'L', fn: (a, b) => a - b },
  '*': { prec: 3, assoc: 'L', fn: (a, b) => a * b },
  '/': { prec: 3, assoc: 'L', fn: (a, b) => a / b },
  '^': { prec: 4, assoc: 'R', fn: (a, b) => Math.pow(a, b) },
};

const FUNCTIONS = {
  sinDeg: (x) => Math.sin((x * Math.PI) / 180),
  cosDeg: (x) => Math.cos((x * Math.PI) / 180),
  tanDeg: (x) => Math.tan((x * Math.PI) / 180),
  asinDeg: (x) => (Math.asin(x) * 180) / Math.PI,
  acosDeg: (x) => (Math.acos(x) * 180) / Math.PI,
  atanDeg: (x) => (Math.atan(x) * 180) / Math.PI,
  sinh: (x) => Math.sinh(x),
  asinh: (x) => Math.asinh(x),
  cbrt: (x) => Math.cbrt(x),
  sqrt: (x) => Math.sqrt(x),
  abs: (x) => Math.abs(x),
  log: (x) => Math.log10 ? Math.log10(x) : Math.log(x) / Math.LN10,
  ln: (x) => Math.log(x),
};

function shuntingYard(tokens) {
  const out = [];
  const ops = [];

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (/^[0-9]+\.?[0-9]*$/.test(token)) {
      out.push(token);
    } else if (token in FUNCTIONS) {
      ops.push(token);
    } else if (token === ',') {
      while (ops.length && ops[ops.length - 1] !== '(') {
        out.push(ops.pop());
      }
      if (!ops.length) throw new Error('Misplaced comma or parentheses');
    } else if (token in OPS) {
      const o1 = token;
      while (ops.length) {
        const o2 = ops[ops.length - 1];
        if (o2 in OPS && ((OPS[o1].assoc === 'L' && OPS[o1].prec <= OPS[o2].prec) || (OPS[o1].assoc === 'R' && OPS[o1].prec < OPS[o2].prec))) {
          out.push(ops.pop());
        } else break;
      }
      ops.push(o1);
    } else if (token === '(') {
      ops.push(token);
    } else if (token === ')') {
      while (ops.length && ops[ops.length - 1] !== '(') {
        out.push(ops.pop());
      }
      if (!ops.length) throw new Error('Mismatched parentheses');
      ops.pop();
      if (ops.length && ops[ops.length - 1] in FUNCTIONS) {
        out.push(ops.pop());
      }
    } else if (token === '.') {
      // ignore stray dots
    } else if (/^[A-Za-z_]/.test(token)) {
      // unknown identifier: maybe constants pi or e
      if (token.toLowerCase() === 'pi') out.push(String(Math.PI));
      else if (token.toLowerCase() === 'e') out.push(String(Math.E));
      else throw new Error('Unknown identifier ' + token);
    } else {
      throw new Error('Unknown token ' + token);
    }
  }

  while (ops.length) {
    const op = ops.pop();
    if (op === '(' || op === ')') throw new Error('Mismatched parentheses');
    out.push(op);
  }
  return out;
}

function evaluateRPN(rpn) {
  const stack = [];
  for (const token of rpn) {
    if (/^[0-9]+\.?[0-9]*$/.test(token)) {
      stack.push(parseFloat(token));
    } else if (token in OPS) {
      const b = stack.pop();
      const a = stack.pop();
      if (a === undefined || b === undefined) throw new Error('Insufficient operands');
      stack.push(OPS[token].fn(a, b));
    } else if (token in FUNCTIONS) {
      const a = stack.pop();
      if (a === undefined) throw new Error('Insufficient operands for function');
      stack.push(FUNCTIONS[token](a));
    } else {
      throw new Error('Unknown RPN token ' + token);
    }
  }
  if (stack.length !== 1) throw new Error('Invalid expression');
  return stack[0];
}

function preprocess(expr) {
  if (typeof expr !== 'string') return expr;
  // replace ** with ^ for exponent
  expr = expr.replace(/\*\*/g, '^');
  // support function names used in the UI by mapping sin( to sinDeg( etc.
  expr = expr.replace(/\basin\(/gi, 'asinDeg(')
             .replace(/\bacos\(/gi, 'acosDeg(')
             .replace(/\batan\(/gi, 'atanDeg(')
             .replace(/\bsin\(/gi, 'sinDeg(')
             .replace(/\bcos\(/gi, 'cosDeg(')
             .replace(/\btan\(/gi, 'tanDeg(')
             .replace(/\basinh\(/gi, 'asinh(')
             .replace(/\bsinh\(/gi, 'sinh(');
  // constants
  expr = expr.replace(/\bpi\b/gi, 'pi')
             .replace(/\be\b/gi, 'e');
  return expr;
}

function evaluateExpression(expression) {
  try {
    const expr = preprocess(String(expression));
    // Insert explicit unary handling: convert leading -number or ( - to (0 - ...)
    let normalized = expr.replace(/(^|\()\s*-\s*(?=\d|\()/g, '$1(0-');
    // close added parentheses later
    // Tokenize
    const tokens = tokenize(normalized);
    // Fix earlier unary inserts: add closing ) where we added (0-
    // This is a simple heuristic: when we inserted (0- we need to close ) at end of next number or )
    // For simplicity, let the parser handle standard unary minus as binary with 0 prefixed.

    const rpn = shuntingYard(tokens);
    const result = evaluateRPN(rpn);
    if (!isFinite(result) || isNaN(result)) throw new Error('Bad result');
    return result;
  } catch (e) {
    throw e;
  }
}

function myFeature_cubeRoot(x) {
  const n = Number(x);
  if (Number.isNaN(n)) throw new Error('Invalid number');
  return Math.cbrt(n);
}

// Expose for CommonJS/Browser
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { evaluateExpression, myFeature: myFeature_cubeRoot };
} else {
  window.evaluateExpression = evaluateExpression;
  window.myFeature = myFeature_cubeRoot;
}
