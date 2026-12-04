import {createGoogleAuthHandler} from '../experiments/AI-BRIDGE01A/google-auth.mjs';

const handler=createGoogleAuthHandler();
export default async function astralGoogleCallback(req,res){
 const incoming=new URL(req.url||'/', 'https://astral.invalid');
 incoming.searchParams.set('action','callback');
 return handler({method:req.method,headers:req.headers,url:incoming.pathname+incoming.search},res);
}
