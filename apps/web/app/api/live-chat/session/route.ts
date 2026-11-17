import {randomBytes} from 'node:crypto';
import {NextRequest} from 'next/server';
import {ChatError,config,cookieOptions,db,failure,hash,jsonBody,limit,messages,reply,sessionFields,uuid} from '../../../../lib/chat-server';
import {validateIntake,type ChatSession} from '../../../../lib/chat-types';
export const runtime='nodejs';
function token(request:NextRequest){const value=request.cookies.get('leo-customer-chat')?.value;return value&&/^[0-9a-f]{64}$/.test(value)?value:null}
async function find(request:NextRequest){const t=token(request);if(!t)return null;const rows=await db<ChatSession[]>(`chat_sessions?token_hash=eq.${hash(t)}&expires_at=gt.${encodeURIComponent(new Date().toISOString())}&select=${sessionFields}&limit=1`);return rows[0]||null}
export async function GET(request:NextRequest){try{config();limit(request,'customer-read',120);const session=await find(request);const response=reply({conversation:session?{session,messages:await messages(session.id)}:null});if(!session)response.cookies.set('leo-customer-chat',randomBytes(32).toString('hex'),cookieOptions(604800));return response}catch(e){return failure(e)}}
export async function POST(request:NextRequest){try{const body=await jsonBody(request);config();limit(request,'customer-write',25);const t=token(request);if(!t)throw new ChatError('Please reopen the chat to establish a secure session.',409);let session=await find(request);
 if(body.action==='create'){
  if(body.consent!==true)throw new ChatError('Please agree to share your details with the Leo team.');
  if(session)return reply({conversation:{session,messages:await messages(session.id)}});
  let d;try{d=validateIntake(body.details)}catch(e){throw new ChatError(e instanceof Error?e.message:'Check your details.')}
  limit(request,'customer-create',5);
  try{await db('chat_sessions','POST',{token_hash:hash(t),name:d.name,phone:d.phone,interest:d.interest,preferred_dates:d.dates,people:Number(d.people),note:d.note})}catch(e){const existing=await find(request);if(!existing)throw e}
  session=await find(request);if(!session)throw new ChatError('Could not create the conversation. Please retry.',503);
 }else if(body.action==='message'){
  if(!session)throw new ChatError('No active conversation. Please request an agent first.',404);
  if(typeof body.text!=='string'||!body.text.trim()||body.text.length>2000)throw new ChatError('Enter a message up to 2,000 characters.');
  await db('rpc/chat_customer_message','POST',{p_hash:hash(t),p_id:uuid(body.messageId),p_body:body.text.trim()});session=await find(request);
 }else if(body.action==='new'){
  if(session&&session.status!=='closed')throw new ChatError('Your conversation is still open. Continue it here.',409);
  const response=reply({conversation:null});response.cookies.set('leo-customer-chat',randomBytes(32).toString('hex'),cookieOptions(604800));return response;
 }else throw new ChatError('Unknown chat action.');
 return reply({conversation:session?{session,messages:await messages(session.id)}:null});
 }catch(e){return failure(e)}}
