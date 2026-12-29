import assert from 'node:assert/strict';
import test from 'node:test';
import manifest from '../package.json' with { type: 'json' };
import lock from '../package-lock.json' with { type: 'json' };

test('accepts all DSH releases and uses the host-provided peers', () => {
  assert.equal(manifest.engines.dsh, '*');
  for (const name of ['@deepseek-ai/dsh-llm', '@deepseek-ai/dsh-typert-protocol', '@deepseek-ai/schemastery']) {
    assert.equal(manifest.peerDependencies[name], '*', name);
    assert.equal(manifest.peerDependenciesMeta[name].optional, true, name);
    assert.ok(!Object.hasOwn(manifest.dependencies, name), name);
  }
  const root = lock.packages[''];
  assert.equal(lock.version, manifest.version);
  for (const key of ['version', 'engines', 'peerDependencies', 'peerDependenciesMeta']) {
    assert.deepEqual(root[key], manifest[key], key);
  }
});
