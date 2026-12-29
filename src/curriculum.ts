import {Engine} from './engine';

export type Tone='neutral'|'good'|'warn'|'bad'|'accent';
export type Block={label:string;detail?:string;tone?:Tone};
export type Diagram =
 | {kind:'flow'|'compare'|'timeline';title:string;rows:{label?:string;blocks:Block[];links?:string[]}[];caption:string}
 | {kind:'matrix';title:string;columns:string[];rows:{label:string;cells:Block[]}[];caption:string}
 | {kind:'ring';title:string;virtual:boolean;caption:string};
export interface Concept {problem:string;mechanism:string;analogy:string;terms:[string,string][];diagram:Diagram;watch:string}
const b=(label:string,detail='',tone:Tone='neutral'):Block=>({label,detail,tone});
const row=(label:string,blocks:Block[],links?:string[])=>({label,blocks,links});
const flow=(title:string,rows:Extract<Diagram,{kind:'flow'|'compare'|'timeline'}>['rows'],caption:string,kind:'flow'|'compare'|'timeline'='flow'):Diagram=>({kind,title,rows,caption});
const matrix=(title:string,columns:string[],rows:Extract<Diagram,{kind:'matrix'}>['rows'],caption:string):Diagram=>({kind:'matrix',title,columns,rows,caption});

