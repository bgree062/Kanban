import React,{useMemo,useState} from 'react';
import './work-slicing.css';

const LEVELS=[1,2,3,5,8,13,21];
const CRITERIA=[
 {key:'Effort',q:'How much work is involved?'},
 {key:'Complexity',q:'How many interacting parts must work together?'},
 {key:'Risk',q:'How much rework could a wrong assumption create?'},
 {key:'Familiarity',q:'How unfamiliar is the approach to this team?'},
 {key:'Uncertainty',q:'How much still needs to be learned?'},
 {key:'Dependencies',q:'How many other teams, providers, or external decisions must be coordinated before this work can finish?'}
];
// Retained from the contributed estimator: each row corresponds to an allowed level.
const MATRIX=[
 ['Single isolated change','Established solution','No meaningful extra-work risk','Routine work for the team','Requirements and solution are clear','No external dependencies'],
 ['A few related changes','Minor variation of a known solution','Small correction may be needed','Very similar work done before','Minor details still to confirm','Reserve level; dependency count uses 0, 1, 2, 3, 4, or 5+'],
 ['Multiple related changes','Adapt an established solution','Partial rework is possible','Comparable work done before','Some decisions remain unresolved','One external dependency'],
 ['Several changes across components','Interacting components must be coordinated','Rework across components is possible','Experience with some aspects','Several decisions remain unresolved','Two external dependencies'],
 ['Extensive changes across components','New solution using existing technologies','Substantial rework is possible','Research and learning are required','Significant parts remain unknown','Three external dependencies'],
 ['Multiple subsystems created or modified','Several new solutions designed and integrated','Major redesign may be required','Limited relevant experience','Major technical questions remain unresolved','Four external dependencies'],
 ['Entire systems or architecture-scale change','Entirely new architecture or approach','Complete redesign is possible','No relevant experience','No established implementation approach','Five or more external dependencies']
];
const CLASSIFICATION=['Very small','Small','Small to medium','Medium','Large','Very large','Extremely large'];
const TECHNIQUES=[
 {key:'S',label:'Smallest usable outcome',short:'What is the smallest useful thing someone could try?',detail:'Deliver a narrow, testable benefit rather than only an activity or technical phase.',examples:['One successful end-to-end happy-path result','One useful answer for one customer or user','One testable change that stands on its own']},
 {key:'P',label:'Paths',short:'Which route through the work could we deliver first?',detail:'Separate a common or happy path from exception paths, retries, and alternative cases.',examples:['Common successful path','Timeout and retry behavior','Invalid or rejected request']},
 {key:'L',label:'Levels',short:'What simple level of capability could come first?',detail:'Start basic, then increase capability or sophistication as evidence emerges.',examples:['Basic manual or limited version','Automated routine version','Advanced rules, edge cases or volume']},
 {key:'I',label:'Interfaces',short:'Can one boundary be delivered and validated independently?',detail:'Separate interactions at boundaries while keeping each item demonstrably useful.',examples:['Test one input and response boundary','Connect one downstream consumer','Add another consumer or integration']},
 {key:'T',label:'Types',short:'Can a specific type of demand be delivered first?',detail:'Slice by natural customer, request, transaction, or data type.',examples:['One customer or request type','A second transaction type','Rare or specialized variants']}
];
const STARTER={title:'Enable fraud checks during a payment request',who:'A payment-processing team',outcome:'A standard request receives a clear approve or reject response',measure:'Demonstrate one end-to-end request and visible response'};
function suggestedSlices(tech,base){
 const clean=(base||'this work').trim().replace(/[.]+$/,'');
 const library={
 S:[`Deliver one usable happy-path outcome for ${clean}`,`Add the most important next customer outcome for ${clean}`],
 P:[`Deliver the normal successful path for ${clean}`,`Handle one meaningful error or timeout path for ${clean}`],
 L:[`Deliver the simplest useful level of ${clean}`,`Extend ${clean} with the next level of capability`],
 I:[`Prove one usable input-to-output boundary for ${clean}`,`Connect one additional interface for ${clean}`],
 T:[`Deliver one common request or data type for ${clean}`,`Add one additional type for ${clean}`]
 };
 return (library[tech]||library.S).map((name,i)=>({id:`slice-${Date.now()}-${i}`,name,proof:'',status:'idea'}));
}
const safeText=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function Radar({scores}){
 const cx=175,cy=157,r=94;
 const pt=(i,level)=>{const a=-Math.PI/2+i*2*Math.PI/CRITERIA.length;const d=level*r/7;return [cx+d*Math.cos(a),cy+d*Math.sin(a)]};
 const poly=(level)=>CRITERIA.map((_,i)=>pt(i,level).join(',')).join(' ');
 const coords=scores.map((score,i)=>pt(i,LEVELS.indexOf(score)+1).join(',')).join(' ');
 return <svg viewBox="0 0 350 345" role="img" aria-label={'Sizing profile: '+CRITERIA.map((c,i)=>`${c.key} ${scores[i]}`).join(', ')}>
  {LEVELS.map((n,i)=><polygon key={n} points={poly(i+1)} fill="none" stroke="#d5e3e9" strokeWidth="1.1"/>)}
  {CRITERIA.map((c,i)=>{const [x,y]=pt(i,7);return <line key={c.key} x1={cx} y1={cy} x2={x} y2={y} stroke="#d5e3e9"/>})}
  <polygon points={coords} fill="#dca24b" fillOpacity=".32" stroke="#bd812a" strokeWidth="2.5"/>
  {scores.map((score,i)=>{const [x,y]=pt(i,LEVELS.indexOf(score)+1);return <circle key={i} cx={x} cy={y} r="4" fill="#073e55" stroke="white" strokeWidth="1.5"/>})}
  {CRITERIA.map((c,i)=>{const a=-Math.PI/2+i*2*Math.PI/CRITERIA.length;const x=cx+Math.cos(a)*132,y=cy+Math.sin(a)*134;return <text key={c.key} x={x} y={y} textAnchor="middle" fontSize="11" fontWeight="700" fill="#0b3d52">{c.key}</text>})}
  <text x="175" y="322" textAnchor="middle" fill="#607889" fontSize="11">Shape shows relative drivers, not an objective forecast</text>
 </svg>;
}

