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
// Descriptive exercise calculation, not a controlled cognitive switching-cost measure.
// If a number takes 60/N seconds and a letter takes 60/L seconds, their combined
// no-switch pair rate is 1 / (1/N + 1/L) = N*L/(N+L) pairs per minute.
function switchingEstimate(numbers,letters,pairs){
 const n=Number(numbers),l=Number(letters),p=Number(pairs);
 if(!Number.isFinite(n)||!Number.isFinite(l)||!Number.isFinite(p)||n<=0||l<=0||p<0)return null;
 const expected=n*l/(n+l);
 return {expected, observed:p, percentage:Math.max(0,Math.min(100,(1-p/expected)*100)),isAbove:p>expected};
}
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
 const landingUrl=`${window.location.origin}/#context-switching`;
 const joinUrl=code?`${window.location.origin}/?cs=${encodeURIComponent(code)}#context-switching`:landingUrl;
 const qrUrl=`https://api.qrserver.com/v1/create-qr-code/?size=360x360&margin=12&format=png&data=${encodeURIComponent(joinUrl)}`;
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
 const groupEstimate=sample?switchingEstimate(average.numbers,average.letters,average.pairs):null;
 const personalEstimate=valid?switchingEstimate(nums[0],nums[1],nums[2]):null;
 const labelsRound=['Round 1 · Numbers','Round 2 · Letters','Round 3 · Alternate'];
 return <div className="cs-page"><section className="cs-hero"><div className="cs-width"><span className="cs-eyebrow">KANBAN FLOW LAB · HANDS-ON LEADERSHIP CHALLENGE</span><h1>Context Switching <em>&amp; the Brain</em></h1><p>Experience what happens when your attention moves between tasks. Then compare your results with the room and discuss what this means for focus, quality, and flow.</p><div className="cs-actions"><a href="#home">← Back to Kanban Flow Lab</a><a href="#data-and-story">Explore flow metrics →</a></div></div></section>
 <div className="cs-width cs-content">
 <section className="cs-panel cs-entry-panel"><div className="cs-entry-copy"><span className="cs-eyebrow">SCAN TO JOIN · ENTER YOUR RESULTS</span><h2>{code&&hostKey?'Display this QR to your audience':code?'Workshop result entry':'Join the Context Switching Lab'}</h2><p>{code&&hostKey?'Participants scan to open this workshop session and submit their three counts. Keep this page on the projector to see the group percentage update.':code?'Record your counts below. The group display updates after submission.':'Scan this QR to open the exercise page. For a live group comparison, the facilitator creates a workshop session first; the QR will then link directly to that session.'}</p>{code&&<p className="cs-session-code">Session code: <strong>{code}</strong></p>}{!code&&<details className="cs-host-start"><summary>Facilitator · Create a live workshop session</summary><p>Once started, the QR above switches to a direct participant entry link. Anonymous group results appear on your display.</p><button disabled={busy||!configured} onClick={start}>Create workshop session</button>{!configured&&<p className="cs-warning">Enable the Supabase connection before collecting live group results. Instructions are in the ZIP.</p>}</details>}</div><div className="cs-entry-qr"><img src={qrUrl} width="210" height="210" alt={code?`Scan to join Context Switching workshop ${code}`:'Scan to open the Context Switching Lab page'}/><span>{code?'Scan to enter your numbers':'Scan to open the exercise'}</span><a href={joinUrl} target="_blank" rel="noreferrer">Open join link ↗</a></div></section>
 <section className="cs-panel"><h2>Try the three-round experiment</h2><p>Use paper and a pen. Each round lasts <strong>60 seconds</strong>. Record only correctly completed entries. Work as quickly as you comfortably can without sacrificing accuracy.</p><div className="cs-rounds">
 <div><strong>1. Numbers</strong><p>Write 1–10 repeatedly for one minute. Count each correctly written number.</p></div>
 <div><strong>2. Letters</strong><p>Write A–Z repeatedly for one minute. Count each correctly written letter.</p></div>
 <div><strong>3. Switching</strong><p>Write 1-A, 2-B, 3-C… up to 10-J, then repeat. Count each correctly completed number–letter <em>pair</em>.</p></div>
 </div><div className="cs-timer"><span>{labelsRound[round]}</span><strong aria-live="off">{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')}</strong><div className="cs-timer-buttons"><button type="button" onClick={()=>setTimerRunning(x=>!x)}>{timerRunning?'Pause timer':'Start timer'}</button><button type="button" onClick={()=>{setTimerRunning(false);setSeconds(60);setRound(x=>(x+1)%3)}}>Next round · Reset</button></div></div><p className="cs-note">The alternating round combines two kinds of writing. Your results provide an estimated effort gap for discussion—not a precise measurement of context-switching loss or an individual performance test.</p></section>
 {!code?<section className="cs-panel"><h2>Joining a live workshop?</h2><p>The facilitator will show a session-specific QR code. Scan that code to go straight to result entry, or type the session code here.</p><div className="cs-inputline"><input aria-label="Workshop code" placeholder="Session code" value={inputCode} onChange={e=>setInputCode(e.target.value)}/><button onClick={join}>Join session</button></div></section>:hostKey?<section className="cs-panel"><div className="cs-project-head"><div><span className="cs-eyebrow">FACILITATOR DISPLAY</span><h2>Room results · {code}</h2><p>Ask participants to scan the QR code and enter their three round counts. Results refresh automatically.</p></div><div className="cs-project-actions"><button className="cs-quiet" onClick={async()=>{try{await navigator.clipboard.writeText(joinUrl);setCopied(true)}catch{setError('Copy the address from your browser instead.')}}}>{copied?'Join link copied':'Copy participant join link'}</button></div></div>
 <div className="cs-kpi"><div><span>Submissions</span><strong>{formatNum(sample)}</strong></div><div><span>Number entries / min</span><strong>{formatNum(average.numbers)}</strong></div><div><span>Letter entries / min</span><strong>{formatNum(average.letters)}</strong></div><div><span>Mixed pairs / min</span><strong>{formatNum(average.pairs)}</strong></div></div>
 {sample?<><div className="cs-bars">{[{title:'Numbers',value:average.numbers||0},{title:'Letters',value:average.letters||0},{title:'Alternating pairs',value:average.pairs||0}].map(({title,value})=><div className="cs-bar-row" key={title}><span>{title}</span><div className="cs-bar-rail"><div style={{width:`${100*value/Math.max(1,average.numbers||0,average.letters||0,average.pairs||0)}%`}}/></div><b>{Math.round(value*10)/10}</b></div>)}</div>
 <div className="cs-insight"><span className="cs-eyebrow">ILLUSTRATIVE GROUP ESTIMATE</span><div className="cs-estimate-value">{groupEstimate?`${groupEstimate.percentage.toFixed(0)}%`:'—'}</div><strong>Estimated effort lost in the alternating round</strong><p>{groupEstimate?`Based on the room's averages, about ${groupEstimate.expected.toFixed(1)} pairs could be written in one minute if the separately measured number and letter rates simply combined, compared with ${groupEstimate.observed.toFixed(1)} pairs actually completed.`:'We need positive number and letter counts to calculate a comparison.'}</p>{groupEstimate?.isAbove&&<p>The switching round exceeded the calculated baseline, so the displayed loss is 0%. This does not establish a measured switching benefit.</p>}<p className="cs-note"><strong>How it's calculated:</strong> expected pairs per minute = (number count × letter count) ÷ (number count + letter count). Estimated effort lost = max(0, 100 × (1 − alternating pairs ÷ expected pairs)). This is a classroom comparison, <strong>not a scientific measurement of wasted brain effort</strong>. Differences in task difficulty, practice, and accuracy can also affect the result.</p></div></>:<p className="cs-empty">Waiting for the first anonymous submission. Keep this page open on the projector.</p>}
 <div className="cs-discuss"><h3>Debrief together</h3><ol><li>Which round felt easier or harder, and why?</li><li>What happened to accuracy, concentration, or frustration?</li><li>Where do frequent interruptions occur in our real work?</li></ol><p><strong>Three takeaways:</strong> Attention is limited; interruptions create coordination and reorientation costs; limiting simultaneous work creates more opportunities to finish.</p></div>
 <button className="cs-quiet" onClick={load}>Refresh results now</button></section>:<section className="cs-panel"><span className="cs-eyebrow">PARTICIPANT · ROOM {code}</span><h2>Share your results</h2><p>Enter the number of correctly completed entries in each 60-second round. In Round 3, count completed number–letter pairs (one pair = one count). No name or email is collected. Please submit once per device; resubmitting updates your previous numbers.</p>
 <div className="cs-result-inputs">{labels.map((l,i)=><label key={l}><span>{l}{i===2?' (complete pairs)':' (individual entries)'}</span><input type="number" min="0" max="200" step="1" inputMode="numeric" value={values[i]} onChange={e=>setValues(old=>old.map((v,j)=>j===i?e.target.value:v))} placeholder="0"/></label>)}</div>{personalEstimate&&<div className="cs-personal-estimate"><span>Your estimated effort lost (illustrative)</span><strong>{personalEstimate.percentage.toFixed(0)}%</strong><p>Calculated from your three counts. This is a comparison for discussion, not a measure of your cognitive ability.</p></div>}<button disabled={!valid||busy||!configured} onClick={send}>{busy?'Submitting…':submitted?'Update my results':'Submit my results'}</button>{submitted&&<p className="cs-success" role="status">Your counts were received. The facilitator's dashboard will update shortly.</p>}{!configured&&<p className="cs-warning">Live results have not been configured on this website yet.</p>}</section>}
 {error&&<p className="cs-warning" role="alert">{error}</p>}
 <section className="cs-footer"><h2>What does this mean for leaders?</h2><p>Switching attention can create hidden effort. Rather than treating these classroom counts as proof, use your experience to ask where your team is losing focus—and which small changes might help. <strong>Stop starting. Start finishing.</strong></p><p><a href="https://kanbanflowlab.com">kanbanflowlab.com</a> · Leadership through experimentation</p></section>
 </div></div>;
}