export const concepts:Record<string,Concept>={
 'consistent-hashing':{
 problem:'Imagine an online store with millions of products spread across servers. A request for product 123 must go to the server that owns it. You need to find that server quickly, even when servers come and go.',
 mechanism:'Hash each key and server into a fixed circular space. Starting at the key, walk clockwise to the first server token. Removing a token changes only the range it owned. A replica is another distinct server further along the ring.',
 analogy:'Think of mailboxes placed around a circular road. Each house delivers mail to the next mailbox clockwise. Remove one mailbox and only the houses that used it need a new mailbox.',
 terms:[['Hash','A repeatable function that turns a key into a number.'],['Token','A server’s position on the hash ring.'],['Replica','A copy held on another physical server.']],
 diagram:{kind:'ring',title:'A key belongs to its next clockwise token',virtual:false,caption:'The key sits between A and B, so B owns it. The final range wraps around to A.'},
 watch:'Watch the moved-key count when you remove or restore one physical server.'},
 'virtual-nodes':{
 problem:'One token per server can leave large gaps on the ring. A server owning a long gap may store far more data than its peers, even when all the machines are equally powerful.',
 mechanism:'Give each physical server multiple token positions. Instead of owning one big range, it owns several smaller ranges. With enough tokens, the loads tend to spread more evenly.',
 analogy:'Rather than giving each shopkeeper one large stretch of street to service, assign several small stretches across the city.',
 terms:[['Virtual node (vnode)','A logical token position, not another machine.'],['Rebalance','Change which physical server owns each key range.']],
 diagram:{kind:'ring',title:'Physical servers occupy multiple ring positions',virtual:true,caption:'Repeated colors are tokens belonging to the same server. More positions divide ownership into smaller ranges.'},
 watch:'Compare the largest and smallest primary-key counts as tokens per server increase.'},
 'leader-election':{
 problem:'Several servers can perform the same work, but they need one coordinator. If every server decides independently, two servers might issue conflicting commands.',
 mechanism:'A follower waits for a heartbeat. If it hears none, it can start a new election term, vote for itself, and ask other servers for votes. The winner must obtain more than half the membership.',
 analogy:'Five people choose a meeting chair. A candidate needs three votes. Each person may vote once in that election.',
 terms:[['Term','A numbered election period.'],['Majority','More than half of the fixed membership.'],['Heartbeat','A message from the leader that resets follower election timers.']],
 diagram:flow('Five voters, one election term',[row('Term 7',[b('A','Candidate','accent'),b('B','Votes A','good'),b('C','Votes A','good'),b('D','No vote'),b('E','No vote')]),row('Result',[b('3 votes','A + B + C','good'),b('A becomes leader','Term 7','accent')],['majority'])],'A candidate includes its own vote. Three of five votes are enough; two are not.','compare'),
 watch:'Inspect the role, term, and vote list before and after the current leader stops.'},
 'raft':{
 problem:'A storage service needs to agree on not only a leader, but also on the order of every change. Otherwise, two replicas might apply different commands to the same log position.',
 mechanism:'The leader appends commands to a numbered log. It sends entries to followers, checks previous log positions, and waits until a current-term entry is stored on a majority before committing it. Followers learn the commit index from the leader.',
 analogy:'A committee keeps a shared ledger. A new line is official once the chair knows a majority has copied it. A lone copy is a proposal, not an official decision.',
 terms:[['Log entry','A command at a numbered position, with its election term.'],['Commit index','The highest log position known to be committed.'],['AppendEntries','The message used to replicate entries and send heartbeats.']],
 diagram:matrix('Log replication: entry 2 has reached a majority', ['Server','Index 1','Index 2','State'],[{label:'A · leader',cells:[b('x=1','term 1','good'),b('x=2','term 2','good'),b('Committed','2/2','good')]},{label:'B',cells:[b('x=1','','good'),b('x=2','','good'),b('Has copy')]},{label:'C',cells:[b('x=1','','good'),b('x=2','','good'),b('Has copy')]},{label:'D',cells:[b('x=1','','good'),b('—','missing'),b('Behind','', 'warn')]},{label:'E',cells:[b('x=1','','good'),b('—','missing'),b('Behind','', 'warn')]}],'The leader can commit the current-term entry at index 2 after three of five servers store it. D and E catch up later.'),
 watch:'A command in a leader’s local log is not committed until enough replicas acknowledge it.'},
 'quorum':{
 problem:'A replicated database can store the same record on five servers. Waiting for all five is slow and makes a single outage block every operation.',
 mechanism:'Choose N copies, a write acknowledgement count W, and a read response count R. When R + W is greater than N, any successful read set intersects any successful write set, assuming the same fixed replica set.',
 analogy:'Five friends hold copies of a shopping list. Send each update to three friends and ask any three for the list. At least one friend belongs to both groups.',
 terms:[['N','Number of replicas in the fixed set.'],['W','Number of distinct write acknowledgements needed.'],['R','Number of distinct read responses needed.']],
 diagram:matrix('N = 5, W = 3, R = 3',['Replica','A','B','C','D','E'],[{label:'Write set',cells:[b('✓','','accent'),b('✓','','accent'),b('✓','','good'),b('—'),b('—')]},{label:'Read set',cells:[b('—'),b('—'),b('✓','','good'),b('✓','','accent'),b('✓','','accent')]}],'Replica C belongs to both sets. Overlap is necessary for this quorum property, but is not by itself proof of linearizable reads.'),
 watch:'Observe how successful operations turn into timeouts when too few replicas respond.'},
 'eventual-consistency':{
 problem:'When a replica is temporarily unreachable, a system can either wait for it or let other copies accept changes. Accepting local writes improves availability but can expose different values.',
 mechanism:'Replicas exchange versions of their data. In this lab, a deterministic last-write-wins rule chooses one value. When updates stop and repair messages arrive, all live copies eventually hold the same value.',
 analogy:'Two shops have separate copies of a stock list during an internet outage. Later they compare their lists and apply a chosen conflict rule.',
 terms:[['Replica','A copy of the same data.'],['Anti-entropy','A repair process that exchanges missing or different data.'],['Convergence','Replicas end up with the same state.']],
 diagram:flow('Divergence during failure, convergence after repair',[row('Partition active',[b('A','value v1','accent'),b('Network cut','no sync','bad'),b('E','value v2','warn')]),row('After repair',[b('A','value v2','good'),b('Sync','merge versions','accent'),b('E','value v2','good')])],'The copies disagree while disconnected. Once connectivity returns and repair succeeds, the chosen policy resolves the difference.','compare'),
 watch:'Read all replicas before healing, then sync and read again.'},
 'vector-clocks':{
 problem:'Two machines do not share a reliable wall clock. If both change a record without communicating, neither update necessarily happened before the other.',
 mechanism:'Each process keeps a vector of counters, one per process. A local event increments its own component. Receiving a message merges the vectors component by component, then increments the receiver’s component.',
 analogy:'Three teammates each track their own revision number and the latest revisions they have seen from others. Two notes with different unseen changes can be concurrent.',
 terms:[['Happens-before','A causal relationship through local ordering or messages.'],['Concurrent','Neither event is causally before the other.']],
 diagram:flow('Separate events and a causal message',[row('Independent',[b('A event','[1, 0, 0]','accent'),b('B event','[0, 1, 0]','warn')]),row('Message A → B',[b('A sends','[2, 0, 0]','accent'),b('B receives','[2, 2, 0]','good')],['merge + increment'])],'The first two vectors are incomparable. B’s received vector includes A’s send and B’s own history.','timeline'),
 watch:'Compare vectors component by component; do not compare their sums.'},
 'lamport':{
 problem:'Physical clocks can drift. Ordering events by the exact time displayed on two servers can place a response before the request that caused it.',
 mechanism:'Use one logical counter per process. Increment it on local or send events. On receipt, set the counter to one more than the maximum of the local and received counter.',
 analogy:'Every team member labels new notes with an increasing number. When someone reads a note numbered 8, their next response must be numbered at least 9.',
 terms:[['Logical clock','An event counter independent of physical time.'],['Causal order','If one event causes another, its logical timestamp must be smaller.']],
 diagram:flow('A message makes the receiver’s clock advance',[row('A',[b('Local','L = 1'),b('Send','L = 2','accent')],['increment']),row('B',[b('Local','L = 1'),b('Receive A’s 2','L = max(1, 2)+1 = 3','good')],['receive'])],'A’s send is causally before B’s receive. Independent events can still have equal or different timestamps.','timeline'),
 watch:'A smaller timestamp does not prove that one event caused another.'},
 'gossip':{
 problem:'How can thousands of servers learn the same membership information without every server sending to every other server at once?',
 mechanism:'An informed peer chooses another peer and shares its known information. Each round spreads the information further. Repeating rounds makes dissemination likely when the network is connected.',
 analogy:'A rumor spreads at a party. Each person who knows it tells one other person. After several conversations, most people have heard it.',
 terms:[['Peer','A node that communicates directly with another node.'],['Round','One opportunity for informed peers to transmit.'],['Fanout','How many peers each participant contacts in a round.']],
 diagram:matrix('One possible sequence of gossip rounds',['Round','A','B','C','D','E'],[{label:'Seed',cells:[b('✓','','good'),b('—'),b('—'),b('—'),b('—')]},{label:'Round 1',cells:[b('✓','','good'),b('✓','','good'),b('—'),b('—'),b('—')]},{label:'Round 2',cells:[b('✓','','good'),b('✓','','good'),b('✓','','good'),b('—'),b('✓','','good')]},{label:'Later',cells:[b('✓','','good'),b('✓','','good'),b('✓','','good'),b('✓','','good'),b('✓','','good')]}],'This is an illustrative spread pattern, not a fixed schedule. Actual peer choices and delivery depend on the simulator.'),
 watch:'How many peers know the message after each round? Try the same experiment during a partition.'},
 'split-brain':{
 problem:'A cluster may split into disconnected groups even though all of its machines are alive. Both groups might decide they are the only healthy group.',
 mechanism:'A naive election can create a leader in each group. If both leaders accept writes independently, two conflicting versions may exist. Majority-based coordination prevents a minority from safely confirming new writes.',
 analogy:'Two cashiers lose contact with each other but both claim the last available item. Later the shop discovers two different reservations.',
 terms:[['Split brain','Two groups act as if each has exclusive authority.'],['Fencing','A method that prevents stale holders of authority from changing a resource.']],
 diagram:flow('Unsafe local election during a 3–2 split',[row('Unsafe',[b('Group 1','A is leader · write X','warn'),b('Partition','No communication','bad'),b('Group 2','D is leader · write Y','warn')]),row('Majority rule',[b('Group 1','3 of 5 · can elect','good'),b('Partition','No communication','bad'),b('Group 2','2 of 5 · no majority')])],'Two independent writing leaders can create conflicting state. Majority checks restrict authority to a group with enough members.','compare'),
 watch:'Switch between unsafe local election and majority rule. Compare leader count and conflicting writes.'},
 'partitions':{
 problem:'A network link can fail while every server keeps running. A timeout cannot always tell a server whether its peer crashed or is simply unreachable.',
 mechanism:'A partition divides the cluster into groups that cannot exchange messages. During a partition a majority-based protocol may reject requests from the smaller group; an availability-first design may accept changes that require reconciliation later.',
 analogy:'Two disconnected branches of a bank can keep their staff working, but cannot compare balances with each other until the connection returns.',
 terms:[['Partition','A communication failure between subsets of servers.'],['Availability','Whether requests can complete despite failures.'],['Linearizability','Operations appear to occur atomically in one order consistent with real time.']],
 diagram:flow('All five servers alive; cross-group messages fail',[row('Network split',[b('A · B · C','3 servers alive','good'),b('×','link unavailable','bad'),b('D · E','2 servers alive','good')]),row('Majority operation',[b('3/5','Enough to confirm','good'),b('2/5','Must wait or reject','warn')])],'The minority is not dead. It lacks the communication needed to confirm a majority-based operation.','compare'),
 watch:'Use custom partition groups to decide which servers can communicate. Inspect minority and majority outcomes.'},
 'distributed-locking':{
 problem:'A job runner wants exclusive access to a shared resource. If its process pauses or loses network contact, a lease may expire while the old process still believes it owns the lock.',
 mechanism:'A lock service grants leases with increasing fencing tokens. The storage resource remembers the highest token used. After a newer holder writes, an older token cannot overwrite it.',
 analogy:'A parking attendant issues increasing ticket numbers. Once a gate sees ticket 12, it refuses later requests carrying ticket 11, even if the driver still has the old ticket.',
 terms:[['Lease','Permission that expires after a duration.'],['Fencing token','An increasing number used by the resource to reject an older holder.']],
 diagram:flow('Stale lease holder returns after a newer write',[row('Time',[b('A grant','token 1','accent'),b('Lease expires','A pauses','warn'),b('B grant','token 2','accent')],['time','time']),row('Resource writes',[b('B writes','accept token 2','good'),b('A resumes','reject token 1','bad')],['later'])],'The resource, not the client alone, enforces the ordering of tokens.','timeline'),
 watch:'After A’s lease expires, let B write. Then try A’s delayed write with and without fencing.'},
 'two-phase-commit':{
 problem:'An order changes two independent databases. If inventory commits but payment aborts, a single logical transaction is only partly applied.',
 mechanism:'The coordinator first asks each participant to prepare. A prepared participant records that it can commit and holds the needed resources. The coordinator records COMMIT only if everyone votes yes, otherwise ABORT. Participants obey the durable decision.',
 analogy:'Before booking a trip, ask both the hotel and airline to reserve seats. Confirm both only once both reservations are ready; if one says no, cancel both.',
 terms:[['Prepare','A durable promise to wait for the final decision.'],['Coordinator','The process that records and distributes commit or abort.'],['Blocking','A prepared participant may have to wait when the decision is unreachable.']],
 diagram:flow('All participants vote before a final decision',[row('Phase 1 · prepare',[b('Coordinator','PREPARE both','accent'),b('Inventory + payment','Both vote YES · prepared','good')],['request / votes']),row('Phase 2 · decision',[b('Coordinator','Record COMMIT','accent'),b('Inventory + payment','Both commit','good')],['decision to both'])],'If the coordinator fails after prepare, participants may be blocked until they can learn its durable decision.','timeline'),
 watch:'Stop the coordinator after both participants prepare but before the final decision arrives.'},
 'saga':{
 problem:'Services often use their own databases and cannot hold a single transaction open across a long workflow. A later step can fail after an earlier step has committed.',
 mechanism:'A saga runs local transactions in sequence. If a later step fails, it runs a new compensating transaction for an earlier effect that can be reversed. The local states can be visible in between.',
 analogy:'Book a hotel, then attempt to book a flight. If the flight fails, cancel the hotel using a separate cancellation operation.',
 terms:[['Local transaction','An atomic change within one service’s database.'],['Compensation','A new business operation that reverses an earlier effect where possible.']],
 diagram:flow('A failed payment triggers compensation',[row('Forward workflow',[b('Order placed'),b('Reserve stock','committed','good'),b('Charge card','failed','bad')],['reserve','charge']),row('Recovery',[b('Release stock','new local transaction','accent'),b('Order cancelled','compensated','good')],['finish'])],'Releasing stock is a separate transaction, not a magical rollback of the previous database commit.','timeline'),
 watch:'Check the reservation before and after the payment fails. Retry a step if its message is lost.'},
 'outbox':{
 problem:'An order service needs to save an order and notify another service. If it writes to the database and broker separately, it can crash between those writes.',
 mechanism:'Save the order and an outbox event in the same database transaction. A relay publishes the pending event later. If the relay crashes after sending but before marking it sent, it may send the same event again.',
 analogy:'Write both a sale and its shipping request on the same sales slip. A clerk sends the shipping request later and marks it sent after confirmation.',
 terms:[['Outbox','A durable table of events that still need publication.'],['Relay','A process that reads pending rows and publishes them.'],['Deduplication','Recognizing an event ID that has already been applied.']],
 diagram:flow('One atomic write, then retryable publication',[row('Local database transaction',[b('Order row','order #42','good'),b('Outbox row','event #42 · pending','good')]),row('Asynchronous delivery',[b('Relay','reads pending','accent'),b('Broker','event #42'),b('Consumer','dedupe by event ID','good')],['publish','deliver'])],'The database records the intent durably. Publication retries may produce duplicate broker receipts.','flow'),
 watch:'Stop the relay after broker publication and before mark-sent. Restart and retry.'},
 'idempotency':{
 problem:'A client sends a payment request. The server charges the card, but the response is lost. The client cannot tell whether the charge happened.',
 mechanism:'The client supplies a stable request ID. The server stores the ID and result atomically with the payment effect. Retrying the same intent and ID returns the stored result instead of creating another charge.',
 analogy:'A restaurant gives an order number. Repeating “order 42” to ask for a receipt should return the existing order, not cook a second meal.',
 terms:[['Idempotency key','A stable ID identifying a single requested intent.'],['Atomic','The key and side effect succeed together or fail together.']],
 diagram:flow('Two requests with one stable identity',[row('First request',[b('Client','key: pay-42','accent'),b('Payment API','charge ₹100','good'),b('Stored result','charge #1','good')],['send','save']),row('Retry same key',[b('Client','key: pay-42','accent'),b('Payment API','already processed'),b('Same result','charge #1','good')],['retry','return'])],'The second request returns the same durable result instead of charging again.','compare'),
 watch:'Compare charges applied with the number of requests and duplicate packets.'},
 'backpressure':{
 problem:'A producer sends tasks faster than a worker can process them. If an unlimited queue accepts every task, memory consumption and waiting time can grow without bound.',
 mechanism:'Use a bounded receiving queue. When there is no space, the producer waits or slows down. When a worker completes a job, capacity becomes available again. Waiting work still needs a limit in production.',
 analogy:'A kitchen has room for three dishes on the counter. Waiters must wait until a chef clears a spot instead of piling dishes on the floor.',
 terms:[['Bounded queue','A queue with a maximum number of waiting jobs.'],['Backpressure','Feedback that slows a source when the receiver cannot accept more work.']],
 diagram:flow('The receiving queue is full',[row('Incoming work',[b('Producer','jobs 5, 6 wait','warn'),b('Queue','job 2 · job 3 · job 4','accent'),b('Worker','job 1','good')],['wait for space','process']),row('After completion',[b('Producer','job 5 admitted','good'),b('Queue','job 3 · job 4 · job 5','accent'),b('Worker','job 2','good')],['space opens','process'])],'Backpressure defers incoming work to keep the receiving queue within its capacity.','compare'),
 watch:'Look at peak queue depth, producer waiting work, and completed jobs.'},
 'load-shedding':{
 problem:'Traffic surges can saturate a service. When every request waits too long, timeouts and retries create even more work.',
 mechanism:'Reject excess work early. A service can favor high-priority requests while refusing lower-priority requests when its bounded queue is full. It trades some request success for a healthier system.',
 analogy:'A busy emergency room prioritizes urgent cases and redirects people when its capacity is exhausted.',
 terms:[['Admission control','Deciding whether a request can enter the system.'],['Load shedding','Rejecting or dropping excess work intentionally.']],
 diagram:flow('When the queue is full, admit useful work',[row('High load',[b('Incoming','high priority','accent'),b('Full queue','contains low priority','warn'),b('Admit high','evict low priority','good')],['arrives','policy']),row('Low priority',[b('Incoming','low priority'),b('Full queue','no capacity','warn'),b('Reject','try later','bad')],['arrives','policy'])],'Shedding deliberately rejects some requests so the worker is not overwhelmed.','compare'),
 watch:'Compare rejected jobs with completed jobs; rejection does not mean network failure.'},
 'circuit-breakers':{
 problem:'If a dependency is failing, repeatedly calling it can waste threads, connections and time, while adding more load to the unhealthy service.',
 mechanism:'A closed breaker allows calls. After enough failures it opens and rejects calls immediately. After a cooldown, a half-open breaker allows one probe. If the probe succeeds, the breaker closes; otherwise it opens again.',
 analogy:'An electrical breaker cuts power during a fault. After the fault is repaired, it can be reset and tested before normal operation resumes.',
 terms:[['Closed','Calls are permitted.'],['Open','New calls are rejected immediately.'],['Half-open','A limited probe tests recovery.']],
 diagram:flow('State machine: protect a failing dependency',[row('Normal to recovery',[b('Closed','allow calls','good'),b('Open','fail fast','bad'),b('Half-open','allow one probe','warn')],['failure threshold','cooldown']),row('Probe result',[b('Success','close breaker','good'),b('Failure','open again','bad')])],'Only the probe decides whether the dependency is ready for regular traffic.','timeline'),
 watch:'Count the calls blocked without reaching the dependency, then let a successful probe close the breaker.'},
 'delivery':{
 problem:'The sender transmits a message, the receiver processes it, but the acknowledgement gets lost. From the sender’s perspective, it looks like the message may never have arrived.',
 mechanism:'At-most-once delivery avoids retries, so messages may be lost. At-least-once delivery retries, so a message may arrive more than once. Deduplication with an atomic local effect can make repeated deliveries produce one effect.',
 analogy:'Send a numbered invoice. If its receipt never arrives, send it again. The recipient must recognize the original invoice number rather than pay twice.',
 terms:[['ACK','A message acknowledging receipt or processing.'],['Retry','A new attempt to deliver the same message.'],['Effectively once','Repeated delivery can produce one effect within a defined atomic boundary.']],
 diagram:flow('The acknowledgement is lost, not the original effect',[row('Attempt 1',[b('Producer','message #7','accent'),b('Consumer','applies effect','good'),b('ACK','lost','bad')],['send','reply']),row('Attempt 2',[b('Producer','message #7 again','accent'),b('Consumer','same message ID','warn'),b('Deduped effect','still one','good')],['retry','check ID'])],'A sender retries because it cannot know what happened. Deduplication is about effects, not eliminating delivery attempts.','timeline'),
 watch:'Compare send attempts, receipts, and business effects when ACKs are lost.'}
};

