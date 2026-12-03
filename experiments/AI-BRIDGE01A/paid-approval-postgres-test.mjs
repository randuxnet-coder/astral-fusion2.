import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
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
const runtimePassword = randomBytes(24).toString('hex');
const migratorPassword = randomBytes(24).toString('hex');
const issuerPassword = randomBytes(24).toString('hex');
run(`ALTER ROLE astral_e4_runtime PASSWORD '${runtimePassword}'; ALTER ROLE astral_e4_migrator PASSWORD '${migratorPassword}'; ALTER ROLE astral_e4_issuer PASSWORD '${issuerPassword}';`);
const runtimeEnv = { ...env, PGUSER: 'astral_e4_runtime', PGPASSWORD: runtimePassword };
const migratorEnv = { ...env, PGUSER: 'astral_e4_migrator', PGPASSWORD: migratorPassword };
const issuerEnv = { ...env, PGUSER: 'astral_e4_issuer', PGPASSWORD: issuerPassword };
function runAsRuntime(sql) {
  return execFileSync('psql', [...psqlArgs, '-c', sql], { env: runtimeEnv, encoding: 'utf8' }).trim();
}
function runAsMigrator(sql) {
  return execFileSync('psql', [...psqlArgs, '-c', sql], { env: migratorEnv, encoding: 'utf8' }).trim();
}
function runAsIssuer(sql) {
  return execFileSync('psql', [...psqlArgs, '-c', sql], { env: issuerEnv, encoding: 'utf8' }).trim();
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

const roleAcl = run(`
SELECT (
 (SELECT NOT rolcanlogin AND NOT rolsuper AND NOT rolcreatedb AND NOT rolcreaterole
    FROM pg_roles WHERE rolname='astral_e4_owner')
 AND (SELECT rolcanlogin AND NOT rolsuper AND NOT rolcreatedb AND NOT rolcreaterole AND NOT rolbypassrls
    FROM pg_roles WHERE rolname='astral_e4_runtime')
 AND (SELECT rolcanlogin AND NOT rolsuper AND NOT rolcreatedb AND NOT rolcreaterole AND NOT rolbypassrls
    FROM pg_roles WHERE rolname='astral_e4_migrator')
 AND (SELECT rolcanlogin AND NOT rolsuper AND NOT rolcreatedb AND NOT rolcreaterole AND NOT rolbypassrls
    FROM pg_roles WHERE rolname='astral_e4_issuer')
 AND pg_has_role('astral_e4_migrator','astral_e4_owner','MEMBER')
 AND NOT pg_has_role('astral_e4_migrator','astral_e4_owner','USAGE')
 AND NOT pg_has_role('astral_e4_runtime','astral_e4_owner','MEMBER')
 AND NOT pg_has_role('astral_e4_runtime','astral_e4_migrator','MEMBER')
 AND has_function_privilege('astral_e4_runtime',
   'public.ai_consume_paid_approvals(text,text,text,text[])','EXECUTE')
 AND NOT has_table_privilege('astral_e4_runtime','public.ai_user_budget_caps','SELECT')
 AND NOT has_table_privilege('astral_e4_runtime','public.ai_cost_quotes','SELECT')
 AND NOT has_table_privilege('astral_e4_runtime','public.ai_paid_approvals','SELECT')
 AND NOT has_table_privilege('astral_e4_runtime','public.ai_paid_approvals','INSERT')
 AND NOT has_table_privilege('astral_e4_runtime','public.ai_paid_approvals','UPDATE')
 AND NOT has_table_privilege('astral_e4_runtime','public.ai_paid_approvals','DELETE')
 AND NOT has_table_privilege('astral_e4_migrator','public.ai_paid_approvals','SELECT')
 AND NOT has_table_privilege('astral_e4_migrator','public.ai_paid_approvals','UPDATE')
 AND NOT has_function_privilege('astral_e4_migrator','public.ai_consume_paid_approvals(text,text,text,text[])','EXECUTE')
 AND has_schema_privilege('astral_e4_issuer','public','USAGE')
 AND has_column_privilege('astral_e4_issuer','public.ai_paid_approvals','approval_id','INSERT')
 AND has_column_privilege('astral_e4_issuer','public.ai_paid_approvals','signature','INSERT')
 AND NOT has_column_privilege('astral_e4_issuer','public.ai_paid_approvals','consumed_at','INSERT')
 AND NOT has_table_privilege('astral_e4_issuer','public.ai_paid_approvals','SELECT')
 AND NOT has_table_privilege('astral_e4_issuer','public.ai_paid_approvals','UPDATE')
 AND NOT has_table_privilege('astral_e4_issuer','public.ai_paid_approvals','DELETE')
 AND NOT has_table_privilege('astral_e4_issuer','public.ai_cost_quotes','INSERT')
 AND NOT has_table_privilege('astral_e4_issuer','public.ai_user_budget_caps','UPDATE')
 AND NOT has_function_privilege('astral_e4_issuer','public.ai_consume_paid_approvals(text,text,text,text[])','EXECUTE')
 AND has_schema_privilege('astral_e4_owner','public','CREATE')
 AND NOT has_schema_privilege('astral_e4_runtime','public','CREATE')
 AND NOT has_schema_privilege('astral_e4_migrator','public','CREATE')
 AND (SELECT pg_get_userbyid(proowner)='astral_e4_owner'
      FROM pg_proc WHERE oid='public.ai_consume_paid_approvals(text,text,text,text[])'::regprocedure)
 AND (SELECT pg_get_userbyid(relowner)='astral_e4_owner'
      FROM pg_class WHERE oid='public.ai_paid_approvals'::regclass)
)::text;
`);
if (roleAcl !== 'true') {
  const diagnostic = run(`SELECT concat_ws(', ',
    'owner=' || (SELECT (NOT rolcanlogin AND NOT rolsuper AND NOT rolcreatedb AND NOT rolcreaterole)::text FROM pg_roles WHERE rolname='astral_e4_owner'),
    'migrator=' || (SELECT (rolcanlogin AND NOT rolsuper AND NOT rolcreatedb AND NOT rolcreaterole AND NOT rolbypassrls)::text FROM pg_roles WHERE rolname='astral_e4_migrator'),
    'issuer_schema_usage=' || has_schema_privilege('astral_e4_issuer','public','USAGE')::text,
    'issuer_insert_id=' || has_column_privilege('astral_e4_issuer','public.ai_paid_approvals','approval_id','INSERT')::text,
    'issuer_insert_signature=' || has_column_privilege('astral_e4_issuer','public.ai_paid_approvals','signature','INSERT')::text,
    'issuer_insert_consumed_at=' || has_column_privilege('astral_e4_issuer','public.ai_paid_approvals','consumed_at','INSERT')::text,
    'issuer_select=' || has_table_privilege('astral_e4_issuer','public.ai_paid_approvals','SELECT')::text,
    'issuer_update=' || has_table_privilege('astral_e4_issuer','public.ai_paid_approvals','UPDATE')::text,
    'issuer_delete=' || has_table_privilege('astral_e4_issuer','public.ai_paid_approvals','DELETE')::text,
    'issuer_consume=' || has_function_privilege('astral_e4_issuer','public.ai_consume_paid_approvals(text,text,text,text[])','EXECUTE')::text
  );`);
  console.error('Role ACL diagnostic:', diagnostic);
}
assert.equal(roleAcl,'true','owner/runtime role split and least-privilege grants must hold');
console.log('PASS: NOLOGIN owner, non-inheriting migrator membership, and runtime least-privilege ACLs');

for (const [sqlAttempt, label] of [
 [`UPDATE public.ai_paid_approvals SET consumed_at=clock_timestamp() WHERE approval_id='approval-a';`, 'runtime direct UPDATE'],
 [`DELETE FROM public.ai_paid_approvals WHERE approval_id='approval-a';`, 'runtime direct DELETE'],
 [`CREATE TABLE public.runtime_must_not_create(id integer);`, 'runtime schema CREATE'],
 [`ALTER FUNCTION public.ai_consume_paid_approvals(text,text,text,text[]) OWNER TO astral_e4_runtime;`, 'runtime function ownership change'],
 [`SET ROLE astral_e4_owner;`, 'runtime escalation to owner']
]) {
 let denied = false;
 try { runAsRuntime(sqlAttempt); } catch { denied = true; }
 assert.equal(denied, true, `${label} must be denied`);
}
console.log('PASS: authenticated runtime connection cannot write tables, create schema objects, alter function ownership or assume owner role');

// Migration credentials cannot inherit owner powers implicitly, but can explicitly
// assume the non-login owner role to create and drop a schema object.
assert.throws(() => runAsMigrator(`CREATE TABLE public.migrator_direct_probe(id integer);`),
  'migrator must not create objects without SET ROLE');
assert.equal(runAsMigrator(`SET ROLE astral_e4_owner; CREATE TABLE public.migrator_role_probe(id integer); DROP TABLE public.migrator_role_probe; RESET ROLE; SELECT 'ok';`), 'ok',
  'migrator must be able to perform schema DDL only after explicitly assuming owner');
assert.throws(() => runAsMigrator(`SET ROLE astral_e4_runtime;`),
  'migrator must not assume runtime role');
console.log('PASS: migrator must explicitly SET ROLE to perform owner DDL; role boundaries remain separate');

// The issuer has a separate authenticated login and may append one approval,
// but cannot inspect or mutate existing records or invoke the consume function.
runAsIssuer(`INSERT INTO public.ai_paid_approvals(
 approval_id,event_id,user_id,quote_id,action_digest,currency,estimated_cost_micros,user_budget_cap_micros,
 confirmed,cost_disclosed,cap_disclosed,created_at,expires_at,signature,key_version
) VALUES ('issuer-approval','issuer-event','owner-test','quote-test','sha256:test-action','EUR',120000,250000,
 true,true,true,clock_timestamp(),clock_timestamp()+interval '1 hour','issuer-signature','test-v1');`);
assert.throws(() => runAsIssuer(`INSERT INTO public.ai_paid_approvals(
 approval_id,event_id,user_id,quote_id,action_digest,currency,estimated_cost_micros,user_budget_cap_micros,
 confirmed,cost_disclosed,cap_disclosed,created_at,expires_at,signature,key_version,consumed_at
) VALUES ('issuer-preconsumed','issuer-event-preconsumed','owner-test','quote-test','sha256:test-action','EUR',120000,250000,
 true,true,true,clock_timestamp(),clock_timestamp()+interval '1 hour','issuer-signature','test-v1',clock_timestamp());`),
  'issuer must not insert a pre-consumed approval');
assert.throws(() => runAsIssuer(`UPDATE public.ai_paid_approvals SET consumed_at=clock_timestamp() WHERE approval_id='issuer-approval';`),
  'issuer must not update appended approvals');
assert.throws(() => runAsIssuer(`DELETE FROM public.ai_paid_approvals WHERE approval_id='issuer-approval';`),
  'issuer must not delete appended approvals');
assert.throws(() => runAsIssuer(`SELECT * FROM public.ai_paid_approvals;`),
  'issuer must not read approval records');
assert.throws(() => runAsIssuer(`SELECT public.ai_consume_paid_approvals('owner-test','quote-test','sha256:test-action',ARRAY['approval-a','approval-b']);`),
  'issuer must not consume approvals');
console.log('PASS: approval issuer can INSERT only; SELECT, UPDATE, DELETE and consume are denied');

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

// The runtime role can execute the approved SECURITY DEFINER operation, but cannot
// read or mutate the underlying approval tables directly.
run(`
INSERT INTO ai_user_budget_caps(user_id,cap_micros) VALUES ('runtime-test',250000);
INSERT INTO ai_cost_quotes(quote_id,user_id,action_digest,currency,estimated_cost_micros,created_at,expires_at)
VALUES ('quote-runtime','runtime-test','sha256:runtime-action','EUR',120000,clock_timestamp()-interval '1 minute',clock_timestamp()+interval '1 hour');
INSERT INTO ai_paid_approvals(
 approval_id,event_id,user_id,quote_id,action_digest,currency,estimated_cost_micros,user_budget_cap_micros,
 confirmed,cost_disclosed,cap_disclosed,created_at,expires_at,signature,key_version
) VALUES
 ('runtime-approval-a','runtime-event-a','runtime-test','quote-runtime','sha256:runtime-action','EUR',120000,250000,true,true,true,clock_timestamp()-interval '30 seconds',clock_timestamp()+interval '1 hour','runtime-signature-a','test-v1'),
 ('runtime-approval-b','runtime-event-b','runtime-test','quote-runtime','sha256:runtime-action','EUR',120000,250000,true,true,true,clock_timestamp()-interval '15 seconds',clock_timestamp()+interval '1 hour','runtime-signature-b','test-v1');
`);
assert.equal(runAsRuntime(`SELECT public.ai_consume_paid_approvals('runtime-test','quote-runtime','sha256:runtime-action',ARRAY['runtime-approval-a','runtime-approval-b']);`), 't',
 'runtime must be able to invoke the narrowly granted atomic function');
assert.equal(run(`SELECT count(*) FROM public.ai_paid_approvals WHERE approval_id LIKE 'runtime-approval-%' AND consumed_at IS NOT NULL;`), '2',
 'SECURITY DEFINER owner must atomically consume both rows for runtime');
console.log('PASS: runtime can invoke the approved atomic function without direct table access');

console.log('E4 PostgreSQL integration: two-connection race, one-time consumption, digest binding and full rollback PASS');
