const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadWorkflow, code, items, run, nodes, gemini, dateOffset } = require('./n8n-runner');


const WF = loadWorkflow('abattoir-inspection.json');
const form = (o = {}) => ({ Inspector: 'B. Musa', Date: '2026-12-18', Species: 'Cattle', 'Animals Presented': 60, 'Rejected at Ante-mortem': 2,
  'Carcasses Passed Fit': 55, 'Whole Carcasses Condemned': 3, 'Carcasses with Partial Condemnation': 12,
  'Main Condemnation Cause': 'Fascioliasis (liver flukes)', 'Notifiable or Zoonotic Disease Suspected?': 'No', ...o });

async function check(f) {
  const [cfg] = await run(code(WF, 'Config'));
  const $ = nodes({ Config: items([cfg]), 'Daily Inspection Form': items([{ json: f }]) });
  const [out] = await run(code(WF, 'Check & Calculate'), { $ });
  return out.json;
}

test('slaughter numbers and condemnation rate are calculated', async () => {
  const r = await check(form());
  assert.equal(r.Slaughtered, 58);
  assert.equal(r['Whole Condemned %'], 5.2);
});

test('a condemnation rate above the limit raises an alert', async () => {
  const r = await check(form());
  assert.match(r.Alert, /5\.2% \(limit 5%\)/);
});

test('a zoonotic finding such as TB always alerts the vet', async () => {
  const r = await check(form({ 'Whole Carcasses Condemned': 5, 'Main Condemnation Cause': 'Tuberculous lesions' }));
  assert.match(r.Alert, /zoonotic finding: Tuberculous lesions/);
});

test('records that do not add up are flagged for the inspector', async () => {
  const r = await check(form({ 'Carcasses Passed Fit': 50 }));
  assert.match(r['Data Issues'], /should equal slaughtered/);
});

test('weekly statistics only count the last 7 days', async () => {
  const day = (o) => { const d = new Date(); d.setDate(d.getDate() - o); return d.toISOString().slice(0, 10); };
  const rows = [
    { Date: day(2), Species: 'Cattle', Slaughtered: 58, 'Whole Condemned': 3, 'Partial Condemned': 12, 'Ante-mortem Rejected': 2, 'Main Cause': 'Fascioliasis', Alert: '' },
    { Date: day(3), Species: 'Goat', Slaughtered: 120, 'Whole Condemned': 1, 'Partial Condemned': 9, 'Ante-mortem Rejected': 0, 'Main Cause': 'Pneumonia', Alert: '' },
    { Date: day(9), Species: 'Cattle', Slaughtered: 60, 'Whole Condemned': 1, 'Partial Condemned': 10, 'Ante-mortem Rejected': 1, 'Main Cause': 'Abscesses', Alert: '' },
  ].map((json) => ({ json }));
  const [out] = await run(code(WF, 'Weekly Statistics'), { $input: items(rows) });
  assert.equal(out.json.totals.records, 2);
  assert.equal(out.json.totals.slaughtered, 178);
});