export type GuideStep={title:string;instruction:string;expected:string;run:(e:Engine)=>void};
const step=(title:string,instruction:string,expected:string,run:GuideStep['run']):GuideStep=>({title,instruction,expected,run});
const perform=(e:Engine,a:string,n=200)=>{e.action(a);e.run(n)};
const setUp=(e:Engine,id:string,up:boolean)=>{if(e.node(id).up!==up)e.toggle(id)};
const waitLeader=(e:Engine)=>{for(let i=0;i<150;i++){if(e.nodes.some(n=>n.up&&n.data.role==='leader'))break;if(!e.step())break}};
const liveLeader=(e:Engine)=>e.nodes.filter(n=>n.up&&n.data.role==='leader').sort((a,b)=>b.data.term-a.data.term)[0];

export const guides:Record<string,GuideStep[]>={
 'consistent-hashing':[
 step('Remove one server','Remove C from the ring and compare the moved-key count.','Only keys that belonged to C change their primary owner.',e=>setUp(e,'C',false)),
 step('Route a key','Send a lookup to its clockwise owner.','The request travels to a remaining physical server.',e=>perform(e,'Route key')),
 step('Restore C','Bring the same server back.','The original token positions and owner ranges are restored.',e=>setUp(e,'C',true))],
 'virtual-nodes':[
 step('One token per server','Observe the spread of primary ownership with one token each.','Some servers may own a larger share of the 120 sample keys.',e=>e.setConfig('virtual',1)),
 step('Add virtual tokens','Give each physical server 16 positions.','Ownership tends to be more balanced. Compare the bars for this sample.',e=>e.setConfig('virtual',16)),
 step('Remove C','Simulate a membership change with virtual tokens.','C’s ranges move to other physical nodes.',e=>setUp(e,'C',false))],
 'leader-election':[
 step('Elect a leader','Start a candidate and deliver votes until a leader appears.','A candidate needs three votes in this five-member cluster.',e=>{e.action('Start election');waitLeader(e)}),
 step('Stop the leader','Kill the active leader and let the next election complete.','An available majority can elect a different leader in a higher term.',e=>{e.action('Kill leader');waitLeader(e)}),
 step('Split the network','Partition the cluster into groups; advance enough events for an election.','Only a group with three live members can elect a new leader.',e=>{e.setNet('partition',true);e.run(100)})],
 'raft':[
 step('Commit a command','Elect a leader, submit a command, and replicate it.','The log contains a committed entry once a majority stores it.',e=>{e.action('Start election');waitLeader(e);perform(e,'Submit command',70)}),
 step('Isolate the leader','Put the leader alone in group 2 and submit another command before a new election.','The isolated leader cannot commit the new entry without two other replicas.',e=>{const l=liveLeader(e);if(l){for(const n of e.nodes)e.setGroup(n.id,n.id===l.id?1:0);e.setNet('partition',true);e.action('Submit command');e.run(8)}}),
 step('Heal and reconcile','Heal the partition and let heartbeats and elections settle.','The cluster can elect a majority leader and reconcile logs. Committed entries remain.',e=>{e.setNet('partition',false);e.run(160)})],
 'quorum':[
 step('Write to five replicas','Keep N=5, W=3 and R=3. Write one value.','Three distinct acknowledgements can complete the write.',e=>perform(e,'Write value')),
 step('Lose two replicas','Stop D and E, then read.','Three live replicas are still enough for R=3.',e=>{setUp(e,'D',false);setUp(e,'E',false);perform(e,'Read value')}),
 step('Lose one more replica','Stop C and try a write.','Two live replicas cannot satisfy W=3; the operation times out.',e=>{setUp(e,'C',false);perform(e,'Write value')})],
 'eventual-consistency':[
 step('Write on both sides','Split the network. Write at A and at E.','Replicas can accept different local values while disconnected.',e=>{e.setNet('partition',true);perform(e,'Write at A');perform(e,'Write at E')}),
 step('Read replicas','Inspect the current value on each replica.','Multiple values indicate divergence, not lost liveness.',e=>e.action('Read all')),
 step('Heal and synchronize','Restore connectivity and run repair.','Under this lab’s policy, replicas converge to a selected version.',e=>{e.setNet('partition',false);perform(e,'Sync replicas');e.action('Read all')})],
 'vector-clocks':[
 step('Independent events','Create local events at A and B with no messages.','The timestamp vectors are incomparable: the events are concurrent.',e=>{e.action('Local A');e.action('Local B')}),
 step('Send a causal message','Send A’s vector to B and deliver it.','B merges the components and increments its own.',e=>perform(e,'Send A')),
 step('Propagate the history','Send a message from B to C.','C’s new vector contains the earlier causal history.',e=>perform(e,'Send B'))],
 'lamport':[
 step('Events without communication','Create two local events at A and one at B.','Different logical numbers do not prove causality.',e=>{e.action('Local A');e.action('Local A');e.action('Local B')}),
 step('Send from A to B','Deliver one timestamped message.','B’s counter becomes greater than both its prior value and the sent value.',e=>perform(e,'Send A')),
 step('Send from B to C','Observe the logical counter on C after receiving.','The causal chain has increasing timestamps.',e=>perform(e,'Send B'))],
 'gossip':[
 step('Seed one peer','Give A the rumor.','Only A knows the information.',e=>e.action('Seed rumor')),
 step('Spread for one round','Let informed peers contact one selected peer.','The number of informed peers can increase, but not everyone learns at once.',e=>perform(e,'Gossip round')),
 step('Repeat rounds','Run eight more rounds and deliver messages.','Repeated communication spreads the rumor to more peers.',e=>{for(let i=0;i<8;i++)perform(e,'Gossip round')})],
 'split-brain':[
 step('Elect independently','Split the network with local elections allowed.','Each connected group elects its own leader.',e=>{e.setConfig('majority',0);e.setNet('partition',true);e.action('Elect leaders')}),
 step('Make conflicting writes','Write on both leaders.','Two different values can be accepted independently.',e=>perform(e,'Write on leaders')),
 step('Heal the partition','Reconcile the independently accepted values.','The lab detects divergence; the chosen resolution loses one value.',e=>perform(e,'Heal and reconcile'))],
 'partitions':[
 step('Create a 3–2 split','Keep majority policy and elect on each side.','Only the three-member group can elect.',e=>{e.setConfig('majority',1);e.setNet('partition',true);e.action('Elect leaders')}),
 step('Write with majority policy','Write on the elected leader.','Only the majority accepts a coordinated write.',e=>perform(e,'Write on leaders')),
 step('Compare availability-first behavior','Disable majority checks and elect again, then write.','Both sides can accept independent writes, creating conflicting values.',e=>{e.setConfig('majority',0);e.action('Elect leaders');perform(e,'Write on leaders')})],
 'distributed-locking':[
 step('Grant A a lease','Acquire A’s token. Advance until the lease expires.','A retains token 1 locally even after the service expires its lease.',e=>perform(e,'Acquire A')),
 step('Grant B and write','Acquire B’s newer token, then write to the resource.','The resource records token 2 as the highest accepted token.',e=>{perform(e,'Acquire B');perform(e,'Write B')}),
 step('Let A resume','Try writing with A’s old token.','The resource rejects token 1 because token 2 was already used.',e=>perform(e,'Write A'))],
 'two-phase-commit':[
 step('Prepare both participants','Start a transaction and deliver the two prepare requests, but not votes.','Both DBs record prepared state. The coordinator has not decided.',e=>{e.action('Begin transaction');e.step();e.step()}),
 step('Crash the coordinator','Stop the coordinator before the votes arrive, then run pending events.','Prepared participants cannot guess the decision and remain prepared.',e=>{setUp(e,'C',false);e.run(30)}),
 step('Recover and finish','Restart coordinator, resend the decision if needed, and deliver it.','The recovered undecided coordinator aborts; prepared participants release their promises.',e=>{setUp(e,'C',true);perform(e,'Retry decision')})],
 'saga':[
 step('Reserve inventory','Place an order; execute the reserve and its acknowledgement.','Inventory contains a reservation; payment is still in progress.',e=>{e.action('Place order');e.step();e.step()}),
 step('Fail the payment','Deliver the charge request and failed response.','The orchestrator starts the compensation step.',e=>{e.step();e.step()}),
 step('Run compensation','Deliver the release request and acknowledgement.','The reservation is removed, and the saga finishes compensated.',e=>e.run(50))],
 'outbox':[
 step('Commit an order','Create an order and outbox row in the database.','Both records exist before any broker message.',e=>e.action('Create order')),
 step('Crash the relay','Poll until the broker receives the event, then stop the relay before mark-sent.','The broker has a receipt, but the outbox still says pending.',e=>{e.action('Poll outbox');e.run(3);setUp(e,'R',false);e.run(30)}),
 step('Recover and publish again','Restart the relay and poll pending records.','The broker may receive the event twice, but consumer dedupe applies it once.',e=>{setUp(e,'R',true);perform(e,'Poll outbox')})],
 'idempotency':[
 step('Charge once','Send payment with the initial request ID.','The API stores one charge and its result.',e=>perform(e,'Send payment')),
 step('Retry the same key','Retry the same payment under 100% packet duplication.','Duplicate deliveries do not repeat the charge with dedupe enabled.',e=>{e.setNet('duplicate',100);perform(e,'Retry same key')}),
 step('Disable deduplication','Repeat the same request without stored-key enforcement.','Extra charges demonstrate why the idempotency boundary matters.',e=>{e.setConfig('dedupe',0);perform(e,'Retry same key')})],
 'backpressure':[
 step('Send a burst','Schedule 12 jobs with capacity 3. Advance through initial arrivals.','Excess work waits at the producer instead of growing the receiver queue.',e=>{e.action('Burst 12 requests');e.run(24)}),
 step('Let the worker drain','Process the remaining events.','Deferred work enters as space becomes available.',e=>e.run(250)),
 step('Make the worker slower','Increase worker service time and send another burst.','Longer service times increase waiting without unbounded receiver growth.',e=>{e.setConfig('service',18);e.action('Burst 12 requests');e.run(28)})],
 'load-shedding':[
 step('Send a burst','Send 12 requests into a queue of capacity 3.','Some requests are refused when capacity is exhausted.',e=>{e.action('Burst 12 requests');e.run(35)}),
 step('Drain the queue','Deliver and process remaining accepted jobs.','Accepted jobs complete while rejected work is not processed.',e=>e.run(150)),
 step('Slow the worker','Increase service ticks and send another burst.','The service rejects more excess work to protect the queue.',e=>{e.setConfig('service',18);perform(e,'Burst 12 requests',250)})],
 'circuit-breakers':[
 step('Fail the dependency','Send five requests while the dependency returns failures.','The breaker opens after the threshold; later calls fail fast.',e=>perform(e,'Send 5 requests')),
 step('Wait for recovery','Make dependency healthy and advance cooldown.','The breaker moves to half-open and allows one probe.',e=>{e.setConfig('failure',0);perform(e,'Wait cooldown')}),
 step('Probe the dependency','Send one trial request and deliver its response.','A successful probe closes the breaker and regular calls can resume.',e=>perform(e,'Send request'))],
 'delivery':[
 step('Lose acknowledgements','Use retry mode, send one message, and let finite retries finish.','The consumer receives repeated copies because no ACK reaches the sender.',e=>perform(e,'Send message')),
 step('Protect effects','Enable retry with deduplicated effects and send another message.','Repeated deliveries of the new message produce only one additional effect.',e=>{e.setConfig('mode',2);perform(e,'Send message')}),
 step('Compare no-retry mode','Set no-retry mode and 100% packet loss, then send a new message.','This message is lost; avoiding retries sacrifices delivery.',e=>{e.setConfig('mode',0);e.setNet('drop',100);perform(e,'Send message')})]
};

