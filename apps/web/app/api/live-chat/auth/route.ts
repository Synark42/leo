import {NextRequest} from 'next/server';
import {staff,ChatError,checkOrigin,config,cookieOptions,failure,jsonBody,limit,reply,uuid} from '../../../../lib/chat-server';
export const runtime='nodejs';
async function authCall(path:string,body:unknown,token?:string){const c=config();const r=await fetch(`${c.url}/auth/v1/${path}`,{method:'POST',headers:{apikey:c.anon,'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},body:JSON.stringify(body),signal:AbortSignal.timeout(12000),cache:'no-store'});if(!r.ok)throw new ChatError('Unable to sign in. Check your credentials or authenticator code.',401);return r.json()}
export async function GET(request:NextRequest){try{return reply({agent:await staff(request)})}catch(e){return failure(e)}}
export async function POST(request:NextRequest){try{const body=await jsonBody(request);limit(request,'agent-login',8);config();
 if(body.action==='verify'){
  const pending=request.cookies.get('leo-agent-mfa')?.value;if(!pending)throw new ChatError('Sign in again to verify your authenticator.',401);
  const c=config(),u=await fetch(`${c.url}/auth/v1/user`,{headers:{apikey:c.anon,Authorization:`Bearer ${pending}`},cache:'no-store',signal:AbortSignal.timeout(10000)});if(!u.ok)throw new ChatError('Please sign in again.',401);const user=await u.json();const factor=uuid(body.factorId);if(!user.factors?.some((f:{id:string;status:string;factor_type:string})=>f.id===factor&&f.status==='verified'&&f.factor_type==='totp')||typeof body.code!=='string'||!/^\d{6}$/.test(body.code))throw new ChatError('Enter your six-digit authenticator code.');
  const challenge=await authCall(`factors/${factor}/challenge`,{},pending);const verified=await authCall(`factors/${factor}/verify`,{challenge_id:challenge.id,code:body.code},pending);
  const profile=await staff(new NextRequest(request.url,{headers:{cookie:`leo-agent=${verified.access_token}`}}));const response=reply({agent:profile});response.cookies.set('leo-agent',verified.access_token,cookieOptions(Math.min(Number(verified.expires_in)||3600,3600)));response.cookies.set('leo-agent-mfa','',cookieOptions(0));return response;
 }
 if(typeof body.email!=='string'||body.email.length>200||typeof body.password!=='string'||body.password.length>1000)throw new ChatError('Enter your work email and password.');
 const auth=await authCall('token?grant_type=password',{email:body.email.trim(),password:body.password});if(typeof auth.access_token!=='string')throw new ChatError('Invalid sign-in response.',401);
 await staff(new NextRequest(request.url,{headers:{cookie:`leo-agent=${auth.access_token}`}}),true);
 const factor=auth.user?.factors?.find((f:{status:string;factor_type:string})=>f.status==='verified'&&f.factor_type==='totp');if(!factor)throw new ChatError('Enroll a TOTP authenticator on your staff account before using this inbox. Contact your administrator.',403);
 const response=reply({mfaRequired:true,factorId:factor.id});response.cookies.set('leo-agent-mfa',auth.access_token,cookieOptions(300));return response;
 }catch(e){return failure(e)}}
export async function DELETE(request:NextRequest){try{checkOrigin(request);const response=reply({signedOut:true});response.cookies.set('leo-agent','',cookieOptions(0));response.cookies.set('leo-agent-mfa','',cookieOptions(0));return response}catch(e){return failure(e)}}
