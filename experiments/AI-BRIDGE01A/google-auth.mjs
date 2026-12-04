import { createHmac, randomBytes, createPublicKey, verify as verifySignature, timingSafeEqual, createHash } from 'node:crypto';

const SESSION_COOKIE='__Host-astral_session';
const STATE_COOKIE='__Host-astral_google_state';
const SESSION_TTL=8*60*60;
const STATE_TTL=10*60;
const GOOGLE_AUTH='https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN='https://oauth2.googleapis.com/token';
const GOOGLE_JWKS='https://www.googleapis.com/oauth2/v3/certs';

const b64=value=>Buffer.from(value).toString('base64url');
const unb64=value=>Buffer.from(value,'base64url').toString('utf8');
const safeEqual=(a,b)=>{const x=Buffer.from(String(a));const y=Buffer.from(String(b));return x.length===y.length && timingSafeEqual(x,y);};

function parseCookies(header=''){
 const out=Object.create(null);
 for(const part of String(header).split(';')){
  const i=part.indexOf('=');
  if(i>0){const k=part.slice(0,i).trim();try{out[k]=decodeURIComponent(part.slice(i+1).trim());}catch{}}
 }
 return out;
}
function sign(value,secret){return createHmac('sha256',secret).update(value).digest('base64url');}
function pack(value,secret){const body=b64(JSON.stringify(value));return body+'.'+sign(body,secret);}
function unpack(value,secret){
 if(typeof value!=='string')return null;
 const i=value.lastIndexOf('.');
 if(i<1)return null;
 const body=value.slice(0,i);
 if(!safeEqual(sign(body,secret),value.slice(i+1)))return null;
 try{return JSON.parse(unb64(body));}catch{return null;}
}
function cookie(name,value,maxAge){
 return name+'='+encodeURIComponent(value)+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+maxAge;
}
function clearCookie(name){return name+'=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0';}
function json(res,status,body){
 res.statusCode=status;
 res.setHeader('Content-Type','application/json; charset=utf-8');
 res.setHeader('Cache-Control','no-store, max-age=0');
 res.setHeader('Pragma','no-cache');
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Referrer-Policy','no-referrer');
 res.end(JSON.stringify(body));
}
function redirect(res,url,cookies=[]){
 res.statusCode=303;res.setHeader('Location',url);
 res.setHeader('Cache-Control','no-store, max-age=0');
 res.setHeader('Set-Cookie',cookies);res.end();
}
function config(env){
 const clientId=env.GOOGLE_CLIENT_ID;
 const clientSecret=env.GOOGLE_CLIENT_SECRET;
 const sessionSecret=env.ASTRAL_AUTH_SESSION_SECRET;
 const base=env.ASTRAL_AUTH_BASE_URL;
 if(!clientId||!clientSecret||!sessionSecret||Buffer.byteLength(sessionSecret)<32||!base)return null;
 let parsed;
 try{parsed=new URL(base);}catch{return null;}
 if(parsed.protocol!=='https:' && parsed.hostname!=='localhost')return null;
 if(parsed.pathname!=='/'||parsed.search||parsed.hash)return null;
 return {clientId,clientSecret,sessionSecret,base:parsed.origin,redirectUri:parsed.origin+'/api/astral-auth-google-callback'};
}
async function verifyGoogleIdToken(idToken,{clientId,nonce,fetchImpl,now}){
 const parts=String(idToken||'').split('.');
 if(parts.length!==3)throw new Error('invalid-id-token');
 let header,claims;
 try{header=JSON.parse(unb64(parts[0]));claims=JSON.parse(unb64(parts[1]));}catch{throw new Error('invalid-id-token');}
 if(header.alg!=='RS256'||typeof header.kid!=='string')throw new Error('invalid-id-token');
 const response=await fetchImpl(GOOGLE_JWKS,{headers:{Accept:'application/json'}});
 if(!response.ok)throw new Error('google-keys-unavailable');
 const jwks=await response.json();
 const jwk=(jwks.keys||[]).find(k=>k.kid===header.kid&&k.kty==='RSA'&&k.alg==='RS256'&&k.use==='sig');
 if(!jwk)throw new Error('unknown-google-key');
 const key=createPublicKey({key:jwk,format:'jwk'});
 const signed=Buffer.from(parts[0]+'.'+parts[1]);
 const signature=Buffer.from(parts[2],'base64url');
 if(!verifySignature('RSA-SHA256',signed,key,signature))throw new Error('invalid-id-token-signature');
 const seconds=Math.floor(now()/1000);
 const issuer=['accounts.google.com','https://accounts.google.com'];
 const aud=Array.isArray(claims.aud)?claims.aud:[claims.aud];
 if(!issuer.includes(claims.iss)||!aud.includes(clientId)||(claims.azp&&claims.azp!==clientId)||
  !Number.isSafeInteger(claims.exp)||claims.exp<=seconds||
  !Number.isSafeInteger(claims.iat)||claims.iat>seconds+60||
  claims.nonce!==nonce||typeof claims.sub!=='string'||!claims.sub||
  claims.email_verified!==true||typeof claims.email!=='string')throw new Error('invalid-google-claims');
 return claims;
}