// Suggested follow-up experiments use the free simulation, not canned results.
export const challenges:Record<string,string>={
 'consistent-hashing':'Set replication factor to 3, remove C, and route several keys. Can a primary owner stay the same while the replica set changes?',
 'virtual-nodes':'Compare one token per server with 16 tokens per server. Is the primary-key count perfectly equal? Can a single popular key still overload one server?',
 'leader-election':'Partition the cluster, stop the leader, and step through the next election. Can the two-node group elect a new leader? Compare terms.',
 'raft':'After committing a command, partition the current leader into a two-node group. Submit again and inspect the commit indexes before and after healing.',
 'quorum':'Stop three replicas. Lower R from 3 to 2 and try a read. What availability did you gain, and does R + W still exceed N?',
 'eventual-consistency':'Write a different value on each side of a partition. Heal without using Sync replicas, then read. What changes when you explicitly run repair?',
 'vector-clocks':'Create a local event on C before sending A to B. Is C’s event concurrent with A’s? Send B to C and compare the vectors again.',
 'lamport':'Create two local events on A and one on B without sending a packet. Can the larger scalar timestamp tell you which event caused another?',
 'gossip':'Partition the network, seed one rumor, and run ten rounds. How many peers can become informed? Heal and repeat the rounds.',
 'split-brain':'Repeat the split with Require majority enabled. Compare the number of elected leaders and the writes accepted with majority checks disabled.',
 'partitions':'Change the partition groups so only two live nodes can communicate with the original leader. Elect leaders, write, and compare the majority and local-availability policies.',
 'distributed-locking':'Repeat the lease-expiry experiment with resource fencing disabled. Does the old holder’s write now change the resource?',
 'two-phase-commit':'Reset the simulation, set the payment participant to Votes NO, and begin a transaction. Can any prepared participant commit after the coordinator decides ABORT?',
 'saga':'Stop the inventory service just before compensation arrives. Restart it and use Retry step. What must be durable for the reservation to be released?',
 'outbox':'Stop the relay before publishing an order. Restart and poll the outbox. Then duplicate a PUBLISH packet and compare broker receipts with consumer effects.',
 'idempotency':'Retry one payment with the same key, then select New payment. Can a genuinely new request produce a second charge while retries do not?',
 'backpressure':'Set queue capacity to 1 and worker service time to 20 ticks. Send a burst. Where is the waiting work stored, and how does that differ from rejecting it?',
 'load-shedding':'Compare a burst with queue capacity 1 versus 6. Which configuration rejects more work? How might accepting more work affect latency?',
 'circuit-breakers':'Open the breaker, leave the dependency failing, and wait for cooldown. Send a probe. Does the breaker close or open again?',
 'delivery':'Enable retry with deduplicated effects and normal ACKs. Drop just one acknowledgement in the Packets tab. Compare attempts, receipts, and effects.'
};