export default function WorkSlicingLab(){
 const [work,setWork]=useState(STARTER);
 const [scores,setScores]=useState([5,8,3,5,8,1]);
 const [dependencyCount,setDependencyCount]=useState(0);
 const [active,setActive]=useState('S');
 const [slices,setSlices]=useState([]);
 const [assessed,setAssessed]=useState(false);
 const [showMatrix,setShowMatrix]=useState(false);
 const [copied,setCopied]=useState(false);
 const [showHelp,setShowHelp]=useState(true);
 const sum=scores.reduce((a,b)=>a+b,0),mean=sum/CRITERIA.length,max=Math.max(...scores),blended=(mean+max)/2;
 // Closest allowed value, upwards if tied — methodology provided in original estimator.
 const suggested=LEVELS.reduce((best,n)=>Math.abs(n-blended)<Math.abs(best-blended)||Math.abs(n-blended)===Math.abs(best-blended)&&n>best?n:best,LEVELS[0]);
 const high=CRITERIA.filter((_,i)=>scores[i]>=13).map(c=>c.key);
 const tech=TECHNIQUES.find(t=>t.key===active);
 const updateWork=(key,val)=>setWork(prev=>({...prev,[key]:val}));
 const updateSlice=(id,key,val)=>setSlices(prev=>prev.map(s=>s.id===id?{...s,[key]:val}:s));
 const addSlice=()=>setSlices(prev=>[...prev,{id:`slice-${Date.now()}-${Math.random()}`,name:'',proof:'',status:'idea'}]);
 const proposal=useMemo(()=>["KANBAN FLOW LAB — WORK SLICING WORKSHEET",`Work: ${work.title}`,`Who benefits: ${work.who}`,`Useful outcome: ${work.outcome}`,`How we will know: ${work.measure}`,'',`Sizing conversation (optional): ${scores.map((v,i)=>CRITERIA[i].key+' '+v).join(' · ')}`,`Dependencies requiring coordination: ${dependencyCount===5?'5 or more':dependencyCount}` ,`Suggested reference: ${suggested} points (not a commitment, duration, or throughput measure)`,`Current split lens: ${tech.label}`,'',"CANDIDATE USABLE SLICES",...slices.flatMap((s,i)=>[`${i+1}. ${s.name||'(unnamed)'}`,`   Evidence of value/learning: ${s.proof||'(not yet defined)'}`,`   Status: ${s.status}`]),'',"DISCUSSION",'Does each slice create usable value or learning? What remains blocked or dependent? Which single slice should be pulled next?','','kanbanflowlab.com · Experience. Understand. Improve.'].join('\n'),[work,scores,suggested,tech,slices,dependencyCount]);
 const download=()=>{const blob=new Blob([proposal],{type:'text/plain;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='kanban-flow-lab-work-slicing.txt';a.click();URL.revokeObjectURL(url)};
 const copy=async()=>{try{await navigator.clipboard.writeText(proposal);setCopied(true)}catch{download()}};
 const print=()=>{const w=window.open('','_blank');if(!w)return;w.document.write(`<!doctype html><html><head><title>Work Slicing Worksheet</title><style>body{font:15px/1.6 system-ui,sans-serif;margin:35px auto;max-width:780px;padding:0 24px;color:#153b4e}pre{font:inherit;white-space:pre-wrap;overflow-wrap:anywhere}footer{border-top:1px solid #ddd;margin-top:30px;padding-top:10px;color:#52677b}</style></head><body><h1>Work Slicing Worksheet</h1><pre>${safeText(proposal)}</pre><footer>Kanban Flow Lab · kanbanflowlab.com</footer></body></html>`);w.document.close();w.focus();w.print()};
 return <div className="ws-page">
  <section className="ws-hero"><div className="ws-width"><a href="#home" className="ws-back">← Back to Kanban Flow Lab</a><div className="ws-eyebrow">A PRACTICAL WORK-SPLITTING LAB</div><h1>Make work smaller.<br/><em>Keep the value.</em></h1><p>Don't split a big story just to make more tickets. Find the smallest usable outcome, see what makes it difficult, and choose one meaningful piece to finish.</p><div className="ws-actions"><button type="button" className="ws-primary" onClick={()=>document.getElementById("work-slicing-assess")?.scrollIntoView({behavior:"smooth",block:"start"})}>Start with your work →</button><button type="button" className="ws-secondary" onClick={()=>document.getElementById("work-slicing-split")?.scrollIntoView({behavior:"smooth",block:"start"})}>Explore SPLIT</button></div></div></section>
  <div className="ws-width ws-body">
   <section className="ws-principle"><strong>Work splitting is a conversation, not a formula.</strong><span>Sizing can expose complexity and uncertainty. It cannot decide what is valuable, how long work will take, or whether a team is ready to pull it.</span></section>
   <section id="work-slicing-assess" className="ws-card"><div className="ws-section-head"><div><div className="ws-eyebrow">01 · START WITH THE OUTCOME</div><h2>What are we trying to make possible?</h2><p>Describe the result that someone can use or that the team can learn from—not a collection of technical activities.</p></div><button className="ws-outline" type="button" onClick={()=>{setWork(STARTER);setScores([5,8,3,5,8,1]);setDependencyCount(0);setSlices([]);setAssessed(false)}}>Load example</button></div>
    <div className="ws-fields"><label>Work item or opportunity<input value={work.title} onChange={e=>updateWork('title',e.target.value)} placeholder="e.g. Enable fraud checks for payments"/></label><label>Who benefits?<input value={work.who} onChange={e=>updateWork('who',e.target.value)} placeholder="Customer, operator, or team"/></label><label>What would be useful when this is done?<textarea rows="2" value={work.outcome} onChange={e=>updateWork('outcome',e.target.value)} placeholder="One observable result"/></label><label>What evidence would show it works?<textarea rows="2" value={work.measure} onChange={e=>updateWork('measure',e.target.value)} placeholder="Demonstration, feedback, a passing check..."/></label></div>
   </section>
   <section className="ws-card"><div className="ws-section-head"><div><div className="ws-eyebrow">02 · SEE WHAT MAKES IT BIG</div><h2>Use sizing to start a discussion</h2><p>Your friend's estimator uses five original criteria plus a dependency-count factor, using a transparent 50/50 mean-and-maximum calculation. Here, it is an <b>optional diagnostic</b>—not a score teams must adopt.</p></div><button type="button" className="ws-outline" onClick={()=>setAssessed(v=>!v)}>{assessed?'Hide sizing details':'Show sizing guide'}</button></div>
    <div className="ws-sizing"><div><div className="ws-score"><span>Suggested reference</span><strong>{suggested}</strong><small>points · {CLASSIFICATION[LEVELS.indexOf(suggested)]}</small></div><div className="ws-score-facts"><span>Average: <b>{mean.toFixed(1)}</b></span><span>Highest: <b>{max}</b></span><span>Blend: <b>{blended.toFixed(1)}</b></span></div>{high.length>0&&<p className="ws-warning">High scores in {high.join(', ')} suggest a discussion about unknowns, coordination, and useful splits—not automatically a larger commitment.</p>}<div className="ws-criteria">{CRITERIA.map((c,i)=><div key={c.key} className="ws-criterion"><div className="ws-crit-title"><b>{c.key}</b><span>{c.q}</span></div>{c.key==='Dependencies'?<><div className="ws-levels ws-dependency-levels" role="group" aria-label="Number of external dependencies">{[0,1,2,3,4,5].map(count=><button key={count} type="button" className={dependencyCount===count?'selected':''} aria-pressed={dependencyCount===count} aria-label={count===5?'Five or more dependencies':`${count} dependencies`} onClick={()=>{setDependencyCount(count);setScores(a=>a.map((x,j)=>i===j?[1,3,5,8,13,21][count]:x))}}>{count===5?'5+':count}</button>)}</div><p>Count: <strong>{dependencyCount===5?'5+':dependencyCount}</strong> · mapped score: <strong>{scores[i]}</strong> points. {MATRIX[LEVELS.indexOf(scores[i])][i]}. Count distinct external handoffs or decisions; don't count routine steps inside the team.</p></>:<><div className="ws-levels">{LEVELS.map(n=><button key={n} type="button" className={scores[i]===n?'selected':''} aria-pressed={scores[i]===n} onClick={()=>setScores(a=>a.map((x,j)=>i===j?n:x))}>{n}</button>)}</div><p>{MATRIX[LEVELS.indexOf(scores[i])][i]}</p></>}</div>)}</div></div><div className="ws-profile"><Radar scores={scores}/><p>Look for criteria creating uncertainty, rework, or coordination delays. Those are clues for where to make a smaller, testable slice.</p><div className="ws-nudge"><strong>Ask:</strong> Could we reduce a dependency or unknown by delivering a tiny usable result?</div></div></div>
    {assessed&&<div className="ws-guide"><h3>How this reference is calculated</h3><p>The five original criteria use values 1, 2, 3, 5, 8, 13, 21. Dependency count adds a sixth factor: 0 → 1 point; 1 → 3; 2 → 5; 3 → 8; 4 → 13; 5+ → 21. The blended score is (mean + highest score) ÷ 2, rounded to the closest allowed value; ties round up. The 50/50 calculation comes from the contributed estimator; the dependency scale is a proposed extension, not an official Kanban sizing standard.</p><button type="button" className="ws-text-button" onClick={()=>setShowMatrix(v=>!v)}>{showMatrix?'Hide':'View'} the full reference matrix</button>{showMatrix&&<div className="ws-table-wrap"><table><thead><tr><th>Points</th>{CRITERIA.map(c=><th key={c.key}>{c.key}</th>)}</tr></thead><tbody>{LEVELS.map((n,i)=><tr key={n}><th>{n}</th>{MATRIX[i].map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table></div>}</div>}
   </section>
   <section id="work-slicing-split" className="ws-card"><div className="ws-eyebrow">03 · SPLIT INTO MEANINGFUL OUTCOMES</div><h2>SPLIT creates movement</h2><p>Use these lenses to find work that can be finished, reviewed, and learned from sooner. A technical step alone is not a useful slice unless it creates usable value or validated learning.</p><div className="ws-techs" role="group" aria-label="Choose a splitting lens">{TECHNIQUES.map(t=><button key={t.key} type="button" className={active===t.key?'active':''} aria-pressed={active===t.key} onClick={()=>setActive(t.key)}><b>{t.key}</b><span>{t.label}</span></button>)}</div><div className="ws-tech-detail"><div className="ws-letter">{tech.key}</div><div><h3>{tech.short}</h3><p>{tech.detail}</p><p className="ws-examples"><b>Try:</b> {tech.examples.join(' · ')}</p><button type="button" onClick={()=>setSlices(suggestedSlices(active,work.title))} className="ws-outline">Draft two starting ideas</button></div></div><p className="ws-caution">Suggested ideas are prompts, not a decomposition plan. Rewrite them with the team and confirm each one has an observable outcome.</p></section>
   <section className="ws-card"><div className="ws-section-head"><div><div className="ws-eyebrow">04 · CHOOSE WHAT YOU CAN FINISH</div><h2>Build a few candidate slices</h2><p>Keep each slice small enough to learn from, with a clear outcome. Select one to pull next rather than starting them all.</p></div><button type="button" className="ws-outline" onClick={addSlice}>+ Add slice</button></div>{slices.length===0?<div className="ws-empty">Choose a SPLIT lens and draft two ideas, or add a slice yourself. The goal is not more tickets; it is a useful next delivery.</div>:<div className="ws-slice-list">{slices.map((item,i)=><div className="ws-slice" key={item.id}><div className="ws-slice-top"><strong>Candidate {i+1}</strong><button type="button" className="ws-remove" aria-label={`Remove candidate ${i+1}`} onClick={()=>setSlices(items=>items.filter(x=>x.id!==item.id))}>Remove</button></div><label>What usable result would this deliver?<input value={item.name} onChange={e=>updateSlice(item.id,'name',e.target.value)} placeholder="One demonstrable outcome"/></label><label>How will we prove it helps or teaches us something?<input value={item.proof} onChange={e=>updateSlice(item.id,'proof',e.target.value)} placeholder="Evidence or acceptance example"/></label><label>Status<select value={item.status} onChange={e=>updateSlice(item.id,'status',e.target.value)}><option value="idea">Idea to discuss</option><option value="next">Choose this one next</option><option value="blocked">Needs a decision/dependency</option></select></label></div>)}</div>}
    <div className="ws-debrief"><h3>Before pulling work, ask the team</h3><ul><li>Does each slice produce a meaningful outcome, rather than just a handoff?</li><li>What can we validate soonest?</li><li>Which dependency or unknown could stop us?</li><li>What single item should we finish before starting more?</li></ul></div>
   </section>
   <section className="ws-card ws-takeaway"><div className="ws-eyebrow">05 · TAKE YOUR CONVERSATION WITH YOU</div><h2>Save your work-splitting plan</h2><p>Only your browser holds these entries. Copy, download, or print your current draft for your team's next refinement conversation.</p><div className="ws-actions"><button type="button" className="ws-primary" onClick={copy}>{copied?'Copied':'Copy worksheet'}</button><button type="button" className="ws-outline" onClick={download}>Download notes</button><button type="button" className="ws-outline" onClick={print}>Print / Save as PDF</button></div><blockquote>“We are not splitting work to create more tickets. We are splitting work to create movement.”</blockquote><p className="ws-meta">The contributed five-factor method is extended with an experimental dependency count as a learning aid and should be calibrated, questioned, or skipped by teams. Story points are not hours and are not required to practice Kanban.</p></section>
  </div><footer className="ws-footer">Kanban Flow Lab · <a href="https://kanbanflowlab.com">kanbanflowlab.com</a> · Experience. Understand. Improve.</footer>
 </div>;
}
