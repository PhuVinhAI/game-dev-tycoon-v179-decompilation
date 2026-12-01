import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as acorn from 'acorn';
import * as walk from 'acorn-walk';
import { describe, expect, it } from 'vitest';
import { repoRoot } from '../helpers/game-runtime.js';

const tagModCodeDir = join(repoRoot, 'src/presentation/tag');
const placeholderPattern = /\{\d+\}/;

describe('TAG Mod UI templates', () => {
  it('không gọi format trên một mảnh nhỏ của chuỗi HTML đang nối', () => {
    const findings = [];

    for (const fileName of readdirSync(tagModCodeDir).filter((name) => name.endsWith('.js'))) {
      const filePath = join(tagModCodeDir, fileName);
      const source = readFileSync(filePath, 'utf8');
      const ast = acorn.parse(source, { ecmaVersion: 'latest', sourceType: 'module', locations: true });
      const parents = new Map();

      walk.fullAncestor(ast, (node, ancestors) => {
        if (ancestors.length > 1) {
          parents.set(node, ancestors[ancestors.length - 2]);
        }
      });

      walk.simple(ast, {
        CallExpression(node) {
          if (!isFormatCall(node)) return;

          var current = node;
          var parent = parents.get(current);
          while (isStringConcat(parent)) {
            var sibling = parent.left === current ? parent.right : parent.left;
            if (hasUnformattedPlaceholder(sibling)) {
              findings.push(fileName + ':' + node.loc.start.line);
            }
            current = parent;
            parent = parents.get(current);
          }
        },
      });
    }

    expect(findings).toEqual([]);
  });
});

describe('SoundJS HTMLAudioPlugin', () => {
  it('bắt Promise rejection từ audio.play để tránh Uncaught in promise', () => {
    const source = readFileSync(join(repoRoot, 'game/libs/soundjs.js'), 'utf8');
    expect(source).toContain('var playResult = this.tag.play();');
    expect(source).toContain('playResult && typeof playResult.then == "function"');
    expect(source).toContain('this.playFailed();');
  });
});

function isStringConcat(node) {
  return node && node.type === 'BinaryExpression' && node.operator === '+';
}

function isFormatCall(node) {
  return (
    node &&
    node.type === 'CallExpression' &&
    node.callee &&
    node.callee.type === 'MemberExpression' &&
    !node.callee.computed &&
    node.callee.property &&
    node.callee.property.name === 'format'
  );
}

function hasUnformattedPlaceholder(node) {
  if (!node || isFormatCall(node)) return false;
  if (node.type === 'Literal') return typeof node.value === 'string' && placeholderPattern.test(node.value);

  for (var key in node) {
    if (!Object.prototype.hasOwnProperty.call(node, key)) continue;
    if (key === 'loc' || key === 'range' || key === 'start' || key === 'end') continue;

    var value = node[key];
    if (Array.isArray(value)) {
      for (var i = 0; i < value.length; i++) {
        if (hasUnformattedPlaceholder(value[i])) return true;
      }
    } else if (value && typeof value.type === 'string' && hasUnformattedPlaceholder(value)) {
      return true;
    }
  }

  return false;
}
