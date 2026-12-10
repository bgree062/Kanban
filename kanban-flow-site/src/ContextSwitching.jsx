import React, {useCallback, useEffect, useMemo, useState} from 'react';
import './context-switching.css';

const API=import.meta.env.VITE_SUPABASE_URL;
const KEY=import.meta.env.VITE_SUPABASE_ANON_KEY;
const configured=Boolean(API&&KEY&&API.startsWith('https://'));
const labels=['Numbers','Letters','Alternating pairs'];
const LOCAL_KEY='kfl-context-switching-device-id';
function deviceId(){let id=localStorage.getItem(LOCAL_KEY);if(!id){id=crypto.randomUUID();localStorage.setItem(LOCAL_KEY,id)}return id}
async function rpc(fn,data){if(!configured)throw Error('Workshop results database is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to the main site Vercel project.');
 const r=await fetch(`${API.replace(/\/$/,'')}/rest/v1/rpc/${fn}`,{method:'POST',headers:{'apikey':KEY,'Authorization':`Bearer ${KEY}`,'Content-Type':'application/json'},body:JSON.stringify(data)});
 const text=await r.text();let json;try{json=JSON.parse(text)}catch{json=null}
 if(!r.ok)throw Error(json?.message||`Database request failed (${r.status})`);
 return json;
}
const sessionFromUrl=()=>new URLSearchParams(window.location.search).get('cs')?.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,12)||'';
function formatNum(value){return new Intl.NumberFormat().format(value||0)}
export default function ContextSwitching(){
 const [code,setCode]=useState(sessionFromUrl);
 const [hostKey,setHostKey]=useState(()=>sessionFromUrl()?localStorage.getItem(`kfl-cs-host-${sessionFromUrl()}`)||'':'');
 const [inputCode,setInputCode]=useState('');
 const [values,setValues]=useState(['','','']);
 const [submitted,setSubmitted]=useState(false);
 const [results,setResults]=useState(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [copied,setCopied]=useState(false);
 const [seconds,setSeconds]=useState(60);
 const [timerRunning,setTimerRunning]=useState(false);
 const [round,setRound]=useState(0);
 const joinUrl=code?`${window.location.origin}/?cs=${encodeURIComponent(code)}#context-switching`:'';
 const qrUrl=joinUrl?`https://api.qrserver.com/v1/create-qr-code/?size=360x360&margin=12&format=png&data=${encodeURIComponent(joinUrl)}`:'';
 const start=async()=>{setError('');setBusy(true);try{const a=await rpc('cs_create_session',{});const c=a.code;localStorage.setItem(`kfl-cs-host-${c}`,a.host_key);setHostKey(a.host_key);setCode(c);history.replaceState(null,'',`?cs=${encodeURIComponent(c)}#context-switching`);setResults(null);setSubmitted(false)}catch(e){setError(e.message)}finally{setBusy(false)}};
 const join=()=>{const c=inputCode.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,12);if(!c){setError('Enter the session code shown by the facilitator.');return}setCode(c);setHostKey(localStorage.getItem(`kfl-cs-host-${c}`)||'');setError('');setSubmitted(false);history.replaceState(null,'',`?cs=${encodeURIComponent(c)}#context-switching`)};
 const load=useCallback(async()=>{if(!code||!hostKey)return;try{setResults(await rpc('cs_get_results',{p_code:code,p_host_key:hostKey}));setError('')}catch(e){setError(e.message)}},[code,hostKey]);
 useEffect(()=>{if(!code||!hostKey)return;load();const id=setInterval(load,3500);return()=>clearInterval(id)},[code,hostKey,load]);
 useEffect(()=>{if(!timerRunning)return;const id=setInterval(()=>setSeconds(s=>Math.max(0,s-1)),1000);return()=>clearInterval(id)},[timerRunning]);
 useEffect(()=>{if(seconds===0)setTimerRunning(false)},[seconds]);
 const nums=values.map(v=>Number(v));
 const valid=values.every(v=>v!==''&&Number.isInteger(Number(v))&&Number(v)>=0&&Number(v)<=200);
 const send=async()=>{if(!valid){setError('Enter whole-number counts between 0 and 200 for each round.');return}setBusy(true);setError('');try{await rpc('cs_submit_result',{p_code:code,p_device_id:deviceId(),p_numbers:nums[0],p_letters:nums[1],p_pairs:nums[2]});setSubmitted(true)}catch(e){setError(e.message)}finally{setBusy(false)}};
 const average=results?.averages||{};
 const sample=results?.count||0;
 const conservative=Math.min(average.numbers||0,average.letters||0);
 const mixed=average.pairs||0;
 const difference=conservative?((mixed/conservative-1)*100):null;
 const labelsRound=['Round 1 · Numbers','Round 2 · Letters','Round 3 · Alternate'];
 return <div className="cs-page"><section className="cs-hero"><div className="cs-width"><span className="cs-eyebrow">KANBAN FLOW LAB · HANDS-ON LEADERSHIP CHALLENGE</span><h1>Context Switching <em>&amp; the Brain</em></h1><p>Experience what happens when your attention moves between tasks. Then compare your results with the room and discuss what this means for focus, quality, and flow.</p><div className="cs-actions"><a href="#home">← Back to Kanban Flow Lab</a><a href="#data-and-story">Explore flow metrics →</a></div></div></section>
 <div className="cs-width cs-content">
 <section className="cs-panel"><h2>Try the three-round experiment</h2><p>Use paper and a pen. Each round lasts <strong>60 seconds</strong>. Record only correctly completed entries. Work as quickly as you comfortably can without sacrificing accuracy.</p><div className="cs-rounds">
 <div><strong>1. Numbers</strong><p>Write 1–10 repeatedly for one minute. Count each correctly written number.</p></div>
 <div><strong>2. Letters</strong><p>Write A–Z repeatedly for one minute. Count each correctly written letter.</p></div>
 <div><strong>3. Switching</strong><p>Write 1-A, 2-B, 3-C… up to 10-J, then repeat. Count each correctly completed number–letter <em>pair</em>.</p></div>
 </div><div className="cs-timer"><span>{labelsRound[round]}</span><strong aria-live="off">{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')}</strong><div className="cs-timer-buttons"><button type="button" onClick={()=>setTimerRunning(x=>!x)}>{timerRunning?'Pause timer':'Start timer'}</button><button type="button" onClick={()=>{setTimerRunning(false);setSeconds(60);setRound(x=>(x+1)%3)}}>Next round · Reset</button></div></div><p className="cs-note">The two single-task rounds and the alternating round involve different writing demands. This is a classroom illustration, not a controlled measure of cognitive switching cost or an individual performance test.</p></section>
 {!code?<section className="cs-panel"><h2>Join your workshop</h2><p>Scan the projected QR code or enter the code your facilitator displays.</p><div className="cs-inputline"><input aria-label="Workshop code" placeholder="Session code" value={inputCode} onChange={e=>setInputCode(e.target.value)}/><button onClick={join}>Join session</button></div><details className="cs-host-start"><summary>Facilitator: start a group session</summary><p>Create a private code and project the QR image. Participants submit counts anonymously; your screen shows room averages.</p><button disabled={busy||!configured} onClick={start}>Create workshop session</button>{!configured&&<p className="cs-warning">Database configuration required before live collection works. See setup instructions in the download package.</p>}</details></section>:hostKey?<section className="cs-panel"><div className="cs-project-head"><div><span className="cs-eyebrow">FACILITATOR DISPLAY</span><h2>Room results · {code}</h2><p>Ask participants to scan the QR code and enter their three round counts. Results refresh automatically.</p></div><div className="cs-qr"><img src={qrUrl} alt={`QR code to join session ${code}`}/><strong>{code}</strong><button className="cs-quiet" onClick={async()=>{try{await navigator.clipboard.writeText(joinUrl);setCopied(true)}catch{setError('Copy the address from your browser instead.')}}}>{copied?'Link copied':'Copy join link'}</button></div></div>
 <div className="cs-kpi"><div><span>Submissions</span><strong>{formatNum(sample)}</strong></div><div><span>Number entries / min</span><strong>{formatNum(average.numbers)}</strong></div><div><span>Letter entries / min</span><strong>{formatNum(average.letters)}</strong></div><div><span>Mixed pairs / min</span><strong>{formatNum(average.pairs)}</strong></div></div>
 {sample?<><div className="cs-bars">{[{title:'Numbers',value:average.numbers||0},{title:'Letters',value:average.letters||0},{title:'Alternating pairs',value:average.pairs||0}].map(({title,value})=><div className="cs-bar-row" key={title}><span>{title}</span><div className="cs-bar-rail"><div style={{width:`${100*value/Math.max(1,average.numbers||0,average.letters||0,average.pairs||0)}%`}}/></div><b>{Math.round(value*10)/10}</b></div>)}</div>
 <div className="cs-insight"><strong>What does the comparison suggest?</strong><p>The average alternating-pair count is {Math.round(mixed*10)/10} per minute, compared with a conservative single-task baseline of {Math.round(conservative*10)/10} items per minute. {difference===null?'':`That is ${Math.round(Math.abs(difference))}% ${difference<0?'lower':'higher'} as a descriptive comparison.`} Because a pair contains two entries and the task structure changes, this difference cannot be attributed solely to context switching.</p></div></>:<p className="cs-empty">Waiting for the first anonymous submission. Keep this page open on the projector.</p>}
 <div className="cs-discuss"><h3>Debrief together</h3><ol><li>Which round felt easier or harder, and why?</li><li>What happened to accuracy, concentration, or frustration?</li><li>Where do frequent interruptions occur in our real work?</li></ol><p><strong>Three takeaways:</strong> Attention is limited; interruptions create coordination and reorientation costs; limiting simultaneous work creates more opportunities to finish.</p></div>
 <button className="cs-quiet" onClick={load}>Refresh results now</button></section>:<section className="cs-panel"><span className="cs-eyebrow">PARTICIPANT · ROOM {code}</span><h2>Share your results</h2><p>Enter the number of correctly completed entries in each 60-second round. No name or email is collected. Please submit once per device; resubmitting updates your previous numbers.</p>
 <div className="cs-result-inputs">{labels.map((l,i)=><label key={l}><span>{l}{i===2?' (complete pairs)':' (individual entries)'}</span><input type="number" min="0" max="200" step="1" inputMode="numeric" value={values[i]} onChange={e=>setValues(old=>old.map((v,j)=>j===i?e.target.value:v))} placeholder="0"/></label>)}</div><button disabled={!valid||busy||!configured} onClick={send}>{busy?'Submitting…':submitted?'Update my results':'Submit my results'}</button>{submitted&&<p className="cs-success" role="status">Your counts were received. The facilitator's dashboard will update shortly.</p>}{!configured&&<p className="cs-warning">Live results have not been configured on this website yet.</p>}</section>}
 {error&&<p className="cs-warning" role="alert">{error}</p>}
 <section className="cs-footer"><h2>What does this mean for leaders?</h2><p>Switching attention can create hidden effort. Rather than treating these classroom counts as proof, use your experience to ask where your team is losing focus—and which small changes might help. <strong>Stop starting. Start finishing.</strong></p><p><a href="https://kanbanflowlab.com">kanbanflowlab.com</a> · Leadership through experimentation</p></section>
 </div></div>;
}
