import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
assert.equal(pkg.name, 'n8n-nodes-lyria-4');
assert.ok(pkg.n8n?.nodes?.length >= 1, 'package.json n8n.nodes must be declared');
assert.ok(pkg.n8n?.credentials?.length >= 1, 'package.json n8n.credentials must be declared');
for (const rel of [...pkg.n8n.nodes, ...pkg.n8n.credentials]) {
  assert.ok(fs.existsSync(path.resolve(rel)), `Missing compiled artifact: ${rel}`);
}
assert.ok(
  fs.existsSync(path.resolve('dist/nodes/BeatApiLyria4/beatapi.svg')),
  'Missing copied beatapi.svg icon in dist/nodes/BeatApiLyria4/',
);
const wf = JSON.parse(fs.readFileSync('workflows/quickstart-workflow.json', 'utf8'));
assert.equal(wf.nodes.length, 2);
assert.equal(wf.nodes[1].type, 'n8n-nodes-lyria-4.beatApiLyria4');
assert.equal(wf.nodes[1].parameters.model, 'lyria-4');
assert.equal(wf.nodes[1].parameters.duration, undefined, 'lyria-4 generate must not pass duration');
console.log('Verified n8n package metadata, dist artifacts, icon, and quickstart workflow.');
