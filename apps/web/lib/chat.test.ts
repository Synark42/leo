import {test} from 'node:test';
import assert from 'node:assert/strict';
import {NextRequest} from 'next/server';
import {validateIntake} from './chat-types';
import {agent,checkOrigin,jsonBody,ChatError} from './chat-server';
const intake={name:' Demo Traveller ',phone:'+91 90000 00000',interest:' Spiti ',dates:'',people:'2',note:''};
test('intake trims fields and rejects malformed or oversized contact data',()=>{assert.equal(validateIntake(intake).name,'Demo Traveller');for(const bad of [{...intake,phone:'-------'},{...intake,people:'1.5'},{...intake,name:' '},{...intake,note:'x'.repeat(601)},null])assert.throws(()=>validateIntake(bad));});
test('mutating requests require same-site origin',()=>{const good=new NextRequest('http://localhost:3000/api/live-chat/session',{method:'POST',headers:{origin:'http://localhost:3000'}});assert.doesNotThrow(()=>checkOrigin(good));assert.throws(()=>checkOrigin(new NextRequest(good.url,{method:'POST',headers:{origin:'https://other.example'}})),(e:unknown)=>e instanceof ChatError&&e.status===403)});
test('request reader caps body size, including chunked bodies',async()=>{const request=new NextRequest('http://localhost:3000/api/live-chat/session',{method:'POST',headers:{origin:'http://localhost:3000'},body:JSON.stringify({text:'x'.repeat(13000)})});await assert.rejects(jsonBody(request),(e:unknown)=>e instanceof ChatError&&e.status===413)});
test('agent access checks role and MFA even when auth token resolves to a user',async()=>{
 const savedFetch=globalThis.fetch;const env={...process.env};process.env.NEXT_PUBLIC_SUPABASE_URL='https://synthetic.supabase.co';process.env.SUPABASE_SERVICE_ROLE_KEY='test-server-key';process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY='test-anon';let role='sales';
 globalThis.fetch=async(input)=>new Response(JSON.stringify(String(input).endsWith('/auth/v1/user')?{id:'00000000-0000-0000-0000-000000000001'}:[{id:'00000000-0000-0000-0000-000000000001',display_name:'Demo Agent',role}]),{status:200});
 const req=(aal:string)=>new NextRequest('http://localhost:3000/api/live-chat/agent',{headers:{cookie:`leo-agent=head.${Buffer.from(JSON.stringify({aal})).toString('base64url')}.signature`}});
 try{await assert.rejects(agent(req('aal1')),(e:unknown)=>e instanceof ChatError&&e.status===403);assert.equal((await agent(req('aal2'))).display_name,'Demo Agent');role='customer';await assert.rejects(agent(req('aal2')),(e:unknown)=>e instanceof ChatError&&e.status===403);await assert.rejects(agent(new NextRequest('http://localhost:3000/api/live-chat/agent')),(e:unknown)=>e instanceof ChatError&&e.status===401)}finally{globalThis.fetch=savedFetch;for(const k of ['NEXT_PUBLIC_SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY','NEXT_PUBLIC_SUPABASE_ANON_KEY']){if(env[k]===undefined)delete process.env[k];else process.env[k]=env[k]}}
});
