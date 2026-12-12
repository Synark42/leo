'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowUpRight,Compass,Send,X,RotateCcw,Sparkles,UserRound} from 'lucide-react';
import {leoReply,type GuideReply} from './leo-guide';
import './leo-assistant.css';
import LeoHandoff from './leo-handoff';
import LeoLiveConversation,{chatRequest} from './leo-live-conversation';
import type {Conversation} from '../lib/chat-types';
type Trip={id:string;title:string;days:string;price:number;image:string};
type Message=GuideReply & {id:number;role:'assistant'|'user'};
const hello:Message={id:0,role:'assistant',text:'Hey, fellow explorer! I’m Leo. 👋 Mountains, winding roads or a celebration to remember? Tell me what you’re dreaming of, and let’s find your next adventure.'};
const whatsappNumber=process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/\D/g,'')||'';
const whatsappUrl=whatsappNumber?`https://wa.me/${whatsappNumber}?text=${encodeURIComponent('Hi Leo Events & Tours! I’d like help planning a trip or event.')}`:'';
function WhatsAppIcon(){return <svg viewBox="0 0 32 32" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M16.02 3a12.9 12.9 0 0 0-11.2 19.35L3 29l6.82-1.79A12.95 12.95 0 1 0 16.02 3Zm0 23.7a10.7 10.7 0 0 1-5.45-1.49l-.39-.23-4.04 1.06 1.08-3.94-.25-.4a10.76 10.76 0 1 1 9.05 5Zm5.9-8.04c-.33-.16-1.92-.95-2.22-1.05-.3-.11-.52-.16-.73.16-.22.32-.84 1.05-1.03 1.27-.19.21-.38.24-.7.08-.33-.16-1.37-.51-2.6-1.61-.96-.85-1.61-1.91-1.8-2.23-.19-.33-.02-.5.14-.66l.49-.56c.16-.19.21-.32.32-.54.11-.21.06-.4-.02-.56-.09-.16-.73-1.77-1-2.42-.26-.63-.53-.54-.73-.55h-.62c-.22 0-.57.08-.86.4-.3.33-1.14 1.11-1.14 2.72 0 1.6 1.17 3.15 1.33 3.37.16.21 2.3 3.51 5.57 4.92.78.34 1.39.54 1.87.69.78.25 1.49.22 2.05.14.62-.1 1.92-.79 2.19-1.55.27-.76.27-1.41.19-1.55-.08-.13-.3-.21-.62-.37Z"/></svg>}
export default function LeoAssistant({trips}:{trips:Trip[]}){
 const [conversation,setConversation]=useState<Conversation|null>(null),[connectionError,setConnectionError]=useState(''),[checking,setChecking]=useState(false);
 const [handoff,setHandoff]=useState(false),[handoffInterest,setHandoffInterest]=useState('');
 const [open,setOpen]=useState(false),[input,setInput]=useState(''),[messages,setMessages]=useState<Message[]>([hello]);
 const inputRef=useRef<HTMLInputElement>(null),historyRef=useRef<HTMLDivElement>(null),launcherRef=useRef<HTMLButtonElement>(null);
 useEffect(()=>{if(open)inputRef.current?.focus()},[open]);
 useEffect(()=>{if(open&&historyRef.current)historyRef.current.scrollTo({top:historyRef.current.scrollHeight,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})},[messages,open]);
 useEffect(()=>{if(!open)return;let cancelled=false;setChecking(true);chatRequest('/api/live-chat/session').then(d=>{if(!cancelled){setConversation(d.conversation);setConnectionError('')}}).catch(e=>{if(!cancelled)setConnectionError(e.message)}).finally(()=>{if(!cancelled)setChecking(false)});return()=>{cancelled=true}},[open]);
 async function newConversation(){try{await chatRequest('/api/live-chat/session',{action:'new'});setConversation(null);setHandoff(false);setMessages([hello]);setConnectionError('')}catch(e){setConnectionError(e instanceof Error?e.message:'Unable to start a new conversation.')}}
 function close(){setOpen(false);launcherRef.current?.focus()}
 function send(text:string){const value=text.trim().slice(0,500);if(!value)return;if(/\b(agent|human|person|representative|staff)\b|talk to (your |the )?team|connect me|speak to someone/i.test(value)){setInput('');setHandoff(true);return;}setMessages(m=>[...m,{id:Date.now(),role:'user',text:value},{id:Date.now()+1,role:'assistant',...leoReply(value)}]);setInput('');inputRef.current?.focus()}
 function enquire(interest:string){setHandoffInterest(interest);setHandoff(true)}
 return <div className="leo-contact-tools">
 {open&&<section id="leo-chat-panel" className="leo-chat" role="dialog" aria-labelledby="leo-chat-title" onKeyDown={e=>{if(e.key==='Escape')close()}}>
 <div className="leo-chat-header"><div className="leo-bot-avatar"><Compass size={27}/><span/></div><div><h2 id="leo-chat-title">Leo <Sparkles size={13}/></h2><p>{conversation?'Your conversation with the Leo team':'Your adventure starts here'}</p></div><button disabled={!!conversation} aria-label="Start a new chat with Leo" title="Start a new chat" onClick={()=>{setMessages([hello]);setInput('');setHandoff(false);setHandoffInterest('');inputRef.current?.focus()}}><RotateCcw size={16}/></button><button aria-label="Close Leo assistant" onClick={close}><X size={20}/></button></div>
 {conversation?<LeoLiveConversation conversation={conversation} onChange={setConversation} onNew={()=>void newConversation()}/>:handoff?<LeoHandoff initialInterest={handoffInterest} onBack={()=>setHandoff(false)} onConnected={setConversation}/>:<>
 {connectionError&&<p className="leo-chat-connection" role="status">{connectionError}</p>}
 <div className="leo-chat-history" ref={historyRef} role="log" aria-live="polite" aria-relevant="additions" aria-label="Conversation with Leo">
 <div className="leo-chat-date">A LITTLE INSPIRATION, A NEW ADVENTURE</div>
 {messages.map(m=><div key={m.id} className={`leo-message ${m.role}`}><span className="leo-message-name">{m.role==='assistant'?'LEO':'YOU'}</span><p>{m.text}</p>{m.trips&&<div className="leo-chat-trips">{m.trips.map(id=>{const t=trips.find(t=>t.id===id);return t?<button key={id} className="leo-chat-trip" onClick={()=>enquire(t.title)}><img src={t.image} alt={t.title}/><span><strong>{t.title}</strong><small>{t.days} · from ₹{t.price.toLocaleString('en-IN')}</small></span><ArrowUpRight size={17}/></button>:null})}</div>}{m.enquiry&&<button className="leo-chat-enquiry" onClick={()=>enquire(m.enquiry!)}>Connect with the team <ArrowUpRight size={14}/></button>}</div>)}
 </div>
 <div className="leo-chat-bottom"><div className="leo-chat-prompts">{['Find an adventure','A relaxed escape','Plan an event'].map(p=><button key={p} onClick={()=>send(p)}>{p}</button>)}</div><form onSubmit={e=>{e.preventDefault();send(input)}}><input ref={inputRef} aria-label="Message Leo" maxLength={500} value={input} onChange={e=>setInput(e.target.value)} placeholder="Where shall we go next?" autoComplete="off"/><button type="submit" aria-label="Send message to Leo" disabled={!input.trim()}><Send size={18}/></button></form><button className="leo-real-agent" disabled={checking} onClick={()=>setHandoff(true)}><UserRound size={15}/>Connect to a real agent <ArrowUpRight size={14}/></button><p>Guided preview · Sample trips and prices.</p></div>
 </>}
 </section>}
 <div className="leo-floating-actions">{whatsappUrl&&<a className="leo-whatsapp" href={whatsappUrl} target="_blank" rel="noopener noreferrer" aria-label="Chat with Leo Events and Tours on WhatsApp"><span className="leo-float-label">Chat on WhatsApp</span><WhatsAppIcon/></a>}<button ref={launcherRef} className={`leo-chat-launcher ${open?'is-open':''}`} aria-label={open?'Close Leo adventure assistant':'Ask Leo, your adventure assistant'} aria-expanded={open} aria-controls={open?'leo-chat-panel':undefined} onClick={()=>open?close():setOpen(true)}><span className="leo-float-label">Ask Leo <span>Adventure starts here</span></span>{open?<X size={25}/>:<><Compass size={29}/><span className="leo-launcher-spark">✦</span></>}</button></div>
 </div>
}
