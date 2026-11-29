/* Beauty Master 02: pure expression projection. NOT a world engine or an evidence verifier.
 * The host must supply the canonical AtlasCrabBody and a trusted evidence verifier.
 * No listener, network, clock, signature, action or identity is created here.
 */
(function(root){
'use strict';
const C=Object.freeze({
  curiosity: Object.freeze({source:'local_ui',kinds:['attention'],label:'Curiosity',maxAge:850}),
  greeting: Object.freeze({source:'local_ui',kinds:['local_greeting'],label:'Local greeting',maxAge:640}),
  peer_greeting: Object.freeze({source:'peer_event',kinds:['peer_greeting'],label:'Greeting received from another player',maxAge:640}),
  listening: Object.freeze({source:'acho_voice',kinds:['listening'],label:'Listening',maxAge:5000}),
  conversation: Object.freeze({source:'acho_voice',kinds:['speaking'],label:'Speaking',maxAge:5000}),
  processing: Object.freeze({source:'engine',kinds:['processing'],label:'Processing',maxAge:5000}),
  rest: Object.freeze({source:'local_ui',kinds:['rest','settle'],label:'Resting',maxAge:5000}),
  interaction_available: Object.freeze({source:'world',kinds:['interaction_available'],label:'Interaction available',maxAge:5000}),
  orientation: Object.freeze({source:'world',kinds:['selected_entity'],label:'Looking toward selected element',maxAge:5000}),
  awaiting_authorization: Object.freeze({source:'authority',kinds:['awaiting_authorization'],label:'Waiting for human authorization',maxAge:5000}),
  danger: Object.freeze({source:'world',kinds:['danger_observed'],label:'Danger observed',maxAge:5000})
});
function own(k){return Object.prototype.hasOwnProperty.call(C,k)}
function neutral(B){return B&&typeof B.pose==='function'?{...B.pose(0,1,1),sp:1,look:null}:null}
function frame(label,state,signal,pose,cause){
  const machine={state,expression:signal?.expression||null,meaning:label,source:signal?.source||null,evidence_ref:signal?.evidence_ref||null,observed_at:signal?.observed_at??null,cause,authorization:'unchanged'};
  return {visual:{text:label,pose},auditory:{text:label},machine};
}
function deny(B,cause){return frame('Expression unavailable · '+cause,'NO_DATA',null,neutral(B),cause)}
function poseForExpression(B,expression,elapsed,motion,data={}){
  let p=neutral(B);if(!p||!own(expression))return p;
  const t=Math.max(0,Number.isFinite(elapsed)?elapsed:0);
  switch(expression){
    case 'curiosity':if(motion){const w=Math.sin(Math.PI*Math.min(1,t/850));p.raise=.3*w;p.open=.35+.2*w;}break;
    case 'greeting':case 'peer_greeting':if(motion)p={...B.pose(0,1,Math.min(1,t/B.GREET)),sp:1,look:null};else{p.raise=.35;p.open=.48;}break;
    case 'listening':p.raise=.35;p.open=.48;break;
    case 'conversation':p.raise=.24;p.open=motion?.35+.20*Math.sin(t/140):.35;break;
    case 'processing':p.raise=.18;p.open=.24;break; // no invented gait; canonical world movement remains separate
    case 'rest':if(motion&&data.kind==='settle')p.sp=Math.min(1,t/B.SETTLE);break;
    case 'interaction_available':p.raise=.4;p.open=.45;break;
    case 'orientation':if(Number.isFinite(data.dx)&&Number.isFinite(data.dy)&&typeof B.gazeOf==='function')p.look=B.gazeOf(data.dx,data.dy);break;
    case 'awaiting_authorization':p.raise=0;p.open=.08;break;
    case 'danger':p.raise=.14;p.open=.10;break;
  }
  return p;
}
function project(signal,B,now,verifyEvidence,options={}){
  if(!B||typeof B.pose!=='function'||typeof B.gazeOf!=='function'||!Number.isFinite(B.GREET)||B.GREET<=0||!Number.isFinite(B.SETTLE)||B.SETTLE<=0)return deny(null,'canonical_body_unavailable');
  if(!signal||typeof signal!=='object'||!own(signal.expression))return deny(B,'expression_unavailable');
  const spec=C[signal.expression];
  if(signal.source!==spec.source||!spec.kinds.includes(signal.kind)||signal.state!=='OBSERVED')return deny(B,'source_or_state_unverified');
  if(typeof signal.evidence_ref!=='string'||!signal.evidence_ref.trim()||signal.evidence_ref.length>256)return deny(B,'evidence_reference_missing');
  if(!Number.isFinite(now)||!Number.isFinite(signal.observed_at)||!Number.isFinite(signal.expires_at)||signal.observed_at>now||now>=signal.expires_at||signal.expires_at<=signal.observed_at||now-signal.observed_at>=spec.maxAge)return deny(B,'stale_or_invalid_time');
  if(signal.expression==='orientation'&&(!Number.isFinite(signal.dx)||!Number.isFinite(signal.dy)||Math.hypot(signal.dx,signal.dy)<1))return deny(B,'direction_unavailable');
  let trusted=false;try{trusted=typeof verifyEvidence==='function'&&verifyEvidence(signal)===true}catch(e){trusted=false}
  if(!trusted)return deny(B,'evidence_unverified');
  const motion=options.reduced!==true&&options.secondary!==false;
  return frame(spec.label,'OBSERVED',signal,poseForExpression(B,signal.expression,now-signal.observed_at,motion,signal),null);
}
const api=Object.freeze({C,poseForExpression,project});
if(typeof module==='object'&&module.exports)module.exports=api;else root.AtlasCrabExpressionCandidate=api;
})(typeof window!=='undefined'?window:globalThis);
