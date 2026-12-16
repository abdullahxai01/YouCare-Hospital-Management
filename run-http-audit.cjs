const fs = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const collection = JSON.parse(fs.readFileSync('YouCare.postman_collection.json', 'utf8'));
const vars = new Map(collection.variable.map(({ key, value }) => [key, value]));
vars.set('baseUrl', process.argv[2] ?? 'http://127.0.0.1:3017/api');
const expand = value => value.replace(/{{(.*?)}}/g, (_, key) => {
  assert(vars.has(key), 'Missing variable ' + key);
  return vars.get(key);
});
async function run() {
  let passed = 0;
  for (const folder of collection.item) {
    console.log(folder.name);
    for (const item of folder.item) {
      const { request } = item;
      const pm = { collectionVariables: vars, test: (_, fn) => fn(), expect: value => ({ to: { eql: expected => assert.deepEqual(value, expected) } }) };
      const execute = event => vm.runInNewContext(event.script.exec.join('\n'), { pm });
      for (const event of item.event.filter(event => event.listen === 'prerequest')) execute(event);
      const headers = Object.fromEntries((request.header ?? []).map(({ key, value }) => [key, expand(value)]));
      if (request.auth.type === 'bearer') headers.Authorization = 'Bearer ' + expand(request.auth.bearer[0].value);
      const response = await fetch(expand(request.url), { method: request.method, headers, body: request.body ? expand(request.body.raw) : undefined });
      const data = await response.json();
      pm.response = { code: response.status, json: () => data, to: { have: { status: expected => assert.equal(response.status, expected, JSON.stringify(data)) } } };
      try {
        for (const event of item.event.filter(event => event.listen === 'test')) execute(event);
      } catch (error) {
        throw new Error(item.name + ': ' + error.message);
      }
      console.log('PASS ' + response.status + ' ' + item.name);
      passed++;
    }
  }
  console.log(passed + ' requests passed');
}
run().catch(error => { console.error(error.message); process.exitCode = 1; });

