import assert from 'node:assert/strict';
import { execFile as execFileCb, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';

const execFile = promisify(execFileCb);
const env = { ...process.env };
for (const key of ['PGHOST', 'PGPORT', 'PGDATABASE', 'PGUSER', 'PGPASSWORD']) {
  assert.ok(env[key], `missing ${key}; this test requires an isolated PostgreSQL database`);
}
const psqlArgs = ['-X', '-v', 'ON_ERROR_STOP=1', '-qAt'];
function run(sql) {
  return execFileSync('psql', [...psqlArgs, '-c', sql], { env, encoding: 'utf8' }).trim();
}
async function runAsync(sql) {
  const { stdout } = await execFile('psql', [...psqlArgs, '-c', sql], { env, encoding: 'utf8', timeout: 15000 });
  return stdout.trim();
}

run(`
TRUNCATE ai_paid_approvals, ai_cost_quotes, ai_user_budget_caps CASCADE;
INSERT INTO ai_user_budget_caps(user_id, cap_micros) VALUES ('owner-test', 250000);
INSERT INTO ai_cost_quotes(quote_id,user_id,action_digest,currency,estimated_cost_micros,created_at,expires_at)
VALUES ('quote-test','owner-test','sha256:test-action','EUR',120000,clock_timestamp()-interval '1 minute',clock_timestamp()+interval '1 hour');
INSERT INTO ai_paid_approvals(
 approval_id,event_id,user_id,quote_id,action_digest,currency,estimated_cost_micros,user_budget_cap_micros,
 confirmed,cost_disclosed,cap_disclosed,created_at,expires_at,signature,key_version
) VALUES
 ('approval-a','event-a','owner-test','quote-test','sha256:test-action','EUR',120000,250000,true,true,true,clock_timestamp()-interval '30 seconds',clock_timestamp()+interval '1 hour','test-signature-a','test-v1'),
 ('approval-b','event-b','owner-test','quote-test','sha256:test-action','EUR',120000,250000,true,true,true,clock_timestamp()-interval '15 seconds',clock_timestamp()+interval '1 hour','test-signature-b','test-v1');
`);

const consume = `SELECT ai_consume_paid_approvals('owner-test','quote-test','sha256:test-action',ARRAY['approval-a','approval-b']);`;

const functionAcl = run(`
SELECT (
 p.prosecdef
 AND p.proconfig @> ARRAY['search_path=pg_catalog, public, pg_temp']
 AND NOT EXISTS (
   SELECT 1 FROM aclexplode(p.proacl) a
   WHERE a.grantee = 0 AND a.privilege_type = 'EXECUTE'
 )
)::text
FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
WHERE n.nspname='public' AND p.proname='ai_consume_paid_approvals';
`);
assert.equal(functionAcl,'true','approval function must be SECURITY DEFINER, pin search_path and deny PUBLIC EXECUTE');
const tableAcl = run(`
SELECT (NOT EXISTS (
 SELECT 1
 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace,
 LATERAL aclexplode(COALESCE(c.relacl, acldefault('r',c.relowner))) a
 WHERE n.nspname='public'
   AND c.relname IN ('ai_user_budget_caps','ai_cost_quotes','ai_paid_approvals')
   AND a.grantee=0
))::text;
`);
assert.equal(tableAcl,'true','approval tables must not grant direct table privileges to PUBLIC');
console.log('PASS: database function and table ACLs are fail-closed for PUBLIC');

// Force an error while the UPDATE is processing the second row. The SQL statement
// must roll back the first row too; no partial approval consumption is acceptable.
run(`
CREATE SEQUENCE test_rollback_seq START 1;
CREATE OR REPLACE FUNCTION test_fail_second_approval() RETURNS trigger LANGUAGE plpgsql AS $trigger_body$
BEGIN
 IF nextval('test_rollback_seq') = 2 THEN RAISE EXCEPTION 'injected rollback test after one row update'; END IF;
 RETURN NEW;
END $trigger_body$;
CREATE TRIGGER test_fail_second_approval
 BEFORE UPDATE OF consumed_at ON ai_paid_approvals
 FOR EACH ROW EXECUTE FUNCTION test_fail_second_approval();
`);
let rollbackFailed = false;
try { run(consume); } catch { rollbackFailed = true; }
assert.equal(rollbackFailed, true, 'injected second-row failure must abort the consume statement');
assert.equal(run(`SELECT count(*) FROM ai_paid_approvals WHERE consumed_at IS NOT NULL;`), '0',
  'rollback must leave both approval rows unused');
run(`DROP TRIGGER test_fail_second_approval ON ai_paid_approvals; DROP FUNCTION test_fail_second_approval(); DROP SEQUENCE test_rollback_seq;`);
console.log('PASS: injected partial-update failure rolls back both approval rows');

// Two independent psql processes race on the same pair. Exactly one can consume it.
const results = await Promise.all([runAsync(consume), runAsync(consume)]);
assert.equal(results.filter(x => x === 't').length, 1, `exactly one concurrent request must succeed: ${results}`);
assert.equal(results.filter(x => x === 'f').length, 1, `the competing request must fail closed: ${results}`);
assert.equal(run(`SELECT count(*) FROM ai_paid_approvals WHERE consumed_at IS NOT NULL;`), '2',
  'the winning transaction must consume both approvals');
assert.equal(run(consume), 'f', 'replay after successful consumption must be rejected');
assert.equal(run(`SELECT ai_consume_paid_approvals('owner-test','quote-test','sha256:wrong',ARRAY['approval-a','approval-b']);`), 'f',
  'wrong action digest must be rejected');
assert.equal(run(`SELECT ai_consume_paid_approvals('owner-test','quote-test','sha256:test-action',ARRAY['approval-a','approval-a']);`), 'f',
  'duplicate approval IDs must be rejected');

console.log('E4 PostgreSQL integration: two-connection race, one-time consumption, digest binding and full rollback PASS');
