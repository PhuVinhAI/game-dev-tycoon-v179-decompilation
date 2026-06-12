import * as acorn from 'acorn';
import * as walk from 'acorn-walk';

export function expectStringLiteralParity(beforeSource, afterSource) {
  const before = extractStrings(beforeSource);
  const after = extractStrings(afterSource);
  expect(multisetDiff(before, after)).toEqual([]);
}

export function expectNumberLiteralParity(beforeSource, afterSource) {
  const before = extractNumbers(beforeSource);
  const after = extractNumbers(afterSource);
  expect(multisetDiff(before, after)).toEqual([]);
}

function extractStrings(source) {
  const counts = new Map();
  const add = (value) => counts.set(value, (counts.get(value) || 0) + 1);
  const ast = acorn.parse(source, { ecmaVersion: 2020, allowReturnOutsideFunction: true });
  walk.full(ast, (node) => {
    if (node.type === 'Literal' && typeof node.value === 'string' && node.value !== 'use strict') {
      add(node.value);
    }
  });
  return counts;
}

function extractNumbers(source) {
  const counts = new Map();
  for (const token of acorn.tokenizer(source, { ecmaVersion: 2020 })) {
    if (token.type.label === 'num') {
      const key = String(token.value);
      counts.set(key, (counts.get(key) || 0) + 1);
    }
  }
  return counts;
}

function multisetDiff(before, after) {
  const diffs = [];
  for (const key of new Set([...before.keys(), ...after.keys()])) {
    const beforeCount = before.get(key) || 0;
    const afterCount = after.get(key) || 0;
    if (beforeCount !== afterCount) {
      diffs.push({ key, before: beforeCount, after: afterCount });
    }
  }
  return diffs;
}
