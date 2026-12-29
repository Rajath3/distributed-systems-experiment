import {Engine} from './engine';
import type {Lesson} from './lessons';
type Stat=[string,string|number];
export function stats(e:Engine,lesson:Lesson):Stat[]{
 const s=e.state,id=lesson.id;
 switch(id){
 case 'consistent-hashing':case 'virtual-nodes':return [['Keys tracked',s.keys],['Primary keys moved',s.moved],['Current key',s.key],['Replica owners',s.owners.join(', ')||'None']];
 case 'leader-election':case 'raft':return [['Online leaders',e.nodes.filter(n=>n.up&&n.data.role==='leader').map(n=>n.id).join(', ')||'None'],['Highest term',Math.max(...e.nodes.map(n=>n.data.term))],['Committed entries',s.committed.length],['Majority',3]];
 case 'quorum':return [['Successful ops',s.completed],['Timed out',s.failed],['R + W',e.config.r+e.config.w],['N',e.config.rf]];
 case 'eventual-consistency':return [['Distinct replica values',new Set(e.nodes.filter(n=>n.id!=='Client').map(n=>n.data.value)).size],['Latest version',s.version],['Last observation',s.last]];
 case 'vector-clocks':case 'lamport':return [['Clock events',s.events.length],['Last vector relation',s.relation]];
 case 'gossip':return [['Informed peers',s.informed+'/5'],['Rounds',s.round]];
 case 'split-brain':case 'partitions':return [['Leaders',e.nodes.filter(n=>n.up&&n.data.role==='leader').length],['Writes accepted',s.writes],['Conflicts detected',s.conflicts]];
 case 'distributed-locking':return [['Owner',e.node('L').data.owner||'None'],['Latest grant',e.node('L').data.fence],['Highest accepted token',e.node('D').data.lastFence],['Writes accepted',e.node('D').data.writes]];
 case 'two-phase-commit':return [['Transaction',e.node('C').data.tx],['Decision',e.node('C').data.decision||'Undecided'],['Prepared participants',e.nodes.filter(n=>n.data.prepared).length],['Decision ACKs',Object.keys(e.node('C').data.acks).length]];
 case 'saga':return [['Saga status',e.node('O').data.status],['Reservations',e.node('I').data.reserved.length],['Charges',e.node('P').data.charged.length]];
 case 'outbox':return [['Orders',e.node('DB').data.orders.length],['Pending rows',e.node('DB').data.outbox.filter((x:any)=>!x.sent).length],['Broker receipts',e.node('B').data.received.length],['Consumer effects',e.node('C').data.effects]];
 case 'idempotency':return [['Charges applied',e.node('P').data.charges],['Responses',s.responses],['Last result',s.last]];
 case 'backpressure':case 'load-shedding':return [['Queued',e.node('Q').data.jobs.length],['Peak queue',s.peak],['Waiting at producer',e.node('P').data.waiting],['Rejected',e.node('Q').data.rejected],['Completed',e.node('Q').data.completed]];
 case 'circuit-breakers':return [['Breaker',e.node('G').data.mode],['Successful',s.success],['Failed',s.failed],['Blocked',s.blocked]];
 case 'delivery':return [['Attempts',s.attempts],['Consumer receipts',e.node('C').data.receipts],['Effects',e.node('C').data.effects],['Acknowledged',s.acked]];
 default:return [];
 }
}
export function observation(e:Engine,l:Lesson):string{
 const s=e.state;
 switch(l.id){
 case 'consistent-hashing':case 'virtual-nodes':{const counts=e.nodes.filter(n=>n.id!=='Client'&&n.up).map(n=>n.data.primary);return `The latest placement change moved ${s.moved} of 120 primary keys. ${counts.length?'Online servers own between '+Math.min(...counts)+' and '+Math.max(...counts)+' primary keys.':'No storage servers remain.'} The ring lists only live members; placement does not imply actual data was copied.`}
 case 'leader-election':case 'raft':{const live=e.nodes.filter(n=>n.up&&n.data.role==='leader');return `Online leaders: ${live.length} ( ${live.map(n=>n.id+' in term '+n.data.term).join(', ')||'none'}). ${s.committed.length} command(s) have been committed. ${e.nodes.filter(n=>n.up).length<3?'Fewer than three nodes are live, so no new majority commit is possible.':'A leader needs three agreeing copies; local log entries can remain uncommitted.'}`}
 case 'quorum':return `${s.last}. R + W = ${e.config.r+e.config.w}, N = ${e.config.rf}; ${e.config.r+e.config.w>e.config.rf?'successful sets must overlap':'successful sets can be disjoint'}. ${s.failed} operation(s) timed out; partial writes can survive a timeout.`;
 case 'eventual-consistency':{const values=new Set(e.nodes.slice(1).map(n=>n.data.value));return values.size===1?'All replicas currently agree. Later local writes can make them diverge again.':`There are ${values.size} distinct values. Cross-partition faults or undelivered repair leave replicas stale. Heal and synchronize to test convergence.`}
 case 'vector-clocks':case 'lamport':return `You recorded ${s.events.length} logical-clock events. The last pair is ${s.relation}. ${l.id==='lamport'?'Lamport counters alone cannot distinguish concurrency; the vector is shown for comparison.':'The relation is computed by comparing every vector component.'}`;
 case 'gossip':return `${s.informed} of five peers know the rumor after ${s.round} round(s). ${s.informed===5?'All peers have converged on membership information.':'Some peers are still uninformed because they have not received a successful exchange.'}`;
 case 'split-brain':case 'partitions':return `${e.nodes.filter(n=>n.up&&n.data.role==='leader').length} online leader(s) and ${s.writes} accepted write(s); ${s.conflicts} divergent reconciliation(s) detected. ${e.config.majority?'Majority checks block writes from minority groups.':'Local elections permit competing leaders; inspect their values before healing.'}`;
 case 'distributed-locking':return `The latest lease token is ${e.node('L').data.fence}; the resource has accepted token ${e.node('D').data.lastFence} and ${e.node('D').data.writes} write(s). ${e.config.fencing?'Writes with a token older than that resource token are rejected.':'Fencing is disabled, so a stale lease holder may still modify the resource.'}`;
 case 'two-phase-commit':return `The coordinator decision is ${e.node('C').data.decision||'undecided'}. ${e.nodes.filter(n=>n.data.prepared).length} participant(s) remain prepared. ${e.nodes.filter(n=>n.data.prepared).length?'Prepared participants wait until a decision arrives.':'No participant currently holds a prepared promise.'}`;
 case 'saga':return `Saga state: ${e.node('O').data.status}. Inventory holds ${e.node('I').data.reserved.length} reservation(s) and payment has ${e.node('P').data.charged.length} charge(s). ${e.node('O').data.status==='compensated'?'Compensation reversed the failed order’s reservation.':'Inspect the individual local transactions; intermediate state may be visible.'}`;
 case 'outbox':return `The DB has ${e.node('DB').data.orders.length} order(s), the broker has ${e.node('B').data.received.length} publish receipt(s), and the consumer applied ${e.node('C').data.effects} distinct effect(s). Pending records survive the relay crash; duplicate publications do not repeat a recorded consumer effect.`;
 case 'idempotency':return `The API applied ${e.node('P').data.charges} charge(s) for ${Object.keys(e.node('P').data.seen).length} distinct request ID(s). ${e.config.dedupe?'Deduplication is enabled for stored keys.':'Deduplication is disabled, so retrying a request can repeat the charge.'}`;
 case 'backpressure':case 'load-shedding':return `Peak receiver queue depth was ${s.peak}; the current capacity is ${e.config.capacity}. ${e.node('Q').data.completed} work items completed and ${e.node('Q').data.rejected} were rejected; ${e.node('P').data.waiting} wait at the producer. ${l.id==='backpressure'?'Deferred work trades latency for bounded receiver memory.':'Rejected work protects the remaining queue and worker.'}`;
 case 'circuit-breakers':return `The breaker is ${e.node('G').data.mode}; ${s.failed} calls failed, ${s.blocked} were rejected without calling the dependency, and ${s.success} succeeded. An open breaker avoids further calls until cooldown and a recovery probe.`;
 case 'delivery':return `${s.attempts} send attempts produced ${e.node('C').data.receipts} consumer receipts and ${e.node('C').data.effects} business effects. ${s.acked} messages were acknowledged. Missing ACKs leave the sender unsure even when an effect has happened.`;
 default:return 'Review the event log and compare the state before and after the action.';
 }
}
