/* Ephemeral movement never writes to ah_cases or spends a save revision. */
(function(root){
'use strict';
const encoder=new TextEncoder(),decoder=new TextDecoder();
const b64=bytes=>btoa(String.fromCharCode(...bytes));
const unb64=str=>Uint8Array.from(atob(str),c=>c.charCodeAt(0));
class MovementLink {
 constructor(client,roomId,actor){this.client=client;this.roomId=roomId;this.actor=actor;this.status='connecting';this.peer=null;this.closed=false;this.sequence=0;this.received=new Map();this.lastSend=0;this.lastTrack=0;this.sending=false;this.session=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');}
 async start(){
  try{
   // The room UUID is only returned by participant-authorized RPCs. Derive an
   // opaque topic and encrypt all movement; never send case answers or rewards.
   const material=await crypto.subtle.digest('SHA-256',encoder.encode('after-hours/movement/v1/'+this.roomId));
   this.key=await crypto.subtle.importKey('raw',material,'AES-GCM',false,['encrypt','decrypt']);
   const topicBytes=await crypto.subtle.digest('SHA-256',encoder.encode('after-hours/topic/v1/'+this.roomId));
   if(this.closed)return;
   const topic=Array.from(new Uint8Array(topicBytes),x=>x.toString(16).padStart(2,'0')).join('');
   this.channel=this.client.channel('walk:'+topic,{config:{broadcast:{self:false},presence:{key:this.session}}});
   this.channel.on('broadcast',{event:'step'},({payload})=>{void this.receive(payload)});
   this.channel.on('presence',{event:'sync'},()=>{
    if(this.peer&&!Object.keys(this.channel.presenceState()).includes(this.peer.session))this.peer=null;
   });
   this.channel.subscribe(status=>{
    if(this.closed)return;
    if(status==='SUBSCRIBED'){this.status='connected';this.lastSend=0;void this.channel.track({session:this.session});}
    else if(['CLOSED','CHANNEL_ERROR','TIMED_OUT'].includes(status)){this.status='reconnecting';this.peer=null;}
   });
  }catch{this.status='unavailable';}
 }
 async receive(payload){
  try{
   if(this.closed||!payload||typeof payload.iv!=='string'||typeof payload.body!=='string'||payload.body.length>2048)return;
   const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(payload.iv)},this.key,unb64(payload.body));
   const p=JSON.parse(decoder.decode(plain));
   if(this.closed||!root.AfterHoursGeometry.validPosition(p)||p.actor===this.actor||typeof p.session!=='string'||!Number.isSafeInteger(p.seq))return;
   if(p.seq<=(this.received.get(p.session)??-1))return;
   this.received.set(p.session,p.seq);if(this.received.size>10)this.received.delete(this.received.keys().next().value);
   this.peer={...p,receivedAt:performance.now()};
  }catch{/* Invalid, stale, or unrelated packets cannot affect the game. */}
 }
 async publish(position,now=performance.now()){
  if(this.closed||!['connected','reconnecting'].includes(this.status)||!this.channel||this.sending||now-this.lastSend<(position.walking?100:1000))return;
  this.lastSend=now;this.sending=true;
  try{
   const iv=crypto.getRandomValues(new Uint8Array(12));
   const p={...position,actor:this.actor,session:this.session,seq:++this.sequence};
   const body=await crypto.subtle.encrypt({name:'AES-GCM',iv},this.key,encoder.encode(JSON.stringify(p)));
   if(this.closed)return;
   const result=await this.channel.send({type:'broadcast',event:'step',payload:{iv:b64(iv),body:b64(new Uint8Array(body))}});
   this.status=result==='ok'?'connected':'reconnecting';
  }catch{this.status='reconnecting';}finally{this.sending=false;}
 }
 snapshot(now=performance.now()){
  if(this.peer&&now-this.peer.receivedAt>6500)this.peer=null;
  return {status:this.status,peer:this.peer};
 }
 close(){this.closed=true;this.peer=null;this.status='closed';if(this.channel)void this.client.removeChannel(this.channel);}
}
root.AfterHoursMovement={connect(client,roomId,actor){const link=new MovementLink(client,roomId,actor);void link.start();return link;},MovementLink};
})(typeof window!=='undefined'?window:globalThis);
