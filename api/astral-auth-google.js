import {createGoogleAuthHandler} from '../experiments/AI-BRIDGE01A/google-auth.mjs';

// Google sign-in only. No AI provider or payment route is enabled here.
const handler=createGoogleAuthHandler();
export default async function astralGoogleAuth(req,res){return handler(req,res);}
