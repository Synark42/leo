export type Intake={name:string;phone:string;interest:string;dates:string;people:string;note:string};
export type ChatSession={id:string;name:string;phone?:string;interest:string;preferred_dates?:string;people?:number;note?:string;status:'waiting'|'active'|'closed';agent_id:string|null;created_at:string;updated_at:string};
export type ChatMessage={id:string;sender:'customer'|'agent'|'system';body:string;created_at:string};
export type Conversation={session:ChatSession;messages:ChatMessage[]};
export function validateIntake(value:unknown):Intake {
 if(!value||typeof value!=='object')throw new Error('Enter your contact and trip details.');
 const v=value as Record<string,unknown>, result={} as Intake;
 const limits={name:80,phone:25,interest:160,dates:80,people:5,note:600};
 for(const key of Object.keys(limits) as (keyof Intake)[]){if(typeof v[key]!=='string'||(v[key] as string).length>limits[key])throw new Error('Check your details and field lengths.');result[key]=(v[key] as string).trim()}
 if(!result.name||!result.interest||!/^[+0-9() .-]+$/.test(result.phone)||!/^[0-9]{7,15}$/.test(result.phone.replace(/\D/g,'')))throw new Error('Enter a name, destination and valid contact number.');
 const n=Number(result.people);if(!Number.isInteger(n)||n<1||n>10000)throw new Error('Enter a group size between 1 and 10,000.');
 return result;
}
