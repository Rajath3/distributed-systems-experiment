import React,{useEffect,useRef,useState} from 'react';
import {ArrowRight,Network,WifiOff} from 'lucide-react';
import {arc} from 'd3-shape';
import {Engine,hash} from './engine';
import type {Packet,Token} from './engine';
import type {Diagram,Block} from './curriculum';
const palette=['#397b74','#b27436','#627bb4','#9670a4','#b15f70'];
const trim=(s:string,n:number)=>s.length>n?s.slice(0,n-1)+'…':s;
function Tile({item}:{item:Block}){return <div className={'figure-tile tone-'+(item.tone||'neutral')}><strong>{item.label}</strong>{item.detail&&<span>{item.detail}</span>}</div>}
export function ConceptFigure({diagram:d}:{diagram:Diagram}){
 return <figure className="concept-figure"><figcaption><h2>{d.title}</h2></figcaption>
 {d.kind==='ring'?<IllustratedRing virtual={d.virtual}/>:d.kind==='matrix'?<div className="matrix-wrap"><table className="concept-matrix"><thead><tr>{d.columns.map(c=><th key={c}>{c}</th>)}</tr></thead><tbody>{d.rows.map(r=><tr key={r.label}><th scope="row">{r.label}</th>{r.cells.map((c,i)=><td key={i}><Tile item={c}/></td>)}</tr>)}</tbody></table></div>:<div className={'figure-rows '+d.kind}>{d.rows.map((r,i)=><div className="figure-row" key={i}>{r.label&&<div className="figure-row-label">{r.label}</div>}<div className="figure-flow">{r.blocks.map((item,j)=><React.Fragment key={j}>{j>0&&r.links&&<div className="figure-connector"><span>{r.links[j-1]}</span><ArrowRight size={19}/></div>}<Tile item={item}/></React.Fragment>)}</div></div>)}</div>}
 <p className="figure-caption">{d.caption}</p></figure>
}
function IllustratedRing({virtual}:{virtual:boolean}){
 const toks=virtual?[{pos:.02,node:'A'},{pos:.14,node:'C'},{pos:.25,node:'B'},{pos:.36,node:'C'},{pos:.47,node:'A'},{pos:.58,node:'B'},{pos:.69,node:'C'},{pos:.80,node:'A'},{pos:.91,node:'B'}]:[{pos:.03,node:'A'},{pos:.30,node:'B'},{pos:.61,node:'C'},{pos:.85,node:'D'}];
 const key=.18;const owner=toks.find(t=>t.pos>=key)!;const path=arc<{startAngle:number;endAngle:number}>().innerRadius(68).outerRadius(87);
 const xy=(p:number,r:number)=>[Math.sin(2*Math.PI*p)*r,-Math.cos(2*Math.PI*p)*r];
 const k=xy(key,105),end=xy(owner.pos,105);
 return <div className="illustrated-ring"><svg viewBox="-145 -131 290 262" role="img" aria-label={'Hash ring; key is placed at '+key+' and is owned by server '+owner.node}><circle r="88" className="ring-bg"/>{toks.map((t,i)=>{let start=toks[(i+toks.length-1)%toks.length].pos;if(start>t.pos)start-=1;const p=xy(t.pos,78),label=xy(t.pos,120);return <g key={i}><path d={path({startAngle:start*2*Math.PI,endAngle:t.pos*2*Math.PI})||''} fill={palette['ABCD'.indexOf(t.node)]} opacity=".84"/><circle cx={p[0]} cy={p[1]} r={5} fill="var(--surface)" stroke={palette['ABCD'.indexOf(t.node)]} strokeWidth="2"/><text x={label[0]} y={label[1]+4} textAnchor="middle" className="ring-token">{t.node}{virtual?'·'+(Math.floor(i/3)+1):''}</text></g>})}<path d={`M ${k[0]} ${k[1]} A 105 105 0 0 1 ${end[0]} ${end[1]}`} fill="none" stroke="var(--ink)" strokeWidth="1.8" strokeDasharray="3 4"/><circle cx={k[0]} cy={k[1]} r="6" fill="var(--ink)" stroke="var(--surface)" strokeWidth="2"/><text textAnchor="middle" y="-15" className="ring-center">KEY → {owner.node}</text><text textAnchor="middle" y="6" className="ring-note">Clockwise to</text><text textAnchor="middle" y="22" className="ring-note">next token</text></svg><div className="ring-guide"><strong>{virtual?'Same colors = same server':'One token per server'}</strong><div className="ring-key-legend"><i style={{background:'var(--ink)'}}/> Hashed key</div>{[...new Set(toks.map(t=>t.node))].map(n=><div key={n} className="ring-key-legend"><i style={{background:palette['ABCD'.indexOf(n)]}}/> Server {n}</div>)}<p>Every colored arc belongs to the token at its clockwise end.</p></div></div>
}
export function RingView({engine:e}:{engine:Engine}){
 const tokens=e.state.tokens as Token[],shape=arc<{startAngle:number;endAngle:number}>().innerRadius(63).outerRadius(80),key=e.state.key;
 const point=(v:number,r:number)=>[Math.sin(v*2*Math.PI)*r,-Math.cos(v*2*Math.PI)*r],kp=point(hash(key),94);
 return <div className="ring-live"><svg viewBox="-108 -108 216 216" aria-label="Live hash ring"><circle r="80" className="ring-empty"/>{tokens.map((t,i)=>{const prev=tokens[(i+tokens.length-1)%tokens.length];let start=prev.pos*2*Math.PI,end=t.pos*2*Math.PI;if(start>end)start-=2*Math.PI;const p=point(t.pos,72);return <g key={t.node+i}><path d={shape({startAngle:start,endAngle:end})||''} fill={palette['ABCDE'.indexOf(t.node)]} opacity=".83"/><circle cx={p[0]} cy={p[1]} r="2.6" fill="white"/></g>})}<circle cx={kp[0]} cy={kp[1]} r="5" className="ring-key"/><text textAnchor="middle" y="-8" className="ring-center">{key}</text><text textAnchor="middle" y="11" className="ring-note">clockwise owner</text><text textAnchor="middle" y="30" className="ring-center">{e.state.owners[0]||'None'}</text></svg><div className="ring-bars"><h3>Primary key distribution</h3>{e.nodes.filter(n=>n.id!=='Client').map(n=><div key={n.id} className="ring-bar"><span>{n.id}</span><div><i style={{width:n.data.primary/120*100+'%',background:palette['ABCDE'.indexOf(n.id)]}}/></div><strong>{n.data.primary}</strong></div>)}<p>120 sample keys · colored ranges identify physical owners.</p></div></div>
}
export function nodeSummary(e:Engine,id:string,lesson:string):string{
 const d=e.node(id).data;if(!e.node(id).up)return 'Offline';
 if(d.role)return d.role+(d.term!==undefined?' · term '+d.term:'');
 if(d.clock!==undefined)return lesson==='vector-clocks'?'['+d.vector.join(', ')+']':'L = '+d.clock;
 if(d.value!==undefined)return d.value+' · v'+d.version;
 if(d.known)return d.known.length?'Informed':'Uninformed';
 if(d.primary!==undefined)return d.primary+' primary keys';
 if(d.mode)return d.mode+' · '+d.failures+' failures';
 if(d.prepared!==undefined)return d.prepared?'Prepared tx '+d.prepared:d.committed?'Committed tx '+d.committed:d.aborted?'Aborted tx '+d.aborted:'Ready';
 if(d.decision!==undefined)return d.decision||'Undecided';
 if(d.status)return d.status;
 if(d.jobs)return d.jobs.length+' queued';
 if(d.busy!==undefined)return d.busy?'Processing':'Idle';
 if(d.token!==undefined)return 'Token '+d.token;
 if(d.fence!==undefined)return d.owner?'Held by '+d.owner:'Unlocked';
 if(d.lastFence!==undefined)return 'Fence '+d.lastFence;
 if(d.outbox)return d.outbox.filter((x:any)=>!x.sent).length+' pending events';
 if(d.effects!==undefined)return d.effects+' effects';
 if(d.charges!==undefined)return d.charges+' charges';
 return 'Online';
}
export function Topology({engine:e,selected,version,lesson,onSelect}:{engine:Engine;selected:string;version:number;lesson:string;onSelect:(id:string)=>void}){
 const ref=useRef<HTMLDivElement>(null);const [width,setWidth]=useState(600);
 useEffect(()=>{const el=ref.current;if(!el)return;const ro=new ResizeObserver(()=>setWidth(el.clientWidth));ro.observe(el);setWidth(el.clientWidth);return()=>ro.disconnect()},[]);
 const narrow=width<530,W=narrow?390:680,mid=W/2;
 const left=e.nodes.filter(n=>e.group(n.id)===0),right=e.nodes.filter(n=>e.group(n.id)===1);
 const count=Math.max(left.length,right.length),H=Math.max(220,count*70+46);
 const positions:Record<string,{x:number;y:number}>={};
 [left,right].forEach((group,g)=>group.forEach((n,i)=>positions[n.id]={x:g?W*.75:W*.25,y:H/2+(i-(group.length-1)/2)*70}));
 const pending=e.queue.filter(v=>v.packet).slice(0,14).map(v=>v.packet!);
 const paths:Packet[]=[...pending];if(e.lastPacket&&!paths.find(p=>p.id===e.lastPacket?.id))paths.push(e.lastPacket);
 return <div ref={ref} className="topology"><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Interactive network topology">
 <rect x="0" y="0" width={W} height={H} rx="10" className="topo-bg"/>
 {e.net.partition&&<><rect x="9" y="8" width={mid-15} height={H-16} rx="12" className="partition-region"/><rect x={mid+6} y="8" width={mid-15} height={H-16} rx="12" className="partition-region"/><line x1={mid} x2={mid} y1="13" y2={H-13} className="partition-line"/><text x="19" y="28" className="partition-label">GROUP 1</text><text x={mid+16} y="28" className="partition-label">GROUP 2</text></>}
 {e.nodes.flatMap((a,i)=>e.nodes.slice(i+1).map(b=>{const p=positions[a.id],q=positions[b.id];return <line key={a.id+b.id} x1={p.x} y1={p.y} x2={q.x} y2={q.y} className={e.connected(a.id,b.id)?'mesh-line':'mesh-line blocked'}/>}))}
 {paths.map((p,i)=>{const a=positions[p.from],b=positions[p.to];if(!a||!b)return null;const last=e.lastPacket?.id===p.id,dy=(i%3-1)*10,queued=e.queue.find(v=>v.id===p.id),ok=last?e.lastDelivery==='delivered':!queued?.data.drop&&e.connected(p.from,p.to)&&e.node(p.to).up;
 const tx=last&&!ok?(a.x+b.x)/2:b.x,ty=last&&!ok?(a.y+b.y)/2:b.y,mx=(a.x+tx)/2,my=(a.y+ty)/2+dy;
 const route=`M ${a.x} ${a.y} Q ${mx} ${my} ${tx} ${ty}`;
 return <g key={p.id+'-'+(last?version:'pending')}><path d={route} className={ok?'packet-link':'packet-link fault-link'}/><circle r={last?6:4.5} className={ok?'packet-dot':'fault-dot'} cx={last?0:a.x+(b.x-a.x)*.32} cy={last?0:a.y+(b.y-a.y)*.32}>{last&&<animateMotion dur="0.42s" repeatCount="1" fill="freeze" path={route}/>}</circle><title>{p.kind}: {p.from} to {p.to} (t={p.at}){last?' · '+e.lastDelivery:''}</title></g>})}
 {e.nodes.map(n=>{const p=positions[n.id];return <g key={n.id} className={'svg-node '+(!n.up?'node-off':'')+' '+(n.id===selected?'node-selected':'')} transform={`translate(${p.x},${p.y})`} onClick={()=>onSelect(n.id)} onKeyDown={ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();onSelect(n.id)}}} tabIndex={0} role="button" aria-label={'Inspect '+n.label}><rect x="-76" y="-27" width="152" height="54" rx="10" className="node-box"/><circle cx="-60" cy="-10" r="4" className={n.up?'online-svg':'offline-svg'}/><text x="-50" y="-5" className="node-id">{trim(n.label,20)}</text><text x="0" y="16" textAnchor="middle" className="node-role">{trim(nodeSummary(e,n.id,lesson),25)}</text></g>})}
 </svg></div>
}
const stateTone=(s:string)=>['leader','committed','done','closed','compensated','online','informed','COMMIT'].includes(s)?'good':s.includes('offline')||['open','ABORT','failed'].includes(s)?'bad':s.includes('candidate')||s.includes('prepared')||s.includes('half-open')?'warn':'neutral';
export function ProtocolView({e,id}:{e:Engine;id:string}){
 if(id==='consistent-hashing'||id==='virtual-nodes')return <div className="live-protocol"><RingView engine={e}/></div>;
 if(id==='raft'||id==='leader-election')return <div className="live-protocol"><h3>{id==='raft'?'Replicated logs':'Election state'}</h3><div className="matrix-wrap"><table className="live-table"><thead><tr><th>Server</th><th>Term</th><th>Role</th>{id==='raft'?<><th>Log entries</th><th>Committed</th></>:<th>Voted for</th>}</tr></thead><tbody>{e.nodes.map(n=><tr key={n.id}><th>{n.id}</th><td>{n.data.term}</td><td><span className={'state-chip tone-'+(n.up?stateTone(n.data.role):'bad')}>{n.up?n.data.role:'offline'}</span></td>{id==='raft'?<><td><div className="entry-cells">{n.data.log.length?n.data.log.slice(-7).map((entry:any,j:number)=><span key={j} className={j+Math.max(0,n.data.log.length-7)<n.data.commit?'entry committed':'entry'} title={entry.value+' · term '+entry.term}>{entry.value.replace('set ','')}</span>):<span className="muted">empty</span>}</div></td><td>{n.data.commit}</td></>:<td>{n.data.votedFor??'—'}</td>}</tr>)}</tbody></table></div><p className="small muted">{id==='raft'?'Green cells are committed on that node. Other cells are stored, but not yet known to be committed.':'One vote per server per term. A candidate needs three distinct votes.'}</p></div>;
 if(id==='quorum'||id==='eventual-consistency'||id==='split-brain'||id==='partitions')return <div className="live-protocol"><h3>Current values by replica</h3><div className="live-tiles">{e.nodes.filter(n=>n.data.value!==undefined).map(n=><Tile key={n.id} item={{label:n.id,detail:n.up?n.data.value+' · v'+n.data.version:'Offline',tone:!n.up?'bad':n.data.role==='leader'?'accent':'neutral'}}/>)}</div><p className="small muted">Inspect a replica for its version and local state.</p></div>;
 if(id==='vector-clocks'||id==='lamport')return <div className="live-protocol"><h3>Logical clock values</h3><div className="live-tiles">{e.nodes.map(n=><Tile key={n.id} item={{label:'Process '+n.id,detail:id==='vector-clocks'?'['+n.data.vector.join(', ')+']':'L = '+n.data.clock,tone:n.up?'accent':'bad'}}/>)}</div>{e.state.events.length>0&&<p className="small muted">Latest pair of vectors: <strong>{e.state.relation}</strong>. {id==='lamport'?'Vector relation is shown only for comparison.':''}</p>}</div>;
 if(id==='gossip')return <div className="live-protocol"><h3>Rumor coverage</h3><div className="live-tiles">{e.nodes.map(n=><Tile key={n.id} item={{label:n.id,detail:n.data.known.length?'Knows rumor':'Uninformed',tone:n.data.known.length?'good':'neutral'}}/>)}</div></div>;
 if(id==='backpressure'||id==='load-shedding'){const q=e.node('Q').data,w=e.node('W').data,p=e.node('P').data;return <div className="live-protocol"><h3>Work flow</h3><div className="workflow"><Tile item={{label:'Producer',detail:p.waiting+' waiting',tone:p.waiting?'warn':'neutral'}}/><ArrowRight size={19}/><div className="buffer"><strong>Buffer · {q.jobs.length}/{e.config.capacity}</strong><div className="slots">{Array.from({length:Math.max(e.config.capacity,q.jobs.length)},(_,i)=><span key={i} className={q.jobs[i]?'filled ':''} title={q.jobs[i]?'Job '+q.jobs[i].id:'Empty'}>{q.jobs[i]?'#'+q.jobs[i].id:'·'}</span>)}</div></div><ArrowRight size={19}/><Tile item={{label:'Worker',detail:w.busy?'Job #'+w.active:'Idle',tone:w.busy?'accent':'good'}}/></div></div>}
 if(id==='circuit-breakers')return <div className="live-protocol"><h3>Breaker state</h3><div className="live-tiles">{['closed','open','half-open'].map(s=><Tile key={s} item={{label:s,detail:s==='closed'?'Calls flow':s==='open'?'Fail fast':'One probe',tone:e.node('G').data.mode===s?stateTone(s):'neutral'}}/>)}</div></div>;
 if(id==='distributed-locking')return <div className="live-protocol"><h3>Lease and fencing tokens</h3><div className="live-tiles">{['A','L','B','D'].map(n=><Tile key={n} item={{label:e.node(n).label,detail:nodeSummary(e,n,id),tone:e.node(n).up?'accent':'bad'}}/>)}</div></div>;
 if(id==='two-phase-commit'||id==='saga'||id==='outbox'||id==='idempotency'||id==='delivery')return <div className="live-protocol"><h3>{id==='two-phase-commit'?'Transaction status':id==='saga'?'Workflow status':id==='outbox'?'Publication status':id==='idempotency'?'Request and payment status':'Delivery effects'}</h3><div className="live-tiles">{e.nodes.map(n=><Tile key={n.id} item={{label:n.label,detail:nodeSummary(e,n.id,id),tone:!n.up?'bad':id==='saga'&&n.data.status==='compensated'?'good':'neutral'}}/>)}</div></div>;
 return null
}
