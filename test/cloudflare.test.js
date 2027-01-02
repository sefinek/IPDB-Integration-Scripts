const { setup } = require('./helpers.js');

const HOUR = 60 * 60 * 1000;
setup({ IP_REPORT_COOLDOWN: 8 * HOUR, CLOUDFLARE_TIME_RANGE: 12 * HOUR });

const test = require('node:test');
const assert = require('node:assert/strict');
const { selectRetainedRows } = require('../integrations/cloudflare/csv.js');
const generateFirewallQuery = require('../integrations/cloudflare/generateFirewallQuery.js');

const row = (ip, status, hoursAgo) => ({ IP: ip, Status: status, Timestamp: new Date(Date.now() - hoursAgo * HOUR).toISOString() });

test('rotation keeps only successful reports that can still match a fetched event', () => {
	const rows = [
		row('1.1.1.1', 'REPORTED', 1),
		row('2.2.2.2', 'READY_FOR_BULK_REPORT', 11),
		row('3.3.3.3', 'RL_BULK_REPORT', 9),
		row('4.4.4.4', 'REPORTED', 13),
		row('5.5.5.5', 'FAILED', 1),
		row('6.6.6.6', 'DAILY_LIMIT_REACHED', 1),
	];

	assert.deepEqual(selectRetainedRows(rows).map(r => r.IP), ['1.1.1.1', '2.2.2.2', '3.3.3.3']);
});

test('the query excludes actions that are not evidence of abuse, but not blocks', () => {
	const { variables } = generateFirewallQuery('zone');
	const excluded = variables.filter.AND.map(f => f.action_neq).filter(Boolean);

	for (const action of ['allow', 'skip', 'log', 'managed_challenge']) assert.ok(excluded.includes(action), action);
	assert.ok(!excluded.includes('block'));
});

test('the query requires a zone', () => {
	assert.throws(() => generateFirewallQuery(), /zoneTag/);
});
