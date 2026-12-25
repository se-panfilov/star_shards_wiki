import assert from 'node:assert/strict';
import { test } from 'node:test';

import chokidar from 'chokidar';

const { watch } = chokidar;
const { withoutDependencies } = await import('../../scripts/dev-watch.mjs');

test('the local server does not watch dependencies', () => {
  assert.deepEqual(withoutDependencies(['node_modules/a/index.d.ts', 'quartz/build.ts', 'quartz.config.yaml']), ['quartz/build.ts', 'quartz.config.yaml']);
  assert.equal(withoutDependencies('.'), '.');
  assert.notEqual(chokidar.watch, watch);
});
