import assert from 'node:assert/strict';
import fs from 'node:fs';
import {generateKeyPairSync,sign,createHash} from 'node:crypto';
import {createGoogleAuthHandler,resolveGoogleSession} from './google-auth.mjs';
import {createPaidSessionBoundary} from './paid-session-boundary.mjs';
import {resolveAstralGoogleSession} from './google-session-resolver.mjs';

const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048});
const jwk=publicKey.export({format:'jwk'});jwk.kid='test-key';jwk.alg='RS256';jwk.use='sig';
const now=()=>1_800_000_000_000;
let nonceOverride=null;
const env={GOOGLE_CLIENT_ID:'test-client.apps.googleusercontent.com',GOOGLE_CLIENT_SECRET:'test-secret',
 ASTRAL_AUTH_SESSION_SECRET:'s'.repeat(48),ASTRAL_AUTH_BASE_URL:'https://astral.example'};
const headers={};
const response=()=>({headers:{},setHeader(k,v){this.headers[k]=v;},end(v=''){this.body=v;}});
const fetchImpl=async(url,options={})=>{
 if(String(url).includes('/token')){
  const form=new URLSearchParams(options.body);
  assert.equal(form.get('client_id'),env.GOOGLE_CLIENT_ID);
  assert.equal(form.get('code_verifier').length,64);
  const nonce=state.nonce;
  const claims={iss:'https://accounts.google.com',aud:env.GOOGLE_CLIENT_ID,azp:env.GOOGLE_CLIENT_ID,
   exp:Math.floor(now()/1000)+3600,iat:Math.floor(now()/1000),nonce:nonceOverride||nonce,sub:'google-subject-123',
   email:'person@example.com',email_verified:true,name:'Astral User'};
  const head=Buffer.from(JSON.stringify({alg:'RS256',kid:'test-key',typ:'JWT'})).toString('base64url');
  const payload=Buffer.from(JSON.stringify(claims)).toString('base64url');
  const data=head+'.'+payload;
  const signature=sign('RSA-SHA256',Buffer.from(data),privateKey).toString('base64url');
  return {ok:true,json:async()=>({id_token:data+'.'+signature})};
 }
 if(String(url)=== 'https://www.googleapis.com/oauth2/v3/certs')return {ok:true,json:async()=>({keys:[jwk]})};
 throw new Error('unexpected network request');
};
let state={};let randomCounter=0;
const handler=createGoogleAuthHandler({env,fetchImpl,now,random:(n)=>Buffer.alloc(n,++randomCounter)});
const startRes=response();
await handler({method:'GET',url:'/api/astral-auth-google?action=start',headers:{}},startRes);
assert.equal(startRes.statusCode,303);
const authUrl=new URL(startRes.headers.Location);
assert.equal(authUrl.origin,'https://accounts.google.com');
assert.equal(authUrl.searchParams.get('code_challenge_method'),'S256');
assert.equal(authUrl.searchParams.has('prompt'),false,'default sign-in must allow Google to reuse the active browser session without forcing account selection');
assert.equal(authUrl.searchParams.get('redirect_uri'),env.ASTRAL_AUTH_BASE_URL+'/api/astral-auth-google-callback');
const stateCookie=startRes.headers['Set-Cookie'][0];
const cookieValue=decodeURIComponent(stateCookie.split(';')[0].split('=').slice(1).join('='));
const encoded=cookieValue.split('.')[0];
state=JSON.parse(Buffer.from(encoded,'base64url').toString('utf8'));
assert.equal(authUrl.searchParams.get('code_challenge'),createHash('sha256').update(state.verifier).digest('base64url'));
const callbackRes=response();
await handler({method:'GET',url:'/api/astral-auth-google-callback?action=callback&code=ok&state='+authUrl.searchParams.get('state'),
 headers:{cookie:stateCookie.split(';')[0]}},callbackRes);
