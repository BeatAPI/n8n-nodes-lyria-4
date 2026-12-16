import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const workflow = JSON.parse(readFileSync(new URL('../workflows/lyria-4-native-http-workflow.json', import.meta.url)));
const nodes = new Map(workflow.nodes.map((node) => [node.name, node]));
const next = (name, output) => workflow.connections[name].main[output][0].node;

function expression(value, response) {
  const settings = {
    deadline: Date.now() + 60000,
    BEATAPI_MODEL: 'lyria-4',
    prompt: 'City pop groove',
    lyrics: '[Verse]\nHello',
    bpm: 112,
  };
  return runInNewContext('(' + value.slice(3, -2) + ')', {
    $json: response,
    $: () => ({ first: () => ({ json: settings }) }),
    $workflow: { id: 'workflow' },
    $execution: { id: 'execution' },
  });
}

function branch(name, statusCode, data) {
  const check = nodes.get(name).parameters.conditions.conditions[0].leftValue;
  return next(name, expression(check, { statusCode, body: { data } }) ? 0 : 1);
}

test('workflow uses native nodes and valid Lyria 4 BeatAPI Audio API requests without duration', () => {
  assert.match(workflow.id, /^[a-zA-Z0-9]+$/);
  for (const node of nodes.values()) assert.ok(node.type.startsWith('n8n-nodes-base.'));
  for (const { main } of Object.values(workflow.connections))
    for (const edge of main.flat()) assert.ok(nodes.has(edge.node));
  const create = nodes.get('Create song').parameters;
  assert.equal(create.url, 'https://api.beatapi.io/v1/audios/tasks');
  const createBody = expression(create.jsonBody);
  assert.equal(createBody.model, 'lyria-4');
  assert.equal(createBody.action, 'generate');
  assert.equal(createBody.bpm, 112);
  assert.equal(createBody.duration, undefined, 'lyria-4 generate must never include duration');
  assert.equal(create.headerParameters.parameters[0].name, 'Idempotency-Key');
  assert.equal(expression(create.headerParameters.parameters[0].value), 'audio-workflow-execution');
  const poll = nodes.get('Get task').parameters;
  assert.match(poll.url, /\/v1\/tasks\/.*encodeURIComponent/);
  for (const request of [create, poll]) {
    assert.equal(request.genericAuthType, 'httpBearerAuth');
    assert.equal(request.options.response.response.neverError, true);
    assert.equal(request.options.redirect.redirect.followRedirects, false);
  }
});

test('submission validates task ID and only retries transient failures', () => {
  assert.equal(branch('Created?', 201, { id: 'task_abc' }), 'Accepted task');
  assert.equal(branch('Created?', 200, {}), 'Retry create?');
  for (const code of [429, 503]) assert.equal(branch('Retry create?', code), 'Wait before submit retry');
  assert.equal(branch('Retry create?', 401), 'Create error');
});

test('poll retries running and throttled tasks and stops on terminal states', () => {
  assert.equal(
    branch('Audio ready?', 200, {
      status: 'succeeded',
      output: { url: 'https://example.org/song.m4a', tracks: [{ audio_url: 'https://example.org/song.m4a' }] },
    }),
    'Audio result',
  );
  assert.equal(branch('Poll again?', 200, { status: 'processing' }), 'Wait before poll');
  for (const code of [429, 503]) assert.equal(branch('Poll again?', code), 'Wait before poll');
  for (const response of [[401], [404], [200, { status: 'failed' }], [200, { status: 'canceled' }]]) {
    assert.equal(branch('Poll again?', ...response), 'Task error');
  }
});
