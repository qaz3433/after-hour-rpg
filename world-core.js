/* Geometry is shared by the renderer, networking validation and regression tests. */
(function (root) {
'use strict';
const width=1800,height=1250;
const buildings=[
 {id:'nightjar',x:210,y:110,w:570,h:405,label:'The Nightjar',atlas:0},
 {id:'market',x:1190,y:165,w:390,h:300,label:'Lantern Market',atlas:1},
 {id:'station',x:1220,y:815,w:400,h:315,label:'Signal Station',atlas:2},
 {id:'rewards',x:200,y:875,w:340,h:260,label:'Token House',atlas:0}
];
const props=[
 {kind:'bicycle',x:390,y:530,r:25},{kind:'bicycle',x:850,y:750,r:25},
 {kind:'bicycle',x:1550,y:785,r:25},
 ...[[210,535],[775,535],[1200,490],[1570,490],[200,1150],[550,1150],[1200,1140],[1630,1140]].map(([x,y])=>({kind:'planter',x,y,r:16})),
 {kind:'tree',x:120,y:540,r:19},{kind:'tree',x:810,y:300,r:19},
 {kind:'tree',x:1100,y:470,r:19},{kind:'tree',x:1640,y:530,r:19},
 {kind:'tree',x:150,y:810,r:19},{kind:'tree',x:760,y:920,r:19},
 {kind:'tree',x:1100,y:1140,r:19},{kind:'tree',x:1680,y:870,r:19},
 {kind:'bench',x:730,y:540,r:27},{kind:'bench',x:1160,y:720,r:27},
 {kind:'table',x:290,y:570,r:27},{kind:'table',x:1350,y:510,r:27},
 {kind:'lamp',x:180,y:610,r:10},{kind:'lamp',x:780,y:610,r:10},
 {kind:'lamp',x:1095,y:610,r:10},{kind:'lamp',x:1620,y:610,r:10},
 {kind:'lamp',x:580,y:1090,r:10},{kind:'lamp',x:1170,y:1030,r:10}
];
function safe(x,y,r=12){
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<r+25||y<r+35||x>width-r-25||y>height-r-25)return false;
 // Canal has two real, walkable stone bridges.
 if(x>900-r&&x<1060+r&&!((y>595+r&&y<705-r)||(y>960+r&&y<1050-r)))return false;
 if(buildings.some(b=>x>b.x+30-r&&x<b.x+b.w-30+r&&y>b.y+70-r&&y<b.y+b.h-12+r))return false;
 if(props.some(p=>Math.hypot(x-p.x,y-p.y)<p.r+r))return false;
 return true;
}
function move(p,dx,dy,dt){
 const n=Math.hypot(dx,dy);if(!n)return {...p};
 const d=180*Math.min(Math.max(dt,0),.05)/n;
 let x=p.x,y=p.y;if(safe(x+dx*d,y))x+=dx*d;if(safe(x,y+dy*d))y+=dy*d;
 return {x,y};
}
function validPosition(p){return p&&['jill','marta'].includes(p.actor)&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&safe(p.x,p.y)&&['up','down','left','right'].includes(p.facing);}
const api={width,height,buildings,props,safe,move,validPosition,spawn:{jill:{x:505,y:625},marta:{x:580,y:625}}};
if(typeof module!=='undefined')module.exports=api;else root.AfterHoursGeometry=api;
})(typeof window!=='undefined'?window:globalThis);