assert.equal(callbackRes.statusCode,303);
assert.match(callbackRes.headers.Location,/login=success/);
const sessionCookie=callbackRes.headers['Set-Cookie'][1];
const sessionRequest={headers:{cookie:sessionCookie.split(';')[0]}};
const session=resolveGoogleSession(sessionRequest,env,now);
assert.equal(session.authenticated,true);
assert.equal(session.userId,'google:google-subject-123');
assert.equal(session.email,'person@example.com');
assert.ok(session.expiresAt>now(),'session expiry is expressed in milliseconds for Astral boundary');
const paidBoundary=createPaidSessionBoundary({resolveSession:req=>resolveAstralGoogleSession(req,env),issuer:async input=>({ok:true,userId:input.authenticatedUserId})});
const identityProof=await paidBoundary.issue({request:sessionRequest,input:{authenticatedUserId:'forged-client-user'}});
assert.equal(identityProof.userId,'google:google-subject-123','Google server session must override client-supplied identity');
assert.equal(resolveGoogleSession(sessionRequest,env,()=>now()+9*60*60*1000),null,'expired Astral sessions must be rejected');
assert.equal(resolveGoogleSession({headers:{cookie:'__Host-astral_session=forged'}},env,now),null,'forged session cookies must be rejected');
nonceOverride='wrong-nonce';
const nonceFailure=response();
await handler({method:'GET',url:'/api/astral-auth-google-callback?action=callback&code=second&state='+authUrl.searchParams.get('state'),headers:{cookie:stateCookie.split(';')[0]}},nonceFailure);
assert.match(nonceFailure.headers.Location,/login=failed/,'wrong OIDC nonce must fail closed');
nonceOverride=null;
const landing=fs.readFileSync(new URL('../../home/index.html',import.meta.url),'utf8');
assert.ok(landing.includes('<details id="astral-google-account" class="auth-account">'),'landing account access must be an optional disclosure');
assert.ok(landing.includes('<summary>Google-tili (valinnainen)</summary>'),'account access must be explicitly optional');
assert.ok(landing.includes('id="astral-google-signin"')&&landing.includes('/api/astral-auth-google?action=start'));
assert.ok(landing.includes('Jatka nykyisellä Google-tilillä'));
assert.ok(landing.includes('id="astral-google-select"')&&landing.includes('account=select'));
assert.ok(landing.includes('Valitse toinen Google-tili'));
assert.ok(landing.includes('id="astral-google-signout"')&&landing.includes('action=logout'));
assert.ok(landing.includes('id="astral-google-status"')&&landing.includes('aria-live="polite" hidden'));
assert.ok(!landing.includes('Facebook'));
assert.ok(landing.includes("account.addEventListener('toggle'"),'session check must be tied to opening the optional account disclosure');
assert.ok(landing.includes("error.status=response.status"),'HTTP status must be retained for session-check diagnostics');
assert.ok(landing.includes('Kirjautumisen tilan tarkistus epäonnistui'),'HTTP failures must show a diagnostic message');
assert.ok(landing.includes('Sulje ja avaa valikko yrittääksesi uudelleen.'),'failed checks must be retryable by reopening the account disclosure');
assert.ok(!landing.includes('Tarkistetaan kirjautumista…</span>'),'landing must not show an automatic sign-in status prompt');
const sessionRes=response();
await handler({method:'GET',url:'/api/astral-auth-google?action=session',headers:sessionRequest.headers},sessionRes);
assert.equal(JSON.parse(sessionRes.body).authenticated,true);
const badState=response();
await handler({method:'GET',url:'/api/astral-auth-google-callback?action=callback&code=ok&state=wrong',
 headers:{cookie:stateCookie.split(';')[0]}},badState);
assert.match(badState.headers.Location,/login=failed/);
const logout=response();
await handler({method:'POST',url:'/api/astral-auth-google?action=logout',headers:{origin:env.ASTRAL_AUTH_BASE_URL}},logout);
assert.equal(logout.statusCode,200);
assert.match(logout.headers['Set-Cookie'],/Max-Age=0/);
const wrongOrigin=response();
await handler({method:'POST',url:'/api/astral-auth-google?action=logout',headers:{origin:'https://evil.example'}},wrongOrigin);
assert.equal(wrongOrigin.statusCode,403);
const closed=createGoogleAuthHandler({env:{},fetchImpl,now});
const closedRes=response();
await closed({method:'GET',url:'/?action=start',headers:{}},closedRes);
assert.equal(closedRes.statusCode,503);
console.log('Google OIDC OAuth/PKCE, nonce and signature checks, session expiry, state rejection, logout, landing controls, paid-session identity binding and fail-closed tests PASS');

const selectRes=response();
await handler({method:'GET',url:'/api/astral-auth-google?action=start&account=select',headers:{}},selectRes);
assert.equal(new URL(selectRes.headers.Location).searchParams.get('prompt'),'select_account','explicit alternate-account action must request Google account selection');