export function resolveGoogleSession(request,env=process.env,now=Date.now){
 const cfg=config(env);if(!cfg)return null;
 const token=parseCookies(request?.headers?.cookie||'')[SESSION_COOKIE];
 const session=unpack(token,cfg.sessionSecret);
 if(!session||session.iss!=='astral'||typeof session.userId!=='string'||
  !session.userId.startsWith('google:')||!Number.isSafeInteger(session.expiresAt)||
  session.expiresAt<=Math.floor(now()/1000)||typeof session.email!=='string')return null;
 return Object.freeze({authenticated:true,userId:session.userId,email:session.email,
  name:typeof session.name==='string'?session.name:'',expiresAt:session.expiresAt*1000});
}

export function createGoogleAuthHandler({env=process.env,fetchImpl=globalThis.fetch,now=Date.now,random=randomBytes}={}){
 return async function googleAuthHandler(req,res){
  const cfg=config(env);
  if(!cfg)return json(res,503,{error:'google_auth_not_configured'});
  const method=String(req.method||'GET').toUpperCase();
  const requestUrl=new URL(req.url||'/',cfg.base);
  const action=String(requestUrl.searchParams.get('action')||'');
  if(action==='start'&&method==='GET'){
   const state=random(32).toString('base64url'),nonce=random(32).toString('base64url'),verifier=random(48).toString('base64url');
   const pkce=createHash('sha256').update(verifier).digest('base64url');
   const stateValue=pack({state,nonce,verifier,expiresAt:Math.floor(now()/1000)+STATE_TTL},cfg.sessionSecret);
   const target=new URL(GOOGLE_AUTH);
   target.searchParams.set('client_id',cfg.clientId);target.searchParams.set('redirect_uri',cfg.redirectUri);
   target.searchParams.set('response_type','code');target.searchParams.set('scope','openid email profile');
   target.searchParams.set('state',state);target.searchParams.set('nonce',nonce);
   target.searchParams.set('code_challenge',pkce);target.searchParams.set('code_challenge_method','S256');
   // Default flow reuses Google's active browser session when available.
   // Explicit alternate-account choice asks Google to show its account selector.
   if(requestUrl.searchParams.get('account')==='select')target.searchParams.set('prompt','select_account');
   return redirect(res,target.toString(),[cookie(STATE_COOKIE,stateValue,STATE_TTL)]);
  }
  if(action==='callback'&&method==='GET'){
   const q=new URL(req.url||'/',cfg.base).searchParams;
   const stateData=unpack(parseCookies(req.headers?.cookie||'')[STATE_COOKIE],cfg.sessionSecret);
   const clear=clearCookie(STATE_COOKIE);
   if(q.get('error')||!stateData||stateData.expiresAt<=Math.floor(now()/1000)||
    !q.get('state')||!safeEqual(q.get('state'),stateData.state)||!q.get('code'))
    return redirect(res,cfg.base+'/?login=failed',[clear]);
   try{
    const body=new URLSearchParams({code:q.get('code'),client_id:cfg.clientId,client_secret:cfg.clientSecret,
     redirect_uri:cfg.redirectUri,grant_type:'authorization_code',code_verifier:stateData.verifier});
    const tokenResponse=await fetchImpl(GOOGLE_TOKEN,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded',Accept:'application/json'},body});
    if(!tokenResponse.ok)throw new Error('google-token-exchange-failed');
    const tokens=await tokenResponse.json();
    const claims=await verifyGoogleIdToken(tokens.id_token,{clientId:cfg.clientId,nonce:stateData.nonce,fetchImpl,now});
    const issued=Math.floor(now()/1000),expiresAt=issued+SESSION_TTL;
    const session=pack({iss:'astral',userId:'google:'+claims.sub,email:claims.email,
     name:typeof claims.name==='string'?claims.name:'',issuedAt:issued,expiresAt},cfg.sessionSecret);
    return redirect(res,cfg.base+'/?login=success',[clear,cookie(SESSION_COOKIE,session,SESSION_TTL)]);
   }catch{
    return redirect(res,cfg.base+'/?login=failed',[clear]);
   }
  }
  if(action==='session'&&method==='GET'){
   const session=resolveGoogleSession(req,env,now);
   return json(res,200,{authenticated:!!session,user:session?{id:session.userId,email:session.email,name:session.name}:null});
  }
  if(action==='logout'&&method==='POST'){
   const origin=req.headers?.origin;
   if(origin!==cfg.base)return json(res,403,{error:'origin_not_allowed'});
   return jsonWithCookie(res,200,{ok:true},clearCookie(SESSION_COOKIE));
  }
  if(action==='start'||action==='callback'||action==='session'||action==='logout'){
   res.setHeader('Allow',action==='logout'?'GET, POST':'GET');
   return json(res,405,{error:'method_not_allowed'});
  }
  return json(res,404,{error:'not_found'});
 };
}
function jsonWithCookie(res,status,body,setCookie){
 res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');
 res.setHeader('Cache-Control','no-store, max-age=0');res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Set-Cookie',setCookie);res.end(JSON.stringify(body));
}
