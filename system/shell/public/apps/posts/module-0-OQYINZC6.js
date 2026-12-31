import{a as Fe,b as ne,c as Ie,d as wc,e as ms,f as hs,g as xt,h as fs,i as Zs,j as Hn,k as gs,m as Kn,n as Yn}from"./chunk-DXG5DTQD.js";import{a as Gn,b as bs}from"./chunk-QIH2RLU7.js";import{a as U}from"./chunk-L766HC22.js";import{a as fc}from"./chunk-PQLN4WFH.js";import{E as Wn,V as mc,W as hc,a as Xs,b as ei,c as Et,d as ac,e as ct,f as xe,o as Ae,oa as Me,p as je,pa as dt,qa as vt,r as de,ra as ti,sa as gc,t as lc,ta as bc,ua as yc,va as W,y as cc}from"./chunk-ENGXVUH5.js";import{A as Yl,B as Gl,C as Un,D as Vn,E as Ql,F as Bn,G as qn,H as Jl,I as Yo,J as Go,K as Tt,L as Xl,M as Zl,N as ec,O as Qo,P as tc,Q as Js,R as N,T as dc,U as uc,V as pc,a as Vl,b as Xe,c as Bl,d as It,e as ql,j as Wl,l as Ys,m as ds,n as us,o as Gs,p as Qs,q as wt,r as Wo,s as it,t as Ho,u as at,v as Ko,w as lt,x as Fn,y as Hl,z as Kl}from"./chunk-NYG5DYXZ.js";import{a as zl,d as p,j as P,m as l,n as Ks,p as Ul,s as V,t as T,u as cs}from"./chunk-J3UE5VBW.js";import"./chunk-AMJUQETR.js";import{ja as qt,pa as ps}from"./chunk-VGC22SII.js";import{e as qo,h as sc,j as nc,k as Jo,n as rc,o as Xo,p as oc,q as ic,s as ve,t as Zo,u as q}from"./chunk-APE4V3UI.js";import{a as ce,d as Je,e as Fl,f as Bo}from"./chunk-TNOC6UAQ.js";import"./chunk-SQE76S5B.js";var si=class{values={};string(t){let s=this.values[t];return typeof s=="string"?s:void 0}flag(t){return this.values[t]===!0}list(t){let s=this.values[t];return Array.isArray(s)?s.filter(n=>typeof n=="string"):[]}},ni=class{name;host;title;theme;scheme;locale;locales;localized;icons;url;base;prerender;prerenderRenderer;worker;transitions;utilities;focusOnNavigate;stores;root;layout;extensionsOff;profiles;argsSchema;args=new si;lifecycle=null;constructor(t){this.name=t.name,this.host=t.host,this.title=t.title,this.theme=t.theme,this.scheme=t.scheme??"system",this.locale=t.locale??"en";let s=t.locales??[];if(this.locales=s.length>0?[...s]:[this.locale],!this.locales.includes(this.locale))throw new Error(`The app's locale "${this.locale}" is not among its locales (${this.locales.join(", ")})`);this.localized=this.locales.length>1,this.icons=t.icons??"lucide",this.url=t.url===void 0?void 0:t.url.replace(/\/+$/,""),this.base=qo(t),this.prerender=t.prerender===!0||typeof t.prerender=="string",this.prerenderRenderer=t.prerender==="markup"||t.prerender==="browser"?t.prerender:void 0,this.worker=t.worker===!0,this.transitions=t.transitions===!0,this.utilities=t.utilities===!0,this.focusOnNavigate=t.focusOnNavigate!==!1;let n={};n.main={};let r=t.stores??{};for(let i of Object.keys(r))n[i]=r[i]??{};this.stores=n,this.root=t.root,this.layout=t.layout,this.extensionsOff=t.extensions?.off??[];let o=t.profiles??{};for(let i of Object.keys(o))if(!/^[a-z][a-z0-9-]*$/.test(i))throw new Error(`The profile name "${i}" is not lower-case letters, digits and dashes starting with a letter`);this.profiles=o,this.argsSchema=t.args??{}}restart(t){return this.lifecycle===null?Promise.reject(new Error("the app is not running")):this.lifecycle.restart(t)}quit(t){return this.lifecycle===null?Promise.reject(new Error("the app is not running")):this.lifecycle.quit(t)}},vc=e=>new ni(e);var Dt=(e,t,s)=>{if(typeof e.addEventListener=="function")return e.start?.(),e.addEventListener(t,s),()=>e.removeEventListener?.(t,s);if(typeof e.on=="function"){let n=e.on(t,s);return typeof n=="function"?n:()=>{}}throw new TypeError("port has no addEventListener or on")};var Bg=e=>{if(!(e instanceof Error))return{name:"Error",message:String(e)};let t={name:e.name,message:e.message},n=JSON.parse(JSON.stringify(e)??"{}");if(typeof n=="object"&&n!==null&&!Array.isArray(n)){let r=n;for(let o of Object.keys(r))t[o]=r[o]}return t},qg=e=>{let t=new Error(e.message);t.name=e.name;for(let s of Object.keys(e))s!=="name"&&s!=="message"&&Reflect.set(t,s,e[s]);return t},Qn=e=>e.data,xc=(e,t)=>({dispose:Dt(e,"message",n=>{let r=Qn(n);if(typeof r!="object"||r===null)return;let o=r;if(o.kind!=="request"||typeof o.id!="string"||typeof o.name!="string")return;let i=o.id,a=o.name,c=o.payload,d=h=>e.postMessage(h),u=t[a];if(typeof u!="function"){d({kind:"response",id:i,ok:!1,error:{name:"Error",message:"unknown request"}});return}let g={progress:h=>e.postMessage({kind:"progress",id:i,value:h})};Promise.resolve().then(()=>u(c,g)).then(h=>d({kind:"response",id:i,ok:!0,value:h}),h=>d({kind:"response",id:i,ok:!1,error:Bg(h)}))})}),Jn=(e,t={})=>{let s=t.timeoutMs??5e3,n=t.idPrefix??"",r=0,o=!1,i=new Map,a=v=>{let _=i.get(v);if(_)return i.delete(v),_.timer!==null&&clearTimeout(_.timer),_},c=Dt(e,"message",v=>{let _=Qn(v);if(typeof _!="object"||_===null)return;let m=_;if(typeof m.id!="string")return;if(m.kind==="progress"){let b=i.get(m.id);b&&b.onProgress?.(m.value);return}if(m.kind!=="response")return;let f=a(m.id);f&&(m.ok?f.resolve(m.value):f.reject(qg(m.error??{name:"Error",message:"the request failed"})))}),d=()=>{if(o)return;o=!0;let v=[...i.values()];i.clear();for(let _ of v)_.timer!==null&&clearTimeout(_.timer),_.reject(new Error(`rpc: closed with request "${_.name}" in flight`));c()},u=Dt(e,"error",d),g=Dt(e,"messageerror",d),h=(v,_,m={})=>{if(o)return Promise.reject(new Error(`rpc: request "${v}" sent after close`));let f=`${n}${r++}`,b=m.timeoutMs??s;return new Promise((x,E)=>{let L={name:v,resolve:x,reject:E,timer:null,onProgress:m.onProgress};b>0&&(L.timer=setTimeout(()=>{let I=a(f);I&&I.reject(new Error(`rpc: request "${v}" timed out after ${b}ms`))},b)),i.set(f,L);try{e.postMessage({kind:"request",id:f,name:v,payload:_},m.transfer)}catch(I){let z=a(f);z&&z.reject(I instanceof Error?I:new Error(String(I)))}})},y=(v,_,m={})=>{e.postMessage({kind:"request",id:`${n}${r++}`,name:v,payload:_},m.transfer)},w=()=>{u(),g()};return{request:h,post:y,close:()=>{d(),w()}}},Xn=(e,t)=>{let s=[],n=new Map,r=!1,o=0;for(let a of Object.keys(t)){let c=t[a];c!==void 0&&(n.set(a,c),s.push(c.on(d=>{r||e.postMessage({kind:"event",event:a,value:d})})))}let i=Dt(e,"message",a=>{let c=Qn(a);if(typeof c!="object"||c===null)return;let d=c;if(d.kind!=="event"||typeof d.event!="string")return;let u=n.get(d.event);if(!u){o++;return}r=!0;try{u.emit(d.value)}finally{r=!1}});return{dispose:()=>{i();for(let a of s)a()},ignored:()=>o}},en=(e,t,s,n)=>{let r=n.owner,o=[],i=!0;r&&o.push(s.subscribe(c=>{if(i){i=!1;return}e.postMessage({kind:"mirror",signal:t,value:c})}));let a=Dt(e,"message",c=>{let d=Qn(c);if(typeof d!="object"||d===null)return;let u=d;if(u.signal===t){if(r&&u.kind==="hello"){e.postMessage({kind:"mirror",signal:t,value:s.peek()});return}!r&&u.kind==="mirror"&&(s.value=u.value)}});return o.push(a),r||e.postMessage({kind:"hello",signal:t}),{dispose:()=>{for(let c of o)c()}}};var Wg=Object.freeze(["app.paused","app.resumed","bluetooth.disconnected","bluetooth.value","calls.on","capture.state","computer.sessions","heart.rate","library.changed","library.transcribe","live.action","lock.pin","lock.wake","lock.sleep","home.pressed","media.transcode","messages.onSend","page.message","stores.event","assistant.acting","tasks.done","terminal.data","terminal.exit","window.fullscreen","workout.control","workout.sample","workout.state"]);var $c=new WeakMap,kc=null,Zn=(e=3e3)=>new Promise(t=>{let s=Date.now(),n=()=>{let r=globalThis.carlos;if(r!==void 0){let o=$c.get(r);if(o!==void 0){kc=o,t(o.carlos);return}let i=Jn(r.port,{idPrefix:"app:"}),a={};for(let h of Wg)a[h]=ce();Xn(r.port,a);let c=null,u={present:!0,ready:i.request("app.info",[]).then(h=>(h!==null&&typeof h=="object"&&(c=h),h)),can:h=>c!==null&&Array.isArray(c.capabilities)&&c.capabilities.includes(h),request:(h,y,w)=>i.request(h,y===void 0?[]:y,w),on:(h,y)=>a[h]?.on(y)??(()=>{}),port:r.port},g={port:r.port,carlos:u};$c.set(r,g),kc=g,t(u)}else Date.now()-s>e?t(null):setTimeout(n,20)};n()});var er=e=>{let t=parseInt(e.slice(1),16);return[t>>16&255,t>>8&255,t&255]},Hg=e=>"#"+e.map(t=>Math.round(Math.min(255,Math.max(0,t))).toString(16).padStart(2,"0")).join(""),tr=e=>{if(typeof e!="string")return null;let t=e.trim().replace(/^#/,"").toLowerCase();return/^[0-9a-f]{6}$/.test(t)?"#"+t:/^[0-9a-f]{3}$/.test(t)?"#"+[...t].map(s=>s+s).join(""):null},ws=(e,t,s)=>{let[n,r]=[er(e),er(t)];return Hg(n.map((o,i)=>o*s+r[i]*(1-s)))},vs=e=>{let t=o=>{let i=o/255;return i<=.03928?i/12.92:((i+.055)/1.055)**2.4},[s,n,r]=er(e);return .2126*t(s)+.7152*t(n)+.0722*t(r)},ys=(e,t)=>{let[s,n]=[vs(e),vs(t)].sort((r,o)=>o-r);return(s+.05)/(n+.05)};var ri=(e,t,s)=>{for(let n=.5;n<=1;n+=.02){let r=ws(e,t,n);if(ys(r,t)>=s)return r}return e},_c=(e,t)=>{let[s,n,r]=er(e);return`rgba(${s}, ${n}, ${r}, ${t})`},Kg=Object.freeze({layer:"#2a2320",layerText:"#f3ead8",layerText2:"#b9ad9c",layerQuiet:"#3a322e",layerPrimary:"#f3ead8",onLayerPrimary:"#2a2320"}),Yg=Object.freeze({layer:"#fbf7ef",layerText:"#2a2320",layerText2:"#6b5f57",layerQuiet:"#ece4d6",layerPrimary:"#2a2320",onLayerPrimary:"#fbf7ef"}),oi=(e,t="calm")=>{let s=e.roles??{},n=s.ground??e.ground??"";if(t==="bold"){let r=s.text??e.ink??"",o=vs(n)<.03?s.accent??e.accent??r:r;return{layer:o,layerText:n,layerText2:ri(n,o,4.5),layerQuiet:ws(n,o,.1),layerPrimary:n,onLayerPrimary:o}}return e.scheme==="light"||vs(n)>.4?Yg:Kg},Sc=(e,t,s="calm")=>{let{ground:n,ink:r,accent:o,scheme:i}=e,a=u=>ws(r,n,u),c=ys(n,o)>=4.5?n:["#ffffff","#000000"].sort((u,g)=>ys(g,o)-ys(u,o))[0],d={ground:n,bar:a(.025),pane:a(.04),surface:a(.06),chrome:a(.09),raised:a(.11),field:ws("#000000",n,i==="dark"?.12:.05),hover:a(.14),scrim:_c(ws("#000000",n,.7),.6),text:r,text2:ri(r,n,4.5),text3:ri(r,n,3),accent:o,onAccent:c,accentSoft:_c(o,.2),accentText:ys(o,n)>=4.5?o:r,secure:t.secure,warning:t.warning,danger:t.danger,shadow1:t.shadow1,shadow2:t.shadow2,shadow3:t.shadow3,shadow4:t.shadow4,...e.roles??{}};return{...d,...oi({...e,roles:d},s)}};var tn=Object.freeze({cobalt:{id:"cobalt",name:"Cobalt",scheme:"dark",ground:"#2457c5",ink:"#f3ead8",accent:"#f3ead8",roles:{ground:"#2457c5",bar:"#295bc5",pane:"#2c5dc6",surface:"#3060c6",chrome:"#3764c7",raised:"#3b67c7",field:"#204dad",hover:"#416cc8",scrim:"rgba(11, 26, 59, 0.6)",text:"#f3ead8",text2:"#dad8d6",text3:"#a4b2d1",accent:"#f3ead8",onAccent:"#2457c5",accentSoft:"rgba(243, 234, 216, 0.2)",accentText:"#f3ead8",secure:"#6fcf97",warning:"#f0a30a",danger:"#e5484d",shadow1:"0 -6px 18px rgba(0, 0, 0, 0.22)",shadow2:"0 22px 60px rgba(0, 0, 0, 0.5), 0 6px 18px rgba(0, 0, 0, 0.25)",shadow3:"0 16px 44px rgba(0, 0, 0, 0.55), 0 4px 12px rgba(0, 0, 0, 0.3)",shadow4:"0 30px 90px rgba(0, 0, 0, 0.6), 0 8px 24px rgba(0, 0, 0, 0.35)",layer:"#2a2320",layerText:"#f3ead8",layerText2:"#b9ad9c",layerQuiet:"#3a322e",layerPrimary:"#f3ead8",onLayerPrimary:"#2a2320"},apps:{cobalt:"#0050ef",emerald:"#008a00",crimson:"#a20025",orange:"#fa6800",magenta:"#d80073",teal:"#00aba9",violet:"#6a00ff",steel:"#4d5b70",amber:"#f0a30a",mauve:"#76608a",cyan:"#1ba1e2",lime:"#60a917",night:"#1e2433"}},palette:{id:"palette",name:"Palette",scheme:"light",ground:"#0abfbc",ink:"#29221f",accent:"#29221f",roles:{ground:"#0abfbc",bar:"#0bbbb8",pane:"#0bb9b6",surface:"#0cb6b3",chrome:"#0db1ae",raised:"#0daeab",field:"#0ab5b3",hover:"#0ea9a6",scrim:"rgba(3, 57, 56, 0.6)",text:"#29221f",text2:"#224542",text3:"#1c6461",accent:"#29221f",onAccent:"#0abfbc",accentSoft:"rgba(41, 34, 31, 0.2)",accentText:"#29221f",secure:"#1f9d55",warning:"#b86e00",danger:"#d1343b",shadow1:"0 -4px 14px rgba(20, 24, 40, 0.08)",shadow2:"0 22px 60px rgba(20, 24, 40, 0.22), 0 6px 18px rgba(20, 24, 40, 0.1)",shadow3:"0 16px 44px rgba(20, 24, 40, 0.24), 0 4px 12px rgba(20, 24, 40, 0.12)",shadow4:"0 30px 90px rgba(20, 24, 40, 0.3), 0 8px 24px rgba(20, 24, 40, 0.14)",layer:"#fbf7ef",layerText:"#2a2320",layerText2:"#6b5f57",layerQuiet:"#ece4d6",layerPrimary:"#2a2320",onLayerPrimary:"#fbf7ef"},apps:{cobalt:"#0abfbc",emerald:"#13747d",crimson:"#f26b78",orange:"#f26b78",magenta:"#13747d",teal:"#13747d",violet:"#29221f",steel:"#13747d",amber:"#f26b78",mauve:"#13747d",cyan:"#0abfbc",lime:"#13747d",night:"#1e2433"}},night:{id:"night",name:"Night",scheme:"dark",ground:"#0c0e15",ink:"#eef0f4",accent:"#2d7dff",roles:{ground:"#0c0e15",bar:"#121419",pane:"#16181f",surface:"#1b1e26",chrome:"#23272f",raised:"#262a35",field:"#101218",hover:"#2b2f39",scrim:"rgba(6, 7, 12, 0.6)",text:"#eef0f4",text2:"#9ca3af",text3:"#6b7280",accent:"#2d7dff",onAccent:"#ffffff",accentSoft:"rgba(45, 125, 255, 0.2)",accentText:"#8fb6ff",secure:"#6fcf97",warning:"#f0a30a",danger:"#e5484d",shadow1:"0 -6px 18px rgba(0, 0, 0, 0.22)",shadow2:"0 22px 60px rgba(0, 0, 0, 0.5), 0 6px 18px rgba(0, 0, 0, 0.25)",shadow3:"0 16px 44px rgba(0, 0, 0, 0.55), 0 4px 12px rgba(0, 0, 0, 0.3)",shadow4:"0 30px 90px rgba(0, 0, 0, 0.6), 0 8px 24px rgba(0, 0, 0, 0.35)",layer:"#2a2320",layerText:"#f3ead8",layerText2:"#b9ad9c",layerQuiet:"#3a322e",layerPrimary:"#f3ead8",onLayerPrimary:"#2a2320"},apps:{cobalt:"#0050ef",emerald:"#008a00",crimson:"#a20025",orange:"#fa6800",magenta:"#d80073",teal:"#00aba9",violet:"#6a00ff",steel:"#4d5b70",amber:"#f0a30a",mauve:"#76608a",cyan:"#1ba1e2",lime:"#60a917",night:"#1e2433"}},day:{id:"day",name:"Day",scheme:"light",ground:"#e6e8ee",ink:"#15171c",accent:"#1f6bf0",roles:{ground:"#e6e8ee",bar:"#f4f5f8",pane:"#eef0f4",surface:"#ffffff",chrome:"#eceef2",raised:"#f5f6f9",field:"#e4e7ec",hover:"#e1e4ea",scrim:"rgba(20, 22, 30, 0.35)",text:"#15171c",text2:"#4b5563",text3:"#8a919c",accent:"#1f6bf0",onAccent:"#ffffff",accentSoft:"rgba(31, 107, 240, 0.14)",accentText:"#1a5ad0",secure:"#1f9d55",warning:"#b86e00",danger:"#d1343b",shadow1:"0 -4px 14px rgba(20, 24, 40, 0.08)",shadow2:"0 22px 60px rgba(20, 24, 40, 0.22), 0 6px 18px rgba(20, 24, 40, 0.1)",shadow3:"0 16px 44px rgba(20, 24, 40, 0.24), 0 4px 12px rgba(20, 24, 40, 0.12)",shadow4:"0 30px 90px rgba(20, 24, 40, 0.3), 0 8px 24px rgba(20, 24, 40, 0.14)",layer:"#fbf7ef",layerText:"#2a2320",layerText2:"#6b5f57",layerQuiet:"#ece4d6",layerPrimary:"#2a2320",onLayerPrimary:"#fbf7ef"},apps:{cobalt:"#0050ef",emerald:"#008a00",crimson:"#a20025",orange:"#fa6800",magenta:"#d80073",teal:"#00aba9",violet:"#6a00ff",steel:"#4d5b70",amber:"#f0a30a",mauve:"#76608a",cyan:"#1ba1e2",lime:"#60a917",night:"#1e2433"}},forest:{id:"forest",name:"Forest",scheme:"dark",ground:"#1f5c45",ink:"#f3ead8",accent:"#f3ead8",roles:{ground:"#1f5c45",bar:"#246049",pane:"#27624b",surface:"#2c654e",chrome:"#326952",raised:"#366c55",field:"#1b513d",hover:"#3d705a",scrim:"rgba(9, 28, 21, 0.6)",text:"#f3ead8",text2:"#c0c8b5",text3:"#91a994",accent:"#f3ead8",onAccent:"#1f5c45",accentSoft:"rgba(243, 234, 216, 0.2)",accentText:"#f3ead8",secure:"#6fcf97",warning:"#f0a30a",danger:"#e5484d",shadow1:"0 -6px 18px rgba(0, 0, 0, 0.22)",shadow2:"0 22px 60px rgba(0, 0, 0, 0.5), 0 6px 18px rgba(0, 0, 0, 0.25)",shadow3:"0 16px 44px rgba(0, 0, 0, 0.55), 0 4px 12px rgba(0, 0, 0, 0.3)",shadow4:"0 30px 90px rgba(0, 0, 0, 0.6), 0 8px 24px rgba(0, 0, 0, 0.35)",layer:"#2a2320",layerText:"#f3ead8",layerText2:"#b9ad9c",layerQuiet:"#3a322e",layerPrimary:"#f3ead8",onLayerPrimary:"#2a2320"},apps:{cobalt:"#0050ef",emerald:"#008a00",crimson:"#a20025",orange:"#fa6800",magenta:"#d80073",teal:"#00aba9",violet:"#6a00ff",steel:"#4d5b70",amber:"#f0a30a",mauve:"#76608a",cyan:"#1ba1e2",lime:"#60a917",night:"#1e2433"}},crimson:{id:"crimson",name:"Crimson",scheme:"dark",ground:"#9e1b32",ink:"#f3ead8",accent:"#f3ead8",roles:{ground:"#9e1b32",bar:"#a02036",pane:"#a12339",surface:"#a3273c",chrome:"#a62e41",raised:"#a73244",field:"#8b182c",hover:"#aa3849",scrim:"rgba(47, 8, 15, 0.6)",text:"#f3ead8",text2:"#e0bcb3",text3:"#cf9392",accent:"#f3ead8",onAccent:"#9e1b32",accentSoft:"rgba(243, 234, 216, 0.2)",accentText:"#f3ead8",secure:"#6fcf97",warning:"#f0a30a",danger:"#e5484d",shadow1:"0 -6px 18px rgba(0, 0, 0, 0.22)",shadow2:"0 22px 60px rgba(0, 0, 0, 0.5), 0 6px 18px rgba(0, 0, 0, 0.25)",shadow3:"0 16px 44px rgba(0, 0, 0, 0.55), 0 4px 12px rgba(0, 0, 0, 0.3)",shadow4:"0 30px 90px rgba(0, 0, 0, 0.6), 0 8px 24px rgba(0, 0, 0, 0.35)",layer:"#2a2320",layerText:"#f3ead8",layerText2:"#b9ad9c",layerQuiet:"#3a322e",layerPrimary:"#f3ead8",onLayerPrimary:"#2a2320"},apps:{cobalt:"#0050ef",emerald:"#008a00",crimson:"#a20025",orange:"#fa6800",magenta:"#d80073",teal:"#00aba9",violet:"#6a00ff",steel:"#4d5b70",amber:"#f0a30a",mauve:"#76608a",cyan:"#1ba1e2",lime:"#60a917",night:"#1e2433"}},graphite:{id:"graphite",name:"Graphite",scheme:"dark",ground:"#3a3f47",ink:"#f3ead8",accent:"#f3ead8",roles:{ground:"#3a3f47",bar:"#3f434b",pane:"#41464d",surface:"#454950",chrome:"#4b4e54",raised:"#4e5257",field:"#33373e",hover:"#54575b",scrim:"rgba(17, 19, 21, 0.6)",text:"#f3ead8",text2:"#ada9a1",text3:"#979590",accent:"#f3ead8",onAccent:"#3a3f47",accentSoft:"rgba(243, 234, 216, 0.2)",accentText:"#f3ead8",secure:"#6fcf97",warning:"#f0a30a",danger:"#e5484d",shadow1:"0 -6px 18px rgba(0, 0, 0, 0.22)",shadow2:"0 22px 60px rgba(0, 0, 0, 0.5), 0 6px 18px rgba(0, 0, 0, 0.25)",shadow3:"0 16px 44px rgba(0, 0, 0, 0.55), 0 4px 12px rgba(0, 0, 0, 0.3)",shadow4:"0 30px 90px rgba(0, 0, 0, 0.6), 0 8px 24px rgba(0, 0, 0, 0.35)",layer:"#2a2320",layerText:"#f3ead8",layerText2:"#b9ad9c",layerQuiet:"#3a322e",layerPrimary:"#f3ead8",onLayerPrimary:"#2a2320"},apps:{cobalt:"#0050ef",emerald:"#008a00",crimson:"#a20025",orange:"#fa6800",magenta:"#d80073",teal:"#00aba9",violet:"#6a00ff",steel:"#4d5b70",amber:"#f0a30a",mauve:"#76608a",cyan:"#1ba1e2",lime:"#60a917",night:"#1e2433"}},plum:{id:"plum",name:"Plum",scheme:"dark",ground:"#5b2a6e",ink:"#f3ead8",accent:"#f3ead8",roles:{ground:"#5b2a6e",bar:"#5f2f71",pane:"#613272",surface:"#643674",chrome:"#693b78",raised:"#6c3f7a",field:"#502561",hover:"#70457d",scrim:"rgba(27, 13, 33, 0.6)",text:"#f3ead8",text2:"#bca5b2",text3:"#a78aa3",accent:"#f3ead8",onAccent:"#5b2a6e",accentSoft:"rgba(243, 234, 216, 0.2)",accentText:"#f3ead8",secure:"#6fcf97",warning:"#f0a30a",danger:"#e5484d",shadow1:"0 -6px 18px rgba(0, 0, 0, 0.22)",shadow2:"0 22px 60px rgba(0, 0, 0, 0.5), 0 6px 18px rgba(0, 0, 0, 0.25)",shadow3:"0 16px 44px rgba(0, 0, 0, 0.55), 0 4px 12px rgba(0, 0, 0, 0.3)",shadow4:"0 30px 90px rgba(0, 0, 0, 0.6), 0 8px 24px rgba(0, 0, 0, 0.35)",layer:"#2a2320",layerText:"#f3ead8",layerText2:"#b9ad9c",layerQuiet:"#3a322e",layerPrimary:"#f3ead8",onLayerPrimary:"#2a2320"},apps:{cobalt:"#0050ef",emerald:"#008a00",crimson:"#a20025",orange:"#fa6800",magenta:"#d80073",teal:"#00aba9",violet:"#6a00ff",steel:"#4d5b70",amber:"#f0a30a",mauve:"#76608a",cyan:"#1ba1e2",lime:"#60a917",night:"#1e2433"}}}),Ac="cobalt";var Ic=Object.freeze({browser:"cobalt",files:"amber",music:"magenta",settings:"steel",terminal:"#0b0e14",notes:"violet",gallery:"emerald",calendar:"crimson",mail:"mauve",messages:"teal",store:"cyan",camera:"orange",tasks:"crimson"});var Gg=(e,t="calm")=>{let s=tn[e.scheme==="dark"?"night":"day"].roles;return Sc(e,{secure:s.secure,warning:s.warning,danger:s.danger,shadow1:s.shadow1,shadow2:s.shadow2,shadow3:s.shadow3,shadow4:s.shadow4},t)},sr=(e,t={})=>{let s=(typeof e=="string"?tn[e]:void 0)??tn[Ac],n=t.layers==="bold"?"bold":"calm",r=tr(t.ground),o=tr(t.ink),i=tr(t.accent);if(r===null&&o===null&&i===null)return{...s,roles:{...s.roles,...oi(s,n)}};let a={scheme:r===null?s.scheme:vs(r)>.35?"light":"dark",ground:r??s.ground,ink:o??s.ink,accent:i??o??s.accent};return{...s,...a,roles:Gg(a,n)}};var nr=e=>{let t=e.roles,s=r=>t[r]??"",n=Object.fromEntries(Object.entries(Ic).map(([r,o])=>["app-"+r,e.apps[o]??o]));return{name:"carlos-"+e.id,canvas:{background:s("ground"),backdrop:s("scrim")},text:{color:s("text"),secondary:s("text2"),muted:s("text3"),accent:s("accentText")},color:{primary:s("accent"),"on-primary":s("onAccent"),"primary-soft":s("accentSoft"),bar:s("bar"),pane:s("pane"),surface:s("surface"),chrome:s("chrome"),raised:s("raised"),field:s("field"),hover:s("hover"),layer:s("layer"),"layer-text":s("layerText"),"layer-text-secondary":s("layerText2"),"layer-quiet":s("layerQuiet"),"layer-primary":s("layerPrimary"),"on-layer-primary":s("onLayerPrimary"),success:s("secure"),warning:s("warning"),danger:s("danger"),...e.apps,...n},border:{color:s("hover"),width:"1px"},shadow:{1:s("shadow1"),2:s("shadow2"),3:s("shadow3"),4:s("shadow4"),field:"none",box:s("shadow3")},spacing:{1:"4px",2:"8px",3:"12px",4:"16px",5:"24px",6:"32px",7:"48px",8:"64px"},radius:{field:"0",selector:"0",box:"0"},lc:{switch:{width:"44px",height:"22px",padding:"4px","thumb-size":"14px","border-radius":"0","thumb-border-radius":"0","thumb-shadow":"none","track-background":s("hover"),"checked-track-background":s("accent"),"thumb-background":s("text2"),"thumb-checked-background":"#ffffff"},segmented:{"track-background":s("field"),"border-radius":"0",gap:"0","track-padding":"0","option-padding":"0 12px","option-min-height":"32px","font-size":"13px","line-height":"1.3","font-weight":"400","selected-font-weight":"600",color:s("text2"),"hover-color":s("text"),"hover-background":s("hover"),"selected-background":s("accent"),"selected-color":s("onAccent")},input:{width:"100%",height:"44px","padding-x":"14px","padding-y":"0",background:s("field"),color:s("text"),"border-width":"0","border-radius":"0","font-size":"14px","font-weight":"400","line-height":"1.45","placeholder-color":s("text3"),shadow:"none","focus-shadow":"none","focus-background":s("field"),transition:"none"},search:{background:s("field"),color:s("text"),"border-width":"0","border-radius":"0","icon-color":s("text3"),placeholder:s("text3"),shadow:"none"},button:{"md-height":"32px","md-padding-x":"14px","md-font-size":"13px","line-height":"1.3","font-weight":"400","primary-font-weight":"600","border-radius":"0","border-width":"0",shadow:"none",background:s("hover"),color:s("text"),"default-hover-background":s("chrome"),"primary-background":s("accent"),"primary-border-color":s("accent"),"primary-color":s("onAccent"),"primary-hover-background":"var(--color-primary-light)","primary-hover-border-color":"var(--color-primary-light)","disabled-opacity":"0.4"},slider:{height:"32px","track-h":"4px","thumb-size":"0","thumb-border-width":"0","thumb-shadow":"none","border-radius":"0","thumb-border-radius":"0","fill-color":s("text"),"track-background":s("hover")},"empty-state":{gap:"0",padding:"16px",color:s("text2"),align:"stretch","text-align":"start","desc-size":"13px","desc-opacity":"1","desc-max-width":"none","desc-line-height":"1.3"},"list-row":{gap:"14px",padding:"0 16px",background:"transparent",color:s("text"),"border-width":"0","border-radius":"0","label-size":"14px","label-font-weight":"400","hint-size":"12px","hint-font-weight":"400","hint-color":s("text2"),"meta-size":"12px","meta-font-weight":"400","meta-color":s("text3"),"hover-background":s("hover")},"setting-row":{gap:"24px","min-height":"52px",padding:"14px 20px",background:s("raised"),"border-width":"0","text-gap":"2px","label-color":s("text"),"description-color":s("text2"),"control-gap":"12px"}}}};var pk=new Map(Object.entries(tn.night.apps).map(([e,t])=>[t.toLowerCase(),e]));var Qg=["app.info","system.battery","system.network","notify","lock.info","lock.lines","lock.glance","lock.unlock","lock.opened","lock.shown","lock.music","lock.music.toggle","lock.music.next","lock.music.previous","lock.workout","lock.workout.control","lock.live","lock.live.action","home.info","home.lines","home.apps","home.music","home.music.toggle","home.music.next","home.music.previous","home.workout","home.workout.control","home.live","home.live.action","home.live.open","home.open","home.arrange","home.search","home.shown","window.setTitle","window.fullscreen","window.keepAwake","games.save","games.load","games.progress","games.progressRead","tile.set","system.vibrate","workout.start","workout.update","workout.pause","workout.resume","workout.lap","workout.end","workout.samples","workout.announce","workout.state","activity.today","activity.days","heart.pick","heart.connect","heart.disconnect","heart.devices","live.set","files.read","files.write","files.stat","media.play","media.queue","media.toggle","media.next","media.previous","media.seek","media.shuffle","media.repeat","music.scan","music.covers","media.pick","media.transcode","library.list","library.search","library.get","library.thumbs","library.update","library.scan","library.transcript","library.transcribe","library.transcribeState","tasks.contribute","tasks.contributed","page.open","page.send","page.close"],Jg=["lock.lines","lock.music","lock.workout","lock.live","lock.glance","lock.theme"],Xg=["home.info","home.lines","home.apps","home.music","home.workout","home.live"],Zg={"lock.music.toggle":"lock.music","lock.music.next":"lock.music","lock.music.previous":"lock.music","home.music.toggle":"home.music","home.music.next":"home.music","home.music.previous":"home.music","lock.workout.control":"lock.workout","home.workout.control":"home.workout","lock.live.action":"lock.live","home.live.action":"home.live"},Tc=()=>{let e=typeof globalThis.innerWidth=="number"?globalThis.innerWidth:0,t=typeof globalThis.innerHeight=="number"?globalThis.innerHeight:0,s=typeof globalThis.matchMedia=="function"?globalThis.matchMedia("(pointer: coarse)").matches:!1,n=e<600?"phone":"desktop",r=e<600?"compact":e<1200?"medium":"expanded";return{mode:n,size:r,width:e,height:t,input:{touch:s,keyboard:!s,pointer:!s}}},eb={id:"cobalt",name:"Cobalt",ground:"#2457c5",ink:"#f3ead8",inkDim:"#e3dcd4",accent:"#f3ead8",font:"Selawik, sans-serif",fontUrl:""},tb=sr("night"),sb={person:{name:"Jane Doe",picture:null},today:{done:3,total:7,next:{title:"Book the flat",time:"16:00",project:{name:"Lisbon trip",color:"#c8553d"}}},projects:[{name:"carlOS",color:"#5b4ee8",open:4,next:"Tasks: the app and Today"},{name:"Lisbon trip",color:"#c8553d",open:5,next:"Book the flat"}],hub:{total:4,apps:[]},weather:{temp:28,icon:"sun",place:"Rio de Janeiro"},wallpaper:"/.carlos/wallpapers/dunes-mist.jpg"},nb=[{kind:"messages",label:"Messages",text:"Ana, Jo\xE3o",detail:"3 new"},{kind:"next",label:"Next",text:"Book the flat",detail:"14:00"},{kind:"weather",label:"Weather",text:"27\xB0 clear",detail:"Rio"},{kind:"playing",label:"Playing",text:"\xC1guas de Mar\xE7o",detail:"Elis & Tom"}],rb={pinned:[{id:"browser",name:"Browser",live:"",mark:{image:"",glyph:"/.carlos/icons/os-app-browser.svg",text:"",color:"#0050ef",ink:!1}},{id:"files",name:"Files",live:"",mark:{image:"",glyph:"/.carlos/icons/os-app-files.svg",text:"",color:"#f0a30a",ink:!1}},{id:"notes",name:"Notes",live:"",mark:{image:"",glyph:"/.carlos/icons/os-app-notes.svg",text:"",color:"#6a00ff",ink:!1}}],others:[{id:"camera",name:"Camera",live:"",mark:{image:"",glyph:"/.carlos/icons/os-app-camera.svg",text:"",color:"#fa6800",ink:!1}},{id:"messages",name:"Messages",live:"6 new",mark:{image:"",glyph:"/.carlos/icons/os-app-messages.svg",text:"",color:"#00aba9",ink:!1}}],dock:[{id:"phone",name:"Phone",live:"1 missed",mark:{image:"",glyph:"/.carlos/icons/os-phone.svg",text:"",color:"#60a917",ink:!1}},{id:"browser",name:"Browser",live:"",mark:{image:"",glyph:"/.carlos/icons/os-globe.svg",text:"",color:"#0050ef",ink:!1}}]},ob={present:!0,level:76,charging:"no"},ib=e=>{let t=e,s=new Set;return{get value(){return t},set value(n){if(!Object.is(t,n)){t=n;for(let r of[...s])r(t)}},peek:()=>t,subscribe:n=>(s.add(n),n(t),()=>s.delete(n))}},ab=e=>e.startsWith("lock")?"lockscreen":e.startsWith("home")?"home":"light",Ec=({id:e,name:t,kind:s=ab(e),answers:n={}})=>{let r=globalThis;if(r.carlos!==void 0||globalThis.top!==globalThis.self)return null;let i=typeof r.__carlosDev=="object"&&r.__carlosDev!==null?r.__carlosDev:{},a="carlos:game:"+e+":save",c="carlos:game:"+e+":progress",d=new Map,u=S=>{try{let R=globalThis.localStorage?.getItem(S);if(R!==void 0)return R}catch{}return d.get(S)??null},g=(S,R)=>{try{if(globalThis.localStorage!==void 0){globalThis.localStorage.setItem(S,R);return}}catch{}d.set(S,R)},h={id:e,name:t,version:"dev",capabilities:[],window:typeof i.window=="string"?i.window:"dev-window",resumed:i.resumed===!0},y={...eb},w={layout:"lines",marks:"square"},v={top:44,bottom:62},_={name:"Alan"},m={messages:"names",task:"title",weather:!0,music:!0,live:!0},f=nb.map(S=>({...S})),b=JSON.parse(JSON.stringify(sb)),x=JSON.parse(JSON.stringify(rb)),E={...ob},L={online:!0,wifi:!0,cell:!0},I={title:"\xC1guas de Mar\xE7o",artist:"Elis & Tom",playing:!0,position:84,duration:245,at:Date.now()},z=I,G=S=>I.playing?I.position+(S-I.at)/1e3:I.position,H=()=>z===null?null:{...I},ue=()=>({theme:{...y},options:{...w},insets:{...v},person:{..._},now:Date.now()}),oe={app:"fitness",appName:"Fitness",kind:"run",state:"recording",title:"Run \xB7 5.24 km",figures:[{label:"Time",value:"28:41"},{label:"Pace",value:"5:28 /km"},{label:"Heart",value:"152 bpm"},{label:"Zone",value:"zone 3"}]},ie=()=>({...oe,figures:oe.figures.map(S=>({...S}))}),ae=(S,R)=>{let B=Array.isArray(S)?S:[S];return String(B[R])},O=S=>(S==="pause"?oe.state="paused":S==="resume"&&(oe.state="recording"),ie()),C=[{app:"fitness",appName:"Fitness",label:"Moved",text:"6,240 steps \xB7 40 push-ups",action:{id:"count",label:"+20"}}],D=40,$=()=>C.map(S=>S.action===null?{...S}:{...S,action:{...S.action}}),M=(S,R)=>{let B=C[0];return B!==void 0&&B.action!==null&&S==="fitness"&&R==="count"&&(D+=20,B.text="6,240 steps \xB7 "+String(D)+" push-ups"),$()},F=[],Q=[{hash:"0123456789abcdef01234567",kind:"image",mime:"image/png",name:"dunes.png",title:"Dunes",tags:["desert"],width:1024,height:768,added:17e11,notes:"",hasTranscript:!1,url:"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="},{hash:"89abcdef0123456789abcdef",kind:"audio",mime:"audio/mpeg",name:"field-recording.mp3",title:"Field recording",tags:["sound"],duration:84e3,added:169999e7,notes:"",hasTranscript:!0,url:"data:audio/mpeg;base64,"}],fe=S=>({...S,tags:[...S.tags]}),_e=S=>({...fe(S),paths:[S.name],missing:!1}),At=[],Se=S=>{let R=Array.isArray(S)?S[0]:S;return typeof R=="object"&&R!==null&&!Array.isArray(R)?R:{}},Qe=new Map,Uo=S=>{if(typeof S!="string")throw new Error("nothing to write");let R=atob(S),B=new Uint8Array(R.length);for(let te=0;te<R.length;te+=1)B[te]=R.charCodeAt(te);return B},Ng=S=>{let R="";for(let B of S)R+=String.fromCharCode(B);return btoa(R)};Qe.set("Videos/Projects/demo/project.json",new TextEncoder().encode(JSON.stringify({format:"studio/0.1",title:"Demo project",tracks:[]},null,2)+`
`)),Qe.set("Videos/Projects/demo/notes.md",new TextEncoder().encode(`# Demo project
`));let jg={"app.info":()=>({...h}),"system.battery":()=>({...E}),"system.network":()=>({...L}),notify:()=>null,"lock.info":()=>({theme:{...y},privacy:{...m},options:{},pinRequired:!1,now:Date.now()}),"lock.lines":()=>f,"lock.glance":()=>b,"lock.unlock":()=>"open","lock.opened":()=>null,"lock.shown":()=>null,"lock.music":()=>H(),"lock.music.toggle":()=>{let S=Date.now();return Object.assign(I,{position:G(S),at:S,playing:!I.playing}),H()},"lock.music.next":()=>H(),"lock.music.previous":()=>H(),"lock.workout":()=>ie(),"lock.workout.control":S=>O(ae(S,0)),"lock.live":()=>$(),"lock.live.action":S=>M(ae(S,0),ae(S,1)),"home.info":()=>ue(),"home.lines":()=>f,"home.apps":()=>x,"home.music":()=>H(),"home.music.toggle":()=>{let S=Date.now();return Object.assign(I,{position:G(S),at:S,playing:!I.playing}),H()},"home.music.next":()=>H(),"home.music.previous":()=>H(),"home.workout":()=>ie(),"home.workout.control":S=>O(ae(S,0)),"home.live":()=>$(),"home.live.action":S=>M(ae(S,0),ae(S,1)),"home.live.open":()=>null,"home.open":()=>null,"home.search":()=>null,"home.shown":()=>null,"window.setTitle":S=>(typeof document<"u"&&(document.title=String(S)),null),"window.fullscreen":()=>!0,"window.keepAwake":()=>!0,"games.save":S=>(g(a,JSON.stringify(S)),!0),"games.load":()=>{let S=u(a);if(S===null)return null;try{return{data:JSON.parse(S),intact:!0}}catch{return null}},"games.progress":S=>(g(c,JSON.stringify(S)),!0),"games.progressRead":()=>{let S=u(c);if(S===null)return null;try{return{progress:JSON.parse(S),intact:!0}}catch{return null}},"tile.set":()=>!0,"system.vibrate":S=>{let R={tap:10,drop:30,win:80},B=globalThis.navigator;return typeof B?.vibrate=="function"&&B.vibrate(R[String(S)]??10),!0},"workout.start":()=>({id:"dev-workout-1"}),"workout.update":()=>!0,"workout.pause":()=>!0,"workout.resume":()=>!0,"workout.lap":()=>!0,"workout.end":()=>!0,"workout.samples":()=>[],"workout.announce":()=>!0,"workout.state":()=>null,"activity.today":()=>({available:!0,steps:6240,activeMinutes:32,byHour:[0,0,0,0,0,0,40,210,780,420,160,380,620,540,310,260,430,690,750,410,150,90,0,0]}),"activity.days":()=>[],"heart.pick":()=>({device:{id:"C8:1F:2A:3B:4C:5D",name:"Polar H10"}}),"heart.connect":()=>({ok:!0,reason:""}),"heart.disconnect":()=>!0,"heart.devices":()=>[],"live.set":()=>!0,"files.read":S=>{let R=Se(S),B=String(R.path??""),te=Qe.get(B);if(te===void 0)throw new Error("no such file");return R.as==="bytes"?{data:Ng(te)}:{text:new TextDecoder().decode(te)}},"files.write":S=>{let R=Se(S),B=String(R.path??""),te=typeof R.text=="string"?new TextEncoder().encode(R.text):Uo(R.data);return Qe.set(B,te),!0},"files.stat":S=>{let R=String(Se(S).path??""),B=Qe.get(R);return B===void 0?R.length===0||R.endsWith("/Projects")||R.endsWith("/demo")?{kind:"folder",size:0,mtime:Date.now()}:null:{kind:"file",size:B.length,mtime:Date.now()}},"media.pick":()=>({items:Q.slice(0,2).map(fe)}),"media.transcode":S=>{let R=Se(S),B=String(R.path??""),te=typeof R.to=="string"?R.to:B.replace(/\.[^./]+$/,"")+"-aac.mp4";return setTimeout(()=>ls["media.transcode"].emit({input:B,output:te,pct:100,state:"done"}),0),{path:te}},"library.list":()=>({items:Q.map(fe),total:Q.length}),"library.search":S=>{let R=String(Se(S).query??"").toLowerCase();return Q.filter(B=>B.title.toLowerCase().includes(R)||B.name.toLowerCase().includes(R)).map(fe)},"library.get":S=>{let R=Se(S),B=typeof R.path=="string"?R.path.split("/").pop()??"":"",te=B.length>0?Q.find(yt=>yt.name===B):Q.find(yt=>yt.hash===String(R.hash??""));return te===void 0?null:_e(te)},"library.thumbs":()=>({thumbs:[]}),"library.update":S=>{let R=Se(S),B=Q.find(te=>te.hash===String(R.hash??""));if(B===void 0)throw new Error("no such asset");return typeof R.title=="string"&&(B.title=R.title),Array.isArray(R.tags)&&(B.tags=R.tags.map(String)),typeof R.notes=="string"&&(B.notes=R.notes),_e(B)},"library.scan":()=>({added:0,removed:0,changed:0}),"library.transcript":S=>{let R=String(Se(S).hash??""),B=Q.find(te=>te.hash===R);return B!==void 0&&B.hasTranscript?{text:"A field recording."}:null},"library.transcribe":S=>{let R=String(Se(S).hash??"");if(Q.find(Vg=>Vg.hash===R)===void 0)throw new Error("no such asset");let te="dev-transcribe-"+String(At.length+1),yt={id:te,hash:R,state:"done",pct:100};return At.push(yt),setTimeout(()=>ls["library.transcribe"].emit({...yt}),0),{id:te}},"library.transcribeState":()=>({available:!0,engine:"parakeet",model:"ggml-parakeet-tdt-0.6b-v3-q4_0.bin",jobs:At.map(S=>({...S}))}),"tasks.contribute":S=>{let R=Se(S).tasks;return F=Array.isArray(R)?R.filter(B=>typeof B=="object"&&B!==null).map(B=>({...B})):[],!0},"tasks.contributed":()=>({tasks:F.map(S=>({...S}))})},Rl=s==="home"?Xg:s==="lockscreen"?Jg:["system.battery","system.theme","system.window","media.now","media.status","music.reading"],qs={},zg={"lock.theme":y,"lock.lines":f,"lock.music":H(),"lock.workout":ie(),"lock.live":$(),"lock.glance":b,"home.info":ue(),"home.lines":f,"home.apps":x,"home.music":H(),"home.workout":ie(),"home.live":$(),"system.battery":E,"system.theme":tb,"system.window":Tc(),"media.now":null,"media.status":{state:"idle",trackId:"",problem:""},"music.reading":null};for(let S of Rl){let R=n[S];qs[S]=ib(R===void 0?zg[S]:R())}let Ll={};for(let S of Qg){let R=n[S]??jg[S];Ll[S]=(...B)=>{console.info("carlos (dev):",S);let te=R===void 0?null:R(...B),yt=qs[Zg[S]??S];return yt!==void 0&&(yt.value=te),te}}let ls={"lock.pin":ce(),"lock.wake":ce(),"lock.sleep":ce(),"home.pressed":ce(),"app.paused":ce(),"app.resumed":ce(),"library.changed":ce(),"library.transcribe":ce(),"media.transcode":ce(),"tasks.done":ce(),"assistant.acting":ce(),"window.fullscreen":ce()},Nl=new MessageChannel,Ws=Nl.port1,zn=Nl.port2,Hs=[xc(Ws,Ll)];for(let S of Rl){let R=qs[S];R!==void 0&&Hs.push(en(Ws,S,R,{owner:!0}))}if(typeof globalThis.addEventListener=="function"){let S=()=>{let R=qs["system.window"];R!==void 0&&(R.value=Tc())};globalThis.addEventListener("resize",S),Hs.push({dispose:()=>globalThis.removeEventListener("resize",S)})}if(typeof document<"u"&&typeof document.addEventListener=="function"){let S=()=>ls[document.visibilityState==="hidden"?"app.paused":"app.resumed"].emit(null);document.addEventListener("visibilitychange",S),Hs.push({dispose:()=>document.removeEventListener("visibilitychange",S)})}Hs.push(Xn(Ws,ls));let Vo=Jn(zn,{idPrefix:"dev:"}),Fg=Vo.request("app.info",[]);r.carlos={present:!0,ready:Fg,can:()=>!0,request:(S,R)=>Vo.request(S,R===void 0?[]:R),on:(S,R)=>ls[S]?.on(R)??(()=>{}),port:zn};let jl=(S,R)=>{let B=qs[S];B!==void 0?B.value=R:ls[S]?.emit(R),S==="lock.theme"&&Object.assign(y,R)},Ug=()=>{for(let S of Hs)try{S.dispose()}catch{}Vo.close(),typeof Ws.close=="function"&&Ws.close(),typeof zn.close=="function"&&zn.close(),Reflect.get(globalThis,"carlos")===r.carlos&&Reflect.deleteProperty(globalThis,"carlos")};return Reflect.set(globalThis,"__dev",{emit:jl}),{emit:jl,close:Ug}};var lb=Object.freeze([{id:"selawik",name:"Selawik",family:"Selawik",faces:[{file:"selawkl.ttf",weight:"300"},{file:"selawksl.ttf",weight:"350"},{file:"selawk.ttf",weight:"400"},{file:"selawksb.ttf",weight:"600"},{file:"selawkb.ttf",weight:"700"}]},{id:"geist",name:"Geist",family:"Geist",faces:[{file:"geist.ttf",weight:"100 900"}]},{id:"sora",name:"Sora",family:"Sora",faces:[{file:"sora.ttf",weight:"100 900"}]},{id:"bricolage",name:"Bricolage Grotesque",family:"Bricolage Grotesque",faces:[{file:"bricolagegrotesque.ttf",weight:"200 800"}]},{id:"outfit",name:"Outfit",family:"Outfit",faces:[{file:"outfit.ttf",weight:"100 900"}]},{id:"ubuntu-sans",name:"Ubuntu Sans",family:"Ubuntu Sans",faces:[{file:"ubuntusans.ttf",weight:"100 800"}]}]),cb=Object.freeze([{id:"cascadia-code",name:"Cascadia Code",family:"Cascadia Code",faces:[{file:"cascadiacode.woff2",weight:"200 700"}]},{id:"annotation-mono",name:"Annotation Mono",family:"Annotation Mono",faces:[{file:"annotationmono.ttf",weight:"100 1000"}]},{id:"dm-mono",name:"DM Mono",family:"DM Mono",faces:[{file:"dmmono-regular.ttf",weight:"400"},{file:"dmmono-medium.ttf",weight:"500"}]},{id:"syne-mono",name:"Syne Mono",family:"Syne Mono",faces:[{file:"synemono.ttf",weight:"400"}]},{id:"ubuntu-sans-mono",name:"Ubuntu Sans Mono",family:"Ubuntu Sans Mono",faces:[{file:"ubuntusansmono.ttf",weight:"400 700"}]}]),db='"Segoe UI", "Noto Sans", "DejaVu Sans", sans-serif',ub='"DejaVu Sans Mono", "Noto Sans Mono", monospace',Dc=e=>'"'+e+'", '+db,Oc=e=>'"'+e+'", '+ub,yk=Object.freeze(Object.fromEntries([...lb,...cb].map(e=>[e.id,Object.freeze({family:e.family,faces:Object.freeze(e.faces.map(t=>Object.freeze({...t})))})])));var Mc=e=>{if(typeof e!="object"||e===null)return!1;let t=e;return(t.scheme==="dark"||t.scheme==="light")&&typeof t.roles=="object"&&t.roles!==null},pb=e=>nr(e),mb=e=>{if(typeof e!="object"||e===null)return!1;let t=e,s=n=>{if(typeof n!="object"||n===null)return!1;let r=n;return typeof r.family=="string"&&Array.isArray(r.faces)&&r.faces.every(o=>typeof o=="object"&&o!==null&&typeof Reflect.get(o,"file")=="string"&&typeof Reflect.get(o,"weight")=="string")};return s(t.text)&&s(t.mono)},hb=e=>{let t=n=>n.endsWith(".woff2")?"woff2":n.endsWith(".otf")?"opentype":"truetype",s=n=>n.faces.map(r=>["@font-face {",`  font-family: "${n.family}";`,"  font-style: normal;",`  font-weight: ${r.weight};`,"  font-display: block;",`  src: url("/.carlos/fonts/${r.file}") format("${t(r.file)}");`,"}"].join(`
`)).join(`
`);return s(e.text)+`
`+s(e.mono)},fb=(e,t=globalThis.document)=>{if(!Mc(e)||!mb(e.fonts)||t===void 0)return;let s=e.fonts,n=t.documentElement;n!==void 0&&(n.style.setProperty("--font-family-base",Dc(s.text.family)),n.style.setProperty("--font-mono",Oc(s.mono.family)));let r=t.head;if(r==null)return;let o=t.getElementById("carlos-fonts");o===null&&(o=t.createElement("style"),o.id="carlos-fonts",r.appendChild(o)),o.textContent=hb(s)},Cc=e=>{let t=Je(null),s=()=>{let d=t.value;if(!Mc(d))return;Bl(pb(d)),ql(d.scheme);let u=globalThis.document?.documentElement;u!==void 0&&(u.dataset.scheme=d.scheme,u.dataset.colors=d.id),fb(d)},n=Bo(s),r=()=>{},o=globalThis.document,i=globalThis.MutationObserver;if(o!==void 0&&typeof i=="function"){let d=!1,u=null,g=null;r=()=>{d=!0,u?.disconnect(),u=null,g!==null&&(o.removeEventListener?.("DOMContentLoaded",g),g=null)};let h=()=>{if(d)return;let y=o.body;y!=null&&(u=new i(w=>{d||!w.some(_=>Array.from(_.addedNodes??[]).some(m=>typeof m=="object"&&m!==null&&m.nodeType===1))||(s(),r())}),u.observe(y,{childList:!0}))};o.body!==null&&o.body!==void 0?h():typeof o.addEventListener=="function"&&(g=()=>{g=null,h()},o.addEventListener("DOMContentLoaded",g,{once:!0}))}let a=!1;o!==void 0&&o.readyState!=="complete"&&(a=!0,globalThis.addEventListener("load",s,{once:!0}));let c=en(e.port,"system.theme",t,{owner:!1});return()=>{n.dispose(),r(),a&&globalThis.removeEventListener("load",s),c.dispose()}};var gb=e=>e!==void 0?e:typeof indexedDB>"u"?null:indexedDB,bb=async(e,t)=>{if(typeof e.databases!="function")return null;try{return(await e.databases()).some(n=>n.name===t)}catch{return null}},yb=(e,t)=>new Promise((s,n)=>{let r=!1,o=e.open(t);o.onupgradeneeded=()=>{r=!0;try{o.transaction?.abort()}catch{}},o.onsuccess=()=>{let i=o.result;r?(i.close(),s(null)):s(i)},o.onerror=()=>{r?s(null):n(o.error??new Error(`could not open ${t}`))},o.onblocked=()=>s(null)}),wb=async({database:e,store:t,model:s,toRow:n,factory:r})=>{let o=gb(r);if(o===null||await bb(o,e)===!1)return 0;let i=await yb(o,e);if(i===null)return 0;try{if(!i.objectStoreNames.contains(t))return 0;let a=await new Promise((c,d)=>{let u=i.transaction(t,"readonly"),g=u.objectStore(t).openCursor(),h=[];g.onsuccess=()=>{let y=g.result;y!==null&&(h.push([y.key,y.value]),y.continue())},g.onerror=()=>d(g.error??new Error(`could not read ${t}`)),u.oncomplete=()=>c(h),u.onerror=()=>d(u.error??new Error(`could not read ${t}`)),u.onabort=()=>d(u.error??new Error(`could not read ${t}`))});for(let[c,d]of a){let u=n(c,d),g=u?.id;if(u===null||typeof g!="string"&&typeof g!="number")continue;let h=await s.get(g,{fields:["id"]});h==null&&await s.add(u)}return a.length>0&&await new Promise((c,d)=>{let u=i.transaction(t,"readwrite");u.objectStore(t).clear(),u.oncomplete=()=>c(void 0),u.onerror=()=>d(u.error??new Error(`could not clear ${t}`)),u.onabort=()=>d(u.error??new Error(`could not clear ${t}`))}),a.length}finally{i.close()}},Pc=e=>wb(e).catch(t=>(console.warn(`[carry-over] ${e.database}/${e.store} was not carried over`,t),0));var Rc={png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",webp:"image/webp",avif:"image/avif",gif:"image/gif",svg:"image/svg+xml",mp4:"video/mp4",webm:"video/webm",mov:"video/quicktime",m4v:"video/x-m4v",mkv:"video/x-matroska",wav:"audio/wav",mp3:"audio/mpeg",aac:"audio/aac",ogg:"audio/ogg",flac:"audio/flac",m4a:"audio/mp4",opus:"audio/opus"},Lc=e=>["png","jpg","jpeg","webp","avif","gif","svg"].includes(e)?"image":["mp4","webm","mov","m4v","mkv"].includes(e)?"video":["wav","mp3","aac","ogg","flac","m4a","opus"].includes(e)?"audio":"other";var Nc=e=>/\.([a-z0-9]+)$/i.exec(e)?.[1]?.toLowerCase()??"bin",vb=async e=>{let t=await crypto.subtle.digest("SHA-256",e);return[...new Uint8Array(t)].map(s=>s.toString(16).padStart(2,"0")).join("").slice(0,24)},rr=class{constructor(t,s){this.files=t,this.root=s}prefix(t){return`${this.root}/media/_library/${t}`}async importToLibrary(t){let s=Nc(t.name??""),n=await vb(await t.arrayBuffer()),r=`${this.prefix(n)}.${s}`;return await this.files.exists(r)||await this.files.write(r,t),await this.files.write(`${this.prefix(n)}.md`,JSON.stringify({type:"asset",hash:n,ext:s,kind:Lc(s),mimeType:t.type||Rc[s]||"application/octet-stream",size:t.size,name:t.name??""},null,2)),`file:///media/_library/${n}.${s}`}libraryHashFromUri(t){let s=/^file:\/\/\/media\/_library\/([a-f0-9]+)\.[a-z0-9]+$/i.exec(t);return s?s[1]:null}newHashSource(t){return this.libraryHashFromUri(t)??t}async mediaItems(){let t=await this.files.list(`${this.root}/media/_library`),s=[];for(let n of t){if(n.kind!=="file"||/\.(md|json)$/i.test(n.name))continue;let[r]=n.name.split("."),o=Nc(n.name);s.push({uri:`file:///media/_library/${n.name}`,hash:r,name:n.name,title:n.name,kind:Lc(o),ext:o,size:n.size,mimeType:Rc[o]||"application/octet-stream"})}return s}async readTranscript(t){let s=this.newHashSource(t),n=await this.files.read(`${this.prefix(s)}.transcript.json`);if(n===null)return null;try{return JSON.parse(n)}catch{return null}}async removeFromLibrary(t){let s=this.newHashSource(t);if(s==="")return 0;let n=`${s}.`,r=await this.files.list(`${this.root}/media/_library`).catch(()=>[]),o=0;for(let i of r)i.name.startsWith(n)&&(await this.files.delete(i.path),o+=1);return o}importerFor(t){return null}async runImporter(){return null}};var sn="MODEL:GET",nn="MODEL:QUERY",or="MODEL:COUNT",ir="MODEL:EXISTS",ar="MODEL:FACETS",lr="MODEL:ADD",cr="MODEL:ADD_MANY",rn="MODEL:EDIT",dr="MODEL:REMOVE",ur="MODEL:REMOVE_MANY";var xb=[];var jc=e=>{let t=e.opts;for(let s of[...xb])t=s({...e,opts:t})??t;return t};var $b="abcdefghijklmnopqrstuvwxyz0123456789",zc=()=>{let e="";for(let t=0;t<15;t++)e+=$b[Math.floor(Math.random()*36)];return e},Fc=async(e,t)=>{throw new Error(`Model "${t}": ${e} has no request to go through; call configureModel({ request })`)},Uc=Fc,Vc=zc,ii=(e={})=>{Uc=e.request??Fc,Vc=e.makeId??zc},ai=()=>Uc,li=()=>Vc();var Ce=e=>{let t={};for(let[s,n]of e)t[s]=n;return t},pr=(e,t)=>{let s=new Map;return Fn(e,(n,r)=>{r.relationship&&s.set(n,r)}),s.size===0?t:Ce(Object.entries(t).flatMap(([n,r])=>{let o=s.get(n);return o===void 0?[[n,r]]:o.belongs?r===void 0?[[n,r]]:[[n,o.relationship==="belongs_many"&&Array.isArray(r)?r.map(Tt):Tt(r)]]:[]}))},ci=(e,t)=>{let s=[];return Fn(e,(n,r)=>{if(t[n]!==void 0||r.defaultValue===void 0||r.relationship&&!r.belongs)return;let o=r.defaultValue;s.push([n,typeof o=="function"?o():o&&typeof o=="object"?structuredClone(o):o])}),s.length===0?t:Ce([...Object.entries(t),...s])},Bc=(e,t)=>{let s=new Set;return Fn(e,(n,r)=>{r.immutable&&n!=="id"&&s.add(n)}),s.size===0?t:Ce(Object.entries(t).filter(([n])=>!s.has(n)))},kb=e=>(e?lt(e,"id"):void 0)?.$type==="number",qc=(e,t,s=null)=>t.id!==void 0&&t.id!==null?t:s!==null?Ce([...Object.entries(t),["id",s()]]):kb(e)?t:Ce([...Object.entries(t),["id",li()]]),Wc=(e,t,s)=>{let n=t in e?e[t]:void 0,r=ci(n,pr(n,s)),{valid:o,errors:i}=Vn(e,t,r,{operation:"add"});if(!o)throw new Un(t,i);return r},Hc=(e,t,s,n,r)=>{let o=t in e?e[t]:void 0,i=pr(o,Ce([...Object.entries(s),...Object.entries(n),["id",r]])),{valid:a,errors:c}=Vn(e,t,i,{operation:"edit"});if(!a)throw new Un(t,c);return i};var Kc=null;var _b=e=>typeof e=="string"&&e.startsWith("data:"),Sb=e=>{let[t="",s=""]=e.split(","),n=t.match(/:(.*?);/)?.[1]||"application/octet-stream",r=atob(s),o=new Uint8Array(r.length);for(let i=0;i<r.length;i++)o[i]=r.charCodeAt(i);return new Blob([o],{type:n})},Yc=async(e,t,s)=>{let n=_b(t)?Sb(t):t;return n instanceof Blob?(await e.upload(n,s)).url:t},Ab=(e,t,s)=>new Promise((n,r)=>{let o=[...t],i=t.length;i===0&&n(o),t.forEach((a,c)=>{Yc(e,a,s).then(d=>{o[c]=d,i-=1,i===0&&n(o)},r)})}),di=async(e,t,s)=>{if(!Kc||!e)return s;let n=Kc,r=[];for(let o of Object.keys(e)){if(o.startsWith("$"))continue;let i=lt(e,o).fieldType,a=s[o];i==="file"?r.push([o,await Yc(n,a,{field:o,model:t})]):i==="files"&&Array.isArray(a)&&r.push([o,await Ab(n,a,{field:o,model:t})])}return Ce([...Object.entries(s),...r])};var mr=new Map,Gc=!1,Ib=e=>{let t=mr.get(e.model);if(t){for(let{match:s,cb:n}of[...t])if(e.action==="remove"||e.action==="sync"||s(e.row))try{n(e)}catch(r){Qs.emit({type:"change_callback_failed",model:e.model,error:r})}}},Tb=()=>{Gc||(Gc=!0,Gs.on(Ib))},hr=(e,t,s)=>{Tb();let n={match:qn(t),cb:s},r=mr.get(e);return r||mr.set(e,r=new Set),r.add(n),()=>{r.delete(n),r.size===0&&mr.delete(e)}};var Qc=Symbol.for("lightstart.model.api"),ui=e=>(typeof e=="object"||typeof e=="function")&&e!==null&&Reflect.get(e,Qc)===!0,Eb=e=>typeof e=="string"||typeof e=="number",on=(e,t)=>t?{...e,opts:t}:e,pi=(e,t)=>{let s=(o,i)=>ai()(o,e,i),n=o=>jc({model:e,schema:t(),opts:o});return{[Qc]:!0,name:e,get schema(){return t()},get(o,i){return Eb(o)?s(sn,{id:o,opts:n(i??{})}):s(sn,{opts:n(o??{})})},async getAll(o){let a=o?Object.fromEntries(Object.entries(o)):{};return a.total=!1,(await s(nn,{opts:n(a)})).rows},query(o){return s(nn,{opts:n(o??{})})},count(o){return s(or,{opts:n(o??{})})},exists(o){return s(ir,{where:o??{}})},facets(o,i){return s(ar,{fields:o,opts:i??{}})},add:(o,i)=>s(lr,on({row:o},i)),addMany:(o,i)=>s(cr,on({rows:o},i)),edit(o,i,a){let c=u=>s(rn,on({id:u,patch:i??{}},a));if(typeof o=="string"||typeof o=="number")return c(o);let d=o;return s(rn,on({id:d.id,patch:{...d}},i))},remove:(o,i)=>s(dr,on({id:o},i)),removeAll:(o={})=>s(ur,{where:o})}};function Jc(e,t){return pi(e,()=>t)}var Db=Jc("file",{id:p.string({required:!0}),content:p.any({defaultValue:""}),size:p.number({defaultValue:0}),folders:p.array({index:!0,itemType:p.string(),defaultValue:[]})}),fr=Db;var mi=e=>e.replace(/\/+$/,""),Ob=e=>{let t=e.split("/"),s=[];for(let n=1;n<t.length;n+=1)s.push(t.slice(0,n).join("/"));return s},hi=(e,t)=>({id:String(e),content:t,size:typeof t=="string"?t.length:t.size,folders:Ob(String(e))}),gr=class e{#t=null;constructor({model:t=fr,prepare:s}={}){this.model=t,this.prepare=s}#e(){let{prepare:t}=this;return t===void 0?Promise.resolve():(this.#t??=t(new e({model:this.model})).then(()=>{},s=>console.warn("[files] the folder was not prepared",s)),this.#t)}async read(t){await this.#e();let s=await this.model.get(t);if(s==null)return null;let n=s.content;return typeof n=="string"?n:n instanceof Blob?await n.text():null}async readBlob(t){await this.#e();let s=await this.model.get(t);if(s==null)return null;let n=s.content;return typeof n=="string"?new Blob([n]):n instanceof Blob?n:null}async write(t,s){await this.#e();let n=await this.model.get(t,{fields:["id"]}),r=hi(t,s);if(n!=null){let{id:o,...i}=r;await this.model.edit(t,i)}else await this.model.add(r)}async delete(t){await this.#e(),await this.model.get(t,{fields:["id"]})&&await this.model.remove(t);let s=mi(t);if(s==="")return;let n=await this.model.getAll({where:{folders:{has:s}},fields:["id"]});for(let r of n){let o=r.id;(typeof o=="string"||typeof o=="number")&&await this.model.remove(o)}}async list(t){await this.#e();let s=mi(t),n=s===""?await this.model.getAll({fields:["id","size"]}):await this.model.getAll({where:{folders:{has:s}},fields:["id","size"]}),r=s===""?"":`${s}/`,o=new Set,i=new Map;for(let a of n){let c=String(a.id);if(!c.startsWith(r))continue;let d=c.slice(r.length);if(d==="")continue;let u=d.indexOf("/"),g=u<0?d:d.slice(0,u);o.add(g),u<0&&i.set(g,typeof a.size=="number"?a.size:0)}return[...o].sort().map(a=>{let c=s===""?a:`${s}/${a}`,d=i.get(a);return{path:c,name:a,kind:d===void 0?"dir":"file",size:d??0,modified:0}})}async exists(t){if(await this.#e(),await this.model.get(t,{fields:["id"]}))return!0;let s=mi(t);if(s==="")return!1;let n=await this.model.get({where:{folders:{has:s}},fields:["id"],limit:1});return n!=null}};var br=12e4,Wt=8*1024*1024,Mb=()=>[...crypto.getRandomValues(new Uint8Array(8))].map(e=>e.toString(16).padStart(2,"0")).join(""),Ue=e=>typeof e=="object"&&e!==null&&!Array.isArray(e)?e:{},Te=e=>typeof e=="string"?e:"",an=e=>/\.([a-z0-9]+)$/i.exec(e)?.[1]?.toLowerCase()??"bin",Xc=e=>{let t="";for(let s of e)t+=String.fromCharCode(s);return btoa(t)},Zc=e=>{let t=atob(e),s=new Uint8Array(t.length);for(let n=0;n<t.length;n+=1)s[n]=t.charCodeAt(n);return s},ed=async e=>{try{let s=Ue(await e.ready).served;return typeof s=="number"?s:0}catch{return 0}},td=(e,t)=>{try{return e.can(t)}catch{return!1}},sd=e=>({async read(t){try{let s=Ue(await e.request("files.read",[{path:t,as:"text"}]));return typeof s.text=="string"?s.text:null}catch{return null}},async readBlob(t){try{let s=Ue(await e.request("files.stat",[{path:t}])),n=typeof s.size=="number"?s.size:0;if(n>Wt){let a=[];for(let c=0;c<n;c+=Wt){let d=Ue(await e.request("files.read",[{path:t,as:"bytes",range:{offset:c,length:Wt}}],{timeoutMs:br}));a.push(Zc(Te(d.data)).buffer)}return new Blob(a,{type:Xs(an(t))})}let r=Ue(await e.request("files.read",[{path:t,as:"bytes"}],{timeoutMs:br})),o=Te(r.data);if(o==="")return null;let i=Zc(o);return new Blob([i.buffer],{type:Xs(an(t))})}catch{return null}},async write(t,s){if(typeof s=="string")await e.request("files.write",[{path:t,text:s}]);else if(s.size<=Wt)await e.request("files.write",[{path:t,data:Xc(new Uint8Array(await s.arrayBuffer()))}],{timeoutMs:br});else{let n=Mb(),r=Math.ceil(s.size/Wt);for(let o=0;o<r;o+=1){let i=s.slice(o*Wt,(o+1)*Wt),a=Xc(new Uint8Array(await i.arrayBuffer()));await e.request("files.write",[{path:t,data:a,part:{id:n,index:o,last:o===r-1}}],{timeoutMs:br})}}},async delete(t){await e.request("files.remove",[t])},async list(t){let s;try{s=Ue(await e.request("files.list",[t]))}catch(r){if(r instanceof Error&&r.message.includes("no such folder"))return[];throw r}return(Array.isArray(s.entries)?s.entries:[]).map(r=>{let o=Ue(r),i=Te(o.name),a=o.kind==="folder";return{path:`${t.replace(/\/+$/,"")}/${i}`,name:i,kind:a?"dir":"file",size:typeof o.size=="number"?o.size:0,modified:typeof o.modified=="number"?o.modified:0}})},async exists(t){try{return await e.request("files.stat",[{path:t}])!==null}catch{return!1}}});var Cb=new Map([[2207042,"quota"],[2207051,"spam"],[2207050,"restricted"],[2207003,"media-fetch"],[2207052,"media-fetch"],[2207005,"media-format"],[2207026,"media-format"],[2207004,"media-size"],[2207009,"aspect-ratio"],[2207010,"caption"],[2207028,"carousel"],[2207027,"container"],[2207008,"container"],[2207001,"transient"],[2207032,"transient"],[2207053,"transient"]]),Pb=new Map([[-2,"transient"],[-1,"transient"],[1,"transient"],[2,"transient"],[4,"rate-limit"],[17,"rate-limit"],[32,"rate-limit"],[613,"rate-limit"],[9,"quota"],[10,"auth"],[102,"auth"],[190,"auth"],[25,"restricted"],[368,"restricted"],[24,"container"],[9007,"container"],[9004,"media-fetch"],[36e3,"media-size"],[36001,"media-format"],[36003,"aspect-ratio"],[36004,"caption"],[352,"media-format"],[100,"params"]]),Rb=new Set(["transient","rate-limit","quota"]),Lb=new Set([2207003,2207027,2207008]),Nb=new Set([9007,24]),jb=e=>e>=200&&e<300?"auth":e>=80001&&e<=80014?"rate-limit":Pb.get(e),zb=e=>{if(e===429)return"rate-limit";if(e===401||e===403)return"auth";if(e>=500)return"transient";if(e===400)return"params"},xs=e=>{if(typeof e=="number"&&Number.isFinite(e))return e;if(typeof e=="string"&&/^-?\d+$/.test(e))return Number(e)},Ot=e=>{if(!e||typeof e!="object")return{kind:"unknown",retryable:!1};let t=e;if(typeof t.kind=="string"&&typeof t.retryable=="boolean")return{kind:t.kind,retryable:t.retryable};let s=xs(t.code),n=xs(t.subcode),r=xs(t.status),o=(n===void 0?void 0:Cb.get(n))??(s===void 0?void 0:jb(s))??(r===void 0?void 0:zb(r));return o?{kind:o,retryable:Rb.has(o)||n!==void 0&&Lb.has(n)||n===void 0&&s!==void 0&&Nb.has(s)}:e instanceof TypeError?{kind:"transient",retryable:!0}:{kind:"unknown",retryable:!1}},pe=class extends Error{constructor(t,s={}){super(t),this.name="InstagramError",this.code=s.code,this.subcode=s.subcode,this.type=s.type,this.fbtraceId=s.fbtraceId,this.status=s.status,s.cause!==void 0&&(this.cause=s.cause);let n=Ot(this);this.kind=s.kind??n.kind,this.retryable=s.retryable??n.retryable}},fi=(e,t)=>{if(!e||typeof e!="object")return null;let s=e;if(s.error&&typeof s.error=="object"){let n=s.error;return new pe(n.message||`Instagram request failed${t?` (HTTP ${t})`:""}`,{code:xs(n.code),subcode:xs(n.error_subcode),type:n.type,fbtraceId:n.fbtrace_id,status:t})}return typeof s.error_type=="string"||typeof s.error_message=="string"?new pe(String(s.error_message??s.error_type),{code:xs(s.code),type:typeof s.error_type=="string"?s.error_type:void 0,status:t}):null};var ln="instagram_business_manage_messages",yr=Object.freeze({instagram:Object.freeze({id:"instagram",authorizeUrl:"https://www.instagram.com/oauth/authorize",tokenUrl:"https://api.instagram.com/oauth/access_token",graphHost:"https://graph.instagram.com",exchangePath:"/access_token",exchangeGrant:"ig_exchange_token",refreshPath:"/refresh_access_token",refreshGrant:"ig_refresh_token",mePath:"/me",meFields:"user_id,username,name,account_type,profile_picture_url,followers_count,follows_count,media_count",scopes:Object.freeze(["instagram_business_basic","instagram_business_content_publish","instagram_business_manage_comments","instagram_business_manage_insights"]),optionalScopes:Object.freeze([ln]),scopeSeparator:",",extraAuthorizeParams:Object.freeze({enable_fb_login:"0",force_reauth:"true"})}),facebook:Object.freeze({id:"facebook",authorizeUrl:"https://www.facebook.com/v23.0/dialog/oauth",tokenUrl:"https://graph.facebook.com/v23.0/oauth/access_token",graphHost:"https://graph.facebook.com",exchangePath:"/oauth/access_token",exchangeGrant:"fb_exchange_token",refreshPath:null,refreshGrant:null,mePath:"/me/accounts",meFields:"id,name,instagram_business_account{id,username,name,profile_picture_url,followers_count,follows_count,media_count}",scopes:Object.freeze(["instagram_basic","instagram_content_publish","instagram_manage_comments","instagram_manage_insights","pages_show_list","business_management"]),optionalScopes:Object.freeze([]),scopeSeparator:",",extraAuthorizeParams:Object.freeze({})})});var ks="v23.0",yi="id,caption,media_type,media_product_type,media_url,permalink,thumbnail_url,timestamp,like_count,comments_count,children{id,media_type,media_url,thumbnail_url}",id="id,text,timestamp,username,like_count,hidden,parent_id,from,replies{id,text,timestamp,username,like_count,hidden,parent_id,from}",ad="id,created_time,from,to,message,attachments",ld=`id,updated_time,participants,messages{${ad}}`,cd=Object.freeze(["reach","views","accounts_engaged","total_interactions","likes","comments","shares","saves","replies","follows_and_unfollows","profile_links_taps"]),nd=Object.freeze(["reach","likes","comments","saved","shares","total_interactions","views"]),wi=Object.freeze({FEED:nd,REELS:Object.freeze([...nd,"ig_reels_avg_watch_time","ig_reels_video_view_total_time"]),STORY:Object.freeze(["reach","replies","navigation","follows","profile_visits","shares","views"])}),$s=86400,Fb=e=>typeof e=="string"?e:typeof e=="number"||typeof e=="boolean"?String(e):Array.isArray(e)&&e.every(t=>["string","number","boolean"].includes(typeof t))?e.join(","):JSON.stringify(e),rd=(e,t={})=>{for(let[s,n]of Object.entries(t))n!=null&&e.append(s,Fb(n));return e},Ub=async e=>{try{return await e.json()}catch{return null}},cn=e=>{if(typeof e=="number")return Math.floor(e>1e11?e/1e3:e);let t=e instanceof Date?e.getTime():Date.parse(e);if(Number.isNaN(t))throw new TypeError(`Not a date: ${String(e)}`);return Math.floor(t/1e3)},od=e=>Math.floor(e/$s)*$s,wr=e=>new Date(e*1e3).toISOString().slice(0,10),Vb=e=>wr(cn(e.replace(/([+-]\d{2})(\d{2})$/,"$1:$2"))-$s),Bb=e=>{let t=e.total_value?e.total_value.value:e.values?.[0]?.value;return typeof t=="number"?t:void 0},gi=(e,t)=>{let s=new Map,n=(r,o,i)=>{if(typeof i!="number")return;let a=s.get(r)??{day:r};a[o]=i,s.set(r,a)};for(let r of e){r.total_value&&n(t,r.name,r.total_value.value);for(let o of r.values??[])o.end_time&&n(Vb(o.end_time),r.name,o.value)}return[...s.values()].sort((r,o)=>r.day.localeCompare(o.day))},bi=e=>({data:e.data??[],after:e.paging?.next?e.paging.cursors?.after??null:null}),qb=e=>{let t=/\b(2207\d{3})\b/.exec(e??"");return t?Number(t[1]):void 0},Wb=(e,t)=>new Promise((s,n)=>{let r=setTimeout(s,e);t?.addEventListener("abort",()=>{clearTimeout(r),n(t.reason)},{once:!0})}),vi=({setup:e=yr.instagram,token:t,fetch:s=globalThis.fetch,version:n=ks,userId:r})=>{let o=d=>d||r||"me",i=async(d,{method:u="GET",params:g,body:h,signal:y,versioned:w=!0}={})=>{let v=new URL(`${e.graphHost}${w?`/${n}`:""}${d}`);rd(v.searchParams,g);let _={method:u};if(y&&(_.signal=y),u==="POST"){let x=rd(new URLSearchParams,h);x.set("access_token",t),_.headers={"Content-Type":"application/x-www-form-urlencoded"},_.body=x.toString()}else v.searchParams.set("access_token",t);let m=await s(v.toString(),_),f=await Ub(m),b=fi(f,m.status);if(b)throw b;if(!m.ok)throw new pe(`Instagram request failed with HTTP ${m.status}`,{status:m.status});return f},a=async(d,{signal:u}={})=>{let g=await i(`/${d}`,{params:{fields:"status_code,status"},signal:u});return{id:g.id??d,statusCode:g.status_code,status:g.status}},c=async({limit:d=25,fields:u=yi,after:g,igUserId:h,signal:y}={})=>bi(await i(`/${o(h)}/media`,{params:{fields:u,limit:d,after:g},signal:y}));return{request:i,me:(d=e.meFields)=>i(e.mePath,{params:{fields:d}}),media:c,async*mediaPages({max:d=1/0,after:u,...g}={}){let h=u,y=d;for(;y>0;){let w=await c({...g,after:h}),v=w.data.slice(0,y);if(!v.length||(y-=v.length,yield v,!w.after))return;h=w.after}},mediaItem:(d,u=yi)=>i(`/${d}`,{params:{fields:u}}),createContainer:(d,u)=>i(`/${o(d)}/media`,{method:"POST",body:u}),containerStatus:a,waitForContainer:async(d,{intervalMs:u=5e3,timeoutMs:g=3e5,signal:h,sleep:y=Wb,onStatus:w}={})=>{for(let v=0;;v+=u){h?.throwIfAborted();let _=await a(d,{signal:h});if(w?.(_),_.statusCode==="FINISHED"||_.statusCode==="PUBLISHED")return _;if(_.statusCode==="EXPIRED")throw new pe(`Container ${d} expired before it was published`,{code:24,subcode:2207008});if(_.statusCode==="ERROR"){let m=qb(_.status);throw new pe(`Container ${d} failed: ${_.status||"ERROR"}`,{subcode:m,kind:"container",retryable:m===void 0?!1:Ot({subcode:m}).retryable})}if(v+u>g)throw new pe(`Container ${d} was still ${_.statusCode} after ${g} ms`,{kind:"container",retryable:!0});await y(u,h)}},publishContainer:(d,u)=>i(`/${o(d)}/media_publish`,{method:"POST",body:{creation_id:u}}),permalink:async d=>(await i(`/${d}`,{params:{fields:"permalink"}})).permalink??null,publishingLimit:async d=>{let g=(await i(`/${o(d)}/content_publishing_limit`,{params:{fields:"quota_usage,config"}})).data?.[0]??{},h=g.config??{};return{used:g.quota_usage??0,total:h.quota_total??100,config:h}},comments:async(d,{limit:u=50,fields:g=id,after:h,signal:y}={})=>bi(await i(`/${d}/comments`,{params:{fields:g,limit:u,after:h},signal:y})),addComment:(d,u)=>i(`/${d}/comments`,{method:"POST",body:{message:u}}),replyToComment:(d,u)=>i(`/${d}/replies`,{method:"POST",body:{message:u}}),hideComment:(d,u=!0)=>i(`/${d}`,{method:"POST",body:{hide:u}}),deleteComment:d=>i(`/${d}`,{method:"DELETE"}),setCommentsEnabled:(d,u)=>i(`/${d}`,{method:"POST",body:{comment_enabled:u}}),accountInsights:async(d,{metrics:u=cd,period:g="day",since:h,until:y,metricType:w="total_value",signal:v}={})=>{let _=y===void 0?od(Date.now()/1e3):cn(y),m=h===void 0?_-$s:cn(h),f=`/${o(d)}/insights`;if(w!=="total_value"){let x=await i(f,{params:{metric:u,period:g,metric_type:w,since:m,until:_},signal:v});return gi(x.data??[],wr(m))}let b=[];for(let x=od(m);x<_;x+=$s){let E=await i(f,{params:{metric:u,period:g,metric_type:"total_value",since:x,until:Math.min(x+$s,_)},signal:v});b.push(...gi(E.data??[],wr(x)))}return b},followerCount:async(d,{since:u,until:g,signal:h}={})=>{let y=await i(`/${o(d)}/insights`,{params:{metric:"follower_count",period:"day",since:u===void 0?void 0:cn(u),until:g===void 0?void 0:cn(g)},signal:h});return gi(y.data??[],wr(Date.now()/1e3))},mediaInsights:async(d,{productType:u="FEED",metrics:g,signal:h}={})=>{let y=g??(u==="REELS"||u==="STORY"?wi[u]:wi.FEED),w=await i(`/${d}/insights`,{params:{metric:y},signal:h}),v={};for(let _ of w.data??[]){let m=Bb(_);m!==void 0&&(v[_.name]=m)}return v},sendMessage:(d,u,{igUserId:g}={})=>i(`/${o(g)}/messages`,{method:"POST",body:{recipient:typeof d=="string"?{id:d}:d,message:{text:u}}}),conversations:async({limit:d=25,fields:u="id,updated_time,participants",after:g,igUserId:h,signal:y}={})=>bi(await i(`/${o(h)}/conversations`,{params:{platform:"instagram",fields:u,limit:d,after:g},signal:y})),conversation:(d,{fields:u=ld,limit:g=20,signal:h}={})=>i(`/${d}`,{params:{fields:u.replace(/\bmessages\{/,`messages.limit(${g}){`)},signal:h}),refreshToken:()=>!e.refreshPath||!e.refreshGrant?Promise.reject(new pe(`The ${e.id} setup has no token refresh`,{kind:"params",retryable:!1})):i(e.refreshPath,{params:{grant_type:e.refreshGrant},versioned:!1})}};var Hb=new Map([[413,"media-size"],[415,"media-format"]]),dd=e=>{let t=String(e??"").trim().replace(/\/+$/,"");if(!t)throw new pe("No media host is configured: set the Instagram worker URL in Posts.",{kind:"params",retryable:!1});return t},Kb=e=>e.split("/").map(encodeURIComponent).join("/"),Yb=async e=>{try{let t=await e.json();return t&&typeof t=="object"?t:{}}catch{return{}}},ud=async(e,t,s,n)=>{try{await e(`${t}/media/${Kb(n)}`,{method:"DELETE",headers:{Authorization:`Bearer ${s}`}})}catch{}},vr=({serverUrl:e,key:t,fetch:s=globalThis.fetch})=>{let n=dd(e);return{async host(r,{accountId:o,mime:i,name:a}){let c={Authorization:`Bearer ${t}`,"Content-Type":i,"X-Instagram-Account":o};a&&(c["X-File-Name"]=encodeURIComponent(a));let d=await s(`${n}/media`,{method:"POST",headers:c,body:r}),u=await Yb(d);if(!d.ok){let v=typeof u.error=="string"&&u.error?u.error:`The media upload failed with HTTP ${d.status}.`,_=Hb.get(d.status);throw new pe(v,{status:d.status,..._?{kind:_,retryable:!1}:{}})}let{key:g,url:h,expiresAt:y}=u;if(typeof g!="string"||typeof h!="string")throw new pe("The media host answered without the uploaded file's key and url.",{status:d.status,kind:"unknown",retryable:!1});return{url:h,key:g,expiresAt:typeof y=="string"?y:"",release:()=>ud(s,n,t,g)}},release:r=>xr({serverUrl:e,key:t,fetch:s},r)}},xr=async({serverUrl:e,key:t,fetch:s=globalThis.fetch},n)=>{if(!n.length)return;let r=dd(e);await Promise.all(n.map(o=>ud(s,r,t,o)))};var _s="image/jpeg",Gb=new Set(["png","webp","gif","bmp","x-ms-bmp","avif","tiff"]),Qb=Object.freeze({"image/jpeg":"jpg","video/mp4":"mp4","video/quicktime":"mov"}),pd=e=>String(e??"").split(";")[0].trim().toLowerCase(),Ht=e=>{let[t,s=""]=pd(e).split("/");return t==="image"&&Gb.has(s)},xi=e=>`${String(e??"").trim().replace(/\.[^./\\]*$/,"")||"image"}.jpg`,$r=e=>Qb[pd(e)]??null,md=e=>e.map(t=>({...t,convert:!!t.blob&&Ht(t.mime||t.blob?.type)}));var $i=async(e,{quality:t=.92,background:s="#ffffff"}={})=>{if(!Ht(e.type))return e;let n=await createImageBitmap(e);try{let r=new OffscreenCanvas(n.width,n.height),o=r.getContext("2d");if(!o)throw new Error("This browser cannot draw the image to convert it to JPEG.");return o.fillStyle=s,o.fillRect(0,0,n.width,n.height),o.drawImage(n,0,0),await r.convertToBlob({type:_s,quality:t})}finally{n.close()}};var Jb=Object.freeze(["image","carousel","reel","story"]),hd=2200,fd=30,gd=20,bd=2,yd=10,Xb=9007,Zb=2207027,ey=12e4,ty=/(?<![\p{L}\p{N}_&#])#[\p{L}\p{N}_]+/gu,sy=/(?<![A-Za-z0-9_.@])@[A-Za-z0-9_.]+/g,ny=/\.(?:mp4|mov|m4v)(?:[?#]|$)/i,wd=Object.freeze({image:"An image post",carousel:"A carousel",reel:"A reel",story:"A story"}),kr=e=>(e.mime||e.blob?.type||"").split(";")[0].trim().toLowerCase(),_i=e=>{let t=kr(e);return t?t.startsWith("video/"):ny.test(e.url??"")},ry=e=>{try{return new URL(String(e)).protocol==="https:"}catch{return!1}},oy=e=>Ht(e)||$r(e)!==null,iy=e=>Ht(e)||$r(e)==="jpg",vd=e=>{let{name:t}=e;return typeof t=="string"?t:""},xd=(e,t)=>!t||e.type===t?e:e.slice(0,e.size,t),kd=(e,t)=>new Promise((s,n)=>{if(t?.aborted)return n(t.reason);let r=setTimeout(s,e);t?.addEventListener("abort",()=>{clearTimeout(r),n(t.reason)},{once:!0})}),ay=e=>{let{code:t,subcode:s}=e??{};return s===Zb||s===void 0&&t===Xb},Si=async e=>{await Promise.all(e.map(t=>t.release().catch(()=>{})))},_d=e=>{if(!e||typeof e!="object")return"There is nothing to publish.";let{kind:t,items:s,caption:n}=e;if(!Jb.includes(t))return`Instagram does not publish "${String(t)}": use image, carousel, reel or story.`;if(!Array.isArray(s)||!s.length)return"Add the media to publish.";if(t==="carousel"&&(s.length<bd||s.length>yd))return`A carousel takes ${bd} to ${yd} items; this one has ${s.length}.`;if(t!=="carousel"&&s.length!==1)return`${wd[t]} takes exactly one item; this one has ${s.length}.`;for(let[c,d]of s.entries()){let u=`Item ${c+1}`;if(!d||!d.blob&&!d.url)return`${u} has no media: give it a file or a URL.`;if(!d.blob&&!ry(d.url))return`${u} is not at an https: address, and Instagram only fetches media over HTTPS.`;let g=kr(d);if(g&&!oy(g))return`${u} is ${g}. Instagram publishes JPEG, PNG, WebP, GIF, BMP, AVIF and TIFF images, and MP4 or MOV video.`;if(g&&t==="image"&&_i(d))return"An image post takes an image. Publish a video as a reel.";if(g&&t==="reel"&&!_i(d))return`${wd[t]} takes a video, not ${g}.`}let r=e.options?.cover;if(r&&!(r.blob&&iy(r.mime||r.blob.type)))return"The cover must be an image file.";if(t==="story"||!n)return null;if(typeof n!="string")return"The caption must be text.";let o=[...n].length;if(o>hd)return`The caption is ${o} characters long; Instagram allows ${hd}.`;let i=n.match(ty)?.length??0;if(i>fd)return`The caption has ${i} hashtags; Instagram allows ${fd}.`;let a=n.match(sy)?.length??0;return a>gd?`The caption mentions ${a} accounts; Instagram allows ${gd}.`:null},ly=e=>({...typeof e.isAiGenerated=="boolean"?{is_ai_generated:e.isAiGenerated}:{},...typeof e.isPaidPartnership=="boolean"?{is_paid_partnership:e.isPaidPartnership}:{},...e.locationId?{location_id:e.locationId}:{},...e.userTags?.length?{user_tags:e.userTags}:{}}),ki=(e,t,{caption:s,options:n={},isChild:r=!1,childrenIds:o=[]}={})=>{let i=_i(t),a=i?{video_url:t.url}:{image_url:t.url};if(r)return{...a,...i?{media_type:"VIDEO"}:{},is_carousel_item:!0};let c=s?{caption:s}:{},d={...t.coverUrl?{cover_url:t.coverUrl}:{},...typeof t.thumbOffset=="number"?{thumb_offset:t.thumbOffset}:{}};return{...{image:()=>({image_url:t.url,...c,...t.alt?{alt_text:t.alt}:{}}),carousel:()=>({media_type:"CAROUSEL",children:[...o],...c}),reel:()=>({media_type:"REELS",video_url:t.url,...c,share_to_feed:n.shareToFeed??!0,...d}),story:()=>({media_type:"STORIES",...a})}[e](),...ly(n)}},$d=(e,t,s)=>({url:t,...s?{mime:s}:{},...e.alt?{alt:e.alt}:{},...e.coverUrl?{coverUrl:e.coverUrl}:{},...typeof e.thumbOffset=="number"?{thumbOffset:e.thumbOffset}:{}}),Ai=async(e,t,{toJpeg:s=$i,onProgress:n,signal:r}={})=>{let{cover:o,...i}=e.options??{},a=i.jpegQuality,c=md(e.items),d=c.length;if((o||c.some(h=>h.blob))&&!t)throw new pe("There are files to upload and no media host to upload them to.",{kind:"params",retryable:!1});let u=[],g=async(h,y,w)=>{let v=await t.host(h,{accountId:e.accountId,mime:y,name:w});return u.push(v),v.url};try{let h=[];for(let[m,f]of c.entries()){if(r?.throwIfAborted(),!f.blob){h.push({item:f,blob:null,mime:kr(f),name:""});continue}let b=kr(f),x=xd(f.blob,b),E=vd(f.blob)||`${e.kind}-${m+1}.${$r(f.convert?_s:b)??"bin"}`;if(!f.convert){h.push({item:f,blob:x,mime:b,name:E});continue}n?.({step:"converting",index:m,total:d}),h.push({item:f,blob:await s(x,{quality:a}),mime:_s,name:xi(E)})}let y=o?xd(o.blob,o.mime||o.blob.type):null,w=xi(o&&vd(o.blob)||"cover");y&&Ht(y.type)&&(n?.({step:"converting"}),y=await s(y,{quality:a}));let v=[];for(let[m,{item:f,blob:b,mime:x,name:E}]of h.entries()){if(r?.throwIfAborted(),!b){v.push($d(f,String(f.url),x));continue}n?.({step:"hosting",index:m,total:d}),v.push($d(f,await g(b,x,E),x))}return y&&(n?.({step:"hosting"}),v[0]={...v[0],coverUrl:await g(y,_s,w)}),{request:{accountId:e.accountId,kind:e.kind,items:v,...e.caption?{caption:e.caption}:{},...Object.keys(i).length?{options:i}:{},...e.ref?{ref:e.ref}:{}},hosted:u}}catch(h){throw await Si(u),h}},cy=async(e,t,{kind:s,items:n,caption:r,options:o},i,a)=>{if(s!=="carousel")return a({step:"creating-container"}),(await e.createContainer(t,ki(s,n[0],{caption:r,options:o}))).id;let c=n.length,d=[];for(let[u,g]of n.entries()){i.signal?.throwIfAborted(),a({step:"creating-children",index:u,total:c});let{id:h}=await e.createContainer(t,ki(s,g,{isChild:!0}));a({step:"waiting-children",index:u,total:c,containerId:h}),await e.waitForContainer(h,i),d.push(h)}return a({step:"creating-container"}),(await e.createContainer(t,ki(s,n[0],{caption:r,options:o,childrenIds:d}))).id},dy=async(e,t,s,{intervalMs:n=5e3,signal:r,sleep:o=kd})=>{let i=Math.max(n,1);for(let a=0;;a+=i)try{return await e.publishContainer(t,s)}catch(c){if(!ay(c)||a+i>ey)throw c;await o(n,r)}};var _r=async(e,t,s,{onProgress:n,signal:r,pollIntervalMs:o=5e3,pollTimeoutMs:i=3e5,toJpeg:a=$i,sleep:c=kd}={})=>{let d=_d(s);if(d)throw new pe(d,{kind:"params",retryable:!1});let u=m=>n?.(m),{request:g,hosted:h}=await Ai(s,t,{toJpeg:a,onProgress:n,signal:r}),y={intervalMs:o,timeoutMs:i,signal:r,sleep:c},w=s.accountId,v="",_="";try{v=await cy(e,w,g,y,u),u({step:"waiting-container",containerId:v}),await e.waitForContainer(v,y),r?.throwIfAborted(),u({step:"publishing",containerId:v}),{id:_}=await dy(e,w,v,y)}catch(m){throw m&&typeof m=="object"&&Ot(m).retryable?Object.assign(m,{hostedKeys:h.map(f=>f.key)}):h.length&&(u({step:"releasing"}),await Si(h)),m}try{u({step:"fetching-permalink",containerId:v});let m=await e.permalink(_).catch(()=>"");return{mediaId:_,permalink:m,containerId:v,hostedUrls:g.items.map(f=>String(f.url))}}finally{h.length&&(u({step:"releasing"}),await Si(h)),u({step:"done",containerId:v})}};var uy=5,Ad=6e4,Id=60*Ad,Ti=46*Id,Sd=Object.freeze([1,5,15,60].map(e=>e*Ad)),Td=Object.freeze({kind:"expired-media",message:"The hosted media expired before the post was published.",retryable:!1}),Ed=Object.freeze({kind:"unknown",message:"Publishing stopped before Instagram confirmed the post. Check the account before trying again.",retryable:!1}),Ii=e=>new Date(e).toISOString(),Dd=(e,t)=>e.filter(s=>s.status==="queued"&&Date.parse(s.dueAt)<=t).sort((s,n)=>Date.parse(s.dueAt)-Date.parse(n.dueAt)),py=(e,t,s=Date.now())=>{if(t==="quota"){let n=new Date(s);return Date.UTC(n.getUTCFullYear(),n.getUTCMonth(),n.getUTCDate()+1,0,5)-s}return t==="rate-limit"?Id:Sd[Math.min(Math.max(e,1),Sd.length)-1]},Mt=(e,t,s=Date.now())=>{let n=Ii(s);if(t.type==="started")return{...e,status:"publishing",updatedAt:n};if(t.type==="published")return{...e,status:"published",attempts:e.attempts+1,lastError:null,result:t.result,updatedAt:n};if(t.type==="cancelled")return{...e,status:"cancelled",updatedAt:n};if(t.type==="retried")return{...e,status:"queued",dueAt:Ii(s),updatedAt:n};let{error:r}=t,o=e.attempts+1,i=r.retryable&&o<uy;return{...e,status:i?"queued":"failed",attempts:o,lastError:r,dueAt:i?Ii(s+py(o,r.kind,s)):e.dueAt,updatedAt:n}},Od=(e,t,s=Ti)=>e.status==="queued"&&e.hosted.length>0&&t-Date.parse(e.createdAt)>s,Md=e=>{let{kind:t,retryable:s}=Ot(e),{code:n,subcode:r,message:o}=e&&typeof e=="object"?e:{};return{...typeof n=="number"?{code:n}:{},...typeof r=="number"?{subcode:r}:{},message:typeof o=="string"&&o?o:String(e),kind:t,retryable:s}};var Rd="posts.instagram.workerUrl",Ld="posts.instagram.workerKey",Cd="posts.instagram.queue",my=3e4,hy=5*6e4,fy=2e3,Ei=new Map,Ss=()=>{try{if(typeof localStorage<"u")return localStorage}catch{}return{getItem:e=>Ei.get(e)??null,setItem:(e,t)=>{Ei.set(e,String(t))},removeItem:e=>{Ei.delete(e)}}},Pe=()=>({url:(Ss().getItem(Rd)??"").trim().replace(/\/+$/,""),key:(Ss().getItem(Ld)??"").trim()}),Oi=({url:e,key:t})=>(typeof e=="string"&&Ss().setItem(Rd,e.trim().replace(/\/+$/,"")),typeof t=="string"&&Ss().setItem(Ld,t.trim()),Ct().configure(),Pe());var gy=e=>Number.isFinite(Date.parse(e)),Pd=e=>e instanceof Error?e.message:String(e),Nd=()=>{let e={accounts:[],queue:[],available:!1,connecting:!1,error:""},t=new Map,s=null,n=!1,r=null,o=(O,C)=>{for(let D of t.get(O)??[])try{D(C,void 0)}catch{}},i=(O,C)=>{let D=t.get(O)??new Set;return D.add(C),t.set(O,D),()=>D.delete(C)},a=(O,C)=>{e[O]=C,o(O,C)},c=async()=>{try{let O=Ss().getItem(Cd),C=O?JSON.parse(O):[];return Array.isArray(C)?C:[]}catch{return[]}},d=async O=>{Ss().setItem(Cd,JSON.stringify(O)),a("queue",O)},u=async(O,{method:C="GET",body:D}={})=>{let{url:$,key:M}=Pe();if(!$||!M)throw new Error("Set the Instagram worker URL and key in Posts' Accounts page first.");let F=await fetch(`${$}${O}`,{method:C,headers:{Authorization:`Bearer ${M}`,"Content-Type":"application/json"},...D===void 0?{}:{body:JSON.stringify(D)}}),Y=await F.json().catch(()=>({}));if(!F.ok)throw new Error(typeof Y.error=="string"&&Y.error?Y.error:`The Instagram worker answered HTTP ${F.status}.`);return Y},g=async()=>{let{url:O,key:C}=Pe(),D=!!(O&&C);if(e.available=D,!D){a("accounts",[]);return}try{let $=await u("/accounts");a("accounts",Array.isArray($.accounts)?$.accounts:[]),e.error&&a("error","")}catch($){a("error",Pd($))}o("available",e.available)},h=async()=>a("queue",await c()),y=O=>{let{url:C,key:D}=Pe();if(!C||!D)throw new Error("Set the Instagram worker URL and key in Posts' Accounts page first.");return vi({token:"worker",fetch:async(M,F={})=>{let Y=new URL(String(M)),Q=Y.pathname.startsWith(`/${ks}/`),fe=Q?Y.pathname.slice(ks.length+1):Y.pathname,_e={};for(let[Qe,Uo]of Y.searchParams)Qe!=="access_token"&&(_e[Qe]=Uo);let At;if(F.method==="POST"){let Qe=new URLSearchParams(String(F.body??""));Qe.delete("access_token"),At=Object.fromEntries(Qe)}return await fetch(`${C}/graph`,{method:"POST",headers:{Authorization:`Bearer ${D}`,"Content-Type":"application/json"},body:JSON.stringify({account:O,path:fe,method:F.method??"GET",params:_e,body:At,versioned:Q})})},version:ks,userId:O})},w=async()=>{let O=new Map(e.accounts.map(D=>[D.id,`${D.connectedAt}|${D.refreshedAt}`])),C=Date.now()+hy;for(;Date.now()<C;){await new Promise($=>setTimeout($,fy)),await g();let D=e.accounts.find($=>O.get($.id)!==`${$.connectedAt}|${$.refreshedAt}`);if(D)return D}throw new Error("The Instagram login did not finish. If the window is still open, finish the login there and tap Refresh.")},v=async({messages:O=!1}={})=>{let{url:C}=Pe();if(!C)throw new Error("Set the Instagram worker URL and key in Posts' Accounts page first.");if(typeof window>"u")throw new Error("Connect Instagram from the Posts app.");if(e.connecting)throw new Error("An Instagram login is already open.");a("connecting",!0);try{if(!window.open(`${C}/oauth/start${O?"?messages=1":""}`,"instagram-oauth","popup,width=600,height=760"))throw new Error(`The login window was blocked. Open ${C}/oauth/start in a browser, then tap Refresh.`);return await w()}finally{a("connecting",!1)}},_=async(O,{accountId:C}={})=>{let D=await u("/accounts/token",{method:"POST",body:{access_token:O,...C?{accountId:C}:{}}});return await g(),D.account},m=async O=>{await u(`/accounts/${encodeURIComponent(O)}`,{method:"DELETE"}),await g()},f=async O=>{let C=await u(`/accounts/${encodeURIComponent(O)}/refresh`,{method:"POST"});return await g(),C.account??null},b=async(O,C)=>{let{url:D,key:$}=Pe();if(!(!C.length||!D||!$))try{await xr({serverUrl:D,key:$,fetch},C)}catch{}},x=async O=>{let{url:C,key:D}=Pe();if(!C||!D)throw new Error("Set the Instagram worker URL and key in Posts' Accounts page first.");let $=vr({serverUrl:C,key:D,fetch}),M=await _r(y(O.accountId),$,O);return{mediaId:M.mediaId,permalink:M.permalink,containerId:M.containerId,hostedUrls:M.hostedUrls}},E=async(O,C,{id:D=crypto.randomUUID(),ref:$}={})=>{if(!O.accountId)throw new Error("Choose the Instagram account to publish to.");if(!gy(C))throw new Error(`"${C}" is not a time to publish at.`);let{url:M,key:F}=Pe();if(!M||!F)throw new Error("Set the Instagram worker URL and key in Posts' Accounts page first.");let Y=vr({serverUrl:M,key:F,fetch}),Q=await Ai(O,Y),fe=new Date().toISOString(),_e={id:D,...$?{ref:$}:{},accountId:O.accountId,request:Q.request,hosted:Q.hosted.map(Se=>({key:Se.key})),dueAt:new Date(C).toISOString(),attempts:0,lastError:null,status:"queued",createdAt:fe,updatedAt:fe},At=(await c()).filter(Se=>Se.id!==D);return await d([...At,_e]),ue(),_e},L=async O=>{let C=await c(),D=C.find(M=>M.id===O);if(!D||D.status==="publishing"||D.status==="published"||D.status==="cancelled")return D??null;let $={...Mt(D,{type:"cancelled"}),hosted:[]};return await d(C.map(M=>M.id===O?$:M)),await b(D.accountId,D.hosted.map(({key:M})=>M)),$},I=async O=>{let C=await c(),D=C.find(M=>M.id===O);if(!D||D.status==="publishing"||D.status==="published"||D.released)return D??null;let $=Mt(D,{type:"retried"});return await d(C.map(M=>M.id===O?$:M)),ue(),$},z=async O=>{let C=await c(),D=C.find($=>$.id===O);D&&(await d(C.filter($=>$.id!==O)),D.status!=="publishing"&&await b(D.accountId,D.hosted.map(({key:$})=>$)))},G=async O=>{let C=await c(),D=C.find(M=>M.id===O.id);if(!D||D.status!=="queued")return D??O;let $=Mt(D,{type:"started"});await d(C.map(M=>M.id===D.id?$:M));try{let M=await _r(y(D.accountId),null,D.request),F=(await c()).find(Q=>Q.id===D.id)??$,Y={...Mt(F,{type:"published",result:M}),hosted:[]};return await d((await c()).map(Q=>Q.id===D.id?Y:Q)),await b(D.accountId,D.hosted.map(({key:Q})=>Q)),Y}catch(M){let F=Md(M),Y=(await c()).find(_e=>_e.id===D.id)??$,Q=Mt(Y,{type:"failed",error:F}),fe=Q.status==="failed"?{...Q,hosted:[]}:Q;return await d((await c()).map(_e=>_e.id===D.id?fe:_e)),fe.status==="failed"&&await b(D.accountId,D.hosted.map(({key:_e})=>_e)),fe}},H=async()=>{if(!(n||!Pe().url)){n=!0;try{let O=await c();for(let D of O.filter($=>$.status==="publishing")){let $=Mt(D,{type:"failed",error:Ed});await d((await c()).map(M=>M.id===D.id?{...$,hosted:[]}:M))}for(let D of O.filter($=>Od($,Date.now(),Ti))){let $=Mt(D,{type:"failed",error:Td});await d((await c()).map(M=>M.id===D.id?{...$,hosted:[]}:M))}let C=new Set;for(let D of Dd(await c(),Date.now())){if(C.has(D.accountId))continue;let $=await G(D);$.lastError&&$.status!=="published"&&C.add(D.accountId)}}finally{n=!1}}},ue=()=>{s!==null||typeof setInterval>"u"||!Pe().url||(s=setInterval(()=>{H()},my),s.unref?.())},oe=async()=>r||(r=(async()=>{await h(),await g(),Pe().url&&(await H(),ue())})().finally(()=>{r=null}),r),ie=O=>{if(O)return O;let C=e.accounts[0];if(!C)throw new Error("Connect an Instagram account first.");return C.id},ae={get accounts(){return e.accounts},get queue(){return e.queue},get available(){return e.available},get connecting(){return e.connecting},get error(){return e.error},get activeId(){return e.accounts[0]?.id??""},get progress(){return null},get running(){return""},$ready:Promise.resolve(),$state:{subscribe:i},configure(){oe()},account:O=>e.accounts.find(C=>C.id===O)??null,connect:(O={})=>v({messages:!!O.scopes?.includes(ln)}),connectWithToken:_,disconnect:m,refreshAccount:f,async enableMessages(O){try{return await v({messages:!0}),await f(O).catch(()=>null),""}catch(C){return Pd(C)}},canMessage:O=>!!e.accounts.find(D=>D.id===O)?.scopes?.includes(ln),publishNow:x,schedule:E,cancel:L,retry:I,remove:z,job:O=>e.queue.find(C=>C.id===O)??null,media:(O,C)=>y(O).media({...C,igUserId:O}),comments:(O,C,D)=>y(ie(D)).comments(O,C),insights:(O,C)=>y(O).accountInsights(O,C),messages:(O,C)=>y(O).conversations({...C,igUserId:O}),conversation:(O,C,D)=>y(O).conversation(C,D),sendMessage:(O,C,D)=>y(O).sendMessage(C,D,{igUserId:O}),refresh:oe};return ae.$ready=oe(),ae},Di=null,Ct=()=>(Di===null&&(Di=Nd()),Di);var by=e=>e.split(".").pop()?.replace(/-/g," ")??e,jd=new Map,me=(e,t,s={})=>(jd.set(e,{id:e,title:s.title??by(e),...s.icon===void 0?{}:{icon:s.icon},palette:s.palette===!0,run:t}),()=>jd.delete(e));var Ee=ce(),Re=Je([]),Fd=Fl(()=>ds.value),Sr=Je(0),Mi=ce(),nS=Je([]),rS=ce(),ge=(e,t)=>{let s=e.peek();return e.subscribe(n=>{n!==s&&(s=n,t(n))})};var zd=!1;nc.subscribe(e=>{zd||e===null||(zd=!0,Mi.emit({newMode:null}))});ge(sc.changed,()=>{Re.value=Re.peek().slice(),Ee.emit({})});ge(oc,()=>{Sr.value=Sr.peek()+1});ge(ic,()=>{Sr.value=Sr.peek()+1});var $t=new Map,yy=(e,t)=>`${e}/${t}`,Ar=async()=>{$t.clear();for(let[e,t]of[[Zs,"social-post"],[Hn,"social-profile"],[gs,"social-experiment"]])for(let s of await xt(e)){if(s.kind!=="file"||!s.name.endsWith(".md"))continue;let n=await ne(`${e}/${s.name}`);if(n===null)continue;let r=Ae(n);r.type===t&&$t.set(yy(e,s.name.replace(/\.md$/,"")),r)}},Ci=e=>`${e}_${Date.now().toString(36)}${Math.random().toString(36).slice(2,6)}`,Ud=e=>String(e||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,60),Pi=e=>[...$t.entries()].find(([,t])=>t.type==="social-post"&&t.id===e)?.[0]??null,wy=async(e,t)=>{let s=Ud(e)||t,n=`${Zs}/${s}`,r=2;for(;await dn(n);)n=`${Zs}/${s}-${r++}`;return n},Ri=e=>[...$t.entries()].find(([,t])=>t.type==="social-profile"&&t.id===e)?.[0]??null,vy=async(e,t,s)=>{let n=`${Hn}/${Ud(e)||t}`;if(n===s)return n;let r=n,o=2;for(;;){let i=await dn(r);if(!i||i.id===t)return r;r=`${n}-${o++}`}},Kt=e=>!!e&&typeof e=="object"&&!Array.isArray(e),dn=async e=>{let t=await ne(`${e}.md`);return t===null?null:Ae(t)},Li=async(e,t,s="Save social record")=>{await ve.snapshot([Fe(`${e}.md`)],s,()=>Ie(`${e}.md`,je(t))),$t.set(e,{...t})},un=async(e,t="Delete social record")=>{await ve.snapshot([Fe(`${e}.md`)],t,()=>hs(`${e}.md`)),$t.delete(e)};var Ni=e=>({id:e.id,type:e.type,title:e.title||"",status:e.status||"draft",format:e.format==="carousel"?"carousel":"single",carouselSlug:e.carouselSlug||null,scheduledAt:e.scheduledAt||null,postedAt:e.postedAt||null,profileIds:Array.isArray(e.profileIds)?e.profileIds:[],assets:Array.isArray(e.assets)?e.assets:[],coverUri:e.coverUri||null,postedUrls:Kt(e.postedUrls)?e.postedUrls:{},captions:Kt(e.captions)?e.captions:{},perSlideCaptions:!!e.perSlideCaptions,slideCaptions:Array.isArray(e.slideCaptions)?e.slideCaptions:[],tags:Array.isArray(e.tags)?e.tags:[],series:e.series||null,hook:e.hook||null,templateId:e.templateId||null,experimentId:e.experimentId||null,variant:e.variant||null,objective:e.objective||null,metrics:Array.isArray(e.metrics)?e.metrics:[],placement:e.placement==="reel"||e.placement==="story"?e.placement:"feed",publications:Kt(e.publications)?e.publications:{},remoteMedia:Kt(e.remoteMedia)?e.remoteMedia:null,about:Array.isArray(e.about)?e.about.filter(t=>typeof t=="string"&&t):[],createdAt:e.createdAt||null,updatedAt:e.updatedAt||null}),Ir=e=>({id:e.id,type:e.type,platform:e.platform||"custom",handle:e.handle||"",displayName:e.displayName||e.handle||"",avatar:e.avatar||null,defaultHashtags:Array.isArray(e.defaultHashtags)?e.defaultHashtags:[],followerSnapshots:Array.isArray(e.followerSnapshots)?e.followerSnapshots:[],instagramAccountId:e.instagramAccountId||null,connectedAt:e.connectedAt||null,insightsPulledAt:e.insightsPulledAt||null,createdAt:e.createdAt||null,updatedAt:e.updatedAt||null}),Ze=()=>{let e=[...$t.entries()].filter(([t])=>t.startsWith(`${Zs}/`)).map(([t,s])=>({...Ni(s),slug:t}));return e.sort((t,s)=>(s.updatedAt||"")<(t.updatedAt||"")?-1:1),e},be=()=>{let e=[...$t.entries()].filter(([t])=>t.startsWith(`${Hn}/`)).map(([t,s])=>({...Ir(s),slug:t}));return e.sort((t,s)=>(t.displayName||t.handle||"").localeCompare(s.displayName||s.handle||"")),e},Tr=async()=>{let e=be();if(!e.length)return null;let{getSettings:t}=await import("./settings-GCLOMAJ3.js"),s=await t();return e.find(n=>n.id===s.defaultProfileId)||e[0]},Ve=async e=>{let t=Pi(e);if(!t)return null;let s=await dn(t);return s?{...Ni(s),body:String(s.body||""),slug:t}:null},ut=async e=>{let t=Ri(e);if(!t)return null;let s=await dn(t);return s?{...Ir(s),body:String(s.body||""),slug:t}:null},xy=e=>(String(e||"").split(`
`).map(s=>s.trim()).find(Boolean)||"").slice(0,80)||null,Pt=async e=>{if(!e?.id)throw new Error("Post id required");let t=new Date().toISOString(),s={type:"social-post",id:e.id,title:e.title||"Untitled post",status:e.status||"draft",format:e.format==="carousel"?"carousel":"single",carouselSlug:e.carouselSlug||null,scheduledAt:e.scheduledAt||null,postedAt:e.postedAt||null,profileIds:Array.isArray(e.profileIds)?e.profileIds:[],assets:Array.isArray(e.assets)?e.assets:[],coverUri:e.coverUri||null,postedUrls:e.postedUrls||{},captions:e.captions&&typeof e.captions=="object"?e.captions:{},...e.perSlideCaptions?{perSlideCaptions:!0}:{},...Array.isArray(e.slideCaptions)&&e.slideCaptions.some(r=>r)?{slideCaptions:e.slideCaptions}:{},tags:Array.isArray(e.tags)?e.tags:[],series:e.series||null,hook:e.hook||xy(e.body),templateId:e.templateId||null,experimentId:e.experimentId||null,variant:e.variant||null,objective:e.objective||null,metrics:Array.isArray(e.metrics)?e.metrics:[],...e.placement==="reel"||e.placement==="story"?{placement:e.placement}:{},...Kt(e.publications)&&Object.keys(e.publications).length?{publications:e.publications}:{},...e.remoteMedia?{remoteMedia:e.remoteMedia}:{},...e.about?.length?{about:e.about}:{},createdAt:e.createdAt||t,updatedAt:t,body:e.body||""},n=e.slug||Pi(e.id)||await wy(String(s.title),e.id);return await Li(n,s,`Save post ${s.title}`),{...Ni(s),body:String(s.body),slug:n}},Rt=async e=>{if(!e?.id)throw new Error("Profile id required");let t=new Date().toISOString(),s={type:"social-profile",id:e.id,platform:e.platform||"custom",handle:e.handle||"",displayName:e.displayName||e.handle||"",avatar:e.avatar||null,defaultHashtags:Array.isArray(e.defaultHashtags)?e.defaultHashtags:[],followerSnapshots:Array.isArray(e.followerSnapshots)?e.followerSnapshots:[],...e.instagramAccountId?{instagramAccountId:e.instagramAccountId}:{},...e.connectedAt?{connectedAt:e.connectedAt}:{},...e.insightsPulledAt?{insightsPulledAt:e.insightsPulledAt}:{},createdAt:e.createdAt||t,updatedAt:t,body:e.body||""},n=Ri(e.id),r=await vy(String(s.handle),e.id,n);return await Li(r,s,`Save account ${s.handle||s.displayName}`),n&&n!==r&&await un(n,"Move account record"),{...Ir(s),body:String(s.body),slug:r}},Vd=async(e,t)=>{let s=await ut(e);if(!s)return null;let n=[...s.followerSnapshots||[],{at:new Date().toISOString(),count:Number(t)||0}];return Rt({...s,followerSnapshots:n})},Bd=async e=>{let t=Pi(e);t&&await un(t,"Delete post")},Er=async e=>{let t=Ri(e);t&&await un(t,"Delete account")},qd=async()=>{let e=[];try{e=await xt(`${fs}/profiles`)}catch{return}for(let t of e){if(t.kind!=="file"||!t.name.endsWith(".md"))continue;let s=await ne(`${fs}/profiles/${t.name}`);if(s===null)continue;let n=Ae(s);n.type!=="social-profile"||!n.id||(await Rt({...Ir(n),body:String(n.body||"")}),await un(`${fs}/profiles/${t.name.replace(/\.md$/,"")}`,"Move account record"))}},Lt=(e,t)=>{if(!e||e.status===t)return e;let s=new Date,n={status:t,updatedAt:s.toISOString()};if(t==="posted"&&!e.postedAt&&(n.postedAt=s.toISOString()),t==="scheduled"&&!e.scheduledAt){let r=Me(),[o,i,a]=(vt(s.toISOString(),r).date||"").split("-").map(Number),c=new Date(Date.UTC(o,i-1,a));c.setUTCDate(c.getUTCDate()+1);let d=g=>String(g).padStart(2,"0"),u=`${c.getUTCFullYear()}-${d(c.getUTCMonth()+1)}-${d(c.getUTCDate())}`;n.scheduledAt=dt(u,"09:00",r)}return{...e,...n}},Nt=(e={})=>({id:Ci("post"),type:"social-post",title:e.title||"Untitled post",status:e.status||"draft",format:e.format==="carousel"?"carousel":"single",carouselSlug:e.carouselSlug||null,scheduledAt:e.scheduledAt||null,postedAt:e.postedAt||null,profileIds:e.profileIds||[],assets:e.assets||[],coverUri:e.coverUri||null,postedUrls:Kt(e.postedUrls)?e.postedUrls:{},captions:e.captions&&typeof e.captions=="object"?e.captions:{},perSlideCaptions:!!e.perSlideCaptions,slideCaptions:Array.isArray(e.slideCaptions)?e.slideCaptions:[],tags:e.tags||[],series:e.series||null,hook:e.hook||null,templateId:e.templateId||null,experimentId:e.experimentId||null,variant:e.variant||null,objective:e.objective||null,metrics:[],placement:e.placement==="reel"||e.placement==="story"?e.placement:"feed",publications:Kt(e.publications)?e.publications:{},remoteMedia:e.remoteMedia||null,about:e.about??[],body:e.body||""}),Wd=(e,t)=>e?.captions&&e.captions[t]||e?.body||"",Hd=(e,t)=>e?.perSlideCaptions&&Array.isArray(e.slideCaptions)&&e.slideCaptions[t]||"",ji=[{id:"keep",label:"Keep",icon:"check",variant:"success",hint:"It works. Make it part of the playbook."},{id:"kill",label:"Kill",icon:"x",variant:"danger",hint:"It didn't move the numbers. Stop doing it."},{id:"scale",label:"Scale",icon:"trending-up",variant:"info",hint:"It works big. Double down next week."}],Kd=e=>ji.find(t=>t.id===e)||null,$y=3,zi=e=>{let t=Math.floor(Number(e));return Number.isFinite(t)&&t>0?t:$y},Fi=e=>{let t=e.decision;return{id:e.id,type:e.type,title:e.title||"Untitled experiment",hypothesis:e.hypothesis||"",variable:e.variable||"",variants:Array.isArray(e.variants)?e.variants:[],durationWeeks:zi(e.durationWeeks),status:e.status==="concluded"?"concluded":"running",conclusion:e.conclusion||"",decision:t&&["keep","kill","scale"].includes(t.verdict||"")?{verdict:t.verdict,notes:t.notes||"",at:t.at||null}:null,createdAt:e.createdAt||null,updatedAt:e.updatedAt||null}},Ui=()=>{let e=[...$t.entries()].filter(([t])=>t.startsWith(`${gs}/`)).map(([,t])=>Fi(t));return e.sort((t,s)=>(s.updatedAt||"")<(t.updatedAt||"")?-1:1),e},Yd=async e=>{let t=await dn(`${gs}/${e}`);return t?{...Fi(t),body:String(t.body||"")}:null},Dr=async e=>{if(!e?.id)throw new Error("Experiment id required");let t=new Date().toISOString(),s={type:"social-experiment",id:e.id,title:e.title||"Untitled experiment",hypothesis:e.hypothesis||"",variable:e.variable||"",variants:Array.isArray(e.variants)?e.variants:[],durationWeeks:zi(e.durationWeeks),status:e.status==="concluded"?"concluded":"running",conclusion:e.conclusion||"",decision:e.decision&&["keep","kill","scale"].includes(e.decision.verdict)?{verdict:e.decision.verdict,notes:e.decision.notes||"",at:e.decision.at||t}:null,createdAt:e.createdAt||t,updatedAt:t,body:e.body||""};return await Li(`${gs}/${e.id}`,s,`Save experiment ${s.title}`),Fi(s)},Gd=async e=>{await un(`${gs}/${e}`,"Delete experiment")},Or=(e={})=>({id:Ci("exp"),type:"social-experiment",title:e.title||"New experiment",hypothesis:e.hypothesis||"",variable:e.variable||"",variants:e.variants||["A","B"],durationWeeks:zi(e.durationWeeks),status:"running",conclusion:"",decision:null,body:""}),Qd=e=>Ze().find(t=>t.carouselSlug===e)||null,Yt=(e={})=>({id:Ci("prof"),type:"social-profile",platform:e.platform||"custom",handle:e.handle||"",displayName:e.displayName||e.handle||"",avatar:e.avatar||null,defaultHashtags:e.defaultHashtags||[],instagramAccountId:e.instagramAccountId||null,connectedAt:e.connectedAt||null,insightsPulledAt:e.insightsPulledAt||null,createdAt:e.createdAt||null,updatedAt:e.updatedAt||null,body:e.body||""});var Mr=864e5,ky=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],K=e=>{let t=e?.metrics;return Array.isArray(t)&&t.length?t[t.length-1]:null},et=e=>{if(!e)return 0;let t=Number(e.views)||0;return t?((Number(e.likes)||0)+(Number(e.comments)||0)+(Number(e.saves)||0)+(Number(e.shares)||0))/t:0},Be=(e,t=Date.now())=>{if(e?.status!=="posted"||!e.postedAt)return null;let s=new Date(e.postedAt).getTime();if(!Number.isFinite(s))return null;let n=t-s,r=Array.isArray(e.metrics)?e.metrics:[];return r.length?!r.some(i=>{let a=new Date(i.at).getTime();return Number.isFinite(a)&&a-s>=6*Mr})&&n>=7*Mr&&n<=21*Mr?"7d":null:n>=Mr?"24h":null},mn=e=>{if(e?.format==="carousel")return"carousel";let t=e?.assets?.[0]||"";return!t&&e?.remoteMedia?e.remoteMedia.mediaType==="VIDEO"?"video":"image":/\.(mp4|webm|mov|mkv)$/i.test(t)?"video":"image"},_y=e=>{if(!e.length)return 0;let t=[...e].sort((n,r)=>n-r),s=Math.floor(t.length/2);return t.length%2?t[s]:(t[s-1]+t[s])/2},Xd=(e,t,s)=>{let n=s.map(o=>Number(K(o)?.views)||0),r=s.map(o=>et(K(o)));return{key:e,label:t,n:s.length,avgViews:n.length?Math.round(n.reduce((o,i)=>o+i,0)/n.length):0,medianViews:Math.round(_y(n)),avgER:r.length?r.reduce((o,i)=>o+i,0)/r.length:0}},pn=(e,t,s=n=>String(n))=>{let n=new Map;for(let r of e){let o=t(r);o!=null&&(n.has(o)||n.set(o,[]),n.get(o).push(r))}return[...n.entries()].map(([r,o])=>Xd(r,s(r),o))},Jd=[[0,"00\u201303"],[3,"03\u201306"],[6,"06\u201309"],[9,"09\u201312"],[12,"12\u201315"],[15,"15\u201318"],[18,"18\u201321"],[21,"21\u201324"]],hn=(e,t)=>{let s=(e||[]).filter(o=>o.status==="posted"&&o.postedAt&&K(o)),n=o=>bc(o.postedAt,t),r=o=>{let i=gc(o.postedAt,t);return Jd.reduce((a,[c])=>i>=c?c:a,0)};return{byDay:pn(s,n,o=>ky[o]||String(o)).sort((o,i)=>Number(o.key)-Number(i.key)),byHour:pn(s,r,o=>Jd.find(([i])=>i===o)?.[1]||String(o)).sort((o,i)=>Number(o.key)-Number(i.key)),byKind:pn(s,mn).sort((o,i)=>i.avgViews-o.avgViews),bySeries:pn(s,o=>o.series||null).sort((o,i)=>i.avgViews-o.avgViews),byTemplate:pn(s,o=>o.templateId||null).sort((o,i)=>i.avgViews-o.avgViews)}},Zd=(e,t)=>{let s=(t||[]).filter(i=>i.experimentId===e.id),n=(e.variants||[]).map(i=>{let a=s.filter(c=>c.variant===i);return{...Xd(i,i,a),posts:a}}),r=new Set(e.variants||[]),o=s.filter(i=>!i.variant||!r.has(i.variant));return{variants:n,unassigned:o,total:s.length}},Cr=(e,t)=>{let s=(e||[]).filter(c=>c.status==="posted"),n=s.filter(c=>K(c)),r=n.map(c=>Number(K(c)?.views)||0),o=n.map(c=>et(K(c))),i=hn(e,t),a=c=>c.length?c.reduce((d,u)=>u.avgViews>d.avgViews?u:d):null;return{published:s.length,withMetrics:n.length,avgViews:r.length?Math.round(r.reduce((c,d)=>c+d,0)/r.length):0,avgER:o.length?o.reduce((c,d)=>c+d,0)/o.length:0,bestDay:a(i.byDay),bestHour:a(i.byHour)}},se=e=>{let t=Number(e)||0;return t>=1e6?`${(t/1e6).toFixed(1).replace(/\.0$/,"")}M`:t>=1e3?`${(t/1e3).toFixed(1).replace(/\.0$/,"")}K`:String(t)},kt=e=>`${((Number(e)||0)*100).toFixed(1)}%`,Gt=e=>{let t=hc(e?.objective);if(!t)return null;let s=K(e);if(!s)return null;let{key:n,label:r}=t.primaryMetric,o=n==="engagementRate"?kt(et(s)):se(s[n]);return{key:n,label:r,icon:t.icon,formatted:o}};var pt=[{id:"instagram",label:"Instagram",icon:"instagram",captionLimit:2200,hashtagLimit:30,defaultHashtags:[]},{id:"x",label:"X (Twitter)",icon:"twitter",captionLimit:280,hashtagLimit:5,defaultHashtags:[]},{id:"tiktok",label:"TikTok",icon:"music-2",captionLimit:2200,hashtagLimit:8,defaultHashtags:[]},{id:"youtube",label:"YouTube",icon:"youtube",captionLimit:5e3,hashtagLimit:15,defaultHashtags:[]},{id:"linkedin",label:"LinkedIn",icon:"linkedin",captionLimit:3e3,hashtagLimit:5,defaultHashtags:[]},{id:"threads",label:"Threads",icon:"at-sign",captionLimit:500,hashtagLimit:10,defaultHashtags:[]},{id:"facebook",label:"Facebook",icon:"facebook",captionLimit:63206,hashtagLimit:30,defaultHashtags:[]},{id:"custom",label:"Custom",icon:"globe",captionLimit:0,hashtagLimit:0,defaultHashtags:[]}],eu=new Map(pt.map(e=>[e.id,e])),re=e=>eu.get(e)||eu.get("custom")||pt[pt.length-1],mt=[{id:"draft",label:"Draft",variant:"default",icon:"pencil",color:"var(--text-muted)"},{id:"scheduled",label:"Scheduled",variant:"warning",icon:"clock",color:"#f59e0b"},{id:"posted",label:"Posted",variant:"success",icon:"circle-check",color:"#10b981"},{id:"failed",label:"Failed",variant:"danger",icon:"circle-x",color:"#ef4444"},{id:"archived",label:"Archived",variant:"default",icon:"archive",color:"var(--text-muted)"}],tu=new Map(mt.map(e=>[e.id,e])),Qt=e=>tu.get(e)||tu.get("draft")||mt[0],su=[{id:"feed",label:"Feed"},{id:"reel",label:"Reel"},{id:"story",label:"Story"}];var nu=e=>String(e||"").trim().replace(/^@+/,"").toLowerCase(),Sy=e=>Date.parse(String(e||"")),Vi=(e,t)=>`${e}:${t}`,ru=(e,t)=>{let s=e.from;if(s?.id&&t.instagramAccountId&&s.id===t.instagramAccountId)return!0;let n=nu(s?.username||e.username);return!!n&&n===nu(t.handle)},Ay=(e,t)=>(e.replies?.data||[]).some(s=>ru(s,t)),ou=(e,t,{privateReplies:s={}}={})=>{let n=[];for(let{post:o,profile:i}of e)for(let a of t[Vi(o.id,i.id)]||[])ru(a,i)||n.push({postId:o.id,profileId:i.id,post:o,profile:i,comment:a,answered:Ay(a,i)||!!(a.id&&s[a.id]),hidden:!!a.hidden});let r=o=>Sy(o.comment.timestamp)||0;return n.sort((o,i)=>r(i)-r(o))},Iy=e=>!e.answered&&!e.hidden,iu=e=>{let t=e.filter(Iy);return{items:e,unanswered:t.length,hidden:e.filter(s=>s.hidden).length,posts:new Set(t.map(s=>s.postId)).size}};var au=20,lu=2,cu=10,Ty=/\.(mp4|mov|webm)$/i,Ey=/(?<![\p{L}\p{N}_&])#[\p{L}\p{N}_]+/gu,Dy=/(?<![\p{L}\p{N}_.@])@[A-Za-z0-9._]+/gu,Oy={expired:"The Instagram connection expired. Reconnect the account.",revoked:"Instagram access was removed for this account. Reconnect it."},My={converting:"hosting",hosting:"hosting","creating-children":"container","waiting-children":"container","creating-container":"container","waiting-container":"processing",publishing:"publishing","fetching-permalink":"publishing",releasing:"publishing",done:"done"};var Bi=e=>e.match(Ey)||[],Cy=e=>e.match(Dy)||[],Py=e=>`#${String(e).replace(/\s+/g,"").replace(/^#+/,"")}`,Ry=(e,t)=>e.perSlideCaptions&&e.slideCaptions[t]||"",Ly=e=>{let t=Date.parse(e);return Number.isFinite(t)?new Date(t).toISOString():e},du=e=>{let t=String(e||"").trim();return/instagram\.com\/(?:[^/?#]+\/)?(?:p|reels?|tv)\/([\w-]+)/i.exec(t)?.[1]||t.replace(/[?#].*$/,"").replace(/\/+$/,"")},Pr=e=>{if(e.format==="carousel"||e.assets.length>1)return"carousel";let t=e.placement==="story";return Ty.test(e.assets[0]||"")?t?"story":"reel":t?"story":"image"},uu=(e,t)=>{let{captionLimit:s,hashtagLimit:n}=re("instagram"),r=String(e.captions.instagram||e.body||"").trim(),o=new Set(Bi(r).map(c=>c.toLowerCase())),i=Bi(r).length,a=[];for(let c of t.defaultHashtags.map(Py)){let d=c.toLowerCase();if(c.length<2||o.has(d))continue;let u=[r,[...a,c].join(" ")].filter(Boolean).join(`
`);if(i+1>n||u.length>s)break;o.add(d),a.push(c),i++}return[r,a.join(" ")].filter(Boolean).join(`
`).trim()},Ny=e=>{let{captionLimit:t,hashtagLimit:s}=re("instagram"),n=String(e||""),r=Bi(n).length,o=Cy(n).length,i=[];return n.length>t&&i.push(`The caption has ${n.length} characters. Instagram allows ${t}.`),r>s&&i.push(`The caption has ${r} hashtags. Instagram allows ${s}.`),o>au&&i.push(`The caption mentions ${o} accounts. Instagram allows ${au}.`),i},qi=({post:e,profile:t,account:s,quota:n})=>{let r=[];t.platform!=="instagram"&&r.push("This profile is not an Instagram account."),s?s.status!=="active"&&r.push(Oy[s.status]||"The Instagram account is not active. Reconnect it."):r.push("Connect the Instagram account first.");let o=e.assets.length,i=Pr(e);return!o&&!e.remoteMedia&&r.push("Add an image or a video to the post."),e.placement==="story"&&i==="carousel"?r.push("A story takes one image or one video, not a carousel."):i==="carousel"&&o&&(o<lu||o>cu)&&r.push(`A carousel takes ${lu} to ${cu} items. This one has ${o}.`),e.placement!=="story"&&r.push(...Ny(uu(e,t))),n&&n.used>=n.total&&r.push(`The account used its ${n.total} posts for the last 24 hours. Try again later.`),r},Wi=({post:e,profile:t,account:s,items:n,cover:r})=>{let o=Pr(e),i={};return r&&(i.cover=r),o==="reel"&&(i.shareToFeed=e.placement!=="reel"),{accountId:s.id,kind:o,items:n.map((a,c)=>{let d=a.alt||Ry(e,c);return d?{...a,alt:d}:a}),caption:o==="story"?"":uu(e,t),options:i}},pu=e=>My[e]||"hosting",jy=e=>e.media_product_type==="STORY"?"story":e.media_product_type==="REELS"?"reel":e.media_type==="CAROUSEL_ALBUM"?"carousel":e.media_type==="VIDEO"?"reel":"image",mu=(e,t,s=new Date().toISOString())=>{let n=String(e.caption||""),r=e.timestamp?Ly(e.timestamp):s,o=e.permalink||"",i=n.split(`
`).map(u=>u.trim()).find(Boolean)||"",a=e.children?.data[0],c=e.media_product_type==="REELS"?"reel":e.media_product_type==="STORY"?"story":"feed",d={mediaId:e.id,...o?{permalink:o}:{},publishedAt:r,kind:jy(e)};return{title:i.slice(0,80)||`Instagram ${r.slice(0,10)}`,body:n,status:"posted",postedAt:r,format:e.media_type==="CAROUSEL_ALBUM"?"carousel":"single",placement:c,profileIds:[t.id],assets:[],remoteMedia:{id:e.id,mediaType:e.media_type||"",thumbnailUrl:e.thumbnail_url||e.media_url||a?.thumbnail_url||a?.media_url||"",permalink:o,...e.media_url?{mediaUrl:e.media_url}:{},fetchedAt:s},postedUrls:o?{[t.id]:o}:{},publications:{[t.id]:d},tags:["instagram-sync"]}},hu=(e,t)=>{let s=e.find(r=>Object.values(r.publications).some(o=>o.mediaId===t.id));if(s)return s;if(!t.permalink)return null;let n=du(t.permalink);return e.find(r=>Object.values(r.postedUrls).some(o=>o&&du(o)===n))||null};var fu=e=>{let t={};for(let s of e){let n=String(s.day).slice(0,10),r=t[n]||{reach:0,views:0,accountsEngaged:0};s.reach!=null&&(r.reach=Number(s.reach)),s.views!=null&&(r.views=Number(s.views)),s.accounts_engaged!=null&&(r.accountsEngaged=Number(s.accounts_engaged)),s.follower_count!=null&&(r.followers=Number(s.follower_count)),t[n]=r}return t},zy=e=>e.replies?.data||[],Hi=(e,t)=>{let s=Date.parse(t||""),n=[],r=o=>{for(let i of o)(!Number.isFinite(s)||Date.parse(i.timestamp||"")>s)&&n.push(i),r(zy(i))};return r(e),n};var bu=e=>`${fs}/insights/${e}.json`,gu=e=>({profileId:e,pulledAt:null,days:{}}),fn=async e=>{let t=bu(e);try{if(!await wc(t))return gu(e);let s=await ne(t),n=s===null?null:JSON.parse(s),r=n?.days;return{profileId:e,pulledAt:typeof n?.pulledAt=="string"?n.pulledAt:null,days:r&&typeof r=="object"&&!Array.isArray(r)?r:{}}}catch{return gu(e)}},yu=async(e,t,s=new Date().toISOString())=>{let r={...(await fn(e)).days};for(let[i,a]of Object.entries(t))r[i]={...r[i],...a};let o={profileId:e,pulledAt:s,days:Object.fromEntries(Object.entries(r).sort(([i],[a])=>i.localeCompare(a)))};return await Ie(bu(e),JSON.stringify(o,null,2)),o};var wu=null;var Fy=()=>rc()?.providers?.instagram??null,vu=async()=>{if(!wu)try{return Fy()}catch{return null}try{return(await wu()).instagram}catch{return null}};var Vy=300,Su=36e5,Yi=24*Su,xu=6*Su,By=30*Yi,qy=90*Yi,Wy=15*6e4,Hy=10*6e4,Ky=500,$u="The scheduled time passed before the post was queued. Publish it now or schedule it again.",gn="The Instagram tool does not expose comment replies, hiding or deleting yet.",Rr=(e,t)=>`${e}:${t}`,Jt=e=>e instanceof Error?e.message:String(e),Yy=(e,t)=>Date.parse(e)===Date.parse(t),ku=e=>String(e||"").trim().replace(/^@+/,"").toLowerCase(),Gy=e=>decodeURIComponent(e.split("/").pop()||e),_u=(e,t)=>{let s=/\.([a-z0-9]+)$/i.exec(e)?.[1]?.toLowerCase()??"";return Xs(s==="jpeg"?"jpg":s,t.type||void 0)},Qy=e=>{let t=Number.NEGATIVE_INFINITY;for(let s of Hi(e,null))t=Math.max(t,Date.parse(s.timestamp||""));return Number.isFinite(t)?new Date(t).toISOString():null},Ki=()=>({enqueued:0,cancelled:0,failed:0,published:0}),Au={props:{publishing:{},insightsPulledAt:"",commentsSeen:{},commentsUnread:0,privateReplies:{},instagramSyncedAt:{},syncingInstagram:!1,instagramAvailable:!1,instagramAccounts:[]},sync:{insightsPulledAt:{to:"local",key:"social_insights_pulled_at"},commentsSeen:{to:"local",key:"social_comments_seen"},privateReplies:{to:"local",key:"social_private_replies"},instagramSyncedAt:{to:"local",key:"social_instagram_synced_at"}},_instagram:null,_commentResources:new Map,_commentsInbox:null,_syncing:null,_inboxWatch:new Map,_editFlushers:new Map,_reconciling:null,_reconcileAgain:!1,_reconcileTimer:0,_autoPullAt:0,async connected(){this.$own([()=>{clearTimeout(this._reconcileTimer);for(let t of this._inboxWatch.values())t();this._inboxWatch.clear(),this._commentsInbox?.dispose();for(let t of this._commentResources.values())t.dispose()},this.$state.subscribe("scope",()=>this._commentsInbox?.invalidate())]);let e=await vu();e&&(this._instagram=e,await e.$ready.catch(()=>{}),e.available&&(this.instagramAvailable=!0,this.instagramAccounts=[...e.accounts],this.$own([e.$state.subscribe("available",t=>{this.instagramAvailable=!!t}),e.$state.subscribe("accounts",t=>{this.instagramAccounts=Array.isArray(t)?[...t]:[],this._queueReconcile()}),e.$state.subscribe("queue",()=>this._queueReconcile())]),this._queueReconcile()))},available(){return this.instagramAvailable&&!!this._instagram},_requireInstagram(){if(!this.available()||!this._instagram)throw new Error("This app does not include Instagram publishing.");return this._instagram},accountFor(e){return!e?.instagramAccountId||!this.available()||!this._instagram?null:this._instagram.account(e.instagramAccountId)},connection(e){let t=this.accountFor(e);return t?t.status==="active"?"connected":t.status:"none"},hasConnectedProfiles(){return this.available()&&be().some(e=>this.connection(e)==="connected")},_connectedProfile(e){let t=be().find(s=>s.id===e);if(!t)throw new Error("Profile not found.");if(!t.instagramAccountId||this.connection(t)!=="connected")throw new Error("This profile is not connected to Instagram.");return{profile:t,accountId:t.instagramAccountId}},async connectInstagram({profileId:e=null}={}){let t=this._requireInstagram();return this.linkProfile(e,await t.connect())},async connectInstagramWithToken(e,t){let s=this._requireInstagram();return this.linkProfile(e,await s.connectWithToken(t))},async replaceInstagramToken(e,t){let s=this._requireInstagram(),n=be().find(r=>r.id===e);if(!n?.instagramAccountId)throw new Error("This account is not connected to Instagram yet.");return this.linkProfile(e,await s.connectWithToken(t,{accountId:n.instagramAccountId}))},async linkProfile(e,t){let s=be(),n=ku(t.username),r=s.find(d=>d.id===e)??s.find(d=>d.instagramAccountId===t.id)??s.find(d=>d.platform==="instagram"&&ku(d.handle)===n)??null,o=r&&await ut(r.id)||Yt({platform:"instagram"}),i=new Date().toISOString(),a=t.followersCount,c=await this.saveProfile({...o,platform:"instagram",handle:t.username,displayName:t.name||o.displayName||t.username,avatar:t.profilePictureUrl||o.avatar,instagramAccountId:t.id,connectedAt:i,...typeof a=="number"?{followerSnapshots:[...o.followerSnapshots??[],{at:i,count:a}]}:{}});return this._queueReconcile(),c},async refreshProfile(e){let t=this._requireInstagram(),{accountId:s}=this._connectedProfile(e);return this._recordProfile(e,await t.refreshAccount(s))},async _recordProfile(e,t,s={},n=null){let r=n??await ut(e);if(!r)return null;let o=t?.followersCount;return this.saveProfile({...r,...t?.profilePictureUrl?{avatar:t.profilePictureUrl}:{},...typeof o=="number"?{followerSnapshots:[...r.followerSnapshots,{at:new Date().toISOString(),count:o}]}:{},...s})},async disconnectInstagram(e){let t=this._requireInstagram(),s=await ut(e);if(!s)throw new Error("Profile not found.");let n=s.instagramAccountId,r=be().some(i=>i.id!==e&&i.instagramAccountId===n);n&&!r&&t.account(n)&&await t.disconnect(n);let o=await this.saveProfile({...s,instagramAccountId:null,connectedAt:null});return this._queueReconcile(),o},async enableMessages(e){let t=this._requireInstagram(),s=await t.enableMessages(e);return s||(this.instagramAccounts=[...t.accounts]),s},holdPostEdits(e,t){return this._editFlushers.set(e,t),()=>{this._editFlushers.get(e)===t&&this._editFlushers.delete(e)}},async flushPostEdits(e){await this._editFlushers.get(e)?.()},async schedulePost(e){await this.flushPostEdits(e);let t=await Ve(e);if(!t)throw new Error("Post not found.");if(t.status==="posted")throw new Error("This post is already published.");let s=Lt(t,"scheduled");if(Date.parse(s.scheduledAt||"")<Date.now())throw new Error("The time under When has passed. Pick a later one.");return s===t?t:this.savePost(s)},blockers(e,t){let s=be().find(n=>n.id===t);return s?qi({post:e,profile:s,account:this.accountFor(s)}):["The account is not in this workspace."]},quota(e){return xe((async()=>{throw new Error("The publishing limit is unavailable through the Instagram tool.")}),{name:`social:quota:${e}`,ready:!1})},async _loadMedia(e){let t=[];for(let r of e.assets){let o=await ms(r);if(!o)throw new Error(`Could not read ${Gy(r)}.`);t.push({blob:o,mime:_u(r,o)})}let s=Pr(e)==="reel"?e.coverUri:null,n=s?await ms(s):null;return{items:t,cover:s&&n?{blob:n,mime:_u(s,n)}:null}},_trackPublish(e,t){let s={...this.publishing};t?s[e]=t:delete s[e],this.publishing=s},async publishPost(e,{profileIds:t,onProgress:s}={}){let n=this._requireInstagram();await this.flushPostEdits(e);let r=await Ve(e);if(!r)throw new Error("Post not found.");let o=be(),i=!!t?.length,a=t?.length?t:r.profileIds.filter(h=>!r.publications[h]?.mediaId),c=[];for(let h of a){let y=o.find(_=>_.id===h);if(!y||!i&&this.connection(y)!=="connected")continue;let w=this.blockers(r,y.id);if(w.length)throw new Error(w[0]);let v=this.accountFor(y);if(!v)throw new Error("Connect the Instagram account first.");if(n.queue.some(_=>_.id===Rr(r.id,v.id)&&_.status==="publishing"))throw new Error("This post is publishing on schedule right now.");c.push({profile:y,account:v})}if(!c.length)throw new Error("Connect an Instagram account to this post first.");let d=await this._loadMedia(r),u={},g=[];try{for(let{profile:h,account:y}of c){this._trackPublish(r.id,{profileId:h.id,stage:"hosting"});try{let w=n.queue.find(b=>b.id===Rr(r.id,y.id)&&b.status==="queued");w&&await n.cancel(w.id);let v=Wi({post:r,profile:h,account:y,...d}),_=await n.publishNow(v),m=pu("done");s?.({step:"done",profileId:h.id,stage:m});let f=await this.writePublication(r.id,h.id,{mediaId:_.mediaId,permalink:_.permalink,publishedAt:new Date().toISOString(),kind:v.kind});f&&(u[h.id]=f),this._notify("success","Published on Instagram",`${r.title} on @${h.handle}.`)}catch(w){g.push(w);let v=await this.writePublication(r.id,h.id,{error:Jt(w)});v&&(u[h.id]=v),this._notify("error","Publishing failed",`${r.title} on @${h.handle}: ${Jt(w)}`)}}}finally{this._trackPublish(r.id,null)}if(g.length)throw g[0];return u},async writePublication(e,t,s){let n=await Ve(e);if(!n)return null;let r={...n.publications[t],...s},o={...n,publications:{...n.publications},postedUrls:{...n.postedUrls}};s.mediaId?(Object.assign(r,{jobId:null,dueAt:null,error:null}),o.status="posted",o.postedAt=n.postedAt||s.publishedAt||new Date().toISOString(),s.permalink&&(o.postedUrls[t]=s.permalink)):s.error&&(Object.assign(r,{jobId:null,dueAt:null}),Object.entries(n.publications).some(([a,c])=>a!==t&&c.mediaId)||(o.status="failed"));let i=Object.fromEntries(Object.entries(r).filter(([,a])=>a!=null));return Object.keys(i).length?o.publications[t]=i:delete o.publications[t],await this.savePost(o),o.publications[t]??null},_queueReconcile(){clearTimeout(this._reconcileTimer),this._reconcileTimer=globalThis.setTimeout(()=>{this._reconcileTimer=0,this.reconcileJobs().catch(e=>console.warn("[social] syncing posts with the Instagram queue failed:",Jt(e))).then(()=>this._autoPullInsights())},Vy)},reconcileJobs(){if(!this.available())return Promise.resolve(Ki());if(this._reconciling)return this._reconcileAgain=!0,this._reconciling;let e=async()=>{try{let t=Ki();do{this._reconcileAgain=!1;let s=await this._reconcilePass();for(let n of Object.keys(t))t[n]+=s[n]}while(this._reconcileAgain);return t}finally{this._reconciling=null}};return this._reconciling=e(),this._reconciling},async _reconcilePass(){let e=this._requireInstagram(),t=Ki(),s=Date.now(),n=new Map(e.queue.map(c=>[c.id,c])),r=new Map(be().map(c=>[c.id,c])),o=Ze(),i=new Set;for(let c of o)for(let d of c.profileIds){let u=r.get(d),g=c.publications[d]||{};if(!u||u.platform!=="instagram"||g.mediaId)continue;let{keep:h,change:y}=await this._reconcileTarget(c,u,g,n,s);h&&i.add(h),y&&t[y]++}let a=new Set(o.map(c=>c.id));for(let c of e.queue)c.status==="queued"&&c.ref&&a.has(c.ref)&&c.id===Rr(c.ref,c.accountId)&&!i.has(c.id)&&(await e.cancel(c.id),t.cancelled++);return t},async _reconcileTarget(e,t,s,n,r){let o=this._requireInstagram(),i=this.accountFor(t),a=i?Rr(e.id,i.id):null,c=s.jobId&&n.get(s.jobId)||a&&n.get(a)||null,d=!!c&&c?.id===s.jobId;if(c?.status==="published"&&c.result)return await this.writePublication(e.id,t.id,{mediaId:c.result.mediaId,permalink:c.result.permalink,publishedAt:c.updatedAt,kind:c.request.kind}),{change:"published"};if(c?.status==="publishing")return{keep:c.id};let u=!!c&&d&&c?.status==="failed"&&c.lastError?.kind==="expired-media";if(c&&d&&c.status==="failed"&&!u)return await this.writePublication(e.id,t.id,{error:c.lastError?.message||"Publishing failed."}),{change:"failed"};let g=e.status==="scheduled"?Date.parse(e.scheduledAt||""):Number.NaN;if(!Number.isFinite(g))return(s.jobId||s.dueAt)&&await this.writePublication(e.id,t.id,{jobId:null,dueAt:null}),{};if(!a||!i||i.status!=="active")return{};let h=new Date(g).toISOString(),y=d&&s.dueAt?s.dueAt:c?.dueAt;if(c?.status==="queued"&&c.id===a&&y&&Yy(y,h))return(s.jobId!==a||s.dueAt!==h||s.error)&&await this.writePublication(e.id,t.id,{jobId:a,dueAt:h,error:null}),{keep:a};for(let w of new Set([s.jobId,a])){let v=w?n.get(w):null;v&&(v.status==="queued"&&await o.cancel(v.id),await o.remove(v.id))}if(!u&&g<r-(s.jobId&&!c?0:Hy))return await this.writePublication(e.id,t.id,{error:$u}),this._notify("error","Scheduled post missed",`${e.title} on @${t.handle}. ${$u}`),{change:"failed"};try{let w=await Ve(e.id);if(!w)return{};let v=qi({post:w,profile:t,account:i});if(v.length)throw new Error(v[0]);let _=Wi({post:w,profile:t,account:i,...await this._loadMedia(w)}),m=u?new Date(Math.max(g,r)).toISOString():h;return await o.schedule(_,m,{id:a,ref:w.id}),await this.writePublication(w.id,t.id,{jobId:a,dueAt:h,error:null}),{keep:a,change:"enqueued"}}catch(w){return await this.writePublication(e.id,t.id,{error:Jt(w)}),this._notify("error","Could not schedule the post",`${e.title} on @${t.handle}: ${Jt(w)}`),{change:"failed"}}},async syncInstagram(e=null,{limit:t=200}={}){let s=this._requireInstagram(),n=e?[this._connectedProfile(e)]:be().filter(i=>this.connection(i)==="connected").map(i=>this._connectedProfile(i.id)),r=0,o=0;for(let{profile:i,accountId:a}of n){let c=Ze(),d,u=0;do{let g=await s.media(a,{limit:Math.min(t-u,50),...d?{after:d}:{}});for(let h of g.data){let y=mu(h,i),w=hu(c,h);if(!w){c=[...c,await this.savePost(Nt(y))],r++;continue}o++;let v=y.publications?.[i.id];v&&!Object.values(w.publications).some(_=>_.mediaId===h.id)&&await this.writePublication(w.id,i.id,v)}u+=g.data.length,d=g.after??void 0}while(d&&u<t)}return{created:r,matched:o}},syncRecent({force:e=!1,limit:t=50}={}){if(this._syncing)return this._syncing;let s=Date.now(),n=this.available()?this.scopedProfiles().filter(o=>this.connection(o)==="connected"&&(e||!(s-Date.parse(this.instagramSyncedAt[o.id]||"")<Wy))):[];if(!n.length)return Promise.resolve({created:0,matched:0});this.syncingInstagram=!0;let r=async()=>{let o=0,i=0;try{for(let a of n){let c=await this.syncInstagram(a.id,{limit:t});o+=c.created,i+=c.matched,this.instagramSyncedAt={...this.instagramSyncedAt,[a.id]:new Date().toISOString()}}}finally{this.syncingInstagram=!1,this._syncing=null,this._commentsInbox?.invalidate()}return{created:o,matched:i}};return this._syncing=r(),this._syncing},async pullInsights({profileIds:e}={}){let t=this._requireInstagram(),s=Date.now(),n=new Date(s).toISOString(),r=e?.length?new Set(e):null,o=be().filter(c=>(!r||r.has(c.id))&&this.connection(c)==="connected"),i=[],a=0;for(let c of o){let d=c.instagramAccountId;try{let u=await fn(c.id),g=Date.parse(u.pulledAt||""),h=new Date(Math.max(Number.isFinite(g)?g-Yi:0,s-By)),y=await t.insights(d,{since:h});await yu(c.id,fu(y),n),await this._recordProfile(c.id,t.account(d),{insightsPulledAt:n},c),a++}catch(u){i.push(u),console.warn(`[social] pulling insights for @${c.handle} failed:`,Jt(u))}}if(!a&&i.length)throw i[0];return a&&(this.insightsPulledAt=n),{posts:0,profiles:a}},async _autoPullInsights(){let e=Date.now(),t=Date.parse(this.insightsPulledAt||"");if(Number.isFinite(t)&&e-t<xu||e-this._autoPullAt<xu||!this.hasConnectedProfiles())return null;this._autoPullAt=e;try{return await this.pullInsights()}catch(s){return console.warn("[social] pulling Instagram insights failed:",Jt(s)),null}},_commentTarget(e,t){let s=Ze().find(r=>r.id===e)?.publications[t]?.mediaId,n=be().find(r=>r.id===t)?.instagramAccountId;return s&&n?{mediaId:s,accountId:n}:null},comments(e,t){let s=this._commentTarget(e,t);if(!s)return null;let n=this._commentResources.get(s.mediaId);if(n)return n;let r=xe(async()=>{let o=this._requireInstagram(),i=[],a;do{let c=await o.comments(s.mediaId,a?{after:a}:{},s.accountId);i.push(...c.data),a=c.after??void 0}while(a&&i.length<Ky);return i},{name:`social:comments:${s.mediaId}`,ready:!1,eager:!1});return this._commentResources.set(s.mediaId,r),r},async replyComment(e,t,s,n){throw new Error(gn)},async createComment(e,t,s){throw new Error(gn)},async hideComment(e,t,s,n=!0){throw new Error(gn)},async deleteComment(e,t,s){throw new Error(gn)},async setCommentsEnabled(e,t,s){throw new Error(gn)},async replyPrivately(e,t,s,n){let r=this._requireInstagram(),o=this._commentTarget(e,t);if(!o)throw new Error("This post is not published on that account.");let i=await r.sendMessage(o.accountId,{comment_id:s},n);return this.privateReplies={...this.privateReplies,[s]:new Date().toISOString()},this._commentsInbox?.invalidate(),i},commentTargets(){if(!this.available())return[];let e=Date.now(),t=new Map(be().filter(n=>this.connection(n)==="connected").map(n=>[n.id,n])),s=[];for(let n of Ze())if(this.inScope(n))for(let[r,o]of Object.entries(n.publications)){let i=t.get(r),a=Date.parse(o.publishedAt||n.postedAt||"");!i||!o.mediaId||this.scope!=="all"&&r!==this.scope||Number.isFinite(a)&&e-a<=qy&&s.push({post:n,profile:i})}return s},commentsInbox(){if(this._commentsInbox)return this._commentsInbox;let e=xe(()=>this._loadCommentsInbox(),{name:"social:comments-inbox",ready:!1});return this._commentsInbox=e,e},async _loadCommentsInbox(){let e=this.commentTargets(),t={},s=[];if(await Promise.all(e.map(async({post:r,profile:o})=>{let i=this.comments(r.id,o.id);if(i){this._watchComments(i);try{t[Vi(r.id,o.id)]=await i.ensure()}catch(a){s.push(a)}}})),s.length&&s.length===e.length)throw s[0];let n=iu(ou(e,t,{privateReplies:this.privateReplies}));return this.commentsUnread=n.unanswered,n},_watchComments(e){if(this._inboxWatch.has(e))return;let t={first:!0};this._inboxWatch.set(e,e.subscribe(()=>{t.first?t.first=!1:this._commentsInbox?.invalidate()}))},async refreshCommentsInbox(){let e=this.commentsInbox();return await Promise.allSettled(this.commentTargets().map(({post:t,profile:s})=>this.comments(t.id,s.id)?.refresh())),e.refresh()},async checkComments(e,t){this._requireInstagram();let s=this._commentTarget(e,t),n=this.comments(e,t);if(!s||!n)return[];let r=await n.refresh(),o=this.commentsSeen[s.mediaId]||null,i=Hi(r,o),a=Qy(r);if(a&&a!==o&&(this.commentsSeen={...this.commentsSeen,[s.mediaId]:a}),o&&i.length){let c=Ze().find(d=>d.id===e)?.title||"A post";this._notify("info",i.length===1?"1 new comment":`${i.length} new comments`,c)}return i},_notify(e,t,s){q.notify({title:t,body:s,kind:e==="warn"?"warning":e})}};var Xt=e=>Date.parse(String(e||"").replace(/([+-]\d{2})(\d{2})$/,"$1:$2")),As=e=>[...e?.messages?.data??[]].sort((t,s)=>(Xt(t.created_time)||0)-(Xt(s.created_time)||0)),Gi=(e,t)=>!!e.from?.id&&e.from?.id!==t,Qi=(e,t,s=Date.now())=>{let n=Number.NEGATIVE_INFINITY;for(let o of e)Gi(o,t)&&(n=Math.max(n,Xt(o.created_time)||Number.NEGATIVE_INFINITY));if(!Number.isFinite(n))return{open:!1,closesAt:null};let r=n+864e5;return{open:s<r,closesAt:new Date(r).toISOString()}};var Iu=e=>{if(!e)return"";if(e.message)return e.message;let t=e.attachments?.data[0];return t?t.video_data?"Video":t.image_data?"Photo":"Attachment":""};var Jy=(e,t,s="")=>{let n=s.replace(/^@+/,"").toLowerCase(),r=i=>!!i?.id&&i?.id!==t&&(!n||String(i?.username||"").toLowerCase()!==n),o=(e?.participants?.data??[]).find(r)??As(e).map(i=>i.from).find(r);return{id:o?.id??"",username:o?.username??""}},Xy=(e,t,s="")=>{let n=s.replace(/^@+/,"").toLowerCase();return(n?e?.participants?.data.find(o=>String(o.username||"").toLowerCase()===n):void 0)?.id||t},bn=e=>Xt(e.updated_time)||Xt(As(e).at(-1)?.created_time)||0,Tu=e=>[...e].sort((t,s)=>bn(s)-bn(t));var Eu=({profile:e,accountId:t,conversation:s,done:n,now:r=Date.now()})=>{let o=Xy(s,t,e.handle),i=As(s),a=i.at(-1)??null;return{profileId:e.id,profile:e,selfId:o,conversation:s,other:Jy(s,o,e.handle),last:a,inbound:!!(a&&Gi(a,o)),window:Qi(i,o,r),done:n}},Ji=(e,t)=>{let s=new Set(t),n=e.map(r=>r.done===s.has(r.conversation.id)?r:{...r,done:s.has(r.conversation.id)});return{items:n,open:n.filter(r=>!r.done).length}},Du=(e,t,s)=>{let n=s?Xt(s):Number.NEGATIVE_INFINITY;return e.filter(r=>Gi(r,t)&&Xt(r.created_time)>n)};var Ou=50,Zy="id,updated_time,participants,messages.limit(10){id,created_time,from,to,message,attachments}",ew="The reply window closed 24 hours after their last message. Instagram lets you answer once they write again.",tw=e=>e instanceof Error?e.message:String(e),Mu=(e,t)=>`${e}:${t}`,Cu={props:{messagesDone:[],messagesSeen:{},messagesOpen:0},sync:{messagesDone:{to:"local",key:"social_messages_done"},messagesSeen:{to:"local",key:"social_messages_seen"}},_conversationResources:new Map,_threadResources:new Map,_inbox:null,_inboxKey:"",async connected(){this.$own([()=>{for(let e of[...this._conversationResources.values(),...this._threadResources.values()])e.dispose();this._inbox?.dispose()},this.$state.subscribe("scope",()=>this._watchInbox()),this.$state.subscribe("profiles",()=>this._watchInbox()),this.$state.subscribe("instagramAccounts",()=>this._watchInbox())])},_watchInbox(){let e=this.messagingProfiles().map(t=>`${t.id}:${t.instagramAccountId}`).join(",");e!==this._inboxKey&&(this._inboxKey=e,this._inbox?.invalidate())},messagesAvailable(e){return!e?.instagramAccountId||this.connection(e)!=="connected"?!1:this._instagram?.canMessage(e.instagramAccountId)??!1},messagingProfiles(){return this.available()?this.scopedProfiles().filter(e=>this.messagesAvailable(e)):[]},conversations(e){let t=this._conversationResources.get(e);if(t)return t;let s=xe(async()=>{let n=this._requireInstagram(),{accountId:r}=this._connectedProfile(e),o=[],i;do{let a=await n.messages(r,{fields:Zy,...i?{after:i}:{}});o.push(...a.data),i=a.after??void 0}while(i&&o.length<Ou);return Tu(o.slice(0,Ou))},{name:`social:conversations:${e}`,ready:!1});return this._conversationResources.set(e,s),s},conversation(e,t){let s=Mu(e,t),n=this._threadResources.get(s);if(n)return n;let r=xe(async()=>{let o=this._requireInstagram(),{accountId:i}=this._connectedProfile(e);return await o.conversation(i,t)},{name:`social:conversation:${s}`,ready:!1});return this._threadResources.set(s,r),r},messagesInbox(){if(this._inbox)return this._inbox;let e=xe(async()=>{let t=Date.now(),s=[],n=[];for(let o of this.messagingProfiles())try{let i=await this.conversations(o.id).refresh(),a=String(o.instagramAccountId);for(let c of i)s.push(Eu({profile:o,accountId:a,conversation:c,done:!1,now:t}))}catch(i){n.push({profileId:o.id,handle:o.handle,message:tw(i)})}s.sort((o,i)=>bn(i.conversation)-bn(o.conversation));let r=Ji(s,this.messagesDone);return this.messagesOpen=r.open,{...r,errors:n}},{name:"social:messages",ready:!1});return this._inbox=e,e},async refreshMessages(){for(let e of this._threadResources.values())e.invalidate();await this.messagesInbox().refresh()},async sendMessage(e,t,s){let n=this._requireInstagram(),r=s.trim();if(!r)throw new Error("Write a message to send.");let{accountId:o}=this._connectedProfile(e),i=this._inbox?.peek()?.items.find(d=>d.profileId===e&&d.other.id===t)??null,a=i?this._threadResources.get(Mu(e,i.conversation.id))?.peek():void 0;if(i&&!Qi(As(a??i.conversation),i.selfId).open)throw new Error(ew);let c=await n.sendMessage(o,t,r);return i&&await this.conversation(e,i.conversation.id).refresh(),await this.messagesInbox().refresh(),c},markConversationDone(e){this.messagesDone.includes(e)||(this.messagesDone=[...this.messagesDone,e]),this._applyDone()},reopenConversation(e){this.messagesDone=this.messagesDone.filter(t=>t!==e),this._applyDone()},_applyDone(){let e=this._inbox,t=e?.peek();if(!e||!t)return;let s=Ji(t.items,this.messagesDone);this.messagesOpen=s.open,e.mutate(()=>({...t,...s}))},async checkMessages(){if(!this.available())return[];await this.refreshMessages();let e=this.messagesInbox().peek();if(!e)return[];let t=!Object.keys(this.messagesSeen).length,s={...this.messagesSeen},n=[],r=[];for(let o of e.items){let i=o.conversation.id,a=Du(As(o.conversation),o.selfId,s[i]),c=a.at(-1);if(c?.created_time&&(s[i]=c.created_time,!t)){for(let d of a)n.push({handle:o.other.username,message:d});o.done&&r.push(i)}}if(Object.keys(s).some(o=>s[o]!==this.messagesSeen[o])&&(this.messagesSeen=s),r.length&&(this.messagesDone=this.messagesDone.filter(o=>!r.includes(o)),this._applyDone()),n.length){let o=[...new Set(n.map(c=>c.handle).filter(Boolean))],i=n[n.length-1],a=o.length===1?`@${o[0]}: ${Iu(i.message)}`:`From ${o.map(c=>`@${c}`).join(", ")}`;this._notify("info",n.length===1?"1 new message":`${n.length} new messages`,a)}return n.map(o=>o.message)}};var Pu="file:///media/_social/";var sw=ct({name:"social",mixins:[Au,Cu],props:{posts:[],profiles:[],experiments:[],scope:"all",savedReplies:[]},sync:{scope:{to:"local",key:"social_scope"}},async connected(){this.$own([Ee.on(()=>this.refresh()),ge(Re,()=>this.refresh()),this.$state.subscribe("profiles",()=>{this.profiles.length&&!this.scopeProfile()&&(this.scope="all")})])},setScope(e){return this.scope=e!=="all"&&this.profiles.some(t=>t.id===e)?e:"all",this.scope},scopeProfile(){return this.scope==="all"?null:this.profiles.find(e=>e.id===this.scope)??null},inScope(e){return this.scope==="all"||e.profileIds.includes(this.scope)},scopedPosts(){return this.posts.filter(e=>this.inScope(e))},scopedProfiles(){let e=this.scopeProfile();return e?[e]:this.profiles},scopedExperiments(){if(this.scope==="all")return this.experiments;let e=new Set(this.scopedPosts().map(t=>t.experimentId).filter(Boolean));return this.experiments.filter(t=>e.has(t.id))},async saveReply({id:e,title:t,text:s}){let n=await this.getSettings(),r={id:e||`reply_${Date.now().toString(36)}${Math.random().toString(36).slice(2,6)}`,title:t,text:s},i=n.savedReplies.some(a=>a.id===r.id)?n.savedReplies.map(a=>a.id===r.id?r:a):[...n.savedReplies,r];return await this.saveSettings({...n,savedReplies:i}),this.savedReplies=i,r},async removeReply(e){let t=await this.getSettings(),s=t.savedReplies.filter(n=>n.id!==e);await this.saveSettings({...t,savedReplies:s}),this.savedReplies=s},async refresh(){if(!(await de()).ready)return this.posts;await Ar(),this.posts=Ze(),this.profiles=be(),this.experiments=Ui();let e=await this.getSettings();return this.savedReplies=e.savedReplies,this.posts},listPosts(){return Ze()},listProfiles(){return be()},listExperiments(){return Ui()},getPost(e){return Ve(e)},getProfile(e){return ut(e)},getExperiment(e){return Yd(e)},newPost(e){return Nt(e)},newProfile(e){return Yt(e)},newExperiment(e){return Or(e)},async savePost(e){let t=await Pt(e);return await this.refresh(),t},async saveProfile(e){let t=await Rt(e);return await this.refresh(),t},async saveExperiment(e){let t=await Dr(e);return await this.refresh(),t},async deletePost(e){await Bd(e),await this.refresh()},async deleteProfile(e){await Er(e),await this.refresh()},async deleteExperiment(e){await Gd(e),await this.refresh()},setPostStatus(e,t){return Lt(e,t)},async logFollowerCount(e,t){let s=await Vd(e,t);return await this.refresh(),s},getActiveProfile(){return Tr()},findPostByCarousel(e){return Qd(e)},postsAbout(e){return Ze().filter(t=>t.about.includes(e))},captionForPlatform(e,t){return Wd(e,t)},slideCaption(e,t){return Hd(e,t)},migrateProfilesToAccounts(){return qd()},platforms(){return pt},platform(e){return re(e)},statusList(){return mt},status(e){return Qt(e)},verdicts(){return ji},verdictMeta(e){return Kd(e)},latestSnapshot(e){return K(e)},engagementRate(e){return et(e)},metricsDue(e,t){return Be(e,t)},contentKind(e){return mn(e)},buildCuts(e){return hn(e,Me())},experimentSummary(e,t){return Zd(e,t)},kpis(e){return Cr(e,Me())},compactNumber(e){return se(e)},formatER(e){return kt(e)},objectiveMetric(e){return Gt(e)},getSettings(){return Kn()},async saveSettings(e){return Yn(e)},resolveCta(e,t){return pc(e,t)},defaultSettings(){return uc},defaultElementToggles(){return dc},createTrialVariants(){return Promise.resolve(null)},async fetchPostStats(e,t){return{}},async importerAvailable(e){return!1},socialRoot(){return Pu}}),A=sw;var ea=864e5,nw=36e5,rw="2024-01-01",ow="16:00",iw=500,ta=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"],Nu=e=>{let[t,s,n]=e.split("-").map(Number);return Math.round(Date.UTC(t,s-1,n)/ea)},Ru=e=>new Date(e*ea).toISOString().slice(0,10),Lu=e=>new Date(e*ea).getUTCDay(),aw=(e,t)=>new Date(Date.UTC(e,t+1,0)).getUTCDate(),lw=e=>e.tz||Intl.DateTimeFormat().resolvedOptions().timeZone,Xi=e=>/^\d{1,2}:\d{2}$/.test(e.time||"")?e.time:ow,Zi=e=>{let t=Number(e.weekday);return Number.isInteger(t)&&t>=0&&t<=6?t:5},cw=(e,t)=>{if(Lu(t)!==Zi(e))return!1;if(e.every!=="2-weeks")return!0;let s=Nu(e.anchor||rw),n=s+(Zi(e)-Lu(s)+7)%7;return t>=n&&(t-n)%14===0},dw=(e,t,s)=>{let n=aw(t,s);if(e.day==="last")return n;let r=Number(e.day);return Math.min(Number.isInteger(r)&&r>=1?r:1,n)},yn=(e,t)=>{if(!e||e.every==="after-event")return null;let s=Date.parse(t),n=lw(e),r=Xi(e),o=Nu(vt(new Date(s).toISOString(),n).date);if(e.every==="month"){let[i,a]=Ru(o).split("-").map(Number);for(let c=0;c<14;c++){let d=i+Math.floor((a-1+c)/12),u=(a-1+c)%12,g=`${d}-${String(u+1).padStart(2,"0")}-${String(dw(e,d,u)).padStart(2,"0")}`,h=dt(g,r,n);if(h&&Date.parse(h)>s)return h}return null}for(let i=o-1;i<=o+15;i++){if(!cw(e,i))continue;let a=dt(Ru(i),r,n);if(a&&Date.parse(a)>s)return a}return null},sa=(e,t,s)=>{let n=Date.parse(s),r=[],o=yn(e,new Date(Date.parse(t)-1).toISOString());for(;o&&Date.parse(o)<n&&r.length<iw;)r.push(o),o=yn(e,o);return r},ju=(e,t)=>new Date(Date.parse(e)-(Number(t)||0)*nw).toISOString(),uw=e=>{let t=e%100;return t>=11&&t<=13?`${e}th`:`${e}${["th","st","nd","rd"][e%10]||"th"}`},zu=e=>{if(!e)return"";if(e.every==="after-event")return"After each event";if(e.every==="month")return e.day==="last"?"Monthly on the last day":`Monthly on the ${uw(Number(e.day)||1)}`;let t=ta[Zi(e)];return e.every==="2-weeks"?`Every other ${t} ${Xi(e)}`:`Every ${t} ${Xi(e)}`},Fu=(e,t)=>vt(e,t||Intl.DateTimeFormat().resolvedOptions().timeZone).date;var Uu={complete:{from:["listed"],to:"filled"},incomplete:{from:["filled"],to:"listed"},start:{from:["listed","filled"],to:"rendering"},defer:{from:["rendering"],to:"listed"},render:{from:["rendering"],to:"rendered"},auto:{from:["rendering"],to:"approved"},approve:{from:["rendered"],to:"approved"},unapprove:{from:["approved"],to:"rendered"},publish:{from:["approved"],to:"published"},skip:{from:["listed","filled"],to:"skipped"},fail:{from:["rendering"],to:"failed"},retry:{from:["failed"],to:"rendering"},refill:{from:["rendered","approved"],to:"rendering"}},Vu=["listed","filled","rendering","rendered","approved","published","skipped","failed"],Bu=(e,t)=>!!Uu[t]?.from.includes(e),qe=(e,t,s={})=>{let n=Uu[t];if(!n)throw new Error(`unknown edition event "${t}"`);if(!n.from.includes(e.status))throw new Error(`an edition that is ${e.status} cannot ${t}`);return{...e,...s,status:n.to,updatedAt:s.updatedAt||new Date().toISOString()}},Zt=(e,t={})=>({at:e,ideaId:t.ideaId??null,inputs:t.inputs??{},projects:[],renders:{},postId:null,status:"listed",startedAt:null,notifiedAt:null,error:null,updatedAt:t.updatedAt||new Date().toISOString()}),Lr=e=>e!=="published"&&e!=="skipped",qu=e=>e.status==="rendered"||e.status==="failed"||e.status==="listed"&&!!e.notifiedAt,Wu={listed:{label:"Listed",variant:"default"},filled:{label:"Ready",variant:"info"},rendering:{label:"Rendering",variant:"info"},rendered:{label:"To review",variant:"warning"},approved:{label:"Approved",variant:"success"},published:{label:"Published",variant:"success"},skipped:{label:"Skipped",variant:"default"},failed:{label:"Failed",variant:"danger"}};var Nr="series",Hu="series",pw=["week","2-weeks","month","after-event"],Is=new Map,Ku=e=>`series://${e}`,mw=()=>`ser_${Date.now().toString(36)}${Math.random().toString(36).slice(2,6)}`,hw=e=>String(e||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,48),oa=e=>!!e&&typeof e=="object"&&!Array.isArray(e),jr=(e,t)=>e===""||e==null||!Number.isFinite(Number(e))?t:Number(e),fw=e=>{let t=oa(e)?e:{};return{every:pw.includes(String(t.every))?t.every:"week",weekday:Math.min(6,Math.max(0,Math.trunc(jr(t.weekday,5)))),day:t.day==="last"?"last":Math.min(31,Math.max(1,Math.trunc(jr(t.day,1)))),time:/^\d{1,2}:\d{2}$/.test(String(t.time||""))?String(t.time):"16:00",tz:String(t.tz||"")||Intl.DateTimeFormat().resolvedOptions().timeZone,anchor:/^\d{4}-\d{2}-\d{2}$/.test(String(t.anchor||""))?String(t.anchor):""}},ye=e=>typeof e=="string"&&e?e:null,wn=e=>oa(e)?e:{},gw=e=>Vu.includes(e),bw=e=>{let t=wn(e),s=Zt(new Date(String(t.at)).toISOString(),{updatedAt:ye(t.updatedAt)||void 0}),n=Array.isArray(t.projects)?t.projects.map(wn).filter(r=>ye(r.slug)):[];return{...s,ideaId:ye(t.ideaId),inputs:wn(t.inputs),projects:n.map(r=>({output:String(r.output||""),slug:String(r.slug)})),renders:wn(t.renders),postId:ye(t.postId),status:gw(t.status)?t.status:"listed",startedAt:ye(t.startedAt),notifiedAt:ye(t.notifiedAt),error:ye(t.error)}},yw=e=>[...e].sort((t,s)=>Date.parse(t.at)-Date.parse(s.at)),jt=(e,t)=>({id:String(e.id||""),type:Hu,title:ye(e.title)||"Untitled series",accountId:ye(e.accountId),templateId:ye(e.templateId),kind:ye(e.kind),sourceId:ye(e.sourceId)||"list",sourceOptions:wn(e.sourceOptions),cadence:fw(e.cadence),mode:e.mode==="auto"?"auto":"review",leadTimeHours:jr(e.leadTimeHours,20),enabled:e.enabled!==!1,minItems:Math.max(0,Math.trunc(jr(e.minItems,0))),nextAt:ye(e.nextAt),lastAt:ye(e.lastAt),editions:yw(Array.isArray(e.editions)?e.editions.filter(s=>oa(s)&&!Number.isNaN(Date.parse(String(s.at)))).map(bw):[]),createdAt:ye(e.createdAt),updatedAt:ye(e.updatedAt),body:String(e.body||""),slug:t||ye(e.slug)||""}),na=e=>{let{slug:t,...s}=jt(e);return s},ia=async()=>{Is.clear();for(let e of await xt(Nr)){if(e.kind!=="file"||!e.name.endsWith(".md"))continue;let t=await ne(`${Nr}/${e.name}`);if(t===null)continue;let s=Ae(t);s.type===Hu&&Is.set(`${Nr}/${e.name.replace(/\.md$/,"")}`,s)}},vn=()=>{let e=[...Is.entries()].map(([t,s])=>jt(s,t));return e.sort((t,s)=>t.title.localeCompare(s.title)),e},zr=e=>[...Is.entries()].find(([,t])=>t.id===e)?.[0]??null,xn=async e=>{let t=zr(e);if(!t)return null;let s=await ne(`${t}.md`);return s===null?null:jt(Ae(s),t)},ww=async(e,t)=>{let s=`${Nr}/${hw(e)||t.replace(/_/g,"-")}`,n=s,r=2;for(;await ne(`${n}.md`);)n=`${s}-${r++}`;return n},Yu=(e={})=>jt({minItems:3,...e,id:e.id||mw()}),ra=(e,t)=>Is.set(e,t),vw=e=>Is.delete(e),Gu=async e=>{if(!e?.id)throw new Error("series id required");let t=zr(e.id),s=new Date().toISOString();if(t){let o=Fe(`${t}.md`),i=await ve.snapshot([o],`Edit ${e.title}`,async()=>{let a=na(e);return await Ie(`${t}.md`,je(a)),a});return ra(t,i),jt(i,t)}let n=await ww(e.title,e.id),r={...na(e),createdAt:e.createdAt||s,updatedAt:s};return await Ie(`${n}.md`,je(r)),ra(n,r),jt(r,n)},We=async(e,t,s)=>{let n=zr(e);if(!n)throw new Error(`unknown series "${e}"`);let r=Fe(`${n}.md`),o=await ve.snapshot([r],t,async()=>{let i=await ne(`${n}.md`),a=jt(i===null?{}:Ae(i),n),c=na(await s(a));return await Ie(`${n}.md`,je(c)),c});return ra(n,o),jt(o,n)},Qu=async e=>{let t=zr(e);t&&(await ve.snapshot([Fe(`${t}.md`)],"Delete series",()=>hs(`${t}.md`)),vw(t))};var aa=e=>e.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/_/g," ").replace(/\b\w/g,t=>t.toUpperCase());var tt=e=>e.id||e.key||"",Fr=e=>e.defaultValue!==void 0?e.defaultValue:e.default;var kw=e=>e.media?"media-uri":e.type==="longtext"?"textarea":e.type==="list"?"array":e.type==="boolean"?"checkbox":e.type||"text",_w=e=>e.map(t=>typeof t=="string"?t:{value:t.value,label:t.label??t.value}),Ju=(e,t)=>{let s=tt(e),n={name:s,label:e.label||aa(s),type:kw(e),required:!!e.required};if(e.placeholder&&(n.placeholder=e.placeholder),e.help&&(n.help=e.help),e.options&&(n.options=_w(e.options)),Fr(e)!==void 0&&(n.defaultValue=Fr(e)),e.min!==void 0&&(n.min=e.min),e.step!==void 0&&(n.step=e.step),e.media&&(n.accept=e.media),e.type!=="list")return e.max!==void 0&&(n.max=e.max),n;n.itemFields=(e.itemSchema??[]).filter(i=>tt(i)).map(i=>Ju(i,t)),n.addLabel=t.addLabel??"Add",n.emptyLabel=t.emptyLabel??"No items yet. Click Add to begin.";let r=e.dataImporter,o=t.onImportClick;return r!==void 0&&r.length>0&&o!==void 0&&(n.actions=[{label:"Import",icon:"import",title:`Import data from ${r}`,onClick:()=>o(r)}]),n},Ur=(e=[],t={})=>e.filter(s=>tt(s)).map(s=>Ju(s,t));var Vr=e=>String(e).replace(/\[(\d+)\]/g,".$1").split(".").filter(t=>t!=="").map(t=>/^\d+$/.test(t)?Number(t):t),la=(e,t)=>{let s=e;for(let n of Vr(t)){if(s==null||typeof s!="object")return;s=s[n]}return s},Xu=(e,t,s)=>{let n=Vr(t);if(!n.length)return e;let r=e;for(let o=0;o<n.length-1;o++){let i=n[o],a=r[i];(a==null||typeof a!="object")&&(r[i]=typeof n[o+1]=="number"?[]:{}),r=r[i]}return r[n[n.length-1]]=s,e};var qr=e=>Vr(e).join("."),Ts=new Map,Zu={text:["lc-input"],number:["lc-input"],date:["lc-input"],"datetime-local":["lc-input"],time:["lc-input"],password:["lc-input"],tel:["lc-input"],email:["lc-input"],url:["lc-input"],color:["lc-color-picker"],"week-hours":["lc-week-hours"],textarea:["lc-textarea"],json:["lc-textarea"],select:["lc-select"],"multi-select":["lc-select"],checkbox:["lc-checkbox"],switch:["lc-checkbox"],file:["lc-file-upload"],files:["lc-file-upload"],object:["lc-accordion"],array:["lc-button"]},De=(e,t)=>{Ts.set(e,t)},ep=e=>Ts.get(e);var tp=e=>{let t=new Set,s=n=>{let r=n.cmsType||n.type,o=Zu[r]??(Ts.has(r)?[]:Zu.text);for(let i of o)t.add(i);if(n.type==="object")for(let i of n.fields||[])s(i);if(n.type==="array"){n.itemField&&s(n.itemField);for(let i of n.itemFields||[])s(i)}};for(let n of e)s(n);return t},Br=(e,t,s=()=>{},n=l)=>(Ts.get(e.cmsType||e.type)||Ts.get("text"))(e,t,s,n),He=e=>{let t=e.detail;if(t&&typeof t=="object"){if("checked"in t)return t.checked;if("value"in t)return t.value}let s=e.target;return s?.type==="checkbox"?!!s.checked:s?.value},da=e=>Array.isArray(e)?e.map(t=>({value:typeof t=="object"?t.value:t,label:typeof t=="object"?t.label:t,...typeof t=="object"&&typeof t.leading=="string"?{leading:t.leading}:{}})):[],Aw=(e,t="")=>((s,n,r,o)=>o`
    <lc-input
      @input=${i=>r(He(i))}
      @change=${i=>r(He(i))}
      type=${e}
      name=${s.name}
      label=${s.label}
      value=${n??""}
      ?required=${s.required}
      ?disabled=${s.disabled}
      ?readonly=${s.readonly}
      placeholder=${s.placeholder||t}
      prefix=${s.prefix||""}
      inputmode=${s.inputmode||P}
      autocomplete=${s.autocomplete||P}
      autocapitalize=${s.autocapitalize||P}
      .min=${s.min??null}
      .max=${s.max??null}
      .step=${s.step??(e==="number"?"any":null)}
    ></lc-input>
  `);for(let[e,t]of[["text",""],["number",""],["date",""],["datetime-local",""],["time",""],["password",""],["tel",""],["email","email@example.com"],["url","https://"]])De(e,Aw(e,t));De("color",(e,t,s,n)=>n`
  <lc-color-picker
    @input=${r=>s(He(r))}
    @change=${r=>s(He(r))}
    name=${e.name}
    value=${typeof t=="string"?t:""}
    ?required=${e.required}
    ?disabled=${e.disabled}
    ?readonly=${e.readonly}
    ?alpha=${!!e.alpha}
    ?allow-clear=${!e.required}
    .swatches=${da(e.options).map(r=>String(r.value))}
  ></lc-color-picker>
`);De("week-hours",(e,t,s,n)=>n`
  <lc-week-hours
    @change=${r=>s(He(r))}
    name=${e.name}
    label=${e.label}
    ?disabled=${e.disabled}
    .value=${Array.isArray(t)?t:[]}
  ></lc-week-hours>
`);De("textarea",(e,t,s,n)=>n`
  <lc-textarea
    @input=${r=>s(He(r))}
    @change=${r=>s(He(r))}
    name=${e.name}
    label=${e.label}
    value=${t||""}
    ?required=${e.required}
    ?disabled=${e.disabled}
    ?readonly=${e.readonly}
    placeholder=${e.placeholder||""}
    rows=${e.rows||3}
  ></lc-textarea>
`);De("select",(e,t,s,n)=>n`
  <lc-select
    @change=${r=>s(He(r))}
    name=${e.name}
    label=${e.label}
    ?searchable=${!!e.searchable}
    ?required=${e.required}
    ?disabled=${e.disabled}
    value=${t||""}
    placeholder=${e.placeholder||U("lc-select","placeholder")}
    .options=${da(e.options)}
  ></lc-select>
`);De("multi-select",(e,t,s,n)=>n`
  <lc-select
    @change=${r=>s(He(r))}
    name=${e.name}
    label=${e.label}
    multiple
    searchable
    .max=${Number(e.max)||0}
    placeholder=${e.placeholder||""}
    ?required=${e.required}
    ?disabled=${e.disabled}
    .value=${Array.isArray(t)?t:[]}
    .options=${da(e.options)}
  ></lc-select>
`);var sp=((e,t,s,n)=>n`
  <lc-checkbox
    @change=${r=>s(He(r))}
    name=${e.name}
    ?checked=${t===!0}
    ?disabled=${e.disabled}
    label=${e.checkboxLabel??`Enable ${e.label}`}
  ></lc-checkbox>
`);De("checkbox",sp);De("switch",sp);De("file",(e,t,s,n)=>n`
  <lc-file-upload
    @change=${r=>s(r.detail?.value)}
    name=${e.name}
    accept=${e.accept||""}
    ?required=${e.required}
    ?disabled=${e.disabled}
    .maxSize=${e.maxSize??null}
    .value=${t??null}
  ></lc-file-upload>
`);De("files",(e,t,s,n)=>n`
  <lc-file-upload
    @change=${r=>s(r.detail?.value)}
    name=${e.name}
    accept=${e.accept||""}
    multiple
    ?required=${e.required}
    ?disabled=${e.disabled}
    .maxSize=${e.maxSize??null}
    .value=${Array.isArray(t)?t:t==null?[]:[t]}
  ></lc-file-upload>
`);De("json",(e,t,s,n)=>n`
  <lc-textarea
    @input=${r=>s(He(r))}
    @change=${r=>s(He(r))}
    name=${e.name}
    label=${e.label}
    value=${typeof t=="string"?t:t==null?"":JSON.stringify(t,null,2)}
    ?required=${e.required}
    ?disabled=${e.disabled}
    ?readonly=${e.readonly}
    placeholder=${e.placeholder||"{}"}
    rows=${e.rows||6}
    class="lc-form-json"
  ></lc-textarea>
`);var ca=(e,t,s,n,r)=>{let o=e.errors??{},i=o[qr(t.name)],a={...t,errors:o};return i?r`
    <div class="form-field has-error">
      ${Br(a,s,n,r)}
      <span class="form-error" role="alert">${i}</span>
    </div>
  `:Br(a,s,n,r)};De("object",(e,t,s,n)=>{let r=(e.fields||[]).map(o=>ca(e,{...o,name:`${e.name}.${o.name}`},la(t,o.name),i=>s({...t&&typeof t=="object"?t:{},[o.name]:i}),n));return e.collapsible?n`
      <lc-accordion variant="bordered" class="lc-form-group-accordion">
        <div slot="title">${e.label||e.name}</div>
        <div class="lc-form-group-body">${r}</div>
      </lc-accordion>
    `:n`
    <fieldset class="lc-form-group">
      ${e.label?n`<legend>${e.label}</legend>`:""}
      ${r}
    </fieldset>
  `});De("array",(e,t,s,n)=>{let r=Array.isArray(t)?t:[],o=e.itemFields||[],i=!o.length&&e.itemField?e.itemField:null,a=()=>i?i.defaultValue??null:Object.fromEntries(o.map(h=>[h.name,h.defaultValue??null])),c=(h,y)=>s(r.map((w,v)=>v===h?y:w)),d=(h,y)=>{let w=h+y;if(w<0||w>=r.length)return;let v=[...r];[v[h],v[w]]=[v[w],v[h]],s(v)},u=e.max!=null&&r.length>=Number(e.max),g=e.emptyLabel??U("lc-field","nothingYet");return n`
    <fieldset class="lc-form-list">
      ${e.label?n`<legend>${e.label}</legend>`:""}
      ${r.length===0&&g?n`<p class="lc-form-list-empty">${g}</p>`:""}
      ${r.map((h,y)=>n`
        <div class="lc-form-list-item">
          <div class="lc-form-list-fields">
            ${i?ca(e,{...i,name:`${e.name}[${y}]`,label:i.label||""},h,w=>s(r.map((v,_)=>_===y?w:v)),n):o.map(w=>ca(e,{...w,name:`${e.name}[${y}].${w.name}`},la(h,w.name),v=>c(y,{...h&&typeof h=="object"?h:{},[w.name]:v}),n))}
          </div>
          <div class="lc-form-list-actions">
            <lc-button size="xs" ghost icon="chevron-up" ?disabled=${y===0}
              @click=${()=>d(y,-1)}></lc-button>
            <lc-button size="xs" ghost icon="chevron-down" ?disabled=${y===r.length-1}
              @click=${()=>d(y,1)}></lc-button>
            <lc-button size="xs" ghost icon="x"
              @click=${()=>s(r.filter((w,v)=>v!==y))}></lc-button>
          </div>
        </div>
      `)}
      <div class="lc-form-list-add">
        <lc-button size="sm" ?disabled=${u||e.disabled}
          @click=${()=>s([...r,a()])}>${e.addLabel||`Add ${e.label||e.name}`}</lc-button>
        ${(e.actions||[]).map(h=>n`
          <lc-button size="sm" ghost icon=${h.icon||P} title=${h.title||h.label}
            ?disabled=${e.disabled}
            @click=${()=>h.onClick?.(r)}>${h.label}</lc-button>
        `)}
      </div>
    </fieldset>
  `});var Iw=new Set(Ts.keys()),np=e=>Iw.has(e.cmsType||e.type);De("media-uri",(e,t,s,n)=>n`
  <library-uri-field
    name=${e.name}
    .value=${t??""}
    accept=${e.accept||""}
    placeholder=${e.placeholder||""}
    @change=${r=>s(r.detail?.value)}
  ></library-uri-field>
`);var rp=(e,t,s,n={})=>l`
  <lc-form
    layout="stacked"
    .fields=${Ur(e,n)}
    .data=${t||{}}
    @field-change=${r=>s(r.detail.name,r.detail.value)}
  ></lc-form>
`;var Tw=["coverTitle","title"],op=e=>e.creates?e.variables.find(t=>t.type==="list"&&tt(t))??null:null,Ew=()=>W.templateKinds().filter(e=>op(e)),ip=e=>e.kind?W.templateKind(e.kind):null,Wr=e=>{let t=ip(e);return t?op(t):null},ap=(e,t)=>{let s=e?t.inputs[tt(e)]:null;return Array.isArray(s)?s:[]},lp=(e,t)=>{let s=e?.itemSchema?.map(tt).find(Boolean);return s?String(t?.[s]??"").trim()!=="":t!=null&&Object.values(t).some(n=>String(n??"").trim()!=="")},Dw=(e,t)=>{let s=Wr(e);return ap(s,t).filter(n=>lp(s,n)).length},Ow=e=>String(Wr(e)?.label||"entries").toLowerCase(),Mw={id:"list",label:"A list per edition",description:"Type in each edition's title and its entries: places, tips, picks.",icon:"list-ordered",kinds:()=>Ew().map(e=>e.id),fields(e){let t=Wr(e),s=[{key:"title",label:"Edition title",type:"text",required:!0,placeholder:"5 bars in Copacabana"}];return t?[...s,{...t,default:[],itemSchema:(t.itemSchema||[]).filter(n=>!n.advanced)}]:s},editionLabel(e,t){return String(t.inputs.title||"").trim()||e.title},async ready(e,t){let s=Math.max(1,e.minItems||0),n=Dw(e,t);return n>=s?{ok:!0}:{ok:!1,missing:`${n} of ${s} ${Ow(e)} filled`}},async inputs(e,t){let s=ip(e),n=Wr(e),{title:r,...o}=t.inputs,i={...o};n&&(i[tt(n)]=ap(n,t).filter(c=>lp(n,c)));let a=s?Tw.find(c=>s.variables.some(d=>tt(d)===c)):null;return a&&String(r||"").trim()&&(i[a]=String(r).trim()),i}},cp=Mw;var dp=Qo("studio.series.sources");var up=36e5,Cw=24*up,Pw=30*6e4,Rw=3,Lw=100*Cw,he=e=>new Date(e).toISOString(),pp=e=>e instanceof Error?e.message:String(e),ht=e=>console.warn("[series]",pp(e)),Nw=e=>/^\/?series\//.test(String(e?.path||"")),st=(e,t)=>e.editions.find(s=>Date.parse(s.at)===Date.parse(t))??null,zt=(e,t,s)=>{if(!st(e,t))throw new Error(`"${e.title}" has no edition at ${t}`);return{...e,editions:e.editions.map(n=>Date.parse(n.at)===Date.parse(t)?s(n):n)}},Hr=(e,t)=>{let s=Date.parse(t);return e.editions.filter(r=>Lr(r.status)&&Date.parse(r.at)>s).sort((r,o)=>Date.parse(r.at)-Date.parse(o.at))[0]?.at??yn(e.cadence,t)},jw=e=>!!e&&(e.status==="posted"||Object.values(e.publications||{}).some(t=>!!t?.mediaId)),ua=()=>A.listPosts(),zw=(e,t)=>Object.fromEntries(Object.entries(e).filter(([s])=>s!==t)),Fw=(e,t)=>{let s={startedAt:t,error:null};if(e.status==="rendering"){if(Date.parse(t)-Date.parse(e.startedAt||t)<Pw)throw new Error("this edition is already rendering");return qe(qe(e,"fail",{error:"the last render stalled"}),"retry",s)}return qe(e,{listed:"start",filled:"start",failed:"retry",rendered:"refill",approved:"refill"}[e.status]??"start",s)},Uw=ct({name:"series",props:{series:[],busy:{},lastTickAt:""},sync:{lastTickAt:{to:"local",key:"series_tick_at"}},_list:null,_timer:0,async connected(){this._list=xe(async()=>(await ia(),vn()),{name:"series:index",ready:!1,invalidateOn:Ee,filter:(t,s)=>s!==Ee||Nw(t)});let e=globalThis.navigator?.webdriver===!0;e||(this._timer=window.setInterval(()=>this.tick().catch(ht),up)),this.$own([this._list.subscribe(t=>{this.series=t??[]}),ge(Re,()=>this._list.refresh().catch(ht)),Mi.on(()=>{this._list.refresh().then(()=>e?void 0:this.tick()).catch(ht)}),()=>clearInterval(this._timer),()=>this._list.dispose()]),(await de()).ready&&(await this._list.ensure(),await A.$ready,e||await this.tick().catch(ht))},async refresh(){return(await de()).ready?(await ia(),await this._list.refresh()??[]):this.series},listSeries(){return vn()},getSeries(e){return xn(e)},newSeries(e={}){return Yu({...e,cadence:{tz:W.audienceTz(),...e.cadence||{}}})},async saveSeries(e){let t=e.templateId&&!e.kind?await this._kindOf(e):e.kind,s=new Date().toISOString(),n=await Gu({...e,kind:t,nextAt:Hr(e,s)});return await this.refresh(),n},async deleteSeries(e){await Qu(e),await this.refresh()},sources(){return[cp,...dp.items.value]},source(e){return this.sources().find(t=>t.id===e)??null},sourceKinds(e){return e?typeof e.kinds=="function"?e.kinds():e.kinds:[]},sourceFields(e){let t=this.source(e.sourceId)?.fields;return t?typeof t=="function"?t(e):t:[]},editionLabel(e,t){return this.source(e.sourceId)?.editionLabel(e,t)||e.title},describeCadence(e){return zu(e)},nextEdition(e,t=Date.now()){let s=Date.parse(he(t)),n=e.editions.filter(o=>Lr(o.status)&&Date.parse(o.at)>s);if(n.length)return n[0];let r=yn(e.cadence,he(t));return r?Zt(r):null},async ensureUpcoming(e,t=Date.now()){let s=he(t),n=he(Date.parse(s)+Lw),r=this.source(e.sourceId),o=e.cadence.every==="after-event"?await r?.occurrences?.(e,s,n)??[]:sa(e.cadence,s,n),i=new Set(e.editions.map(d=>Date.parse(d.at))),a=o.slice(0,Rw).map(he).filter(d=>!i.has(Date.parse(d)));if(!a.length)return e;let c=await We(e.id,"List upcoming editions",d=>{let u=new Set(d.editions.map(y=>Date.parse(y.at))),g=a.filter(y=>!u.has(Date.parse(y))).map(y=>Zt(y,r?.defaults?.(d,y)??{})),h=[...d.editions,...g].sort((y,w)=>Date.parse(y.at)-Date.parse(w.at));return{...d,editions:h,nextAt:Hr({...d,editions:h},s)}});return await this.refresh(),c},async edition(e,t){let s=await xn(e);return s?st(s,he(t)):null},async setEdition(e,t,s){let n=he(t),r={...s};delete r.status,delete r.at;let o=new Date().toISOString(),i=await this._settle(await We(e,"Edit edition",a=>zt(a,n,c=>({...c,...r,updatedAt:o}))),n);return await this.refresh(),st(i,n)},async addEdition(e,t,s={}){let n=he(t),r=await xn(e);if(!r)throw new Error(`unknown series "${e}"`);if(st(r,n))return this.setEdition(e,n,s.inputs?{inputs:s.inputs}:{});let o=this.source(r.sourceId),i=new Date().toISOString(),a=await We(e,"Add edition",d=>{let u=Zt(n,{...o?.defaults?.(d,n)??{},...s}),g=[...d.editions,u].sort((h,y)=>Date.parse(h.at)-Date.parse(y.at));return{...d,editions:g,nextAt:Hr({...d,editions:g},i)}}),c=await this._settle(a,n);return await this.refresh(),st(c,n)},async _settle(e,t){let s=st(e,t),n=this.source(e.sourceId);if(!s||!n||s.status!=="listed"&&s.status!=="filled")return e;let{ok:r}=await n.ready(e,s),o=r&&s.status==="listed"?"complete":!r&&s.status==="filled"?"incomplete":null;return o?We(e.id,r?"Edition ready":"Edition incomplete",i=>zt(i,t,a=>Bu(a.status,o)?qe(a,o):a)):e},async _kindOf(e){return e.kind?e.kind:e.templateId?(await W.templateEntries()).find(t=>t.id===e.templateId)?.kind??null:null},_notify(e,t,s,n){let r=s==="warn"?"warning":s==="error"?"error":"info";q.notify({title:e,body:t,kind:r}),console.info(`[series] ${e} (${n}): ${t}`)},async fillEdition(e,t){let s=he(t);if(this.busy[e])throw new Error(`this series is already filling the edition of ${this.busy[e]}`);this.busy={...this.busy,[e]:s};let n=!1;try{let r=new Date().toISOString(),o=await We(e,"Fill edition",E=>zt(E,s,L=>Fw(L,r)));n=!0,await this.refresh();let i=st(o,s),a=this.source(o.sourceId);if(!a)throw new Error(`no source "${o.sourceId}" is installed`);let c=await a.ready(o,i);if(!c.ok){let E=a.editionLabel(o,i)||o.title;return o=await We(e,"Edition waits for input",L=>zt(L,s,I=>qe(I,"defer",{startedAt:null,notifiedAt:I.notifiedAt||r}))),i.notifiedAt||this._notify(`${o.title} needs input`,`${E}: ${c.missing||"the edition is not complete"}.`,"warn",e),{ok:!1,missing:c.missing,edition:st(o,s)??void 0}}if(!o.templateId)throw new Error("the series has no template");let d=await a.inputs(o,i),u=a.editionLabel(o,i)||o.title,g=await a.caption?.(o,i,d)||u,h=i.projects;if(h.length)for(let E of h)await W.refillTemplate(E.slug,{templateId:o.templateId,inputs:d});else h=(await W.createFromTemplate({templateId:o.templateId,inputs:d,name:u,slug:`${o.slug}/${Fu(s,o.cadence.tz)}`,open:!1})).projects.map(({output:L,slug:I})=>({output:L,slug:I})),await We(e,"Record edition projects",L=>zt(L,s,I=>({...I,projects:h})));let y={},w=[];for(let[E,L]of h.entries()){let I=await W.renderProject({slug:L.slug});if(!I.outputs)throw new Error("the render was cancelled");let z=i.renders[L.output];z&&z!==I.id&&await W.deleteRender(L.slug,z).catch(()=>{}),y[L.output]=I.id;let G=W.projectRenderUri(L.slug,I.id,"");E===0&&(w=I.outputs.map(H=>H.uri).filter(H=>H.startsWith(G)))}let _=W.templateKind(await this._kindOf(o)||"")?.creates==="carousel",m=o.mode==="auto",b=(i.postId?await A.getPost(i.postId):null)??A.newPost({profileIds:o.accountId?[o.accountId]:[]}),x=await A.savePost({...b,profileIds:o.accountId?[o.accountId]:b.profileIds,title:u,body:g,format:_?"carousel":"single",carouselSlug:_?h[0].slug:null,assets:w,coverUri:w[0]||null,series:o.id,templateId:o.templateId,scheduledAt:s,status:m?"scheduled":"draft"});return o=await We(e,m?"Schedule edition":"Edition ready to review",E=>{let L=zt(E,s,I=>qe(I,m?"auto":"render",{projects:h,renders:y,postId:x.id,error:null,notifiedAt:null}));return{...L,lastAt:r,nextAt:Hr(L,r)}}),m&&A.reconcileJobs().catch(ht),{ok:!0,edition:st(o,s)??void 0,postId:x.id}}catch(r){if(!n)throw r;let o=pp(r);await We(e,"Edition failed",a=>zt(a,s,c=>c.status==="rendering"?qe(c,"fail",{error:o}):{...c,error:o})).catch(ht);let i=this.series.find(a=>a.id===e);return this._notify(`${i?.title||"A series"} could not make its edition`,o,"error",e),{ok:!1,error:o}}finally{this.busy=zw(this.busy,e),await this.refresh().catch(ht)}},async _move(e,t,s,n,r={}){let o=he(t),i=await We(e,n,a=>zt(a,o,c=>qe(c,s,r)));return await this.refresh(),st(i,o)},async _post(e,t){let s=await this.edition(e,t);if(!s)throw new Error(`no edition at ${t}`);return{edition:s,post:s.postId?await A.getPost(s.postId):null}},async approveEdition(e,t){let s=he(t),{edition:n,post:r}=await this._post(e,s);qe(n,"approve"),r&&await A.savePost({...A.setPostStatus(r,"scheduled"),scheduledAt:s});let o=await this._move(e,s,"approve","Approve edition");return A.reconcileJobs().catch(ht),o},async unapproveEdition(e,t){let s=he(t),{edition:n,post:r}=await this._post(e,s);qe(n,"unapprove"),r&&await A.savePost(A.setPostStatus(r,"draft"));let o=await this._move(e,s,"unapprove","Unapprove edition");return A.reconcileJobs().catch(ht),o},skipEdition(e,t){return this._move(e,t,"skip","Skip edition")},async retryEdition(e,t){if((await this.edition(e,t))?.status!=="failed")throw new Error("only a failed edition is retried");return this.fillEdition(e,t)},async runNow(e,{at:t,inputs:s}={}){let n=await xn(e);if(!n)throw new Error(`unknown series "${e}"`);let r=t?he(t):this.nextEdition(n)?.at;if(!r)throw new Error("this series has no next edition; name one with at");return st(n,r)?s&&await this.setEdition(e,r,{inputs:s}):await this.addEdition(e,r,s?{inputs:s}:{}),this.fillEdition(e,r)},tick(e=Date.now()){let t=globalThis.navigator?.locks;return t?t.request("series:tick",{ifAvailable:!0},s=>s?this._tick(e):null):this._tick(e)},async _tick(e){let t=he(e),s=Date.parse(t),n=0;for(let o of vn()){if(!o.enabled)continue;let i=await this.ensureUpcoming(o,t),a=this.source(i.sourceId);for(let c of i.editions){if(c.status!=="listed"&&c.status!=="filled"||Date.parse(ju(c.at,i.leadTimeHours))>s||s>=Date.parse(c.at)||this.busy[i.id]||c.notifiedAt&&a&&!(await a.ready(i,c)).ok)continue;(await this.fillEdition(i.id,c.at).catch(u=>(ht(u),{ok:!1}))).ok&&n++}}let r=await this.mirrorPublished();return this.lastTickAt=new Date().toISOString(),{filled:n,published:r}},async mirrorPublished(){let e=new Map(ua().map(s=>[s.id,s])),t=0;for(let s of vn()){let n=s.editions.filter(o=>o.status==="approved"&&o.postId&&jw(e.get(o.postId)));if(!n.length)continue;let r=new Set(n.map(o=>Date.parse(o.at)));await We(s.id,"Mark editions published",o=>({...o,editions:o.editions.map(i=>r.has(Date.parse(i.at))&&i.status==="approved"?qe(i,"publish"):i)})),t+=n.length}return t&&await this.refresh(),t},forecast(e,t,{scope:s="all"}={}){let n=Date.parse(he(e)),r=Date.parse(he(t)),o=new Map(ua().map(a=>[a.id,a])),i=[];for(let a of this.series){if(!a.enabled||s&&s!=="all"&&a.accountId!==s)continue;let c=u=>({seriesId:a.id,title:a.title,at:u.at,status:u.status,mode:a.mode,label:this.editionLabel(a,u),postId:u.postId,accountId:a.accountId}),d=new Set(a.editions.map(u=>Date.parse(u.at)));for(let u of a.editions){let g=Date.parse(u.at);g<n||g>=r||!Lr(u.status)||u.postId&&o.get(u.postId)?.status==="scheduled"||i.push(c(u))}for(let u of sa(a.cadence,he(n),he(r)))d.has(Date.parse(u))||i.push(c(Zt(u)))}return i.sort((a,c)=>Date.parse(a.at)-Date.parse(c.at))},pastEditions(e){let t=ua(),s=new Map(t.map(i=>[i.id,i])),n=i=>{let a=A.latestSnapshot(i),c=Number(a?.reach);return Number.isFinite(c)&&c>0?c:null},r=t.filter(i=>i.status==="posted"&&(!e.accountId||i.profileIds.includes(e.accountId))).map(n).filter(i=>i!=null),o=r.length?r.reduce((i,a)=>i+a,0)/r.length:null;return e.editions.filter(i=>i.status==="published").sort((i,a)=>Date.parse(a.at)-Date.parse(i.at)).map(i=>{let a=i.postId?s.get(i.postId):null,c=n(a);return{at:i.at,label:this.editionLabel(e,i),postId:i.postId,publishedAt:a?.postedAt||null,reach:c,vsAvg:c!=null&&o?c/o:null}})},waitingCount(){return this.series.filter(e=>e.enabled).reduce((e,t)=>e+t.editions.filter(qu).length,0)},uri(e){return Ku(e)}}),Z=Uw;var mp=e=>String(e?.id||""),hp=async e=>{try{return await e()}catch(t){return q.message(t instanceof Error?t.message:String(t),{kind:"error"}),null}},Vw=()=>[me("series.new",()=>N("series://new"),{title:"New series",icon:"plus"}),me("series.list",()=>N("series://list"),{title:"Show series",icon:"repeat"}),me("series.open",e=>N(`series://${mp(e)}`),{title:"Open series",icon:"repeat"}),me("series.edit",e=>N(`series://edit/${mp(e)}`),{title:"Edit series",icon:"pencil"}),me("series.runNow",e=>hp(async()=>{let t=e,s=await Z.runNow(t.id,{at:t.at});return s.ok?q.message("The edition is rendered and its post is ready.",{kind:"info"}):q.message(s.missing||s.error||"The edition was not made.",{kind:s.missing?"warning":"error"}),s}),{title:"Run series now",icon:"play"}),me("series.approve",e=>hp(()=>{let t=e;return Z.approveEdition(t.id,t.at)}),{title:"Approve edition",icon:"check"})],fp={name:"series",routes:{"/series":{view:"series-list-view"},"/series/new":{view:"series-editor"},"/series/edit/:id":{view:"series-editor"},"/series/:id":{view:"series-list-view"}},sections:[{id:"series",title:"Series",icon:"repeat",path:"/series",order:30}],addresses:{fixed:[{uri:"series://list",path:"/series"},{uri:"series://new",path:"/series/new"}],parameterized:[{scheme:"series://edit/",route:"/series/edit/",param:"id"},{scheme:"series://",route:"/series/",param:"id"}]},controllers:[Z],register(){return Vw()}};var ee=e=>typeof e=="string"?e:e==null?"":String(e),Kr=(e,t,s)=>e.includes(t)?t:s,gp=e=>`${e}_${Date.now().toString(36)}${Math.random().toString(36).slice(2,6)}`,pa=e=>ee(e).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,60),$n=async e=>{let t=await ne(`${e}.md`);return t===null?null:Ae(t)},Es=(e,t)=>Ie(`${e}.md`,je(t)),bp=e=>hs(`${e}.md`),Yr=async(e,t)=>{let s=[];for(let n of await xt(e)){if(n.kind!=="file"||!n.name.endsWith(".md"))continue;let r=`${e}/${n.name.replace(/\.md$/,"")}`,o=await ne(`${r}.md`);if(o===null)continue;let i=Ae(o);i.type===t&&s.push({slug:r,frontmatter:i})}return s},yp=async(e,t,s)=>{let n=pa(t)||pa(s)||"record",r=`${e}/${n}`,o=2;for(;await ne(`${r}.md`);)r=`${e}/${n}-${o++}`;return r},Ds=e=>Fe(`${e}.md`);var $p="ideas",kp="idea",Os=["captured","scripted","filming","studio","done"],Bw=["reel","carousel","image","story",""],qw=["manual","inbox","hook","series"],es=new Map;var Ww=e=>Array.isArray(e)?e.map(t=>typeof t=="string"?{text:t,done:!1}:{text:ee(t?.text),done:!!t?.done}).filter(t=>t.text.trim()):[],Gr=(e={})=>{let t=Number(e.score);return{id:ee(e.id),type:kp,...e.slug?{slug:ee(e.slug)}:{},title:ee(e.title).trim()||"Untitled idea",stage:Kr(Os,e.stage,"captured"),hook:ee(e.hook),topic:ee(e.topic),accountId:ee(e.accountId),format:Kr(Bw,e.format,""),scriptId:ee(e.scriptId),shotList:Ww(e.shotList),projectSlug:ee(e.projectSlug),postId:ee(e.postId),seriesId:ee(e.seriesId),editionAt:ee(e.editionAt),source:Kr(qw,e.source,"manual"),thoughtId:ee(e.thoughtId),score:e.score===null||e.score===void 0||e.score===""||!Number.isFinite(t)?null:t,createdAt:e.createdAt?ee(e.createdAt):null,updatedAt:e.updatedAt?ee(e.updatedAt):null,body:ee(e.body)}},wp=e=>Os.indexOf(e),_p=(e,t)=>t?.postedAt?"done":e.projectSlug&&wp(e.stage)<wp("studio")?"studio":e.stage,Sp=e=>e.filter(t=>t.stage==="scripted"&&!t.projectSlug),vp=e=>ee(e).slice(0,10),Ap=(e,t,s)=>e.find(n=>n.seriesId===t&&!!n.editionAt&&vp(n.editionAt)===vp(s))??null,xp=e=>new Set(ee(e).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").split(/[^a-z0-9]+/).filter(t=>t.length>2)),Hw=(e,t)=>{let s=xp(e),n=xp(t);if(!s.size||!n.size)return 0;let r=0;for(let o of s)n.has(o)&&r++;return r/Math.max(s.size,n.size)},Kw=.3,Ip=(e,t)=>{if(!e.hook.trim())return null;let s=null,n=0;for(let o of t){let i=Hw(e.hook,o.hook);i>n&&(s=o,n=i)}if(!s||n<Kw)return null;if(s.verdict==="kill")return 1;let r=s.verdict==="keep"||s.verdict==="scale"?1:0;return Math.max(1,Math.min(10,Math.round((s.reach??1)*5*n+r)))},Tp=async()=>{es.clear();for(let{slug:e,frontmatter:t}of await Yr($p,kp))es.set(e,t)},ma=()=>[...es.entries()].map(([e,t])=>Gr({...t,slug:e})).sort((e,t)=>(t.updatedAt||"")<(e.updatedAt||"")?-1:1),ha=e=>[...es.entries()].find(([,t])=>t.id===e)?.[0]??null,fa=async e=>{let t=ha(e);if(!t)return null;let s=await $n(t);return s?Gr({...s,slug:t}):null},Ep=(e={})=>Gr({source:"manual",stage:"captured",...e,id:gp("idea")}),Dp=async e=>{if(!e?.id)throw new Error("Idea id required");let t=new Date().toISOString(),{slug:s,...n}=Gr({...e}),r={...n,createdAt:n.createdAt||t,updatedAt:t},o=s||ha(e.id);if(o)return await ve.snapshot([Ds(o)],`Edit ${r.title}`,()=>Es(o,r)),es.set(o,r),{...r,slug:o};let i=await yp($p,r.title,e.id);return await Es(i,r),es.set(i,r),{...r,slug:i}},Op=async e=>{let t=ha(e);t&&(await ve.snapshot([Ds(t)],"Delete idea",()=>bp(t)),es.delete(t))};var Yw=/^\s*[-*]\s+["“](.+?)["”]\s*(.*)$/,Gw=new Set(["keep","kill","scale"]),Ms=e=>e.trim().toLowerCase(),Mp=e=>Math.round(e*100)/100,Qw=(e,t)=>{let s=/posts:\s*(\d+)/i.exec(t),n=/reach:\s*(\d+(?:\.\d+)?)\s*x?/i.exec(t),r=t.split("|").map(i=>i.trim().toLowerCase()).find(i=>Gw.has(i))??"",o=/^\(from\s/i.test(t.trim());return{hook:e.trim(),posts:s?Number(s[1]):o?1:0,reach:n?Number(n[1]):null,verdict:r}},ga=e=>{let t=new Map;for(let s of String(e||"").split(`
`)){let n=Yw.exec(s);if(!n||!n[1].trim())continue;let r=Qw(n[1],n[2]),o=t.get(Ms(r.hook));if(!o){t.set(Ms(r.hook),r);continue}o.posts+=r.posts,r.reach!==null&&(o.reach=r.reach),r.verdict&&(o.verdict=r.verdict)}return[...t.values()]},Jw=e=>e.map(t=>[`- "${t.hook}"`,`posts: ${t.posts}`,t.reach===null?"":`reach: ${Mp(t.reach)}x`,t.verdict].filter(Boolean).join(" | ")).join(`
`),Cp=(e,t)=>{let s=Jw([t]),n=!1,r=String(e||"").split(`
`).flatMap(i=>{let a=ga(i)[0];return!a||Ms(a.hook)!==Ms(t.hook)?[i]:n?[]:(n=!0,[s])});if(n)return r.join(`
`);let o=String(e||"").trimEnd();return`${o?`${o}
`:""}${s}
`},Pp=(e,t,s)=>{let n=i=>{let a=s(i),c=Number(a?.reach??a?.views);return Number.isFinite(c)&&c>0?c:null},r=i=>{let a=i.filter(c=>c!==null);return a.length?a.reduce((c,d)=>c+d,0)/a.length:null},o=r(t.map(n));return e.map(i=>{let a=t.filter(d=>typeof d.hook=="string"&&Ms(d.hook)===Ms(i.hook)),c=r(a.map(n));return{...i,posts:a.length||i.posts,reach:c!==null&&o?Mp(c/o):i.reach,avgReach:c===null?null:Math.round(c)}})},Rp=e=>e.filter(t=>t.verdict!=="kill"&&t.reach!==null).reduce((t,s)=>{if(!t)return s;let n=s.reach,r=t.reach;return n>r||n===r&&s.posts>t.posts?s:t},null);var Ft="strategy",kn="strategy",v1=`${Ft}/hooks-library`,_n=new Map,ba=(e,t)=>{let s=e.metadata&&typeof e.metadata=="object"?e.metadata:{};return{id:ee(e.id)||t.split("/").pop()||"strategy",slug:t,type:ee(e.type)||kn,title:ee(e.title)||"Untitled strategy",tags:Array.isArray(e.tags)?e.tags.map(ee).filter(Boolean):[],template:ee(s.template),body:ee(e.body)}},Lp=async()=>{_n.clear();for(let{slug:e,frontmatter:t}of await Yr(Ft,kn))_n.set(e,t)},Np=()=>[..._n.entries()].map(([e,t])=>ba(t,e)).sort((e,t)=>e.title.localeCompare(t.title)),ya=async e=>{let t=e.startsWith(`${Ft}/`)?e:`${Ft}/${e}`,s=await $n(t);return s?ba(s,t):null},jp=async e=>{let t=e.slug.startsWith(`${Ft}/`)?e.slug:`${Ft}/${e.slug}`,s={id:e.id||t.split("/").pop()||"strategy",slug:t.split("/").pop()||"strategy",type:kn,title:e.title,tags:e.tags,metadata:{template:e.template||t.split("/").pop()||"strategy"},body:e.body};return await ve.snapshot([Ds(t)],`Edit ${e.title}`,()=>Es(t,s)),_n.set(t,s),ba(s,t)},zp=async(e,t,s)=>{let n=e.startsWith(`${Ft}/`)?e:`${Ft}/${e}`;return ve.snapshot([Ds(n)],t,async()=>{let o=await $n(n)||{type:kn,tags:[kn]};return s(o),await Es(n,o),_n.set(n,o),o})};var Xw=["board","hooks"],Zw={reel:"video",carousel:"carousel",image:"image",story:"image"},Fp=()=>A.listPosts(),Up=e=>console.warn("[planning]",e instanceof Error?e.message:String(e)),ev=ct({name:"planning",props:{ideas:[],ideasMode:"board",hooks:[],strategyDocs:[]},sync:{ideasMode:{to:"local",key:"planning_ideas_mode"}},_list:null,_hooks:null,_docs:null,async connected(){this._list=xe(()=>this._load(),{name:"planning:ideas",ready:!1,eager:!0}),this._hooks=xe(()=>this.hookLibrary(),{name:"planning:hooks",ready:!1,invalidateOn:Ee,filter:e=>e.path===Wn}),this._docs=xe(async()=>(await Lp(),Np()),{name:"planning:strategy",ready:!1}),this.$own([this._list.subscribe(()=>{this.ideas=this._list.peek()||[]}),this._hooks.subscribe(()=>{this.hooks=this._hooks.peek()||[]}),this._docs.subscribe(()=>{this.strategyDocs=this._docs.peek()||[]}),ge(Re,()=>this._list.refresh().catch(Up)),Ee.on(()=>this._list.refresh().catch(Up)),()=>this._list.dispose(),()=>this._hooks.dispose(),()=>this._docs.dispose()]),(await de()).ready&&await Promise.all([this._list.ensure(),this._hooks.ensure(),this._docs.ensure()])},async _load(){await Tp();let e=Fp(),t=new Map(e.map(s=>[s.id,s]));return ma().map(s=>({...s,stage:_p(s,s.postId?t.get(s.postId):null)}))},refresh(){return this._list.refresh()},listIdeas(){return ma()},getIdea(e){return fa(e)},newIdea(e){return Ep(e)},async saveIdea(e){let t=await Dp(e);return await this._list.refresh(),t},async deleteIdea(e){await Op(e),await this._list.refresh()},async _require(e){let t=await fa(e);if(!t)throw new Error(`unknown idea "${e}"`);return t},async moveIdea(e,t){if(!Os.includes(t))throw new Error(`unknown stage "${t}"`);let s=await this._require(e);return this.saveIdea({...s,stage:t})},async scriptIdea(e){let t=await this._require(e),s=Os.indexOf(t.stage)<Os.indexOf("scripted")?"scripted":t.stage;return this.saveIdea({...t,stage:s})},async startProject(e,{templateId:t}={}){let s=await this._require(e),n=s.format?Zw[s.format]:"video",r=await W.createProject({name:s.title,templateId:t,kind:n});return this.saveIdea({...s,projectSlug:r.slug,stage:"studio"})},ideasReady(){return Sp(this.ideas)},ideaForSeries(e,t){return Ap(this.ideas,e,t)},setIdeasMode(e){if(!Xw.includes(e))throw new Error(`unknown ideas mode "${e}"`);return this.ideasMode=e,e},loadHooks(){return this._hooks.ensure()},async writeHook(e,t){return await zp(Wn,e,s=>{s.title||="Hooks Library",s.type||="strategy",s.tags||=["strategy"],s.body=Cp(String(s.body||""),t)}),this._hooks.refresh()},async hookLibrary(){let e=await ya(Wn).catch(()=>null);return ga(String(e?.body||""))},saveHookToLibrary(e,t){return W.saveHookToLibrary(e,t)},async hookStats(){return Pp(await this.hookLibrary(),Fp(),K)},async bestHook(){return Rp(await this.hookStats())},async scoreIdea(e){return Ip(e,await this.hookStats())},async refreshStrategy(){return await this._docs.refresh()??[]},getStrategyDoc(e){return ya(e)},async saveStrategyDoc(e){let t=await jp(e);return await this._docs.refresh(),t}}),X=ev;var tv=async e=>{try{return await e()}catch(t){return q.message(t instanceof Error?t.message:String(t),{kind:"error"}),null}},sv=()=>[me("planning.openIdeas",()=>N("planning://ideas"),{title:"Show ideas",icon:"lightbulb",palette:!0}),me("planning.newIdea",()=>tv(async()=>{let e=await X.saveIdea(X.newIdea());return await N(`planning://idea/${e.id}`),e}),{title:"New idea",icon:"plus",palette:!0}),me("planning.openHooks",()=>N("planning://hooks"),{title:"Open the hook library",icon:"zap"}),me("planning.openStrategy",()=>N("planning://strategy"),{title:"Open strategy docs",icon:"compass",palette:!0})],Vp={name:"planning",routes:{"/planning":{view:"planning-ideas-view"},"/planning/idea/:id":{view:"planning-idea-editor"},"/planning/hooks":{view:"planning-ideas-view"},"/planning/strategy":{view:"planning-strategy-view"},"/planning/strategy/:id":{view:"planning-strategy-view"}},sections:[{id:"planning",title:"Planning",icon:"lightbulb",path:"/planning",order:33}],addresses:{fixed:[{uri:"planning://ideas",path:"/planning"},{uri:"planning://hooks",path:"/planning/hooks"},{uri:"planning://strategy",path:"/planning/strategy"}],parameterized:[{scheme:"planning://idea/",route:"/planning/idea/",param:"id"},{scheme:"planning://strategy/",route:"/planning/strategy/",param:"id"}]},controllers:[X],register(){return sv()}};var nv="media/_social",wa="reviews",Sn=e=>`${nv}/${e}`;var rv=Sn("progression.json"),Bp={followers:[1e3,5e3,1e4,5e4,1e5],posts:[10,25,50,100,250],bestViews:[1e4,1e5,1e6],totalViews:[5e4,5e5,5e6],streakWeeks:[4,8,12,26,52]},ov=10,Qr={creator:{id:"creator",levels:[{name:"Rookie",icon:"sprout",points:0},{name:"Creator",icon:"pencil-line",points:30},{name:"Storyteller",icon:"clapperboard",points:80},{name:"Influencer",icon:"flame",points:150},{name:"Icon",icon:"crown",points:230}],ladders:Bp,categories:{followers:{label:"Followers",icon:"users",description:"Total followers across profiles"},posts:{label:"Posts published",icon:"send",description:"Content shipped"},bestViews:{label:"Best post views",icon:"trending-up",description:"Your biggest hit"},totalViews:{label:"Total views",icon:"eye",description:"All-time reach"},streakWeeks:{label:"Posting streak",icon:"flame",description:"Consecutive weeks with a post"}}},travel:{id:"travel",levels:[{name:"Wanderer",icon:"footprints",points:0},{name:"Explorer",icon:"compass",points:30},{name:"Globetrotter",icon:"earth",points:80},{name:"Jetsetter",icon:"plane",points:150},{name:"Legend",icon:"mountain-snow",points:230}],ladders:Bp,categories:{followers:{label:"Followers",icon:"users",description:"Total followers"},posts:{label:"Posts",icon:"send",description:"Posts published"},bestViews:{label:"Best post",icon:"trending-up",description:"Views on your biggest post"},totalViews:{label:"Total views",icon:"eye",description:"Views across all posts"},streakWeeks:{label:"Streak",icon:"flame",description:"Consecutive weeks posting"}}}},iv=e=>{if(!e||typeof e!="object")return null;let t=e,n=(typeof t.preset=="string"?Qr[t.preset]:null)||Qr.creator;return{id:typeof t.id=="string"?t.id:n.id,levels:Array.isArray(t.levels)&&t.levels.length?t.levels:n.levels,ladders:{...n.ladders,...t.ladders&&typeof t.ladders=="object"?t.ladders:{}},categories:{...n.categories,...t.categories&&typeof t.categories=="object"?t.categories:{}}}},qp=async(e="creator")=>{try{let t=await ne(rv);if(t!==null){let s=iv(JSON.parse(t));if(s)return s}}catch{}return Qr[e]||Qr.creator},Wp=ov;var Hp=Sn("goals.json"),Kp=Sn("achievements.json"),Yp=async(e,t)=>{try{let s=await ne(e);return s===null?t:JSON.parse(s)??t}catch{return t}},Gp=(e,t)=>Ie(e,JSON.stringify(t,null,2)),Qp=async()=>{let e=await Yp(Hp,[]);return Array.isArray(e)?e:[]},va=e=>Gp(Hp,e),Jp=({metric:e="posts",target:t=3,period:s="week",profileId:n=null,note:r=""}={})=>({id:`goal_${Date.now().toString(36)}${Math.random().toString(36).slice(2,6)}`,metric:e,target:t,period:s,profileId:n,note:r,createdAt:new Date().toISOString()}),Xp=async()=>Yp(Kp,{unlocked:{}}),Zp=e=>Gp(Kp,e);var ka=e=>{let t=e?.followerSnapshots||[];return t.length&&Number(t[t.length-1].count)||0},em=(e,t=null)=>(e||[]).filter(s=>!t||s.id===t).reduce((s,n)=>s+ka(n),0);var Jr=e=>{let t=new Date(Date.UTC(e.getFullYear(),e.getMonth(),e.getDate())),s=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-s);let n=new Date(Date.UTC(t.getUTCFullYear(),0,1)),r=Math.ceil(((t.getTime()-n.getTime())/864e5+1)/7);return`${t.getUTCFullYear()}-W${String(r).padStart(2,"0")}`},xa=(e,t)=>new Date(e.getTime()+t*7*864e5),av=(e,t)=>{let s=new Date(t);if(e==="week"){let n=s.getDay()||7;return new Date(s.getFullYear(),s.getMonth(),s.getDate()-(n-1)).getTime()}return e==="month"?new Date(s.getFullYear(),s.getMonth(),1).getTime():0},$a=(e,t,s)=>{let n=av(t,s);return(e||[]).filter(r=>{if(!r.postedAt)return!1;let o=new Date(r.postedAt).getTime();return Number.isFinite(o)&&o>=n&&o<=s})},tm=e=>e.reduce((t,s)=>t+(Number(K(s)?.views)||0),0),sm=(e,{posts:t,profiles:s,now:n=Date.now()})=>{let r=e.profileId?(t||[]).filter(a=>(a.profileIds||[]).includes(e.profileId)):t||[],o=0;if(e.metric==="followers")o=em(s,e.profileId);else if(e.metric==="posts")o=$a(r,e.period,n).length;else if(e.metric==="views")o=tm($a(r,e.period,n));else if(e.metric==="er"){let a=$a(r,e.period,n).filter(d=>K(d)),c=a.reduce((d,u)=>d+et(K(u)),0);o=a.length?c/a.length*100:0}let i=Number(e.target)||0;return{current:o,target:i,pct:i>0?Math.min(1,o/i):0}},lv=(e,t=Date.now())=>{let s=new Set((e||[]).filter(h=>h.postedAt).map(h=>Jr(new Date(h.postedAt)))),n=new Date(t),r=Jr(n),o=s.has(r),i=0,a=o?n:xa(n,-1);for(;s.has(Jr(a));)i+=1,a=xa(a,-1);let c=0,d=[...s].sort(),u=0,g=null;for(let h of d){if(g){let[y,w]=g.split("-W").map(Number),v=xa(new Date(Date.UTC(y,0,4+(w-1)*7)),1);u=Jr(v)===h?u+1:1}else u=1;c=Math.max(c,u),g=h}return{current:i,best:c,postedThisWeek:o}},nm=(e,{posts:t,profiles:s,now:n=Date.now()})=>{let r=(t||[]).filter(c=>c.postedAt),o=lv(t,n),i={followers:em(s),posts:r.length,bestViews:r.reduce((c,d)=>Math.max(c,Number(K(d)?.views)||0),0),totalViews:tm(r),streakWeeks:o.best},a=Object.entries(e.ladders).map(([c,d])=>{let u=e.categories[c]||{label:c,icon:"circle",description:""},g=i[c]||0,h=d.map(w=>({id:`${c}-${w}`,value:w,achieved:g>=w})),y=d.find(w=>g<w)??null;return{category:c,...u,rungs:h,current:g,next:y}});return{values:i,ladders:a,streak:o}},rm=(e,t)=>{let s=t?.unlocked||{},n=[];for(let r of e.ladders)for(let o of r.rungs)o.achieved&&!s[o.id]&&n.push({id:o.id,category:r.category,label:`${r.label} \xB7 ${o.value.toLocaleString()}`,icon:r.icon});return n},om=(e,t)=>{let s=Object.keys(t?.unlocked||{}).length*Wp,n=e.levels||[],r=n[0]||{name:"Level 1",icon:"sprout",points:0};for(let a of n)s>=a.points&&(r=a);let o=n.find(a=>a.points>s)||null,i=o?o.points-r.points:1;return{points:s,level:r,next:o,pctToNext:o?Math.min(1,(s-r.points)/i):1}};var cv=["January","February","March","April","May","June","July","August","September","October","November","December"],Cs=[{key:"worked",heading:"What worked"},{key:"didNot",heading:"What did not"},{key:"change",heading:"One change for next week"}],Xr=e=>/^##\s+(.*)$/.exec(e.trim())?.[1]?.trim()??null,dv=e=>{let t=e.trim();return/^-\s*$/.test(t)?"":t},im=e=>{let t=String(e||"").split(`
`),s={worked:"",didNot:"",change:""};for(let{key:n,heading:r}of Cs){let o=t.findIndex(a=>Xr(a)===r);if(o===-1)continue;let i=t.length;for(let a=o+1;a<t.length;a++)if(Xr(t[a])!=null){i=a;break}s[n]=dv(t.slice(o+1,i).join(`
`))}return{worked:s.worked,didNot:s.didNot,change:s.change}},am=(e,t)=>{let s=String(e||"").split(`
`);for(let{key:n,heading:r}of Cs){let o=t[n];if(o==null)continue;let i=["",o.trim()||"-",""],a=s.findIndex(d=>Xr(d)===r);if(a===-1){for(;s.length&&!s[s.length-1].trim();)s.pop();s=[...s,...s.length?[""]:[],`## ${r}`,...i];continue}let c=s.length;for(let d=a+1;d<s.length;d++)if(Xr(s[d])!=null){c=d;break}s=[...s.slice(0,a+1),...i,...s.slice(c)]}for(;s.length>1&&!s[s.length-1].trim()&&!s[s.length-2].trim();)s.pop();return s.join(`
`)},_a=(e,t)=>new Date(Date.parse(`${e}T00:00:00Z`)+t*864e5).toISOString().slice(0,10),An=e=>{let t=new Date(Date.parse(`${_a(e,3)}T00:00:00Z`)),s=new Date(t.getTime()+(3-(t.getUTCDay()+6)%7)*864e5),n=Date.UTC(s.getUTCFullYear(),0,1);return Math.floor((s.getTime()-n)/864e5/7)+1},Ps=e=>{let t=_a(e,6),s=r=>Number(r.slice(8)),n=r=>cv[Number(r.slice(5,7))-1];return n(e)===n(t)?`${s(e)} to ${s(t)} ${n(t)}`:`${s(e)} ${n(e)} to ${s(t)} ${n(t)}`},lm=(e,t)=>{if(typeof e.week=="string"&&/^\d{4}-\d{2}-\d{2}$/.test(e.week))return e.week;let s=/(\d{4}-\d{2}-\d{2})/.exec(e.path)?.[1];return s?t(s):null},cm=(e,t,s=6)=>Array.from({length:s},(n,r)=>{let o=_a(t,-7*r),i=e.find(a=>a.week===o)??null;return{start:o,number:An(o),state:r===0?"now":i?"done":"skipped",review:i}}),dm=e=>{let t=e.review?.sections.change.split(`
`).map(s=>s.replace(/^[-*]\s*/,"").trim()).find(Boolean);return t||(e.state==="now"?e.review?"Review started":"Numbers ready":e.review?"No change written":"No review")};var Zr=async(e,t=12)=>{let s=(await xt(wa)).filter(r=>r.kind==="file"&&r.name.endsWith(".md")).sort((r,o)=>r.name<o.name?1:-1).slice(0,t),n=[];for(let r of s){let o=`${wa}/${r.name.replace(/\.md$/,"")}`,i=await ne(`${o}.md`);if(i===null)continue;let a=Ae(i);a.type==="review"&&n.push({path:o,title:typeof a.title=="string"?a.title:r.name.replace(/\.md$/,""),updatedAt:typeof a.updatedAt=="string"?a.updatedAt:null,week:lm({week:a.week,path:o},e),sections:im(String(a.body||""))})}return n};var hm=864e5,uv=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],pv={video:"Reels",carousel:"Carousels",image:"Images"},mv=new Set(["instagram-sync"]),hv=["7","30","90"],Da=e=>hv.includes(String(e))?Number(e):30,fm=e=>new Date(e).toISOString().slice(0,10),no=e=>{let t=Date.parse(String(e||""));return Number.isNaN(t)?null:t},so=e=>e.length?e.reduce((t,s)=>t+s,0)/e.length:0,nt=e=>e.reduce((t,s)=>t+s,0),gm=e=>Number(e?.reach)||Number(e?.views)||0,bm=e=>e.status==="posted"&&no(e.postedAt)!=null,ym=e=>(e.followerSnapshots||[]).map(t=>({at:no(t.at),count:Number(t.count)||0})).filter(t=>t.at!=null).map(t=>({at:t.at,count:t.count})).sort((t,s)=>t.at-s.at),ts=(e,t)=>nt(e.map(s=>{let n=ym(s);return n.length?(n.filter(o=>o.at<=t).at(-1)??n[0]).count:0})),wm=e=>e.some(t=>ym(t).length>0),um=(e,t)=>Array.from({length:t},(s,n)=>fm(e-(t-1-n)*hm)),eo=(e,t,s)=>nt(e.map(n=>Number(n[t]?.[s])||0)),Oa=(e,t)=>nt(t.map(s=>eo(e,s,"reach"))),Ea=(e,t,s)=>e.filter(n=>{let r=no(n.postedAt);return bm(n)&&r!=null&&r>=t&&r<s}),Rs=(e,t,s)=>{let n=e-t,r=n>0?"up":n<0?"down":"flat",o=n>0?"+":n<0?"-":"";return s==="percent"?t?{delta:`${o}${Math.round(Math.abs(n/t)*100)}%`,trend:r}:null:s==="points"?{delta:`${o}${Math.abs(n*100).toFixed(1)}`,trend:r}:{delta:`${o}${Math.abs(Math.round(n)).toLocaleString("en-US")}`,trend:r}},Sa=(e,t,s)=>{let n=new Map;for(let r of e){let o=fm(no(r.postedAt));n.set(o,[...n.get(o)||[],r])}return t.map(r=>s(n.get(r)||[]))},to=e=>e.filter(t=>K(t)),Aa=e=>so(to(e).map(t=>et(K(t)))),Ia=e=>nt(e.map(t=>Number(K(t)?.saves)||0)),pm=e=>nt(e.map(t=>gm(K(t)))),vm=({posts:e,profiles:t,accounts:s,days:n,now:r})=>{let o=n*hm,i=um(r,n),a=um(r-o,n),c=Ea(e,r-o,r+1),d=Ea(e,r-2*o,r-o),u=s.some(b=>Object.keys(b).length>0),g=ts(t,r),h=ts(t,r-o),y=u?i.map(b=>eo(s,b,"reach")):Sa(c,i,pm),w=nt(y),v=u?nt(a.map(b=>eo(s,b,"reach"))):pm(d),_=nt(u?i.map(b=>eo(s,b,"views")):c.map(b=>Number(K(b)?.views)||0)),m=Aa(c),f=Ia(c);return{days:n,followers:{value:g,known:wm(t),change:Rs(g,h,"count"),series:i.map(b=>ts(t,Date.parse(`${b}T23:59:59Z`)))},reach:{value:w,views:_,change:Rs(w,v,"percent"),series:y},engagement:{value:m,change:to(c).length&&to(d).length?Rs(m,Aa(d),"points"):null,series:Sa(c,i,Aa)},saves:{value:f,change:to(d).length?Rs(f,Ia(d),"count"):null,series:Sa(c,i,Ia)}}},xm=(e,t,s=6)=>{if(!wm(e))return[];let n=new Date(t);return Array.from({length:s},(r,o)=>{let i=s-1-o,a=n.getUTCFullYear(),c=n.getUTCMonth()-i,d=i===0?t:Date.UTC(a,c+1,1)-1;return{label:uv[(c%12+12)%12],value:ts(e,d)}})},Ta=e=>{let t=String(e).replace(/[-_]+/g," ").trim();return t?t[0].toUpperCase()+t.slice(1):""},fv=e=>{let t=nt(e.map(s=>s.n));return t?{n:t,avgViews:nt(e.map(s=>s.avgViews*s.n))/t}:null},mm=e=>e.length?e.reduce((t,s)=>s.avgViews>t.avgViews?s:t):null,$m=(e,{limit:t=6,templateLabel:s=Ta,tz:n}={})=>{let r=hn(e,n),o=e.filter(h=>bm(h)&&K(h)),i=so(o.map(h=>Number(K(h)?.views)||0));if(!i)return[];let a=[],c=mm(r.byHour);c&&a.push({label:`After ${String(c.key).padStart(2,"0")}:00`,n:c.n,avgViews:c.avgViews});for(let h of r.byKind)a.push({label:pv[String(h.key)]||Ta(String(h.key)),n:h.n,avgViews:h.avgViews});let d=fv(r.bySeries);d&&a.push({label:"Series",...d});let u=mm(r.byTemplate);u&&a.push({label:s(String(u.key)),n:u.n,avgViews:u.avgViews});let g=new Map;for(let h of o){let y=Number(K(h)?.views)||0,w=h.topic,v=new Set([...h.tags||[],...typeof w=="string"&&w?[w]:[]].map(_=>String(_).toLowerCase()));for(let _ of v)mv.has(_)||g.set(_,[...g.get(_)||[],y])}for(let[h,y]of g)y.length>=2&&a.push({label:Ta(h),n:y.length,avgViews:so(y)});return a.filter(h=>h.n>0).map(h=>({label:h.label,n:h.n,ratio:Math.round(h.avgViews/i*10)/10})).sort((h,y)=>y.ratio-h.ratio).slice(0,t)},ro=(e,t,s)=>{let n=Ea(e,t,s).filter(o=>K(o)).map(o=>{let i=K(o);return{post:o,reach:gm(i),views:Number(i?.views)||0,likes:Number(i?.likes)||0,saves:Number(i?.saves)||0}}),r=so(n.map(o=>o.reach));return n.map(o=>({...o,vsAvg:r?o.reach/r:0})).sort((o,i)=>i.reach-o.reach)},Ma=e=>`${(Math.round(e*10)/10).toFixed(1)}x`;var _m=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"],gv=/^\d{4}-\d{2}-\d{2}$/,Sm=/^([01]?\d|2[0-3]):([0-5]\d)$/;var bv={reel:"Reel",video:"Reel",carousel:"Carousel",image:"Image",story:"Story"},yv={posted:{tone:"success",note:"Posted"},scheduled:{tone:"info",note:"Scheduled"},draft:{tone:"warning",note:"Draft"}},ss=e=>{let t=Date.parse(String(e||""));return Number.isNaN(t)?null:t},oo=(e,t)=>{let s={},n=o=>new Intl.DateTimeFormat("en-US",{timeZone:o,hourCycle:"h23",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit"}),r;try{r=n(t||void 0)}catch{r=n(void 0)}for(let o of r.formatToParts(new Date(e)))s[o.type]=o.value;return s},Ke=(e,t)=>{let s=oo(e,t);return`${s.year}-${s.month}-${s.day}`},Ls=(e,t)=>{let s=oo(e,t);return`${String(Number(s.hour)%24).padStart(2,"0")}:${s.minute}`},Ut=(e,t)=>new Date(Date.parse(`${e}T00:00:00Z`)+t*864e5).toISOString().slice(0,10),Ca=e=>new Date(`${e}T00:00:00Z`).getUTCDay(),In=(e,t,s)=>{let[n,r,o]=e.split("-").map(Number),[i,a]=String(t||"00:00").split(":").map(Number),c=Date.UTC(n,r-1,o,i||0,a||0),d=oo(c,s),u=Date.UTC(+d.year,+d.month-1,+d.day,+d.hour%24,+d.minute,+d.second)-c;return new Date(c-u).toISOString()},wv=(e,t,s=Date.now())=>{if(gv.test(e))return e;let n=ss(e);return Ke(n??s,t)},$e=(e,t,s=0,n=Date.now())=>{let r=wv(e,t,n),o=Ut(r,-((Ca(r)-s+7)%7)),i=Ke(n,t),a=Array.from({length:7},(c,d)=>{let u=Ut(o,d);return{date:u,label:String(Number(u.slice(8))),weekday:_m[Ca(u)],isToday:u===i}});return{start:o,end:a[6].date,from:In(o,"00:00",t),to:In(Ut(o,7),"00:00",t),days:a}},vv=e=>{let t=String(e??"").trim().toLowerCase();return/^[0-6]$/.test(t)?Number(t):_m.findIndex(n=>n.toLowerCase().startsWith(t.slice(0,3))&&t.length>=2)},xv=e=>new Set((e?.days||[]).map(vv).filter(t=>t>=0)),Am=e=>(e?.times||[]).map(t=>Sm.exec(String(t).trim())).filter(t=>!!t).map(t=>`${String(Number(t?.[1])).padStart(2,"0")}:${t?.[2]}`).sort(),$v=e=>Math.max(0,Math.floor(Number(e?.postsPerWeek)||0)),km=e=>{let[t,s]=e.split(":").map(Number);return(t||0)*60+(s||0)},kv=e=>{let t=Array.isArray(e.metrics)?e.metrics:[],s=t[t.length-1],n=Number(s?.views);return Number.isFinite(n)&&n>0?n:null},Pa=e=>`${String(e%24).padStart(2,"0")}:00`,_v=(e,t)=>{let s=new Map;for(let o of e||[]){let i=o.status==="posted"?ss(o.postedAt):null,a=kv(o);if(i==null||a==null)continue;let c=Math.floor(Number(oo(i,t).hour)%24/3)*3;s.set(c,[...s.get(c)||[],a])}let n=null,r=0;for(let[o,i]of[...s.entries()].sort((a,c)=>a[0]-c[0])){let a=i.reduce((c,d)=>c+d,0)/i.length;a>r&&(n=o,r=a)}return n==null?null:{start:n,end:n+3,label:`${Pa(n)} to ${Pa(n+3)}`}},io=({posts:e=[],editions:t=[],cadence:s,now:n,tz:r,day:o,weekStart:i=0})=>{let a=$e(o||new Date(n).toISOString(),r,i,n),c=Date.parse(a.from),d=Date.parse(a.to),u=v=>{let _=ss(v);return _!=null&&_>=c&&_<d},g=e.filter(v=>v.status==="posted"&&u(v.postedAt)).length,h=e.filter(v=>v.status==="scheduled"&&u(v.scheduledAt)).length,y=t.filter(v=>u(v.at)).length,w=$v(s);return{posted:g,scheduled:h,editions:y,target:w,openSlots:Math.max(0,w-g-h-y),bestHours:_v(e,r),streak:Sv(e,w,n,r,i)}},Sv=(e,t,s,n,r=0)=>{if(!t)return 0;let o=new Map;for(let c of e||[]){let d=c.status==="posted"?ss(c.postedAt):null;if(d==null||d>s)continue;let u=$e(Ke(d,n),n,r,s).start;o.set(u,(o.get(u)||0)+1)}let i=$e(Ke(s,n),n,r,s).start,a=0;for((o.get(i)||0)>=t&&a++;;){if(i=Ut(i,-7),(o.get(i)||0)<t)return a;a++}},Ra=(e,t,s,{bestHours:n=null}={})=>{let r=xv(s);if(r.size&&!r.has(Ca(e)))return[];let o=(t||[]).filter(a=>a.date===e).map(a=>a.time).filter(a=>Sm.test(a)),i=Am(s);return i.length?i.filter(a=>!o.some(c=>Math.abs(km(c)-km(a))<60)):(t||[]).some(a=>a.date===e)?[]:[n?Pa(n.start):"12:00"]},Av=e=>typeof e.body=="string"&&!e.body.trim()&&!Object.values(e.captions||{}).some(t=>!!String(t||"").trim()),Im=(e,t)=>{let s=e.status==="posted"&&e.postedAt||e.scheduledAt,n=ss(s);if(n==null||!s)return null;let r=yv[e.status]??{tone:"default",note:e.status?e.status[0].toUpperCase()+e.status.slice(1):"Draft"},o=e.status==="scheduled"&&Av(e),i=bv[e.format]||"";return{id:`post:${e.id}`,date:Ke(n,t),time:Ls(n,t),at:s,title:e.title||"Untitled post",detail:[i,r.note.toLowerCase()].filter(Boolean).join(", "),kind:"post",accountId:e.profileIds?.[0]||null,status:e.status,tone:o?"danger":r.tone,note:o?"Caption missing":r.note,thumb:e.coverUri||e.remoteMedia?.thumbnailUrl||null,uri:`social://post/${e.id}`,postId:e.id,seriesId:typeof e.series=="string"&&e.series?e.series:null}},Tm=(e,t,s="")=>{let n=ss(e.at)??0,r=e.mode==="auto";return{id:`edition:${e.seriesId}:${e.at}`,date:Ke(n,t),time:Ls(n,t),at:e.at,title:e.label||e.title,detail:`${e.title} series, ${r?"auto-publish":"review first"}`,kind:"edition",accountId:e.accountId||null,status:e.status,tone:r?"info":"warning",note:r?"Auto":"Review",thumb:null,uri:e.postId?`social://post/${e.postId}`:s,postId:e.postId||null,seriesId:e.seriesId}},Em=(e,{source:t,space:s,kind:n,tz:r})=>{let o=ss(e.at)??0;return{id:`${t}:${e.id}`,date:Ke(o,r),time:Ls(o,r),at:e.at,title:e.title,detail:e.detail||"",kind:"entry",accountId:null,status:"",tone:"default",note:n?.label||e.kind,thumb:e.thumb||null,uri:e.uri||"",postId:null,seriesId:null,space:s,icon:n?.icon||"calendar",color:n?.color||""}},Dm=({days:e,events:t,cadence:s=null,openSlots:n,bestHours:r=null,today:o})=>{if(!n)return[];let i=Am(s),a=e.filter(d=>d.date>=o).map(d=>Ra(d.date,t,s,{bestHours:r}).map(u=>({date:d.date,time:u}))),c=[];for(let d=0;c.length<n&&a.some(u=>u.length>d);d++)for(let u of a)u[d]&&c.length<n&&c.push(u[d]);return c.map(({date:d,time:u})=>({id:`slot:${d}:${u}`,date:d,time:u,title:"Open slot",kind:"slot",reason:i.includes(u)?`${u} is free`:r?`${u} suggested from your best hours`:`${u} is open`}))};var Iv=(e,t)=>{let s=W.audienceTz(),n=$e(t||new Date().toISOString(),s),r=Date.parse(n.from),o=Date.parse(n.to),i=(e||[]).filter(h=>{let y=Date.parse(h.postedAt||"");return h.status==="posted"&&y>=r&&y<o}),a=Cr(e||[],s),c=W.positioningCached()?.cadence?.postsPerWeek,d=i.map(h=>{let y=K(h),w=y?`${se(y.views)} views`:"no metrics yet",v=Gt(h);return v&&v.key!=="views"&&(w+=`, ${v.formatted} ${v.label.toLowerCase()}`),`- ${h.title||"Untitled"} (${w})`}).join(`
`),u=c?` of ${c} planned`:"",g=Cs.map(({heading:h})=>`## ${h}

-
`).join(`
`);return`## This week

- Posts published: ${i.length}${u}
- All-time average: ${se(a.avgViews)} views and ${kt(a.avgER)} engagement over ${a.withMetrics} measured posts

### Published this week

${d||"- Nothing published this week."}

${g}`},ao=e=>$e(e||new Date().toISOString(),W.audienceTz()).start,La=async({week:e=ao()}={})=>{let s=(await Zr(a=>$e(a,W.audienceTz()).start)).find(a=>a.week===e);if(s)return{path:s.path,week:e,created:!1};let n=`reviews/${e}-weekly`,r=n,o=2;for(;await ne(`${r}.md`)!==null;)r=`${n}-${o++}`;let i={id:r.split("/").pop(),type:"review",title:`Week ${An(e)}, ${Ps(e)}`,week:e,tags:["review"],body:Iv(A.listPosts(),e)};return await ve.snapshot([Fe(`${r}.md`)],"Start the weekly review",()=>Ie(`${r}.md`,je(i))),{path:r,week:e,created:!0}},Tv=async e=>{let t=await ne(`${e}.md`);return t===null?null:Ae(t)},Om=async(e,t)=>{let s=await Tv(e);if(!s)throw new Error(`The review "${e}" is missing.`);let n={...s,body:t(String(s.body||""))};await ve.snapshot([Fe(`${e}.md`)],"Save the review",()=>Ie(`${e}.md`,je(n)))};var Ev=["series","planning","insights"];var Mm=()=>Ev;var Na=864e5,Dv=(e,t)=>new Date(Date.parse(`${e}T00:00:00Z`)+t*Na).toISOString().slice(0,10),Ov=e=>e.length===1?`@${String(e[0].handle||e[0].displayName).replace(/^@+/,"")}`:e.length===2?"both accounts":e.length?"all accounts":"no accounts yet",Mv=e=>e instanceof Error?e.message:String(e),Cv=()=>{let e=Jo("studio").insights;return typeof e?.preset=="string"?e.preset:"creator"},Pv=ct({name:"insights",props:{posts:[],profiles:[],experiments:[],period:"30",accountDays:{},reviews:[],selectedWeek:"",goals:[],achievements:{unlocked:{}},theme:null,growthState:null,progression:null},sync:{period:{to:"local",key:"insights_period"}},_inflight:null,_restart:!1,connected(){let e=()=>this.refresh().catch(()=>{});return this.$own([Ee.on(e),ge(Re,e),A.$state.subscribe("profiles",e)]),e()},refresh(){return this._inflight?(this._restart=!0,this._inflight):(this._inflight=(async()=>{if((await de()).ready)do this._restart=!1,await this._load();while(this._restart)})().finally(()=>{this._inflight=null}),this._inflight)},async _load(){let e=A.listPosts(),t=A.listProfiles(),[s,n,r,o,i]=await Promise.all([qp(Cv()),Qp(),Xp(),Promise.all(t.map(d=>fn(d.id))),Zr(d=>ao(d))]),a=nm(s,{posts:e,profiles:t}),c=rm(a,r);if(c.length){let d=new Date().toISOString();for(let u of c)r.unlocked[u.id]=d;await Zp(r);for(let u of c)q.notify({title:`Milestone reached: ${u.label}`,body:"Logged on your achievements wall.",kind:"info"})}this.posts=e,this.profiles=t,this.experiments=A.listExperiments(),this.accountDays=Object.fromEntries(o.map(d=>[d.profileId,d.days])),this.reviews=i,this.goals=n,this.achievements=r,this.theme=s,this.growthState=a,this.progression=om(s,r)},periodDays(){return Da(this.period)},setPeriod(e){return this.period=String(Da(e)),this.period},_scoped(){let e=A.scopeProfile(),t=this.posts.filter(n=>A.inScope(n)),s=e?this.profiles.filter(n=>n.id===e.id):this.profiles;return{posts:t,profiles:s,accounts:s.map(n=>this.accountDays[n.id]||{})}},results(e=Date.now()){let{posts:t,profiles:s,accounts:n}=this._scoped(),r=this.periodDays();return{stats:vm({posts:t,profiles:s,accounts:n,days:r,now:e}),months:xm(s,e),works:$m(t,{tz:W.audienceTz()}),posts:ro(t,e-r*Na,e+1)}},currentWeek(){return ao()},selectWeek(e){this.selectedWeek=e},weekSummary(e,t=Date.now()){let{posts:s,profiles:n,accounts:r}=this._scoped(),o=W.audienceTz(),i=$e(e,o,0,t),a=Date.parse(i.from),c=Date.parse(i.to),d=io({posts:s,cadence:W.positioningCached()?.cadence??null,now:t,tz:o,day:i.start}),u=i.days.map(_=>_.date),g=u.map(_=>Dv(_,-7)),h=ro(s,a,c),y=r.some(_=>Object.keys(_).length>0),w=y?Oa(r,u):h.reduce((_,m)=>_+m.reach,0),v=y?Oa(r,g):ro(s,a-7*Na,a).reduce((_,m)=>_+m.reach,0);return{start:i.start,number:An(i.start),range:Ps(i.start),accounts:Ov(n),posted:d.posted,target:d.target,followers:ts(n,Math.min(c,t))-ts(n,a),reach:w,reachChange:Rs(w,v,"percent"),bestPost:h[0]?.post??null,bestReach:h[0]?.reach??0,hookPost:h.find(_=>String(_.post.hook||"").trim())?.post??null,editions:this._editions(a,c)}},_editions(e,t){return Mm().includes("series")?Z.listSeries().filter(s=>A.scope==="all"||s.accountId===A.scope).flatMap(s=>Z.pastEditions(s)).filter(s=>{let n=Date.parse(s.publishedAt||s.at);return n>=e&&n<t}).length:null},async saveReview(e,t){let{path:s}=await La({week:e});return await Om(s,n=>am(n,t)),await this.refresh(),s},async startWeeklyReview(){let e=await La();return this.selectWeek(e.week),N("insights://reviews"),e},async addGoal(e){try{await va([...this.goals,Jp(e)]),await this.refresh()}catch(t){q.message(Mv(t),{kind:"error"})}},async removeGoal(e){await va(this.goals.filter(t=>t.id!==e)),await this.refresh()}}),le=Pv;var Rv=e=>q.message(e instanceof Error?e.message:String(e),{kind:"error"}),Lv=()=>[me("insights.openResults",()=>N("insights://results"),{title:"Open results",icon:"chart-bar",palette:!0}),me("insights.openReviews",()=>N("insights://reviews"),{title:"Open reviews",icon:"refresh-cw",palette:!0}),me("insights.openGoals",()=>N("insights://goals"),{title:"Open goals",icon:"target"}),me("insights.openLog",()=>N("insights://log"),{title:"Log metrics",icon:"clipboard-list"}),me("insights.startWeeklyReview",()=>le.startWeeklyReview().catch(Rv),{title:"Start weekly review",icon:"plus",palette:!0})],Cm={name:"insights",routes:{"/insights":{view:"insights-results-view"},"/insights/results":{view:"insights-results-view"},"/insights/reviews":{view:"insights-reviews-view"},"/insights/goals":{view:"insights-goals-view"},"/insights/log":{view:"insights-journal-view"}},sections:[{id:"insights",title:"Insights",icon:"chart-line",path:"/insights",order:34}],addresses:{fixed:[{uri:"insights://results",path:"/insights/results"},{uri:"insights://dashboard",path:"/insights/results"},{uri:"insights://reviews",path:"/insights/reviews"},{uri:"insights://goals",path:"/insights/goals"},{uri:"insights://log",path:"/insights/log"}]},controllers:[le],register(){return Lv()}};var lo=fr;var ja=(e,t,s)=>`data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="720" height="900" viewBox="0 0 720 900"><rect width="720" height="900" fill="${t}"/><rect y="560" width="720" height="340" fill="${s}"/><text x="360" y="780" text-anchor="middle" font-family="sans-serif" font-size="56" font-weight="700" fill="#ffffff">${e}</text></svg>`)}`,we=(e,t)=>{let s=new Date;return s.setUTCDate(s.getUTCDate()+e),s.setUTCHours(t,0,0,0),s.toISOString()},Tn=ja("Sunrise run","#f97316","#d80073"),Pm=ja("The beaches","#0ea5e9","#22c55e"),Rm=async(e,t)=>{if((await e.list(`${t}/posts`)).length>0)return;let n=new Date().toISOString(),r=(o,i)=>e.write(`${t}/${o}.md`,je(i));await r("accounts/maya-makes",{type:"social-profile",id:"prof_maya",platform:"instagram",handle:"maya.makes",displayName:"Maya Makes",followerSnapshots:[{at:we(-30,12),count:1820},{at:we(-1,12),count:1974}],createdAt:we(-90,12),updatedAt:n,body:"Weekend trips around Rio, made at home."}),await r("posts/sunrise-run",{type:"social-post",id:"post_sunrise",title:"Sunrise run at Ipanema",status:"posted",format:"single",postedAt:we(-1,18),profileIds:["prof_maya"],assets:[Tn],coverUri:Tn,tags:["rio","running"],series:"Weekend agenda",metrics:[{at:we(0,8),views:12800,likes:940,comments:61,saves:120,reach:15200}],createdAt:we(-4,12),updatedAt:we(-1,18),body:"Six kilometres before the beach filled up. The light at six is the whole point."}),await r("posts/beaches-carousel",{type:"social-post",id:"post_beaches",title:"The three beaches locals go to",status:"posted",format:"carousel",carouselSlug:"beaches",postedAt:we(0,9),profileIds:["prof_maya"],assets:[Pm,Tn,ja("Carousel 3","#22c55e","#0ea5e9")],coverUri:Pm,tags:["rio","beaches"],series:"Weekend agenda",metrics:[{at:we(0,10),views:21400,likes:1680,comments:133,saves:410,reach:24800}],createdAt:we(-6,12),updatedAt:we(-3,12),body:"A carousel made in Carousel, framed and handed to Posts as three slides."}),await r("posts/friday-costs",{type:"social-post",id:"post_friday",title:"What a Friday costs",status:"scheduled",format:"single",scheduledAt:we(3,9),profileIds:["prof_maya"],assets:[Tn],coverUri:Tn,tags:["rio"],metrics:[],createdAt:we(-1,9),updatedAt:we(-1,9),body:"The receipts from one Friday: transport, food, the beach kiosk."}),await r("series/weekend-agenda",{type:"series",id:"ser_weekend",title:"Weekend agenda",accountId:"prof_maya",sourceId:"list",sourceOptions:{},cadence:{every:"week",weekday:5,time:"18:00",tz:"America/Sao_Paulo",day:1,anchor:""},mode:"review",leadTimeHours:20,enabled:!0,minItems:3,editions:[],createdAt:we(-20,12),updatedAt:n,body:"Three places worth the trip, every Friday."}),await r("ideas/sunrise-swim",{type:"idea",id:"idea_sunrise_swim",title:"Sunrise swim at Diabo",stage:"scripted",hook:"The beach before the city wakes",topic:"Rio mornings",accountId:"prof_maya",format:"reel",shotList:[{text:"Wide of the sand",done:!1},{text:"Close on the water",done:!1}],source:"manual",score:7,createdAt:we(-2,8),updatedAt:we(-2,8),body:"Open on the empty sand, cut to the first swimmer."})};var co="Posts",Nv="media",za="Documents/Posts",jv="Media",zv=6;Js(fp.addresses??{});Js(Vp.addresses??{});Js(Cm.addresses??{});Js({fixed:[{uri:"social://posts",path:"/social"},{uri:"social://calendar",path:"/social/calendar"},{uri:"social://accounts",path:"/social/accounts"},{uri:"social://account/new",path:"/social/account/new"}],parameterized:[{scheme:"social://post/",route:"/social/post/",param:"id"},{scheme:"social://account/",route:"/social/account/",param:"id"}]});var ft=null,Lm=(e,t,s)=>{let n=new rr(t,s),r=new Map,o=d=>{let u=r.get(d);if(u!==void 0)return u;try{let h=n.libraryHashFromUri(d);if(h!==null)return h}catch{}let g=/\/library\/([a-f0-9]+)\b/i.exec(d);return g?g[1]:null},i=async()=>{if(e===null)return[];try{let d=Ue(await e.request("library.list",[{limit:300}]));return(Array.isArray(d.items)?d.items:[]).map(g=>{let h=Ue(g),y=Te(h.hash),w=Te(h.url),v=Te(h.name)||Te(h.title)||y,_=an(v);return r.set(w,y),{uri:w,hash:y,name:v,title:Te(h.title)||v,kind:Te(h.kind)||ei(_),ext:_,size:typeof h.size=="number"?h.size:0,mimeType:Te(h.mime),...typeof h.width=="number"?{width:h.width}:{},...typeof h.height=="number"?{height:h.height}:{},...typeof h.duration=="number"?{duration:h.duration}:{}}})}catch{return[]}};return{library:{importToLibrary:d=>n.importToLibrary(d),removeFromLibrary:d=>n.removeFromLibrary(d),async mediaItems(){let[d,u]=await Promise.all([i(),n.mediaItems()]);return[...d,...u]},libraryHashFromUri:o,async readTranscript(){return null},importerFor:()=>null,runImporter:async()=>null},pick:async()=>{if(e===null)return[];try{let d=Ue(await e.request("media.pick",[{kinds:["image","video"]}])),u=Array.isArray(d.items)?d.items:[],g=[];for(let h of u){let y=Ue(h),w=Te(y.url);if(w==="")continue;let v=Te(y.name)||Te(y.title)||"asset",_=an(v);g.push({uri:w,kind:Te(y.kind)||ei(_),ext:_,name:v})}return g}catch{return[]}}}},Fv=()=>new gr({prepare:async e=>{await Pc({database:"posts",store:"files",model:lo,toRow:hi}),await Rm(e,co)}}),Uv=async()=>{let e=Fv(),t=Lm(null,e,co);Xo({files:e,root:co,media:Nv,config:{title:"Posts",folders:[co]},library:t.library,social:{providers:{instagram:Ct()}}});let s=await Zn();if(s===null||await ed(s)<zv||!td(s,"files:documents"))return;let n=sd(s),r=Lm(s,n,za);Xo({files:n,root:za,media:jv,config:{title:"Posts",folders:[za]},library:r.library,social:{providers:{instagram:Ct()}}}),ft!==null&&(ft.pick=r.pick)},Fa=()=>(ft!==null||(ft={ready:Promise.resolve(),pick:null},ft.ready=Uv()),ft.ready),Nm=async()=>(await Fa(),ft===null||ft.pick===null?[]:await ft.pick());var jm=typeof window>"u"?null:Ec({id:"posts",name:"Posts"});jm!==null&&Reflect.set(window,"__dev",jm);typeof window<"u"&&await Fa();if(typeof window<"u"){let e=await Zn();e!==null&&Cc(e)}var Ua=vc({name:"posts",host:"web",base:"/",scheme:"dark",root:"app-root",locale:"en",utilities:!0,theme:nr(sr("night"))});var Vv=e=>{let t=Object.entries(e);if(!t.some(([,n])=>n.sync))return e;let s=Object.fromEntries(t.map(([n,r])=>[n,r.sync?{...r,attribute:!1}:r]));return!s.dataPending&&t.some(([,n])=>n.sync&&n.query)&&(s.dataPending=p.boolean({defaultValue:!1})),s},zm={name:"syncProps",props:Vv,test:({component:e})=>Object.values(e.properties||{}).some(t=>t.sync),events:{connected:({instance:e,component:t})=>{let s=e;e.$own(Object.entries(t.properties||{}).filter(([,n])=>n.sync).map(([n,r])=>Wl({store:e.$state,key:n,prop:r,host:s}).unbind))}}};V.use(zm);var Bv=e=>typeof e=="function"&&e.prototype instanceof V,j=(e,t)=>{if(Bv(t)){V.register(e,t);return}V.define(t)};var Fm=T({tag:"lc-badge",props:{variant:"default",size:"md",outline:p.boolean(),soft:p.boolean(),dot:p.boolean(),corner:p.boolean(),place:p.string({defaultValue:"",enum:["","top-right","bottom-right","bottom-left","top-left"]}),primary:p.boolean(),secondary:p.boolean(),success:p.boolean(),danger:p.boolean(),warning:p.boolean(),info:p.boolean()},style:!0});var qv=[[1e12,"T"],[1e9,"B"],[1e6,"M"],[1e3,"K"]],Vm=e=>{let t=Math.abs(e);for(let[s,n]of qv)if(t>=s)return`${Um(e/s)}${n}`;return Um(e)},Um=e=>String(Number(e.toFixed(Math.abs(e)>=100?0:1))),Bm=(e,t=4)=>{if(!(e>0))return t;let s=e/t,n=10**Math.floor(Math.log10(s));return([1,2,2.5,5,10].map(o=>o*n).find(o=>o>=s-1e-9)??10*n)*t};var qm=T({tag:"lc-bar-chart",style:!0,props:{data:p.array({defaultValue:[]}),height:200,variant:p.string({defaultValue:"primary",enum:["primary","secondary","success","warning","error","info"]}),showLabels:!0,showValues:!1,horizontal:!1,gap:4,currentIndex:-1,showAxis:p.boolean(),formatValue:p.object({attribute:!1,defaultValue:null}),callout:p.string()},_format(e){return this.formatValue?this.formatValue(e):Vm(e)},_bars(e,t){return this.data.map((s,n)=>{let r=s.value||0,o=n===this.currentIndex,i=o?"current":r?"filled":"empty",a=`${r/e*100}%`,c=o&&this.callout&&!this.horizontal;return this.horizontal?l`
          <div class="bar-group" data-state=${i}>
            ${t?l`<span class="bar-label" title=${s.label}>${s.label}</span>`:""}
            <div class="bar-track"><div class="bar" style=${`width:${a}`} title="${s.label}: ${r}"></div></div>
            ${this.showValues||o?l`<span class="bar-value">${r}</span>`:""}
          </div>`:l`
        <div class="bar-group" data-state=${i}>
          ${(this.showValues||o)&&!c?l`<span class="bar-value">${r}</span>`:""}
          <div
            class="bar"
            style=${`height:${a}`}
            title="${s.label}: ${r}"
          >${c?l`<span class="bar-callout">${this.callout}</span>`:""}</div>
          ${t?l`<span class="bar-label" title=${s.label}>${s.label}</span>`:""}
        </div>`})},render(){if(!this.data.length)return l`<div class="bar-chart-empty">${U("lc-chart","noData")}</div>`;let e=Math.max(...this.data.map(o=>o.value||0),1),t=`bar-chart bar-chart-${this.variant}${this.horizontal?" is-horizontal":""}`,s=this.callout&&!this.horizontal&&this.data[this.currentIndex]?" has-callout":"";if(!this.showAxis||this.horizontal)return l`
        <div
          class=${t+s}
          style="height:${this.horizontal?"auto":`${this.height}px`};gap:${this.gap}px"
        >
          ${this._bars(e,this.showLabels)}
        </div>`;let n=Bm(e),r=[0,1,2,3,4].map(o=>({value:n*o/4,at:o*25}));return l`
      <div class="bar-chart-frame${s}" style="height:${this.height}px">
        <div class="bar-axis">
          ${r.map(o=>l`<span class="bar-tick" style="bottom:${o.at}%">${this._format(o.value)}</span>`)}
        </div>
        <div class="bar-plot">
          ${r.map(o=>l`<span class="bar-gridline" style="bottom:${o.at}%"></span>`)}
          <div class=${t} style="height:100%;gap:${this.gap}px">
            ${this._bars(n,!1)}
          </div>
        </div>
      </div>
      ${this.showLabels?l`<div class="bar-chart-labels" style="gap:${this.gap}px">
            ${this.data.map((o,i)=>l`<span class="bar-label" data-state=${i===this.currentIndex?"current":""} title=${o.label}>${o.label}</span>`)}
          </div>`:""}`}});var Wv=(e,t,s)=>{if(!e.isRecurring)return[];let n=[],r=new Date(t),o=new Date(s),i=e.recurrenceEndDate?new Date(e.recurrenceEndDate):new Date(r.getTime()+31536e6),a=new Date(e.date),c=(u,g,h)=>{switch(g.recurrencePattern){case"daily":return!0;case"weekly":return u.getDay()===h.getDay();case"monthly":return u.getDate()===h.getDate();case"custom":return g.recurrenceDays?.includes(u.getDay());default:return!1}},d=(u,g)=>{switch(g){case"daily":u.setDate(u.getDate()+1);break;case"weekly":u.setDate(u.getDate()+7);break;case"monthly":u.setMonth(u.getMonth()+1);break;case"custom":u.setDate(u.getDate()+1);break}};for(;r<=o&&r<=i;)c(r,e,a)&&n.push({...e,id:`${e.id}-${Oe(r)}`,date:Oe(r),recurrenceParentId:e.id,isRecurring:!1}),d(r,e.recurrencePattern);return n},qa=(e,t)=>e.getFullYear()===t.getFullYear()&&e.getMonth()===t.getMonth()&&e.getDate()===t.getDate(),Oe=e=>`${e.getFullYear()}-${String(e.getMonth()+1).padStart(2,"0")}-${String(e.getDate()).padStart(2,"0")}`,po=e=>{let[t,s,n]=String(e).split("-").map(Number);return new Date(t,(s||1)-1,n||1)},uo=e=>/^\d{4}-\d{2}-\d{2}$/.test(e)?po(e):new Date(e),Wa=e=>Oe(uo(e.date)),Va=e=>{let t=new Date(e.getFullYear(),e.getMonth(),e.getDate()-e.getDay());return Array.from({length:7},(s,n)=>new Date(t.getFullYear(),t.getMonth(),t.getDate()+n))},Hv=e=>{let t=new Date,s=new Date(t.getTime()+6048e5);return e>=t&&e<=s},Kv=(e,t)=>{let s=po(e),n=new Date;n.setHours(0,0,0,0);let r=new Date(n);return r.setDate(r.getDate()+1),qa(s,n)?"TODAY":qa(s,r)?"TOMORROW":Hv(s)?s.toLocaleDateString(t,{weekday:"long"}).toUpperCase():s.toLocaleDateString(t,{month:"short",day:"numeric"}).toUpperCase()},Wm=e=>e.reduce((t,s)=>({...t,[Wa(s)]:[...t[Wa(s)]||[],s]}),{}),Ba=(e,t,s)=>{let n=new Date(e);n.setHours(0,0,0,0);let r=new Date(t);r.setHours(23,59,59,999);let o=[];return s.forEach(i=>{if(i.isRecurring)o.push(...Wv(i,n,r));else{let a=uo(i.date);a>=n&&a<=r&&o.push(i)}}),o.sort((i,a)=>uo(i.date).getTime()-uo(a.date).getTime())},Yv=(e,t,s)=>new Date(t,e,1).toLocaleDateString(s,{month:"long",year:"numeric"}).toUpperCase(),Gv=(e,t,s)=>{let n=[],r=new Date(e,t,1),o=new Date(e,t+1,0),i=r.getDay(),a=o.getDate(),c=new Date;c.setHours(0,0,0,0);let d=Wm(s);for(let g=i-1;g>=0;g--){let h=new Date(e,t,-g),y=Oe(h);n.push({date:h,day:h.getDate(),isCurrentMonth:!1,isToday:!1,events:d[y]||[]})}for(let g=1;g<=a;g++){let h=new Date(e,t,g),y=Oe(h);h.setHours(0,0,0,0),n.push({date:h,day:g,isCurrentMonth:!0,isToday:h.getTime()===c.getTime(),events:d[y]||[]})}let u=42-n.length;for(let g=1;g<=u;g++){let h=new Date(e,t+1,g),y=Oe(h);n.push({date:h,day:h.getDate(),isCurrentMonth:!1,isToday:!1,events:d[y]||[]})}return n},Hm=T({tag:"lc-calendar",style:!0,props:{events:p.array({defaultValue:[]}),viewMode:p.string({defaultValue:"month",enum:["list","month","week"]}),currentMonth:p.number(new Date().getMonth()),currentYear:p.number(new Date().getFullYear()),selectedDate:"",showDayPanel:!1,dayPanel:!0,showViewToggle:!0,showNavigation:!0,showTodayButton:!0,locale:"en",monthsAhead:3,renderEvent:p.function(),onDayDrop:p.function()},_handleDayDrop(e,t){t.preventDefault();let s=t.dataTransfer?.getData("text/plain");if(!s)return;let n=Oe(e.date);this.onDayDrop?.(n,s,t)},getEventsForCalendar(){if(this.viewMode==="list"){let s=new Date,n=new Date(s);return n.setMonth(n.getMonth()+this.monthsAhead),Ba(s,n,this.events)}if(this.viewMode==="week"){let s=Va(this._weekAnchor());return Ba(s[0],s[6],this.events)}let e=new Date(this.currentYear,this.currentMonth-this.monthsAhead,1),t=new Date(this.currentYear,this.currentMonth+this.monthsAhead+1,0);return Ba(e,t,this.events)},handleNav(e){e===-1?this.currentMonth===0?(this.currentMonth=11,this.currentYear--):this.currentMonth--:this.currentMonth===11?(this.currentMonth=0,this.currentYear++):this.currentMonth++,this.showDayPanel=!1,this.$emit("month-change",{month:this.currentMonth,year:this.currentYear})},_weekAnchor(){return this.selectedDate?po(this.selectedDate):new Date},handleWeekNav(e){let t=this._weekAnchor();t.setDate(t.getDate()+e*7),this.selectedDate=Oe(t);let s=Va(t);this.$emit("week-change",{start:Oe(s[0]),end:Oe(s[6])})},handleWeekDayClick(e){let t=Oe(e.date);this.selectedDate=t,this.$emit("day-click",{date:t,events:e.events})},handleTodayClick(){let e=new Date;this.viewMode==="week"&&(this.selectedDate=Oe(e)),this.currentMonth=e.getMonth(),this.currentYear=e.getFullYear(),this.showDayPanel=!1},handleViewToggle(e){this.viewMode=e},handleDayClick(e){let t=Oe(e.date),s=e.events.length>0;this.dayPanel?this.selectedDate===t?this.showDayPanel=!this.showDayPanel&&s:(this.selectedDate=t,this.showDayPanel=s):this.selectedDate=t,this.$emit("day-click",{date:t,events:e.events})},handleClosePanel(){this.showDayPanel=!1},handleEventClick(e,t){t?.stopPropagation(),this.$emit("event-click",{event:e})},getEventsForSelectedDay(){return this.selectedDate?this.getEventsForCalendar().filter(e=>Wa(e)===this.selectedDate):[]},render(){let e=this.getEventsForCalendar(),t=Wm(e);return l`
      <div class="calendar-container" part="lc-calendar-container">
        ${this.showViewToggle?this.renderViewToggle():null}
        ${this.viewMode==="list"?this.renderListView(t):this.viewMode==="week"?this.renderWeekView(t):this.renderGridView(e)}
      </div>
    `},renderViewToggle(){return l`
      <div class="view-toggle" part="lc-calendar-view-toggle">
        ${["list","week","month"].map(e=>l`
            <button type="button"
              @click=${()=>this.handleViewToggle(e)}
              class="toggle-btn ${this.viewMode===e?"active":""}"
              part="lc-calendar-toggle-btn ${this.viewMode===e?"lc-calendar-toggle-btn-active":""}"
            >
              ${U("lc-calendar",e)}
            </button>
          `)}
      </div>
    `},renderWeekView(e){let t=new Date,s=Va(this._weekAnchor()),n=new Intl.DateTimeFormat(this.locale,{month:"short",day:"numeric",year:"numeric"}).formatRange(s[0],s[6]),r=!!this.onDayDrop;return l`
      <div class="week-view" part="lc-calendar-week-view">
        ${this.showNavigation?l`
          <div class="grid-header" part="lc-calendar-header">
            <button type="button" @click=${()=>this.handleWeekNav(-1)} class="nav-btn" part="lc-calendar-nav-btn lc-calendar-nav-btn-prev">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                <polyline points="15 18 9 12 15 6"></polyline>
              </svg>
            </button>
            <h2 class="month-label" part="lc-calendar-month-label lc-calendar-week-label">${n}</h2>
            <button type="button" @click=${()=>this.handleWeekNav(1)} class="nav-btn" part="lc-calendar-nav-btn lc-calendar-nav-btn-next">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </button>
          </div>
        `:null}
        ${s.map(o=>{let i=Oe(o),a={date:o,day:o.getDate(),isCurrentMonth:!0,isToday:qa(o,t),events:e[i]||[]},c=this.selectedDate===i;return l`
            <div
              class="week-day"
              part="lc-calendar-week-day ${a.isToday?"lc-calendar-week-day-today":""} ${c?"lc-calendar-week-day-selected":""}"
              data-date=${i}
              @click=${()=>this.handleWeekDayClick(a)}
              @dragover=${r?d=>{d.preventDefault(),d.dataTransfer&&(d.dataTransfer.dropEffect="move")}:null}
              @drop=${r?d=>this._handleDayDrop(a,d):null}
            >
              <div class="week-day-label" part="lc-calendar-week-day-label">
                <span part="lc-calendar-day-number lc-calendar-week-day-number ${a.isToday?"lc-calendar-week-day-number-today":""}">${a.day}</span>
                <span part="lc-calendar-weekday-name">${o.toLocaleDateString(this.locale,{weekday:"long"})}</span>
              </div>
              <div class="week-events" part="lc-calendar-week-events">
                ${a.events.map(d=>l`
                    <div
                      class="week-event"
                      part="lc-calendar-week-event"
                      data-category="${d.category||""}"
                      @click=${u=>this.handleEventClick(d,u)}
                    >
                      ${this.renderEvent?this.renderEvent(d):l`
                              <div part="lc-calendar-week-event-card">
                                ${d.time?l`<span part="lc-calendar-week-event-time">${d.time}</span>`:null}
                                <span part="lc-calendar-week-event-title">${d.title}</span>
                              </div>
                            `}
                    </div>
                  `)}
              </div>
            </div>
          `})}
      </div>
    `},renderListView(e){let t=Object.keys(e).sort();return t.length===0?l`
        <div class="empty-state" part="lc-calendar-empty">
          <div class="empty-icon">📅</div>
          <p class="empty-text">${U("lc-calendar","noneScheduled")}</p>
        </div>
      `:l`
      <div class="list-view" part="lc-calendar-list">
        ${t.map(s=>{let n=e[s],r=Kv(s,this.locale);return l`
            <div class="list-section" part="lc-calendar-list-section">
              <h2 class="list-section-title" part="lc-calendar-list-section-title">${r}</h2>
              <div class="list-items">
                ${n.map(o=>l`
                    <div
                      @click=${i=>this.handleEventClick(o,i)}
                      class="list-item"
                      part="lc-calendar-list-item"
                      data-category="${o.category||""}"
                    >
                      ${o.image?l`<img
                            src="${o.image}"
                            alt="${o.title}"
                            class="list-item-image"
                            part="lc-calendar-list-item-image"
                          />`:null}
                      <div class="list-item-content" part="lc-calendar-list-item-content">
                        <div class="list-item-header">
                          <h3 class="list-item-title" part="lc-calendar-list-item-title">${o.title}</h3>
                          ${o.recurrenceParentId?l`<span class="recurring-badge" part="lc-calendar-recurring-badge">🔁</span>`:null}
                        </div>
                        <p class="list-item-meta" part="lc-calendar-list-item-meta">
                          ${o.time||""} ${o.venue||o.address?`\u2022 ${o.venue||o.address}`:""}
                        </p>
                        <slot name="list-item-extra" .event=${o}></slot>
                      </div>
                    </div>
                  `)}
              </div>
            </div>
          `})}
      </div>
    `},renderGridView(e){let t=Gv(this.currentYear,this.currentMonth,e),s=Yv(this.currentMonth,this.currentYear,this.locale),n=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];return l`
      <div class="grid-view" part="lc-calendar-grid-view">
        ${this.showNavigation?l`
          <div class="grid-header" part="lc-calendar-header">
            <button type="button"
              @click=${()=>this.handleNav(-1)}
              class="nav-btn"
              part="lc-calendar-nav-btn lc-calendar-nav-btn-prev"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                <polyline points="15 18 9 12 15 6"></polyline>
              </svg>
            </button>
            <h2 class="month-label" part="lc-calendar-month-label">${s}</h2>
            <button type="button"
              @click=${()=>this.handleNav(1)}
              class="nav-btn"
              part="lc-calendar-nav-btn lc-calendar-nav-btn-next"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </button>
          </div>
        `:null}

        ${this.showTodayButton?l`
          <button type="button"
            @click=${this.handleTodayClick.bind(this)}
            class="today-btn"
            part="lc-calendar-today-btn"
          >
            Jump to Today
          </button>
        `:null}

        <div class="grid-container" part="lc-calendar-grid">
          <div class="weekday-header" part="lc-calendar-weekday-header">
            ${n.map(r=>l`<div class="weekday" part="lc-calendar-weekday">${r}</div>`)}
          </div>
          <div class="days-grid" part="lc-calendar-days-grid">
            ${t.map(r=>{let o=this.selectedDate===Oe(r.date),i=r.events.length>0,a=!!this.onDayDrop;return l`
                <div
                  @click=${()=>this.handleDayClick(r)}
                  @dragover=${a?c=>{c.preventDefault(),c.dataTransfer&&(c.dataTransfer.dropEffect="move")}:null}
                  @drop=${a?c=>this._handleDayDrop(r,c):null}
                  class="day-cell ${r.isToday?"today":""} ${o?"selected":""} ${r.isCurrentMonth?"":"other-month"} ${i?"has-events":""}"
                  part="lc-calendar-day ${r.isToday?"lc-calendar-day-today":""} ${o?"lc-calendar-day-selected":""} ${r.isCurrentMonth?"":"lc-calendar-day-other-month"}"
                >
                  <span class="day-number" part="lc-calendar-day-number">${r.day}</span>
                  ${i?l`
                        <div class="day-events" part="lc-calendar-day-events">
                          ${r.events.slice(0,2).map(c=>this.renderEvent?this.renderEvent(c):l`
                                  <div
                                    class="event-indicator"
                                    part="lc-calendar-event"
                                    data-category="${c.category||""}"
                                  >
                                    ${c.title.length>12?c.title.substring(0,12)+"...":c.title}
                                  </div>
                                `)}
                          ${r.events.length>2?l`<div class="more-events" part="lc-calendar-more-events">+${r.events.length-2} more</div>`:null}
                        </div>
                      `:null}
                </div>
              `})}
          </div>
        </div>

        ${this.showDayPanel?this.renderDayDetailPanel():null}
      </div>
    `},renderDayDetailPanel(){let e=this.getEventsForSelectedDay(),s=po(this.selectedDate).toLocaleDateString(this.locale,{weekday:"long",month:"short",day:"numeric"}).toUpperCase();return l`
      <div
        @click=${this.handleClosePanel.bind(this)}
        class="panel-overlay"
        part="lc-calendar-panel-overlay"
        style="animation: fadeIn 0.2s ease-out;"
      ></div>
      <div class="day-panel" part="lc-calendar-panel" style="animation: slideUp 0.3s ease-out;">
        <div class="panel-header" part="lc-calendar-panel-header">
          <h3 class="panel-title" part="lc-calendar-panel-title">${s}</h3>
          <button type="button"
            @click=${this.handleClosePanel.bind(this)}
            class="panel-close"
            part="lc-calendar-panel-close"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
        <div class="panel-content" part="lc-calendar-panel-content">
          ${e.length===0?l`<p class="panel-empty" part="lc-calendar-panel-empty">${U("lc-calendar","noneThisDay")}</p>`:e.map(n=>l`
                  <div
                    @click=${r=>this.handleEventClick(n,r)}
                    class="panel-item"
                    part="lc-calendar-panel-item"
                    data-category="${n.category||""}"
                  >
                    ${n.image?l`<img
                          src="${n.image}"
                          alt="${n.title}"
                          class="panel-item-image"
                          part="lc-calendar-panel-item-image"
                        />`:null}
                    <div class="panel-item-content" part="lc-calendar-panel-item-content">
                      <div class="panel-item-header">
                        <h4 class="panel-item-title" part="lc-calendar-panel-item-title">${n.title}</h4>
                        ${n.recurrenceParentId?l`<span class="recurring-badge" part="lc-calendar-recurring-badge">🔁</span>`:null}
                      </div>
                      <p class="panel-item-meta" part="lc-calendar-panel-item-meta">
                        ${n.time||""} ${n.venue||n.address?`\u2022 ${n.venue||n.address}`:""}
                      </p>
                    </div>
                  </div>
                `)}
        </div>
      </div>
    `}});var Km=T({tag:"lc-container",style:!0,props:{padding:p.string({defaultValue:"md",enum:["none","sm","md","lg"]}),overflow:p.string({enum:["visible","hidden","auto","scroll"]}),variant:p.string({enum:["default","filled","outlined","elevated"]})}});var Ym=T({tag:"lc-device",props:{device:p.string({defaultValue:"iphone",enum:["iphone","android","ipad","desktop"]}),width:"375px",height:"812px",scale:"1",showNotch:!0,showControls:!0},style:!0,updated(){this.style.setProperty("--device-width",this.width),this.style.setProperty("--device-height",this.height),this.style.setProperty("--device-scale",this.scale)},render(){return l`

      <div part="lc-device-container" class="device-container">
        <div part="lc-device-screen" class="device-screen">
          ${this.showNotch&&this.device==="iphone"?l`<div part="lc-device-notch" class="device-notch"></div>`:""}

          <slot></slot>

          ${this.showControls&&this.device==="iphone"?l`<div part="lc-device-home-indicator" class="device-home-indicator"></div>`:""}
        </div>
      </div>
    `}});var Gm=T({tag:"lc-draggable",style:!0,props:{"dragged-id":p.string(),handle:"",target:p.string(),onDragged:p.function(),_lastDownTarget:p.object({reactive:!1,defaultValue:null})},connected(){this.setAttribute("draggable","true");let e=(s=>this.handleDragStart(s)),t=(s=>this.handleDragEnd(s));if(this.addEventListener("dragstart",e),this.addEventListener("dragend",t),this.$own(()=>{this.removeEventListener("dragstart",e),this.removeEventListener("dragend",t)}),this.handle){let s=(n=>{this._lastDownTarget=n.target});this.addEventListener("mousedown",s,!0),this.$own(()=>this.removeEventListener("mousedown",s,!0))}},handleDragStart(e){if(this.handle){let t=this.querySelector(this.handle);if(!t||!this._lastDownTarget||!t.contains(this._lastDownTarget))return void e.preventDefault()}e.stopPropagation(),this.classList.add("dragging"),e.dataTransfer.setData("text/plain",this["dragged-id"]||""),e.dataTransfer.effectAllowed="move"},handleDragEnd(e){this.classList.remove("dragging"),this._lastDownTarget=null}});var Qm=T({tag:"lc-droparea",style:!0,props:{_dropIndex:p.number({reactive:!1,defaultValue:-1}),onDropped:p.function(),"droparea-id":p.string(),orderable:!1,direction:"vertical"},connected(){this._dropIndex=-1;let e=this.handleDragOver.bind(this),t=this.handleDrop.bind(this),s=this.handleDragEnter.bind(this),n=this.handleDragLeave.bind(this);this.addEventListener("dragover",e),this.addEventListener("drop",t),this.addEventListener("dragenter",s),this.addEventListener("dragleave",n),this.$own(()=>{this.removeEventListener("dragover",e),this.removeEventListener("drop",t),this.removeEventListener("dragenter",s),this.removeEventListener("dragleave",n)})},handleDragOver(e){e.preventDefault(),e.dataTransfer.dropEffect="move",this.classList.add("over"),this.orderable&&!e._handledByOrderable?(e._handledByOrderable=!0,this._updateDropIndex(this.direction==="horizontal"?e.clientX:e.clientY)):this.orderable&&this._hideIndicator()},handleDrop(e){e.preventDefault(),e.stopPropagation(),this.classList.remove("over"),this._hideIndicator();let t=e.dataTransfer.getData("text/plain"),s=this["droparea-id"],n={draggedId:t,targetId:s,event:e,droparea:this,...this.orderable?{index:this._dropIndex}:{}};this.onDropped&&this.onDropped(n),this._dropIndex=-1},handleDragEnter(e){e.preventDefault(),this.classList.add("over")},handleDragLeave(e){e.relatedTarget&&this.contains(e.relatedTarget)||(this.classList.remove("over"),this._hideIndicator())},_getOrderableChildren(){return[...this.children].filter(e=>e.tagName!=="STYLE"&&!e.classList.contains("drop-indicator-line"))},_updateDropIndex(e){let t=this._getOrderableChildren(),s=this.direction==="horizontal",n=t.length;for(let a=0;a<t.length;a++){let c=t[a].getBoundingClientRect();if(s){let d=c.left+c.width/2;if(e<d){n=a;break}}else{let d=c.top+c.height/2;if(e<d){n=a;break}}}this._dropIndex=n;let r=this.getBoundingClientRect(),o;if(t.length===0)o=4;else if(n<t.length){let a=t[n].getBoundingClientRect();o=s?a.left-r.left:a.top-r.top}else{let c=t[t.length-1].getBoundingClientRect();o=s?c.right-r.left:c.bottom-r.top}let i=s?"--drop-indicator-x":"--drop-indicator-y";this.style.setProperty(i,`${o}px`),this.setAttribute("data-dropping","")},_hideIndicator(){this.removeAttribute("data-dropping"),this.style.removeProperty("--drop-indicator-y"),this.style.removeProperty("--drop-indicator-x")}});var Jm=(e,t,s=["xs","sm","md","lg","xl","xxl"])=>{let n=It.breakpoint,r=s.indexOf(n);for(let o=r;o>=0;o--){let i=s[o],a=i==="xs"?t:`${t}-${i}`;if(e.hasAttribute(a))return e.getAttribute(a);if(e[a]!==void 0&&e[a]!==null)return e[a]}return null};var Xm=T({tag:"lc-grid",props:{columns:"auto-fit",minColumnWidth:"250px",cols:p.string(),rows:p.string(),gap:p.string({defaultValue:"md",enum:["none","xs","sm","md","lg","xl","2xl","3xl"]}),align:p.string({defaultValue:"stretch",enum:["start","center","end","stretch"]}),justify:p.string({defaultValue:"start",enum:["start","center","end","stretch"]}),_effectiveCols:p.string({attribute:!1}),_breakpoint:p.string({reactive:!1,defaultValue:""})},style:!0,connected(){this._breakpoint=It.breakpoint,this._updateResponsiveCols(),this.$own(It.subscribe(({breakpoint:e})=>{e!==this._breakpoint&&(this._breakpoint=e,this._updateResponsiveCols())}))},_updateResponsiveCols(){let e=Jm(this,"columns");this._effectiveCols=e?String(e):this.columns},render(){let e=this._effectiveCols||this.columns,t=[],s=/^\d+$/.test(e);this.cols?t.push(`--lc-grid-cols: repeat(${this.cols}, 1fr)`):s&&t.push(`--lc-grid-cols: repeat(${e}, 1fr)`),this.rows&&t.push(`--lc-grid-rows: ${this.rows}`),this.minColumnWidth&&t.push(`--lc-grid-min-column-width: ${this.minColumnWidth}`);let n=t.length>0?t.join("; "):"";return l`
      <div part="lc-grid-container" class="grid" style=${n}>
        <slot></slot>
      </div>
    `}});var Ha=/^[a-z][a-z0-9-]*$/,Qv=/stroke-width="[\d.]+"/g;var Jv=({body:e,width:t,height:s},{solid:n=!1,bold:r=!1}={})=>{let o=e.replaceAll("currentColor","#000"),i=n?o.replaceAll('fill="none"','fill="#000"'):o,a=r?i.replace(Qv,'stroke-width="2.5"'):i;return`data:image/svg+xml,${`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${t} ${s}">${a}</svg>`.replace(/\s+/g," ").replaceAll('"',"'").replaceAll("%","%25").replaceAll("#","%23").replaceAll("<","%3C").replaceAll(">","%3E")}`},Xv=({body:e})=>e.includes('fill="none"'),Zv=({body:e})=>/stroke-width="[\d.]+"/.test(e),Zm=(e,t,{solid:s=!1,bold:n=!1}={})=>{if(!Ha.test(e)||s&&!Xv(t)||n&&!Zv(t))return"";let r=`:where(.lc-icon,lc-icon)[name="${e}"]${s?"[solid]":""}${n?"[bold]":""}`,o=Jv(t,{solid:s,bold:n});return s||n?`${r}{--lc-icon-mask:url("${o}")}`:`${r}{--lc-icon-mask:url("${o}");--lc-icon-paint:currentColor}`};var eh=e=>/^\d+$/.test(String(e))?`:where(.lc-icon,lc-icon)[size="${e}"]{--lc-icon-size:${e}px}`:"";var Ka=e=>typeof e=="string"&&Ha.test(e),th=new Map,Ga=new Set,sh=new Set,En=null,mo="",nh=e=>`@layer light-components {
${e}
}`,rh=()=>{let e=globalThis.document;return En||!e||typeof CSSStyleSheet>"u"||(En=new CSSStyleSheet,e.adoptedStyleSheets=[...e.adoptedStyleSheets,En]),En};var ex=e=>{if(sh.has(e))return;let t=rh();t&&(sh.add(e),mo+=`${eh(e)}
`,t.replaceSync(nh(mo)))},tx=e=>{let t=th.get(e);return t||th.set(e,t=ps.load?ps.load(e):Promise.resolve(null)),t},Ya=new Set,sx=(e,t)=>{let s=globalThis.document;if(Ya.has(t)||!s||typeof getComputedStyle!="function"||typeof requestAnimationFrame!="function")return;let n=()=>requestAnimationFrame(()=>{!e.isConnected||e.name!==t||Ya.has(t)||ps.load||getComputedStyle(e).getPropertyValue("--lc-icon-mask").trim()===""&&(Ya.add(t),console.warn(`lc-icon "${t}" has no mask: no stylesheet on the page draws it and no icon loader is configured. In an app, write the name as a literal or list it in a module-level \`icons: [...]\` so the generation adds it.`))});s.readyState==="complete"?n():globalThis.addEventListener("load",n,{once:!0})},oh=(e,t)=>t?`${e}[${t}]`:e,ih=(e,t)=>["",...e?["solid"]:[],...t?["bold"]:[]],nx=async(e,t,s)=>{let n=await tx(e),r=rh();if(!n||!r)return;let o="";for(let i of ih(t,s)){let a=oh(e,i);if(Ga.has(a))continue;Ga.add(a);let c=Zm(e,n,{solid:i==="solid",bold:i==="bold"});c&&(o+=`${c}
`)}o&&(mo+=o,r.replaceSync(nh(mo)))},ah=T({tag:"lc-icon",style:!0,props:{name:p.string(),solid:p.boolean(),bold:p.boolean(),size:p.string(),color:p.string({enum:["primary","secondary","success","danger","warning","info","inverse"]})},getIcon(e,t=!1,s=!1){if(Ka(e)&&!ps.load&&sx(this,e),!(!Ka(e)||!ps.load||ih(t,s).every(n=>Ga.has(oh(e,n)))))return Ul(nx(e,t,s),"icon").then(()=>{this.isConnected&&this.$requestUpdate()},n=>console.error(`Error drawing icon: ${e}`,n))},willUpdate({changedProps:e}){if(this.applyNumericSize(),e.has("name")||e.has("solid")||e.has("bold"))return this.getIcon(this.name,this.solid,this.bold)},connected(){return this.applyNumericSize(),this.getIcon(this.name,this.solid,this.bold)},applyNumericSize(){this.size&&/^\d+$/.test(this.size)&&ex(this.size)},render(){return this.name&&!Ka(this.name)?this.name:null}});var lh=T({tag:"lc-alert",icons:["circle-check","circle-x","triangle-alert","info","sticky-note","lightbulb"],style:!0,props:{variant:p.string({defaultValue:"default",enum:["default","success","warning","error","info","note","tip"]}),icon:"",title:""},_getIcon(e){let t={success:"circle-check",error:"circle-x",warning:"triangle-alert",info:"info",note:"sticky-note",tip:"lightbulb",default:"info"};return this.icon||t[e]||t.default},render(){return l`
			<div part="lc-alert-alert" class="alert alert-${this.variant}" role="alert">
				<div part="lc-alert-icon" class="alert-icon">
					<lc-icon name=${this._getIcon(this.variant)}></lc-icon>
				</div>
				<div part="lc-alert-content" class="alert-content">
					${this.title?l`<div part="lc-alert-title" class="alert-title">${this.title}</div>`:""}
					<slot></slot>
				</div>
			</div>
		`}});var ch=8,dh=T({tag:"lc-avatar",props:{src:p.string(),name:p.string(),seed:p.string(),size:p.string({defaultValue:"md",enum:["xs","sm","md","lg","xl"]}),shape:p.string({defaultValue:"circle",enum:["circle","square","rounded"]}),status:p.string({enum:["online","offline","busy","away"]}),ring:p.string({defaultValue:"",enum:["","muted","primary","secondary","highlight","bar"]}),icon:"user",_failed:p.boolean({attribute:!1,defaultValue:!1})},style:!0,willUpdate({changedProps:e}){e.has("src")&&(this._failed=!1)},updated({changedProps:e}){if(!(e.has("seed")||e.has("name")||e.has("src")||e.has("_failed")))return;let t=this.seed||this.name;if(!t||this.src&&!this._failed)return this.style.removeProperty("--lc-avatar-fill");let s=[...String(t)].reduce((r,o)=>r+o.charCodeAt(0),0)%ch,n=Math.round(s*360/ch);this.style.setProperty("--lc-avatar-fill",`var(--lc-avatar-swatch-${s}, hsl(${n} 60% 85%))`)},getInitials(e){if(!e)return null;let t=e.trim().split(/\s+/);return t.length===1?t[0].substring(0,2).toUpperCase():(t[0][0]+t[t.length-1][0]).toUpperCase()},render(){let e=this.getInitials(this.name);return l`
      ${this.src&&!this._failed?l`<img src="${this.src}" alt="${this.name||U("lc-avatar","alt")}" @error=${()=>{this._failed=!0}} />`:e?l`<span class="initials">${e}</span>`:l`<lc-icon name=${this.icon}></lc-icon>`}
      ${this.status?l`<span class="status status--${this.status}"></span>`:""}
    `}});var uh=T({tag:"lc-card",extends:"lc-container",style:!0,props:{padding:p.string({defaultValue:"sm",enum:["none","xs","sm","md","lg"]}),borderWidth:p.string({defaultValue:"1",enum:["none","0","1","2","3"]}),borderStyle:p.string({defaultValue:"solid",enum:["solid","dashed","dotted"]}),shadow:p.string({defaultValue:"none",enum:["none","sm","md","lg"]}),hover:!1,gap:p.string({defaultValue:"md",enum:["none","xs","sm","md","lg","xl"]}),href:"",icon:p.string(),heading:p.string(),ariaLabel:p.string()},_click(e){if(!this.href)return;let t=e.composedPath(),s=this.querySelector(":scope > a[part~=lc-card-link]"),n=s?t.indexOf(s):-1;if(t.slice(0,n===-1?t.length:n).some(o=>o instanceof Element&&o.matches("button, a[href], lc-button, input, select, textarea, label, [role=button]")))return void e.preventDefault();Xe.click(e)},render(){let e=l`
      ${this.heading||this.icon?l`<div part="lc-card-header lc-card-header-row">
              ${this.icon?l`<span part="lc-card-icon"><lc-icon name=${this.icon} size="14"></lc-icon></span>`:P}
              ${this.heading?l`<span part="lc-card-heading">${this.heading}</span>`:P}
              <span part="lc-card-header-spacer"></span>
              <div part="lc-card-actions"><slot name="actions"></slot></div>
            </div>`:l`<slot name="header" part="lc-card-header"></slot>`}
      <slot part="lc-card-body"><slot></slot></slot>

      <slot part="lc-card-footer" name="footer"></slot>
    `;return this.href?l`<a part="lc-card-link" href=${Xe.href(this.href)} aria-label=${this.ariaLabel||P} @click=${t=>this._click(t)}>${e}</a>`:e}});var ph={sm:22,md:30,lg:40},mh=T({tag:"lc-empty-state",style:!0,props:{icon:"",title:"",description:"",size:p.string({defaultValue:"md",enum:["sm","md","lg"]})},render(){return l`
      <div part="lc-empty-state-root" class="empty-state empty-state-${this.size}">
        ${this.icon?l`<div part="lc-empty-state-icon" class="empty-state-icon"><lc-icon name=${this.icon} size=${ph[this.size]||ph.md}></lc-icon></div>`:P}
        ${this.title?l`<div part="lc-empty-state-title" class="empty-state-title">${this.title}</div>`:P}
        ${this.description?l`<div part="lc-empty-state-description" class="empty-state-description">${this.description}</div>`:P}
        <div part="lc-empty-state-actions" class="empty-state-actions"><slot></slot></div>
      </div>
    `}});var hh=T({tag:"lc-join",props:{orientation:p.string({defaultValue:"horizontal",enum:["horizontal","vertical"]})},style:!0});var fh=T({tag:"lc-kanban",style:!0,props:{rows:p.array({defaultValue:[]}),columns:p.array({defaultValue:[]}),groupByField:"section",addable:!1,nestable:!1,addPlaceholder:"",onMove:p.function(),onAdd:p.function(),onSelect:p.function(),renderItem:p.function(),renderColumnActions:p.function(),newTitles:p.object({defaultValue:{}}),dropTarget:p.object({defaultValue:null})},_resolvedColumns(){if(this.columns.length)return this.columns;let e=new Set;for(let t of this.rows||[]){let s=t?.[this.groupByField];s!=null&&e.add(String(s))}return[...e].map(t=>({name:t}))},_rowsForColumn(e){return(this.rows||[]).filter(t=>String(t[this.groupByField]??"")===e)},_handleColumnDrop(e,t){if(e.defaultPrevented)return;let s=e.dataTransfer?.getData("text/plain");s&&(this.dropTarget=null,this.onMove?.(s,t,{beforeId:null,afterId:null,nestUnderId:null}))},_handleCardDragOver(e,t,s){e.preventDefault(),e.stopPropagation(),e.dataTransfer&&(e.dataTransfer.dropEffect="move");let n=e.currentTarget.getBoundingClientRect(),o=(e.clientY-n.top)/n.height,i;this.nestable&&o>=.33&&o<=.67?i="on":o<.5?i="above":i="below";let a=String(t);(this.dropTarget?.cardId!==a||this.dropTarget?.zone!==i||this.dropTarget?.column!==s)&&(this.dropTarget={cardId:a,zone:i,column:s})},_handleCardDragLeave(e,t){e.relatedTarget&&e.currentTarget.contains(e.relatedTarget)||this.dropTarget?.cardId===String(t)&&(this.dropTarget=null)},_handleCardDrop(e,t,s){e.preventDefault(),e.stopPropagation();let n=e.dataTransfer?.getData("text/plain"),r=this.dropTarget?.zone||"below";this.dropTarget=null,n&&(String(t)===n&&r!=="on"||this.onMove?.(n,s,{beforeId:r==="above"?t:null,afterId:r==="below"?t:null,nestUnderId:r==="on"?t:null}))},_submitAdd(e){let t=(this.newTitles[e]||"").trim();t&&(this.onAdd?.(e,t),this.newTitles={...this.newTitles,[e]:""})},_defaultCard(e){let t=e.title||e.name||`#${e.id}`;return l`
      <lc-card class="lc-kanban-card" hover @click=${()=>this.onSelect?.(e)}>
        <span>${t}</span>
      </lc-card>
    `},_cardWrapperClass(e,t){let s=this.dropTarget;return!s||s.cardId!==String(e)||s.column!==t?"lc-kanban-card-wrapper":`lc-kanban-card-wrapper drop-${s.zone}`},render(){let e=this._resolvedColumns();return l`
      <div class="lc-kanban">
        ${e.map(t=>{let s=this._rowsForColumn(t.name);return l`
            <div
              class="lc-kanban-column"
              style=${t.color?`--column-accent: ${t.color}`:""}
            >
              <div class="lc-kanban-header">
                ${t.icon?l`<lc-icon name=${t.icon} size="14"></lc-icon>`:""}
                <span>${t.label||t.name}</span>
                <span class="lc-kanban-count">${s.length}</span>
                ${this.renderColumnActions?l`<span class="lc-kanban-actions">${this.renderColumnActions(t)}</span>`:""}
              </div>
              <lc-droparea
                droparea-id=${t.name}
                class="lc-kanban-body"
                .ondrop=${n=>this._handleColumnDrop(n,t.name)}
              >
                ${s.map(n=>l`
                    <lc-draggable
                      dragged-id=${n.id}
                      class=${this._cardWrapperClass(n.id,t.name)}
                      @dragover=${r=>this._handleCardDragOver(r,n.id,t.name)}
                      @dragleave=${r=>this._handleCardDragLeave(r,n.id)}
                      @drop=${r=>this._handleCardDrop(r,n.id,t.name)}
                    >
                      ${this.renderItem?this.renderItem(n):this._defaultCard(n)}
                    </lc-draggable>
                  `)}
              </lc-droparea>
              ${this.addable?l`
                    <div class="lc-kanban-footer">
                      <lc-icon name="plus" size="12"></lc-icon>
                      <input
                        type="text"
                        placeholder=${this.addPlaceholder||U("lc-kanban","addPlaceholder")}
                        .value=${this.newTitles[t.name]||""}
                        @input=${n=>{this.newTitles={...this.newTitles,[t.name]:n.target.value}}}
                        @keydown=${n=>{n.key==="Enter"&&this._submitAdd(t.name)}}
                      />
                    </div>
                  `:""}
            </div>
          `})}
      </div>
    `}});var gh=T({tag:"lc-label",props:{for:p.string(),text:p.string(),required:!1,inline:!1},style:!0,render(){return l`
      <label class="label" for=${this.for||""}>${this.text}${this.required?l`<span class="label-required">*</span>`:""}</label>
    `}});var yh=null,wh=e=>{yh=e},bh=new Map,vh=e=>{let t=yh,s=globalThis.customElements;if(t===null||s===void 0)return null;let n=e.filter(r=>s.get(r)===void 0);return n.length===0?null:Promise.all(n.map(r=>{let o=bh.get(r);if(o!==void 0)return o;let i=t(r);return bh.set(r,i),i})).then(()=>{})};var Qa="lc-form",xh="lc-input, lc-select, lc-textarea, lc-checkbox, lc-switch, lc-file-upload",Dn=(e,t,s)=>{t.includes(".")||t.includes("[")?Xu(e,t,s):e[t]=s},ho=e=>String(e).padStart(2,"0"),rx=/^\d{4}-\d{2}-\d{2}$/,ox=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/,$h=(e,t=!1)=>{if(typeof e=="string"){if(rx.test(e))return t?`${e}T00:00`:e;if(ox.test(e)&&!/[Zz]|[+-]\d{2}:?\d{2}$/.test(e))return t?e.slice(0,16):e.slice(0,10)}let s=new Date(e);if(Number.isNaN(s.getTime()))return e;let n=`${s.getFullYear()}-${ho(s.getMonth()+1)}-${ho(s.getDate())}`;return t?`${n}T${ho(s.getHours())}:${ho(s.getMinutes())}`:n},kh=T({tag:"lc-form",style:!0,props:{fields:p.array({defaultValue:[]}),data:p.object({defaultValue:{}}),loading:!1,typeHandlers:p.object({attribute:!1,defaultValue:{}}),errors:p.object({defaultValue:{}}),layout:p.string({defaultValue:"grid",enum:["grid","stacked"]}),_options:p.object({attribute:!1,defaultValue:()=>({})}),_loads:p.object({reactive:!1,defaultValue:()=>new Map}),_refusing:p.boolean({reactive:!1,defaultValue:!1}),_pendingControls:p.boolean({reactive:!1,defaultValue:!1}),_controlLoad:p.number({reactive:!1,defaultValue:0})},events:{"field-change":p.object({name:p.string(),value:p.any(),values:p.object()}),"form-invalid":p.object({errors:p.object()}),"form-submit":p.object()},connected(){for(let s of this.fields||[])s.loadOptions&&this.loadFieldOptions(s);let e=s=>this._onControlEdit(s),t=s=>this._onControlInvalid(s);this.addEventListener("input",e,!0),this.addEventListener("change",e,!0),this.addEventListener("invalid",t,!0),this.$own(()=>{this.removeEventListener("input",e,!0),this.removeEventListener("change",e,!0),this.removeEventListener("invalid",t,!0)}),this._syncControls()},updated({changedProps:e}={changedProps:new Map}){e.has("fields")&&this._syncControls()},async _syncControls(){let e=++this._controlLoad,t=vh([...tp(this.fields||[])]);if(t===null){this._pendingControls&&(this._pendingControls=!1,this.$requestUpdate());return}this._pendingControls||(this._pendingControls=!0,this.$requestUpdate()),await t.catch(()=>{}),this._controlLoad===e&&(this._pendingControls=!1,this.$requestUpdate())},_onControlInvalid(e){let t=e.target,s=t?.getAttribute?.("name")||t?.name;if(!s)return;let n=this.getFieldConfig(s);n.name&&(this.errors={...this.errors,[s]:t.validationMessage||U(Qa,"required",{label:n.label||s})},!this._refusing&&(this._refusing=!0,queueMicrotask(()=>{this._refusing=!1,this.$emit("form-invalid",{errors:this.errors})})))},setErrors(e){this.errors=e?{...e}:{}},clearErrors(){this.errors={}},validate(){let e=this.collectFormData(),t={};for(let s of this.visibleFields()){if(!s.required)continue;let n=e[s.name];(n==null||n===""||Array.isArray(n)&&n.length===0)&&(t[s.name]=U(Qa,"required",{label:s.label||s.name}))}return t},submit(){let e=this.querySelector("form");return e?(e.requestSubmit(),Object.keys(this.errors).length===0):!1},getFormControls(){return this.querySelectorAll(`${xh}, input, select, textarea`)},getFieldConfig(e){return this.fields.find(t=>t.name===e)||{}},isFieldVisible(e,t){let{visibleIf:s}=e;if(!s)return!0;let n=t??this.data;return typeof s=="function"?!!s(n):!!n[s]},visibleFields(){return(this.fields||[]).filter(e=>this.isFieldVisible(e))},_fieldChanged(e,t){this.data={...this.data,[e.name]:t},this.$emit("field-change",{name:e.name,value:t,values:this.data}),this._reloadDependents(e.name)},_reloadDependents(e){for(let t of this.fields||[]){let s=t.dependsOn;!s||!(Array.isArray(s)?s:[s]).includes(e)||(this.data[t.name]!==void 0&&this.data[t.name]!==""&&(this.data={...this.data,[t.name]:Array.isArray(this.data[t.name])?[]:""}),this.loadFieldOptions(t))}},async loadFieldOptions(e){if(!e.loadOptions)return;let t=(this._loads.get(e.name)??0)+1;this._loads.set(e.name,t);let s=this._options[e.name]?.options??[];this._options={...this._options,[e.name]:{loading:!0,options:s,error:""}};try{let n=await e.loadOptions(this.data);if(this._loads.get(e.name)!==t)return;this._options={...this._options,[e.name]:{loading:!1,options:n||[],error:""}}}catch(n){if(this._loads.get(e.name)!==t)return;this._options={...this._options,[e.name]:{loading:!1,options:[],error:n instanceof Error?n.message:U(Qa,"loadFailed")}}}},_withOptions(e,t){if(!e.loadOptions)return e;let s=this._options[e.name],n=s?.options??[],r=Array.isArray(t)?t:t===""||t==null?[]:[t],o=new Set(n.map(a=>typeof a=="object"?a.value:a)),i=r.filter(a=>!o.has(a)).map(a=>({value:a,label:String(a)}));return{...e,options:[...n,...i],disabled:e.disabled||!!s?.loading,...s?.error?{help:s.error}:{}}},collectFormData(){let e=this.getFormControls(),t={},s=new Set(this.visibleFields().map(n=>n.name));for(let n of this.fields||[])s.has(n.name)&&(n.cmsType||n.type==="object"||n.type==="array"||this.typeHandlers[n.type]?.render)&&this.data[n.name]!==void 0&&(t[n.name]=this.data[n.name]);return e.forEach(n=>{let r=n.closest(xh);if(r&&r!==n)return;let o=n.getAttribute("name")||n.name;if(!o||!s.has(o))return;let i=n.tagName.toLowerCase(),a=this.getFieldConfig(o);if(i==="lc-checkbox"||i==="lc-switch"||n.type==="checkbox"){Dn(t,o,n.checked===!0);return}if(n.type==="number"||n.getAttribute("type")==="number"){let u=n.value;Dn(t,o,u!==""&&u!==null&&u!==void 0?parseFloat(String(u)):null);return}if(i==="lc-file-upload"){Dn(t,o,n.value??(a.type==="files"?[]:null));return}if(n.multiple||n.hasAttribute("multiple")||a.type==="multi-select"){let u=n.value;Dn(t,o,Array.isArray(u)?u:u&&u!==""?[u]:[]);return}let d=n.value;Dn(t,o,d===""||d===void 0?null:d)}),t},serialize(e){let t={...e};for(let s of this.fields||[]){let n=t[s.name];if(n!=null&&!(s.type==="file"||s.type==="files")){if(this.typeHandlers[s.type]){t[s.name]=this.typeHandlers[s.type].serialize?.(n,s)??n;continue}switch(s.type){case"json":if(typeof n=="string")try{t[s.name]=JSON.parse(n)}catch{}break;case"textarea":if(s.name.includes("json")||typeof s.defaultValue=="object")try{t[s.name]=JSON.parse(n)}catch{}break;case"number":typeof n=="string"&&(t[s.name]=n===""?null:parseFloat(n)||0);break;case"switch":case"checkbox":typeof n=="string"&&(t[s.name]=n==="true"||n==="1");break}}}return t},deserialize(e){let t={...e};for(let s of this.fields||[]){let n=t[s.name];if(n!==void 0){if(this.typeHandlers[s.type]){t[s.name]=this.typeHandlers[s.type].deserialize?.(n,s)??n;continue}switch(s.type){case"json":typeof n!="string"&&(t[s.name]=JSON.stringify(n,null,2));break;case"textarea":(Array.isArray(n)||typeof n=="object"&&n!==null)&&(t[s.name]=JSON.stringify(n,null,2));break;case"date":n&&(t[s.name]=$h(n));break;case"datetime-local":n&&(t[s.name]=$h(n,!0));break}}}return t},_onControlEdit(e){let t=e.target,s=t?.getAttribute?.("name")||t?.name;!s||!this.getFieldConfig(s).name||queueMicrotask(()=>this._announceEdit(s))},_announceEdit(e){if(!this.isConnected)return;let t=this.collectFormData()[e];t!==this.data[e]&&this._fieldChanged(this.getFieldConfig(e),t)},_handleSubmit(e){e.preventDefault(),e.stopPropagation();let t=this.validate();if(Object.keys(t).length){this.setErrors(t),this.$emit("form-invalid",{errors:t});return}this.errors={};let s=this.collectFormData(),n=this.serialize(s);this.$emit("form-submit",n)},renderField(e,t){let s=this.typeHandlers[e.type]?.render;if(s)return s(e,t,o=>this._fieldChanged(e,o));let r=e.type==="object"||e.type==="array"||!!(e.cmsType&&ep(e.cmsType))?o=>this._fieldChanged(e,o):()=>queueMicrotask(()=>this._announceEdit(e.name));return Br(e,t,r,l)},render(){let e=this.deserialize(this.data||{}),t=Object.fromEntries(Object.entries(this.errors).map(([s,n])=>[qr(s),String(n)]));return l`
      <form @submit=${this._handleSubmit}>
        ${this._pendingControls?"":this.visibleFields().map(s=>{let n=e[s.name],r={...this._withOptions(s,n),errors:t},o=t[qr(r.name)],i=r.help||r.description;return l`
            <div class="form-field ${r.class||""} ${o?"has-error":""}">
              ${r.label&&!np(r)?l`<lc-label text=${r.label} ?required=${r.required}></lc-label>`:""}
              ${this.renderField(r,n)}
              ${i?l`<small class="form-hint">${i}</small>`:""}
              ${o?l`<span class="form-error" role="alert">${o}</span>`:""}
            </div>
          `})}
        <slot></slot>
      </form>
    `}});var _h=T({mixins:[bs],tag:"lc-input",props:{type:p.string({defaultValue:"text",enum:["text","email","tel","url","search","password","number","date","datetime-local","time","month","week","color"]}),inputmode:p.string(),min:p.any({defaultValue:null}),max:p.any({defaultValue:null}),step:p.any({defaultValue:null}),prefix:"",ariaLabel:p.string()},style:!0,handleInput(e){e.stopPropagation(),this.value=e.target.value,this.$emit("input",{value:this.value})},handleChange(e){e.stopPropagation(),this.value=e.target.value,this.$emit("change",{value:this.value})},render(){let e=this.getInputId(),t=l`<input
        id=${e}
        name=${this.name||this.id||P}
        class="input"
        type=${this.type}
        aria-label=${this.label?P:this.ariaLabel||P}
        inputmode=${this.inputmode||P}
        autocomplete=${this.autocomplete||P}
        autocapitalize=${this.autocapitalize||P}
        .value=${this.value??""}
        placeholder=${this.placeholder}
        min=${this.min??P}
        max=${this.max??P}
        step=${this.step??P}
        ?disabled=${this.disabled}
        ?readonly=${this.readonly}
        ?required=${this.required}
        @input=${this.handleInput.bind(this)}
        @change=${this.handleChange.bind(this)}
      />`;return l`
      ${this.label?l`<lc-label for=${e} text=${this.label} ?required=${this.required}></lc-label>`:""}
      ${this.prefix?l`<span class="input-affixed" style=${`--lc-input-prefix-chars:${[...this.prefix].length}`}><span class="input-prefix" aria-hidden="true">${this.prefix}</span>${t}</span>`:t}
    `}});var Sh=T({tag:"lc-list-row",style:!0,props:{href:"",icon:"",iconSize:"18",label:"",hint:"",meta:"",chevron:!1,flat:!1,unread:!1,wrap:!1,size:p.string({defaultValue:"md",enum:["sm","md","lg"]}),disabled:!1,selected:p.boolean(),static:!1},events:{select:p.any()},_click(e){if(this.disabled)return void e.preventDefault();this.href&&Xe.click(e),this.$emit("select",{href:this.href})},render(){let e=l`
      <slot name="leading">
        ${this.icon?l`<span part="lc-list-row-badge"><lc-icon name=${this.icon} size=${this.iconSize}></lc-icon></span>`:""}
      </slot>
      <span part="lc-list-row-text">
        <slot name="label"><span part="lc-list-row-label">${this.label}</span></slot>
        ${this.hint?l`<span part="lc-list-row-hint">${this.hint}</span>`:""}
        ${this.wrap&&this.meta?l`<span part="lc-list-row-meta">${this.meta}</span>`:""}
      </span>
      <slot name="trailing">
        ${!this.wrap&&this.meta?l`<span part="lc-list-row-meta">${this.meta}</span>`:""}
        ${this.unread?l`<lc-badge part="lc-list-row-dot" dot></lc-badge>`:""}
        ${this.chevron?l`<lc-icon part="lc-list-row-chevron" name="chevron-right" size="17"></lc-icon>`:""}
      </slot>`;return this.static?l`<div part="lc-list-row-row" aria-current=${this.selected?"true":P}>${e}</div>`:this.href?l`<a part="lc-list-row-row" href=${Xe.href(this.href)} aria-current=${this.selected?"true":P} @click=${t=>this._click(t)}>${e}</a>`:l`<button part="lc-list-row-row" type="button" ?disabled=${this.disabled} aria-current=${this.selected?"true":P} @click=${t=>this._click(t)}>${e}</button>`}});var Ah=T({tag:"lc-media-card",style:!0,props:{src:p.string(),alt:p.string(),aspect:"4/5",scrim:!0,closable:!1,_hasBody:p.boolean({attribute:!1})},events:{close:p.object({})},_onBodyChange(e){let t=e.target;this._hasBody=[...t.childNodes].some(s=>s.nodeType===Node.ELEMENT_NODE||(s.textContent??"").trim()!=="")},_close(e){e.stopPropagation(),this.$emit("close",{})},render(){return l`
      <div part="lc-media-card-media" class="media" style="aspect-ratio:${this.aspect}">
        ${this.src?l`<img part="lc-media-card-image" src=${this.src} alt=${this.alt||""} loading="lazy" />`:P}
        ${this.scrim?l`<div part="lc-media-card-scrim" class="scrim"></div>`:P}
        <div part="lc-media-card-top" class="top"><slot name="top"></slot></div>
        ${this.closable?l`<button
              type="button"
              part="lc-media-card-close"
              class="close"
              aria-label=${U("lc-media-card","close",{label:this.alt})}
              @click=${this._close}
            ><lc-icon name="x" size="xs"></lc-icon></button>`:P}
        <div part="lc-media-card-bottom" class="bottom"><slot name="bottom"></slot></div>
      </div>
      <div part="lc-media-card-body" class="body" ?hidden=${!this._hasBody}><slot @slotchange=${e=>this._onBodyChange(e)}></slot></div>
    `}});var ix=0,Ih=!1,ax=e=>{if(e.key!=="Escape")return;let t=Le.stack.value.at(-1);t?.dismissible&&(e.preventDefault(),e.stopPropagation(),t.dismiss?.())},Th=()=>{document.body.style.overflow=Le.stack.value.some(e=>e.lockScroll)?"hidden":""},Le={stack:Je([]),open(e,{dismiss:t,dismissible:s=!0,lockScroll:n=!1,restoreFocus:r=!0}={}){Ih||(document.addEventListener("keydown",ax,!0),Ih=!0);let o=document.activeElement,i=r&&o instanceof HTMLElement?o:null,a=`ov${ix+=1}`;return Le.stack.value=[...Le.stack.value,{id:a,host:e,dismiss:t,dismissible:s,lockScroll:n,opener:i}],Th(),a},close(e){let t=Le.stack.value.find(s=>s.id===e);t&&(Le.stack.value=Le.stack.value.filter(s=>s.id!==e),Th(),t.opener?.isConnected&&t.opener.focus())},isTop(e){return!!e&&Le.stack.value.at(-1)?.id===e},closeTop(){Le.close(Le.stack.value.at(-1)?.id??null)}};var Eh=({prop:e="open",lockScroll:t=!1,restoreFocus:s=!0,dismissible:n}={})=>cs({props:{_overlayId:p.string({attribute:!1,defaultValue:null})},updated({changedProps:r}){if(!r.has(e))return;let o=this;this[e]&&!this._overlayId?this._overlayId=Le.open(this,{lockScroll:t,restoreFocus:s,dismissible:n??typeof o.onEscape=="function",dismiss:()=>o.onEscape?.()}):!this[e]&&this._overlayId&&(Le.close(this._overlayId),this._overlayId=null)},disconnected(){this._overlayId&&(Le.close(this._overlayId),this._overlayId=null)}});var Dh=T({mixins:[Eh({dismissible:!1,restoreFocus:!1})],tag:"lc-modal",props:{open:!1,closeOnEscape:!0,closeOnBackdropClick:!0,size:p.string({defaultValue:"md",enum:["sm","md","lg","xl"]}),variant:p.string({defaultValue:"default",enum:["default","media","sheet"]}),caption:"",dialog:p.object({reactive:!1,defaultValue:null})},style:!0,firstUpdated(){let e=this.querySelector("dialog");if(this.dialog=e,!!e){e.addEventListener("close",()=>{e.open||!this.open||(this.open=!1,this.$emit("modal-close",{returnValue:e.returnValue}))}),e.addEventListener("cancel",t=>{this.closeOnEscape?this.$emit("modal-cancel"):t.preventDefault()}),e.addEventListener("click",t=>{if(this.closeOnBackdropClick&&t.target===e){let s=e.getBoundingClientRect();s.top<=t.clientY&&t.clientY<=s.top+s.height&&s.left<=t.clientX&&t.clientX<=s.left+s.width||this.close()}});for(let t of this.querySelectorAll("[data-close]"))t.addEventListener("click",()=>this.close())}},updated({changedProps:e}){e.has("open")&&this.dialog&&(this.open&&!this.dialog.open?this.showModal():!this.open&&this.dialog.open&&this.dialog.close())},showModal(){this.dialog&&!this.dialog.open&&(this.dialog.showModal(),this.open=!0,this.$emit("modal-open"))},show(){this.dialog&&!this.dialog.open&&(this.dialog.show(),this.open=!0,this.$emit("modal-open"))},close(e){this.dialog?.open&&(this.dialog.close(e),this.open=!1,this.$emit("modal-close",{returnValue:this.dialog.returnValue}))},render(){return l`
      <slot name="trigger" @click=${this.showModal.bind(this)}></slot>
      <dialog part="lc-modal-dialog">
        <div part="lc-modal-header" class="modal-header">
          <slot name="header"></slot>
          <button type="button"
            part="lc-modal-close-button"
            class="modal-close-button"
            @click=${()=>this.close()}
            aria-label=${U("lc-modal","close")}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
        <div part="lc-modal-body" class="modal-body">
          <slot></slot>
        </div>
        <slot part="lc-modal-footer" class="modal-footer" name="footer"></slot>
        ${this.caption?l`<div part="lc-modal-caption">${this.caption}</div>`:""}
      </dialog>
    `}});var Oh=T({tag:"lc-pie-chart",style:!0,props:{data:p.array({defaultValue:[]}),size:200,donut:!1,donutWidth:40,showLabels:!1,showLegend:!0,centerLabel:p.string(),centerSub:p.string()},_colors:["var(--color-primary)","var(--color-secondary)","var(--color-success)","var(--color-warning)","var(--color-danger)","var(--color-info, #3b82f6)","#8b5cf6","#ec4899","#14b8a6","#f97316"],render(){if(!this.data||this.data.length===0)return l`<div class="pie-chart-empty">${U("lc-chart","noData")}</div>`;let e=this.data.reduce((i,a)=>i+(a.value||0),0);if(e===0)return l`<div class="pie-chart-empty">${U("lc-chart","noData")}</div>`;let t=this.size/2,s=t-10,n=this.donut?s-this.donutWidth:0,r=-90,o=this.data.map((i,a)=>{let c=(i.value||0)/e,d=c*360,u=r,g=r+d;return r=g,{...i,percentage:c,startAngle:u,endAngle:g,color:i.color||this._colors[a%this._colors.length]}});return l`
			<div class="pie-chart">
				<div class="pie-figure">
				<svg
					class="pie-chart-svg"
					width="${this.size}"
					height="${this.size}"
					viewBox="0 0 ${this.size} ${this.size}"
				>
					${o.map(i=>{let a=this._createSlicePath(t,s,n,i.startAngle,i.endAngle);return Ks`
							<path
								class="pie-slice"
								d="${a}"
								fill="${i.color}"
							>
								<title>${i.label}: ${i.value} (${Math.round(i.percentage*100)}%)</title>
							</path>
						`})}

					${this.donut?Ks`
						<circle
							class="pie-center"
							cx="${t}"
							cy="${t}"
							r="${n-2}"
							fill="var(--color-surface)"
						></circle>
					`:""}
				</svg>
				${this.donut&&(this.centerLabel||this.centerSub)?l`
					<div class="pie-center-text" style="max-width:${Math.max(n*1.6,0)}px">
						${this.centerLabel?l`<span class="pie-center-label">${this.centerLabel}</span>`:""}
						${this.centerSub?l`<span class="pie-center-sub">${this.centerSub}</span>`:""}
					</div>
				`:""}
				</div>

				${this.showLegend?l`
					<div class="pie-legend">
						${o.map(i=>l`
							<div class="pie-legend-item">
								<span class="pie-legend-color" style="background: ${i.color}"></span>
								<span class="pie-legend-label">${i.label}</span>
								<span class="pie-legend-value">${Math.round(i.percentage*100)}%</span>
							</div>
						`)}
					</div>
				`:""}
			</div>
		`},_createSlicePath(e,t,s,n,r){let o=n*Math.PI/180,i=r*Math.PI/180,a=e+t*Math.cos(o),c=e+t*Math.sin(o),d=e+t*Math.cos(i),u=e+t*Math.sin(i),g=r-n>180?1:0;if(s>0){let h=e+s*Math.cos(i),y=e+s*Math.sin(i),w=e+s*Math.cos(o),v=e+s*Math.sin(o);return`
				M ${a} ${c}
				A ${t} ${t} 0 ${g} 1 ${d} ${u}
				L ${h} ${y}
				A ${s} ${s} 0 ${g} 0 ${w} ${v}
				Z
			`}return`
			M ${e} ${e}
			L ${a} ${c}
			A ${t} ${t} 0 ${g} 1 ${d} ${u}
			Z
		`}});var Mh=T({tag:"lc-progress-bar",props:{value:0,max:100,variant:p.string({defaultValue:"default",enum:["default","success","danger","warning","info"]}),size:p.string({defaultValue:"md",enum:["sm","md","lg"]}),showLabel:!1,striped:!1,animated:!1},style:!0,getPercentage(){return Math.min(100,Math.max(0,this.value/this.max*100))},render(){let e=this.getPercentage();return l`
      <div part="lc-progress-bar-container" class="progress-container">
        <div
          part="lc-progress-bar-bar"
          class="progress-bar"
          role="progressbar"
          aria-valuenow="${this.value}"
          aria-valuemin="0"
          aria-valuemax="${this.max}"
        >
          <div
            part="lc-progress-bar-fill"
            class="progress-fill"
            style="width: ${e}%"
          >
            ${this.showLabel?l`<span part="lc-progress-bar-label" class="progress-label"
                  >${Math.round(e)}%</span
                >`:""}
          </div>
        </div>
      </div>
    `}});var Ch=T({tag:"lc-segmented",props:{options:p.array({defaultValue:[]}),value:"",values:p.array({defaultValue:[]}),multiple:!1,disabled:!1,size:p.string({defaultValue:"md",enum:["sm","md","lg"]}),block:!1,scrollable:!1,name:"",label:""},style:!0,events:{change:p.object({value:p.string(),values:p.array()})},_options(){return this.options.map(e=>typeof e=="object"?e:{value:e,label:e})},_isOn(e){return this.multiple?(this.values||[]).includes(e):e===this.value},_pick(e){if(!this.disabled){if(this.multiple)return this._toggle(e);e!==this.value&&(this.value=e,this.$emit("change",{value:e}))}},_toggle(e){let t=new Set(this.values||[]);t.has(e)?t.delete(e):t.add(e);let s=this._options().map(r=>r.value),n=[...s.filter(r=>t.has(r)),...[...t].filter(r=>!s.includes(r))];this.values=n,this.$emit("change",{value:e,values:n})},render(){let e=this._options(),t=this.multiple;return l`
      <div class="segmented-track" role=${t?"group":"radiogroup"} aria-label=${this.label||P} aria-disabled=${this.disabled?"true":"false"}>
        ${e.map(s=>{let n=this._isOn(s.value);return l`
          <button
            type="button"
            role=${t?P:"radio"}
            aria-checked=${t?P:n?"true":"false"}
            aria-pressed=${t?n?"true":"false":P}
            class="segmented-option${n?" is-selected":""}"
            ?disabled=${this.disabled}
            @click=${()=>this._pick(s.value)}
            aria-label=${s.icon?String(s.label??s.value):P}
            title=${s.icon?String(s.label??s.value):P}
          >${s.icon?l`<lc-icon name=${s.icon} size="14"></lc-icon>`:s.label??s.value}${s.count?l`<span class="segmented-count">${s.count}</span>`:P}</button>`})}
      </div>`}});var Ph=T({tag:"lc-sparkline",style:!0,props:{data:p.array({defaultValue:[]}),width:80,height:24,variant:p.string({defaultValue:"primary",enum:["primary","secondary","success","warning","error"]}),showArea:!1,smooth:!0,_gradientId:p.string({reactive:!1,defaultValue:""})},render(){let e=this._normalizeData();if(e.length===0)return l`<span class="sparkline-empty">–</span>`;let t=Math.max(...e,1),s=Math.min(...e,0),n=t-s||1,r=2,o=this.width-r*2,i=this.height-r*2,a=e.length>1?o/(e.length-1):0,c=e.map((g,h)=>{let y=r+h*a,w=(g-s)/n,v=r+i-w*i;return{x:y,y:v,value:g}}),d=this._createPath(c),u=this._createAreaPath(c,this.height-r);return l`
			<svg
				class="sparkline sparkline-${this.variant}"
				width="${this.width}"
				height="${this.height}"
				viewBox="0 0 ${this.width} ${this.height}"
			>
				${this.showArea?this._area(u):""}
				<path
					class="sparkline-line"
					d="${d}"
					fill="none"
					stroke-linecap="round"
					stroke-linejoin="round"
				></path>
			</svg>
		`},_normalizeData(){return!this.data||this.data.length===0?[]:this.data.map(e=>typeof e=="number"?e:e.value||0)},_area(e){return this._gradientId||=Gn("sparkline-area-"),Ks`
			<defs>
				<linearGradient id=${this._gradientId} x1="0" y1="0" x2="0" y2="1">
					<stop class="sparkline-area-top" offset="0"></stop>
					<stop class="sparkline-area-bottom" offset="1"></stop>
				</linearGradient>
			</defs>
			<path class="sparkline-area" d="${e}" fill="url(#${this._gradientId})"></path>
		`},_createPath(e){return e.length===0?"":e.length===1?`M ${e[0].x} ${e[0].y}`:this.smooth&&e.length>2?this._createSmoothPath(e):e.map((t,s)=>`${s===0?"M":"L"} ${t.x} ${t.y}`).join(" ")},_createSmoothPath(e){let t=`M ${e[0].x} ${e[0].y}`;for(let n=0;n<e.length-1;n++){let r=e[n],o=e[n+1],i=(r.x+o.x)/2;t+=` Q ${r.x} ${r.y}, ${i} ${(r.y+o.y)/2}`}let s=e[e.length-1];return t+=` T ${s.x} ${s.y}`,t},_createAreaPath(e,t){if(e.length===0)return"";let s=this._createPath(e),n=e[0],r=e[e.length-1];return`${s} L ${r.x} ${t} L ${n.x} ${t} Z`}});var Rh=T({tag:"lc-spinner",props:{variant:p.string({defaultValue:"circular",enum:["circular","dots","bars"]}),size:p.string({defaultValue:"md",enum:["xs","sm","md","lg","xl"]}),primary:p.boolean(),secondary:p.boolean(),success:p.boolean(),danger:p.boolean(),warning:p.boolean(),info:p.boolean()},style:!0,render(){return this.variant==="circular"?l``:this.variant==="dots"?l`
        <span class="dot"></span>
        <span class="dot"></span>
        <span class="dot"></span>
      `:this.variant==="bars"?l`
        <span class="bar"></span>
        <span class="bar"></span>
        <span class="bar"></span>
      `:l``}});var Lh=T({tag:"lc-stat",props:{title:"",value:p.any(""),desc:"",size:p.string({defaultValue:"md",enum:["sm","md","lg"]}),variant:p.string({defaultValue:"default",enum:["default","primary","secondary","success","danger","warning","info"]}),centered:!1,delta:p.string(),trend:p.string({enum:["up","down","flat"],defaultValue:"flat"})},style:!0,render(){return l`
      <div part="lc-stat-figure">
        <slot name="figure"></slot>
      </div>
      <div part="lc-stat-body">
        ${this.title?l`<div part="lc-stat-title">${this.title}</div>`:P}
        ${this.delta?l`<div part="lc-stat-headline">
                ${this.value!==""?l`<div part="lc-stat-value">${this.value}</div>`:P}
                <span part=${`lc-stat-delta lc-stat-delta-${this.trend}`}>
                  ${this.trend==="flat"?P:l`<lc-icon name=${this.trend==="up"?"arrow-up-right":"arrow-down-right"} size="12" aria-hidden="true"></lc-icon>`}${this.delta}
                </span>
              </div>`:this.value!==""?l`<div part="lc-stat-value">${this.value}</div>`:P}
        <div part="lc-stat-desc">
          ${this.desc?this.desc:l`<slot></slot>`}
        </div>
      </div>
    `}});var lx=(e,t,s)=>t===-1?s==="done"?"done":"pending":e<t?"done":e>t?"pending":s==="idle"?"active":s,cx=(e,t,s)=>e==="done"?l`<lc-icon name="check"></lc-icon>`:e==="failed"?l`<lc-icon name="x"></lc-icon>`:s?P:e==="running"?l`<lc-spinner size="xs"></lc-spinner>`:String(t),Nh=T({tag:"lc-stepper",style:!0,props:{steps:p.array({defaultValue:[]}),current:"",state:p.string({defaultValue:"idle",enum:["idle","running","done","failed"]}),error:"",size:p.string({defaultValue:"md",enum:["sm","md"]}),vertical:p.boolean()},render(){let e=this.steps.findIndex(t=>t.id===this.current);return l`
      <ol class="stepper-steps" part="lc-stepper-steps">
        ${this.steps.map((t,s)=>{let n=t.done?"done":lx(s,e,this.state);return l`
            <li
              class="stepper-step"
              part="lc-stepper-step"
              data-step=${t.id}
              data-state=${n}
              aria-current=${s===e?"step":P}
            >
              <span class="stepper-dot" part="lc-stepper-dot">${cx(n,s+1,this.vertical)}</span>
              ${this.vertical?l`<span class="stepper-text" part="lc-stepper-text">
                      <span class="stepper-label" part="lc-stepper-label">${t.label}</span>
                      ${t.description?l`<span class="stepper-description" part="lc-stepper-description">${t.description}</span>`:P}
                    </span>`:l`<span class="stepper-label" part="lc-stepper-label">${t.label}</span>`}
            </li>
          `})}
      </ol>
      ${this.state==="failed"&&this.error?l`<p class="stepper-error" part="lc-stepper-error" role="alert">${this.error}</p>`:""}
    `}});var jh=["aria-label","aria-labelledby","aria-describedby"],zh=T({tag:"lc-switch",props:{checked:!1,disabled:!1,name:"",value:"on",label:"",size:p.string({defaultValue:"md",enum:["xs","sm","md","lg","xl"]}),variant:p.string({defaultValue:"primary",enum:["primary","secondary","success","warning","error"]}),_ariaWatch:p.object({reactive:!1,attribute:!1,defaultValue:null})},style:!0,connected(){let e=new MutationObserver(()=>this._forwardAria());e.observe(this,{attributes:!0,attributeFilter:jh}),this._ariaWatch=e,this.$own(()=>e.disconnect())},updated(){this._forwardAria()},_forwardAria(){let e=this.querySelector("input.switch-native");if(e instanceof HTMLElement)for(let t of jh){let s=this.getAttribute(t);s===null?e.removeAttribute(t):e.setAttribute(t,s)}},handleChange(e){e.stopPropagation(),this.checked=e.target.checked,this.$emit("change",{checked:this.checked}),this.$emit("input",{checked:this.checked})},render(){return l`
      <label class="switch-wrapper">
        <input
          type="checkbox"
          role="switch"
          class="switch-native"
          .checked=${this.checked}
          ?disabled=${this.disabled}
          name=${this.name}
          value=${this.value}
          @change=${this.handleChange.bind(this)}
        />
        <div class="switch-control">
          <div class="switch-thumb"></div>
        </div>
        ${this.label?l`<span class="switch-label">${this.label}</span>`:""}
      </label>
    `}});var fo=e=>typeof e=="string"?e:e.name,dx=(e,t)=>{if(typeof t=="object"&&t.sortValue)return t.sortValue(e);let s=e[fo(t)];if(s!==void 0||typeof t!="object"||!t.render)return s;let n=t.render(void 0,e);return typeof n=="string"||typeof n=="number"?n:void 0},ux=new Intl.Collator(void 0,{numeric:!0,sensitivity:"base"}),Fh=e=>e==null||e===""||typeof e=="number"&&Number.isNaN(e),px=(e,t)=>typeof e=="number"&&typeof t=="number"?e-t:typeof e=="boolean"||typeof t=="boolean"?Number(e)-Number(t):ux.compare(String(e),String(t)),Uh=(e,t,s,n)=>{let r=s?t.find(i=>fo(i)===s):null;if(!r)return e;let o=n==="desc"?-1:1;return e.map((i,a)=>({row:i,i:a,value:dx(i,r)})).sort((i,a)=>{let c=Fh(i.value),d=Fh(a.value);return c||d?c===d?i.i-a.i:c?1:-1:px(i.value,a.value)*o||i.i-a.i}).map(({row:i})=>i)},Ja=(e,t)=>Math.max(1,Math.ceil(e/Math.max(1,t))),go=(e,t,s)=>Math.min(Math.max(1,Math.floor(e)||1),Ja(t,s)),Vh=(e,t,s)=>e.slice((t-1)*s,t*s),Bh=(e,t,s)=>s>0?{from:(e-1)*t+1,to:Math.min(s,e*t),total:s}:{from:0,to:0,total:0};var mx={boolean:e=>e?l`<lc-icon name="check"></lc-icon>`:null},hx=e=>typeof e=="string"&&/^https?:\/\//.test(e),qh=fo,Wh=e=>typeof e=="object"?e.align:null,fx=(e,t,s)=>{if(typeof t=="object"&&typeof t.render=="function")return t.render(e,s);let n=typeof t=="string"?"string":t.type??"string",r=mx[n];return r?r.call(null,e)??e:hx(e)?l`<a class="lc-table-link" href=${e} target="_blank" rel="noopener noreferrer" @click=${o=>o.stopPropagation()}>${e}</a>`:e},Hh=T({tag:"lc-table",style:!0,dataQuery:!0,props:{columns:p.array({defaultValue:[]}),rows:p.array({defaultValue:[]}),selectRow:p.function(),isSelected:p.function(),sortable:!1,sortBy:p.string(),sortDir:"asc",emptyMessage:""},handleSort(e){this.sortDir=this.sortBy===e&&this.sortDir==="asc"?"desc":"asc",this.sortBy=e,this.dispatchEvent(new CustomEvent("sort",{detail:{sortBy:this.sortBy,sortDir:this.sortDir},bubbles:!0,composed:!0}))},renderHead(e){let t=qh(e),s=typeof e=="string"?e:e.label||e.name||"",n=this.sortable&&(typeof e=="object"?e.sortable!==!1:!0),r=n?this.sortBy===t?this.sortDir==="desc"?"descending":"ascending":"none":null;return l`
      <th align=${Wh(e)??null} aria-sort=${r??null}
        @click=${n?()=>this.handleSort(t):null}>
        ${s}${n?l`<lc-icon class="lc-table-sort" name="chevron-up" size="14"></lc-icon>`:""}
      </th>`},render(){let e=this.rows.length>0;return l`
      <div class="lc-table-scroll">
        <table>
          <thead>
            <tr>${this.columns.map(t=>this.renderHead(t))}</tr>
          </thead>
          <tbody>
            ${this.rows.map(t=>{let s=this.selectRow;return l`
                <tr class=${[s?"clickable":"",this.isSelected?.(t)?"is-selected":""].filter(Boolean).join(" ")}
                  @click=${s?n=>s(t,n):null}>
                  ${this.columns.map(n=>l`<td align=${Wh(n)??null}>${fx(t[qh(n)],n,t)}</td>`)}
                </tr>`})}
          </tbody>
        </table>
      </div>
      ${e?"":l`<div class="lc-table-empty">${this.emptyMessage||U("lc-table","noData")}</div>`}
    `}});var bo=(e,t,s,{wrap:n=!1,orientation:r="vertical",homeEnd:o=!1}={})=>{if(s<=0)return null;if(o&&e==="Home")return t===0?null:0;if(o&&e==="End")return t===s-1?null:s-1;let i=r!=="horizontal",a=r!=="vertical",c=i&&e==="ArrowDown"||a&&e==="ArrowRight";if(!c&&!(i&&e==="ArrowUp"||a&&e==="ArrowLeft"))return null;if(t<0)return c?0:n?s-1:0;let u=c?1:-1,g=n?(t+u+s)%s:Math.min(s-1,Math.max(0,t+u));return g===t?null:g};var gx="lc-tabs",Kh=T({tag:"lc-tabs",props:{_tabsBaseId:p.string({reactive:!1,defaultValue:""}),_raf:p.number({reactive:!1,defaultValue:0}),_suppressClick:p.boolean({attribute:!1,defaultValue:!1,reactive:!1}),activeTab:0,tabs:p.array({attribute:!1,defaultValue:[],itemType:{id:p.string(),label:p.string(),icon:p.string(),badge:p.string(),closable:p.boolean(),disabled:p.boolean()}}),variant:p.string({defaultValue:"default",enum:["default","pills","underline"]}),vertical:p.boolean(),responsive:p.boolean(),reorderable:!1,fullWidth:!1},events:{"tab-change":p.number(),"tab-close":p.object(),"tab-reorder":p.object()},style:!0,connected(){this.$own(()=>{this._raf&&cancelAnimationFrame(this._raf),this._raf=0})},updated({changedProps:e}){e.has("activeTab")&&this.updateActivePanels(),e.has("tabs")&&(this._listenTabSlot(),this.updateActivePanels(),this.equalizeTabWidths())},firstUpdated(){this.querySelector("slot[name=panel]")?.addEventListener("slotchange",()=>{this.updateActivePanels()}),this._listenTabSlot(),this.updateActivePanels(),this.equalizeTabWidths(),this.addEventListener("keydown",t=>{if(!(t instanceof KeyboardEvent))return;let s=this._tabEls();if(!s.length)return;let r=t.composedPath()[0].matches?.("input, textarea, select, [contenteditable]"),o=t.composedPath(),i=s.find(d=>o.includes(d));if(r||!i)return;let a=s.indexOf(i);if((t.key==="Delete"||t.key==="Backspace")&&this._isClosable(i)){t.preventDefault(),this._emitClose(a);return}if(this.reorderable&&t.altKey&&["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(t.key)){let d=this._reorderStep(t.key);if(d===0)return;let u=a+d;if(u<0||u>=s.length)return;t.preventDefault(),this._emitReorder(a,u);return}if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"].includes(t.key))return;t.preventDefault();let c=bo(t.key,this.activeTab,s.length,{wrap:!0,homeEnd:!0,orientation:this.vertical?"vertical":"horizontal"});c!==null&&(this.activeTab=c,this.updateActivePanels(),s[c].focus(),this.$emit("tab-change",c))})},_listenTabSlot(){let e=this.querySelector("slot[name=tab]");!e||e.dataset.lcTabsWired||(e.dataset.lcTabsWired="1",e.addEventListener("slotchange",()=>{this.updateActivePanels(),this.equalizeTabWidths()}))},_tabEls(){if(this.tabs.length)return[...this.querySelectorAll("[data-lc-tab]")];let t=this.querySelector("slot[name=tab]");return t?[...t.children]:[]},_tabFromNode(e){if(!(e instanceof Element))return null;let t=e.closest("[part~=lc-tabs-item]");if(t)return t.querySelector("[data-lc-tab]");let s=e.closest("[data-lc-tab], [slot=tab]");return s instanceof HTMLElement?s:null},_indexFromPath(e,t){for(let s of e){let n=this._tabFromNode(s);if(n&&t.includes(n))return t.indexOf(n)}return-1},_isClosable(e){return e.hasAttribute("closable")},_tabId(e,t){return e.hasAttribute("data-lc-tab")?this.tabs[t]?.id??null:e.dataset.lcId||null},_emitClose(e){let t=this._tabEls()[e];t&&this.$emit("tab-close",{index:e,id:this._tabId(t,e)})},_emitReorder(e,t){let s=this._tabEls();!s[e]||!s[t]||this.$emit("tab-reorder",{from:e,to:t,fromId:this._tabId(s[e],e),toId:this._tabId(s[t],t)})},_reorderStep(e){return this.vertical?e==="ArrowUp"?-1:e==="ArrowDown"?1:0:e==="ArrowLeft"?-1:e==="ArrowRight"?1:0},equalizeTabWidths(){let e=this._tabEls();e.length&&(e.forEach(t=>{t.style.minWidth=""}),!this.fullWidth&&(this._raf&&cancelAnimationFrame(this._raf),this._raf=requestAnimationFrame(()=>{this._raf=0;let t=0;e.forEach(s=>{let n=s.getBoundingClientRect().width;n>t&&(t=n)}),!(t<=0)&&e.forEach(s=>{s.style.minWidth=`${t}px`})})))},updateActivePanels(){let e=this.querySelector("slot[name=panel]");if(!e)return;let t=[...e.children],s=this._tabEls();this._tabsBaseId||(this._tabsBaseId=this.id||Gn("lc-tabs-"));let n=this._tabsBaseId;s.forEach((r,o)=>{let i=`${n}-tab-${o}`,a=`${n}-panel-${o}`;if(!r.hasAttribute("data-lc-tab")&&!r.dataset.lcId){let c=r.getAttribute("value")??r.getAttribute("data-id");c&&(r.dataset.lcId=c)}r.setAttribute("role","tab"),r.setAttribute("id",i),r.setAttribute("aria-selected",o===this.activeTab?"true":"false"),r.setAttribute("tabindex",o===this.activeTab?"0":"-1"),t[o]&&r.setAttribute("aria-controls",a),o===this.activeTab?r.setAttribute("active",""):r.removeAttribute("active")}),t.forEach((r,o)=>{let i=`${n}-panel-${o}`,a=`${n}-tab-${o}`;r.setAttribute("role","tabpanel"),r.setAttribute("id",i),s[o]&&r.setAttribute("aria-labelledby",a),t.length>1&&(o===this.activeTab?r.removeAttribute("hide"):r.setAttribute("hide",""))})},selectTab(e){let t=this._tabEls(),s=this._indexFromPath(e.composedPath(),t);if(s===-1)return;if(this._suppressClick){this._suppressClick=!1;return}let n=t[s];n.hasAttribute("disabled")||n.disabled||s!==this.activeTab&&(this.activeTab=s,this.updateActivePanels(),this.$emit("tab-change",s))},_onTabListClick(e){let t=e.composedPath().find(s=>s instanceof Element&&s.matches?.("[part~=lc-tabs-close]"));if(t){e.preventDefault(),e.stopPropagation();let s=this._tabEls(),n=t instanceof Element?this._tabFromNode(t):null,r=n?s.indexOf(n):-1;r!==-1&&this._emitClose(r);return}this.selectTab(e)},_onAuxClick(e){if(e.button!==1)return;let t=this._tabEls(),s=this._indexFromPath(e.composedPath(),t);s===-1||!this._isClosable(t[s])||(e.preventDefault(),this._emitClose(s))},_onPointerDown(e){if(!this.reorderable||e.button!==0)return;let t=e.composedPath();if(t.some(h=>h instanceof Element&&h.matches?.("[part~=lc-tabs-close]")))return;let s=this._tabEls(),n=this._indexFromPath(t,s);if(n===-1)return;let r=s[n],o=r.closest("[part~=lc-tabs-item]")??r,i=e.clientX,a=e.clientY,c=null,d=!1,u=h=>{let y=h.clientX-i,w=h.clientY-a;if(!d&&Math.hypot(y,w)<6)return;d||(d=!0,o.setAttribute("dragging","")),o.style.transform=this.vertical?`translateY(${w}px)`:`translateX(${y}px)`;let v=document.elementFromPoint(h.clientX,h.clientY),_=this._tabFromNode(v),m=_&&s.includes(_)?_:null;c&&c!==m&&c.removeAttribute("drag-over"),m&&m!==r&&m.setAttribute("drag-over",""),c=m===r?null:m},g=()=>{if(window.removeEventListener("pointermove",u),window.removeEventListener("pointerup",g),window.removeEventListener("pointercancel",g),o.removeAttribute("dragging"),o.style.transform="",c?.removeAttribute("drag-over"),!d||(this._suppressClick=!0,setTimeout(()=>{this._suppressClick=!1},0),!c||c===r))return;let h=s.indexOf(c);h!==-1&&h!==n&&this._emitReorder(n,h)};window.addEventListener("pointermove",u),window.addEventListener("pointerup",g),window.addEventListener("pointercancel",g)},_renderDataTab(e){return l`
      <div
        class="tab-item"
        role="presentation"
        part="lc-tabs-item"
        ?closable=${!!e.closable}
        ?disabled=${!!e.disabled}
      >
        <div
          slot="tab"
          part="lc-tabs-tab"
          data-lc-tab
          ?closable=${!!e.closable}
          ?disabled=${!!e.disabled}
          aria-disabled=${e.disabled?"true":P}
        >
          ${e.icon?l`<lc-icon name=${e.icon} size="sm"></lc-icon>`:P}
          <span class="label">${e.label}</span>
          ${e.badge?l`<span part="lc-tabs-badge" class="badge">${e.badge}</span>`:P}
        </div>
        ${e.closable?l`
            <button
              type="button"
              tabindex="-1"
              part="lc-tabs-close"
              class="close"
              aria-label=${U(gx,"close",{label:e.label})}
            >
              <lc-icon name="x" size="xs"></lc-icon>
            </button>
          `:P}
      </div>
    `},render(){return l`
        <div
          part="lc-tabs-tab-list"
          role="tablist"
          aria-orientation=${this.vertical?"vertical":"horizontal"}
          @click=${this._onTabListClick}
          @auxclick=${this._onAuxClick}
          @pointerdown=${this._onPointerDown}
        >
          ${this.tabs.length?this.tabs.map(e=>this._renderDataTab(e)):l`<slot name="tab" part="lc-tabs-tab"></slot>`}
        </div>
        <slot name="panel" part="lc-tabs-panel"></slot>

    `}});var Yh=T({tag:"lc-tag",props:{variant:p.string({defaultValue:"default",enum:["default","primary","secondary","success","warning","error","info"]}),size:p.string({defaultValue:"md",enum:["xs","sm","md","lg"]}),count:p.number({defaultValue:null}),outlined:!1,rounded:!0,closable:!1,clickable:!1,selected:!1,disabled:!1},style:!0,handleClose(e){e.stopPropagation(),this.disabled||this.$emit("close")},handleClick(e){this.disabled||!this.clickable||(e.stopPropagation(),this.$emit("click",e))},render(){return l`
      <span
        part="lc-tag-container"
        class="tag ${this.outlined?"outlined":""} ${this.rounded?"rounded":""}"
        ?disabled=${this.disabled}
        @click=${this.handleClick}
      >
        <slot name="icon"></slot>
        <span part="lc-tag-label" class="tag-label">
          <slot></slot>
        </span>
        ${this.count!=null?l`<span part="lc-tag-count" class="tag-count">${this.count}</span>`:""}
        ${this.closable?l`
              <button type="button"
                part="lc-tag-close"
                class="tag-close"
                @click=${this.handleClose}
                ?disabled=${this.disabled}
                aria-label=${U("lc-tag","remove")}
              >
                <lc-icon name="x" size="xs"></lc-icon>
              </button>
            `:""}
      </span>
    `}});var Gh=({events:e="click",capture:t=!0,defer:s=!0}={})=>cs({connected(){let n=Array.isArray(e)?e:[e],r=i=>{i.composedPath().includes(this)||this.onClickOutside?.(i)},o=()=>{if(!(typeof document>"u"))for(let i of n)document.addEventListener(i,r,{capture:t}),this.$own(()=>document.removeEventListener(i,r,{capture:t}))};if(s){let i=setTimeout(o,0);this.$own(()=>clearTimeout(i))}else o()}});var Qh=T({mixins:[bs,Gh()],tag:"lc-select",style:!0,props:{options:p.array({defaultValue:[]}),multiple:p.boolean(),searchable:p.boolean(),max:0,open:p.boolean({attribute:!1}),search:p.string({attribute:!1,defaultValue:""}),highlightIndex:p.number({attribute:!1,defaultValue:-1})},reportValidity(){let e=this.querySelector("select");if(!e)return!0;let t=e.reportValidity()!==!1;return e?.classList.toggle("input-error",!t),t},get selected(){return Array.isArray(this.value)?this.value:this.value===""||this.value==null?[]:[String(this.value)]},isSelected(e){return this.multiple?this.selected.includes(String(e)):e===this.value},_commit(e){this.value=e,this.$emit("input",{value:this.value}),this.$emit("change",{value:this.value})},updated({changedProps:e}){!e.has("open")||!this.open||this.querySelector(".select-dropdown")?.scrollIntoView?.({block:"nearest"})},_openList(){this.open=!0,this.search=""},_closeList(){this.open=!1,this.search="",this.highlightIndex=-1},onClickOutside(){this.open&&this._closeList()},get selectId(){return this.getInputId()},_getLabel(e){let t=e?.label??e;return t==null?"":String(t)},_getValue(e){return e?.value??e},_getLeading(e){let t=e&&typeof e=="object"?e.leading:"";return typeof t=="string"?t:""},_optionOf(e){return this.options.find(t=>String(this._getValue(t))===e)},_getSelectedLabel(){if(this.multiple)return this.selected.map(s=>{let n=this._optionOf(s);return n?this._getLabel(n):s}).join(", ");if(!this.value)return"";let e=this.options.find(s=>this._getValue(s)===this.value);if(!e)return this.value;let t=this._getLeading(e);return t?`${t} ${this._getLabel(e)}`:this._getLabel(e)},_getFilteredOptions(){if(!this.search)return this.options;let e=this.search.trim().toLowerCase();if(!e)return this.options;let t=[],s=[];for(let n of this.options){let r=this._getLabel(n).toLowerCase();r.startsWith(e)||r.split(/[\s(/-]+/).some(o=>o.startsWith(e))?t.push(n):r.includes(e)&&s.push(n)}return[...t,...s]},_full(){return this.multiple&&this.max>0&&this.selected.length>=this.max},_remove(e){this._commit(this.selected.filter(t=>t!==e))},_onSearchInput(e){e.stopPropagation(),this.search=e.target.value,this.highlightIndex=0,this.open||(this.open=!0),!this.search&&!this.value&&this._closeList()},_onSearchFocus(){this._openList()},_onSearchKeydown(e){let t=this._getFilteredOptions();if(e.key==="Backspace"&&this.multiple&&!this.search&&this.selected.length){e.preventDefault(),this._remove(this.selected[this.selected.length-1]);return}if(e.key==="ArrowDown"||e.key==="ArrowUp"){if(e.preventDefault(),!this.open){this._openList();return}let s=bo(e.key,this.highlightIndex,t.length);s!==null&&(this.highlightIndex=s)}else e.key==="Enter"&&this.open&&this.highlightIndex>=0&&t[this.highlightIndex]?(e.preventDefault(),this._selectOption(t[this.highlightIndex])):e.key==="Escape"&&this._closeList()},_selectOption(e){let t=String(this._getValue(e));if(this.multiple){let s=this.selected;if(!s.includes(t)&&this._full())return;this._commit(s.includes(t)?s.filter(n=>n!==t):[...s,t]),this._closeList();return}this._closeList(),this._commit(this._getValue(e))},_readNative(e){let t=e.target;return this.multiple?[...t.selectedOptions].map(s=>s.value):t.value},_onInput(e){e.stopPropagation();let t=this._readNative(e);this.value=t,this.$emit("input",{value:this.value})},_onChange(e){e.stopPropagation();let t=this._readNative(e);this.value=t,this.$emit("change",{value:this.value})},_toggleDropdown(e){if(e.preventDefault(),e.stopPropagation(),this.open)this._closeList();else{this._openList();let t=this.querySelector(".select-search-input");t&&t.focus()}},_hiddenValues(){return this.name?(this.multiple?this.selected:[this.value??""]).map(t=>l`<input type="hidden" name=${this.name} .value=${String(t)} />`):P},renderTags(){let{disabled:e,required:t,placeholder:s,label:n}=this,r=this.selectId,o=this.selected,i=this._full(),a=this._getFilteredOptions();return l`
      ${n?l`<div class="select-label-row"><lc-label for=${r} text=${n} ?required=${t}></lc-label>${this.max>0?l`<span class="select-count">${U("lc-select","count",{count:o.length,max:this.max})}</span>`:""}</div>`:""}
      <div class="select-wrapper select-tags" @mousedown=${c=>{c.target===c.currentTarget&&(c.preventDefault(),this.querySelector(".select-tags-input")?.focus())}}>
        ${o.map(c=>{let d=this._optionOf(c),u=this._getLeading(d);return l`<lc-tag closable size="sm" class="select-tag" data-value=${c} ?disabled=${e}
            @close=${g=>{g.stopPropagation(),this._remove(c)}}>${u?l`<span slot="icon" class="select-leading">${u}</span>`:""}${d?this._getLabel(d):c}</lc-tag>`})}
        ${i?"":l`<input
          type="text"
          id=${r}
          .value=${this.search}
          ?disabled=${e}
          placeholder=${s||U("lc-select","add")}
          autocomplete="off"
          @focus=${this._onSearchFocus}
          @input=${this._onSearchInput}
          @change=${c=>c.stopPropagation()}
          @keydown=${this._onSearchKeydown}
          class="select-search-input select-tags-input"
        />`}
        ${this.open&&!i?l`
          <div class="select-dropdown" role="listbox">
            ${a.length===0?l`<div class="select-option select-no-results">${U("lc-select","noResults")}</div>`:a.map((c,d)=>{let u=this._getLeading(c);return l`<div
                  role="option"
                  data-value=${String(this._getValue(c))}
                  aria-selected=${this.isSelected(this._getValue(c))?"true":"false"}
                  class="select-option ${d===this.highlightIndex?"highlighted":""} ${this.isSelected(this._getValue(c))?"selected":""}"
                  @mousedown=${g=>{g.preventDefault(),this._selectOption(c)}}
                  @mouseenter=${()=>{this.highlightIndex=d}}
                >${u?l`<span class="select-leading">${u}</span>`:""}<span class="select-option-label">${this._getLabel(c)}</span>${this.isSelected(this._getValue(c))?l`<lc-icon name="check" size="14" class="select-check"></lc-icon>`:""}</div>`})}
          </div>`:P}
      </div>
      ${this._hiddenValues()}
    `},renderSearchable(){let{disabled:e,required:t,placeholder:s,label:n}=this,r=this.selectId,o=this._getFilteredOptions(),i=this.open?this.search:this._getSelectedLabel();return l`
      ${n?l`<lc-label for=${r} text=${n} ?required=${t}></lc-label>`:""}
      <div class="select-wrapper">
        <input
          type="text"
          id=${r}
          .value=${i}
          ?disabled=${e}
          placeholder=${s||U("lc-select","search")}
          autocomplete="off"
          @focus=${this._onSearchFocus}
          @input=${this._onSearchInput}
          @change=${a=>a.stopPropagation()}
          @keydown=${this._onSearchKeydown}
          class="select-search-input"
        />
        <lc-icon name="chevron-down" class="select-arrow select-arrow-toggle"
          @mousedown=${this._toggleDropdown}></lc-icon>
        ${this.open?l`
          <div class="select-dropdown">
            ${o.length===0?l`<div class="select-option select-no-results">${U("lc-select","noResults")}</div>`:o.map((a,c)=>l`
                <div
                  class="select-option ${c===this.highlightIndex?"highlighted":""} ${this.isSelected(this._getValue(a))?"selected":""}"
                  @mousedown=${d=>{d.preventDefault(),this._selectOption(a)}}
                  @mouseenter=${()=>{this.highlightIndex=c}}
                >
                  ${this._getLeading(a)?l`<span class="select-leading">${this._getLeading(a)}</span>`:""}${this._getLabel(a)}
                </div>
              `)}
          </div>
        `:P}
      </div>
      ${this._hiddenValues()}
    `},render(){if(this.searchable&&this.multiple)return this.renderTags();if(this.searchable)return this.renderSearchable();let{value:e,disabled:t,required:s,placeholder:n,name:r,label:o,options:i}=this,a=this.selectId;return l`
        ${o?l`<lc-label for=${a} text=${o} ?required=${s}></lc-label>`:""}
        <div class="select-wrapper">
          <select
            id=${a}
            name=${r||P}
            value=${this.multiple?"":e||""}
            ?multiple=${this.multiple}
            ?disabled=${t}
            ?required=${s}
            @input=${this._onInput.bind(this)}
            @change=${this._onChange.bind(this)}
          >
            ${n&&!this.multiple&&!e&&!i.some(c=>String(this._getValue(c))==="")?l`<option value="" disabled selected hidden>
                  ${n}
                </option>`:""}
            ${i.map(c=>l`
                <option
                  value=${c.value??c}
                  ?selected=${this.isSelected(c.value??c)}
                >
                  ${c.label??c}
                </option>
              `)}
          </select>
          <lc-icon name="chevron-down" class="select-arrow"></lc-icon>
        </div>
    `}});var Jh=T({mixins:[bs],tag:"lc-textarea",props:{rows:4,cols:50,maxlength:p.number({defaultValue:null}),minlength:p.number({defaultValue:null}),resize:p.string({defaultValue:"vertical",enum:["none","both","horizontal","vertical"]})},style:!0,handleInput(e){e.stopPropagation(),this.value=e.target.value,this.$emit("input",{value:this.value})},handleChange(e){e.stopPropagation(),this.value=e.target.value,this.$emit("change",{value:this.value})},render(){let e=this.getInputId();return l`
      ${this.label?l`<lc-label for=${e} text=${this.label} ?required=${this.required}></lc-label>`:""}
      <textarea
        id=${e}
        class="textarea"
        name=${this.name}
        .value=${this.value??""}
        placeholder=${this.placeholder}
        rows=${this.rows}
        maxlength=${this.maxlength??P}
        minlength=${this.minlength??P}
        autocomplete=${this.autocomplete||P}
        autocapitalize=${this.autocapitalize||P}
        ?disabled=${this.disabled}
        ?readonly=${this.readonly}
        ?required=${this.required}
        @input=${this.handleInput.bind(this)}
        @change=${this.handleChange.bind(this)}
      ></textarea>
    `}});var bx=["top","bottom","left","right"],Zh=(e,t="center")=>{let[s,n]=String(e??"").split("-"),r=bx.includes(s)?s:"bottom";return{side:r,align:n==="left"||n==="top"||n==="start"?"start":n==="right"||n==="bottom"||n==="end"?"end":r==="left"||r==="right"?"center":t}},Xh=(e,t,s,n)=>{let r=e+t>s?s-t-n:e;return r<n?n:r},ef=({trigger:e,floating:t,side:s,align:n,offset:r=0,viewport:o,gutter:i=8})=>{let a=(u,g,h)=>n==="center"?u+g/2-h/2:n==="end"?u+g-h:u,c=0,d=0;return s==="top"||s==="bottom"?(c=s==="bottom"?e.bottom+r:e.top-t.height-r,d=a(e.left,e.width,t.width)):(d=s==="right"?e.right+r:e.left-t.width-r,c=a(e.top,e.height,t.height)),{left:Xh(d,t.width,o.width,i),top:Xh(c,t.height,o.height,i)}};var yx=6,tf=T({tag:"lc-tooltip",style:!0,props:{_parent:p.object({reactive:!1,defaultValue:null}),_showTimer:p.object({reactive:!1,defaultValue:null}),position:p.string({defaultValue:"top",enum:["top","bottom","left","right"]}),variant:p.string({defaultValue:"default",enum:["default","primary","secondary","success","warning","danger","info"]}),size:p.string({defaultValue:"md",enum:["sm","md","lg"]}),delay:100},positionAt(e){let{side:t,align:s}=Zh(this.position),{top:n,left:r}=ef({trigger:e,floating:this.getBoundingClientRect(),side:t,align:s,offset:yx,viewport:{width:It.width,height:It.height}});this.style.top=`${n}px`,this.style.left=`${r}px`},show(){this._showTimer&&clearTimeout(this._showTimer),this._showTimer=setTimeout(()=>{if(this._parent){try{this.showPopover()}catch{}this.positionAt(this._parent.getBoundingClientRect())}},this.delay)},hide(){this._showTimer&&clearTimeout(this._showTimer),this._showTimer=null;try{this.hidePopover()}catch{}},connected(){this.setAttribute("popover","manual");let e=this.parentElement;if(!e)return;this._parent=e;let t=()=>this.show(),s=()=>this.hide();for(let n of["mouseenter","focusin"])e.addEventListener(n,t);for(let n of["mouseleave","focusout"])e.addEventListener(n,s);this.$own(()=>{this._showTimer&&clearTimeout(this._showTimer),this._showTimer=null;for(let n of["mouseenter","focusin"])e.removeEventListener(n,t);for(let n of["mouseleave","focusout"])e.removeEventListener(n,s);this._parent=null})}});var sf=(e,t,s=!1)=>t?s||t==="/"?e===t:e===t||e.startsWith(`${t}/`):!1;var nf=T({tag:"lc-link",style:!0,props:{content:p.object(),external:p.boolean(),skipRoute:p.boolean(),hideLabel:p.boolean(),disabled:p.boolean(),name:p.string(),alt:p.string(),label:p.string(),type:p.string(),href:p.string(),rel:p.string(),related:p.string(),ref:p.string(),icon:p.string(),iconSize:"md",tooltip:p.string(),tooltipPosition:p.string({defaultValue:"top",enum:["top","bottom","left","right"]}),active:p.boolean(),activeMatch:p.string(),exact:p.boolean(),confirmation:p.string(),popovertarget:p.string(),popovertargetaction:p.string(),tabindex:p.string(),ariaLabel:p.string(),ariaPressed:p.string()},_isActive(){return sf(Xe.path(),this.activeMatch||this.href,this.exact)},connected(){this.addEventListener("click",this._forwardHostClick),this.$own(()=>this.removeEventListener("click",this._forwardHostClick));let e=!0;this.$own(Vl.subscribe(()=>{if(e){e=!1;return}(this.activeMatch||this.exact)&&(this.active=this._isActive()),this.$requestUpdate()})),!(!this.activeMatch&&!this.exact)&&(this.active=this._isActive(),this.$own(Xe.subscribe(()=>{this.active=this._isActive()})))},_forwardHostClick(e){if(e.target!==this)return;let t=this.querySelector(":scope > [part~=lc-link-anchor]");t&&t.dispatchEvent(new MouseEvent("click",{bubbles:!1,cancelable:!0,detail:1}))},_handlePopoverTarget(e){if(!this.popovertarget)return!1;let t=document.getElementById(this.popovertarget);if(!t||typeof t.toggle!="function")return!1;e.preventDefault(),e.stopPropagation();let s=this,n=this.popovertargetaction||"toggle";return n==="toggle"?t.toggle(s):n==="show"?t._open(s):n==="hide"&&t._close(),!0},_defaultOnClick(e){if(this.disabled){e.preventDefault(),e.stopImmediatePropagation();return}if(!this._handlePopoverTarget(e)){if(this.confirmation&&!globalThis.confirm(this.confirmation)){e.preventDefault(),e.stopPropagation();return}this.href&&!this.skipRoute&&Xe.click(e,{external:this.external})}},_getHref(){if(!this.href)return this.href;let e=this.href;if(this.external||(e=Xe.href(e)),this.ref){let t=e.includes("?")?"&":"?";e=`${e}${t}ref=${encodeURIComponent(this.ref)}`}return e},firstUpdated(){let e=this.querySelector(":scope > [part~=lc-link-anchor]");e&&e.addEventListener("click",this._defaultOnClick)},render(){let e=l`
      ${this.icon?l`<lc-icon name=${this.icon} size=${this.iconSize} part="lc-link-icon"></lc-icon>`:null}
      <slot></slot>
      ${this.hideLabel?null:this.label}
      ${this.tooltip?l`<lc-tooltip position=${this.tooltipPosition}>${this.tooltip}</lc-tooltip>`:null}
    `,t=!this.href,s=this.tabindex!=null?"-1":P,n=this.ariaLabel||this.alt||this.label||P;if(t)return l`
        <button
          part="lc-link-anchor"
          name=${this.name||this.label||this.alt}
          aria-label=${n}
          aria-pressed=${this.ariaPressed||P}
          aria-current=${this.active?"true":P}
          aria-disabled=${this.disabled?"true":"false"}
          ?disabled=${this.disabled}
          type=${this.type==="submit"||this.type==="reset"?this.type:"button"}
          tabindex=${s}
        >
          ${e}
        </button>
      `;let r=this._getHref();return l`
      <a
        part="lc-link-anchor"
        href=${this.disabled?P:r||"#"}
        target=${this.external?"_blank":P}
        rel=${this.rel||(this.external?"noopener":P)}
        related=${this.related}
        name=${this.name||this.label||this.alt}
        alt=${this.alt||this.label||this.name}
        aria-label=${n}
        aria-pressed=${this.ariaPressed||P}
        aria-current=${this.active?"page":P}
        aria-disabled=${this.disabled?"true":"false"}
        ?disabled=${this.disabled}
        tabindex=${s}
      >
        ${e}
      </a>
    `}});var rf=T({tag:"lc-button",props:{variant:p.string(),primary:p.boolean(),secondary:p.boolean(),danger:p.boolean(),success:p.boolean(),ghost:p.boolean(),outline:p.boolean(),border:p.boolean(),flat:p.boolean(),size:p.string({defaultValue:"md",enum:["xs","sm","md","lg","xl"]}),wFull:!1,iconOnly:!1,selected:!1,glass:!1},extends:"lc-link",style:!0});var of=[{id:"posts",label:"Posts published",unit:"posts"},{id:"followers",label:"Followers",unit:"followers"},{id:"views",label:"Views",unit:"views"},{id:"er",label:"Engagement rate",unit:"%"}],af=[{id:"week",label:"per week"},{id:"month",label:"per month"},{id:"total",label:"total"}],wx=e=>of.find(t=>t.id===e)?.label||e,vx=e=>af.find(t=>t.id===e)?.label||e,lf=T({tag:"insights-goals-view",props:{uri:"",posts:p.array({defaultValue:[],sync:"insights"}),profiles:p.array({defaultValue:[],sync:"insights"}),goals:p.array({defaultValue:[],sync:"insights"}),achievements:p.object({defaultValue:{unlocked:{}},sync:"insights"}),theme:p.object({sync:"insights"}),growthState:p.object({sync:"insights"}),progression:p.object({sync:"insights"}),formOpen:!1,formMetric:"posts",formTarget:"3",formPeriod:"week"},async _addGoal(){let e=Number(this.formTarget);!Number.isFinite(e)||e<=0||(await le.addGoal({metric:this.formMetric,target:e,period:this.formPeriod}),this.formOpen=!1)},async _removeGoal(e){await le.removeGoal(e)},_renderLevelHeader(){let e=this.progression;return e?.level?l`
      <lc-card padding="sm" gap="sm">
        <div class="flex items-center gap-3">
          <div class="flex items-center justify-center w-10 h-10 rounded-lg" style="background: color-mix(in srgb, var(--color-primary) 14%, transparent);">
            <lc-icon name=${e.level.icon} size="20" class="text-primary"></lc-icon>
          </div>
          <div class="flex flex-col gap-0.5 flex-1 min-w-0">
            <div class="text-sm font-bold">${e.level.name}</div>
            <div class="text-[11px] text-muted">
              ${e.points} points${e.next?l` · ${e.next.points-e.points} to ${e.next.name}`:" \xB7 top level reached"}
            </div>
          </div>
          ${e.next?l`
            <div class="w-40 max-md:hidden">
              <lc-progress-bar value=${Math.round(e.pctToNext*100)} max="100"></lc-progress-bar>
            </div>
          `:""}
        </div>
      </lc-card>
    `:""},_renderStreak(){let e=this.growthState?.streak;return e?l`
      <lc-card padding="sm" gap="sm">
        <div class="flex items-center gap-3">
          <lc-icon name="flame" size="20" class=${e.current>0?"text-warning":"text-muted"}></lc-icon>
          <div class="flex flex-col gap-0.5 flex-1">
            <div class="text-sm font-bold">${e.current} week${e.current===1?"":"s"} streak</div>
            <div class="text-[11px] text-muted">
              best ${e.best}w · ${e.postedThisWeek?"you posted this week":"post this week to keep it alive"}
            </div>
          </div>
        </div>
      </lc-card>
    `:""},_renderGoals(){let e=this.goals;return l`
      <section class="flex flex-col gap-2">
        <div class="flex items-center justify-between">
          <h2 class="m-0 text-[11px] font-semibold uppercase tracking-wider text-muted">Goals</h2>
          <lc-button size="xs" variant="ghost" @click=${()=>this.formOpen=!this.formOpen}>
            <lc-icon name="plus" size="12"></lc-icon> New goal
          </lc-button>
        </div>
        ${this.formOpen?l`
          <lc-card padding="sm" gap="sm">
            <div class="flex items-center gap-2 flex-wrap">
              <select class="bg-surface-darker border border-dim rounded px-2 py-1 text-xs text-default"
                .value=${this.formMetric}
                @change=${t=>this.formMetric=t.target.value}>
                ${of.map(t=>l`<option value=${t.id} ?selected=${this.formMetric===t.id}>${t.label}</option>`)}
              </select>
              <input type="number" min="1" class="bg-surface-darker border border-dim rounded px-2 py-1 text-xs text-default w-24"
                .value=${this.formTarget}
                @input=${t=>this.formTarget=t.target.value} />
              <select class="bg-surface-darker border border-dim rounded px-2 py-1 text-xs text-default"
                .value=${this.formPeriod}
                @change=${t=>this.formPeriod=t.target.value}>
                ${af.map(t=>l`<option value=${t.id} ?selected=${this.formPeriod===t.id}>${t.label}</option>`)}
              </select>
              <lc-button size="xs" variant="primary" @click=${()=>this._addGoal()}>Add</lc-button>
            </div>
          </lc-card>
        `:""}
        ${e.length===0&&!this.formOpen?l`
          <lc-card padding="sm">
            <div class="text-xs text-muted">No goals yet. Set a posting cadence or a follower target.</div>
          </lc-card>
        `:""}
        ${e.map(t=>{let s=sm(t,{posts:this.posts,profiles:this.profiles}),n=t.metric==="er"?`${s.current.toFixed(1)}%`:se(s.current);return l`
            <lc-card padding="sm" gap="sm">
              <div class="flex items-center gap-2">
                <span class="text-xs font-semibold flex-1">${wx(t.metric)} · ${se(t.target)} ${vx(t.period)}</span>
                <span class="text-xs ${s.pct>=1?"text-success font-semibold":"text-muted"}">${n} / ${se(t.target)}</span>
                <button class="bg-transparent border-none cursor-pointer text-muted hover:text-danger p-0.5" title="Delete goal" @click=${()=>this._removeGoal(t.id)}>
                  <lc-icon name="x" size="12"></lc-icon>
                </button>
              </div>
              <lc-progress-bar value=${Math.round(s.pct*100)} max="100"></lc-progress-bar>
            </lc-card>
          `})}
      </section>
    `},_renderLadders(){let e=this.growthState;return e?.ladders?l`
      <section class="flex flex-col gap-2">
        <h2 class="m-0 text-[11px] font-semibold uppercase tracking-wider text-muted">Milestones</h2>
        <div class="grid grid-cols-2 gap-3 max-md:grid-cols-1">
          ${e.ladders.map(t=>l`
            <lc-card padding="sm" gap="sm">
              <div class="flex items-center gap-2">
                <lc-icon name=${t.icon} size="13" class="text-primary"></lc-icon>
                <span class="text-xs font-semibold flex-1">${t.label}</span>
                <span class="text-xs text-muted">${se(t.current)}${t.next?` / next ${se(t.next)}`:" \xB7 complete"}</span>
              </div>
              <div class="flex items-center gap-1">
                ${t.rungs.map(s=>l`
                  <div class="flex-1 flex flex-col items-center gap-1" title=${`${t.label} ${s.value.toLocaleString()}`}>
                    <div class="w-full h-1.5 rounded-full" style="background: ${s.achieved?"var(--color-primary)":"var(--color-surface-light)"};"></div>
                    <span class="text-[9px] ${s.achieved?"text-primary font-semibold":"text-muted"}">${se(s.value)}</span>
                  </div>
                `)}
              </div>
            </lc-card>
          `)}
        </div>
      </section>
    `:""},_renderAchievements(){let e=this.growthState,t=this.achievements.unlocked||{};if(!e?.ladders)return"";let s=e.ladders.flatMap(n=>n.rungs.map(r=>({...r,label:`${n.label} \xB7 ${se(r.value)}`,icon:n.icon})));return l`
      <section class="flex flex-col gap-2">
        <h2 class="m-0 text-[11px] font-semibold uppercase tracking-wider text-muted">Achievements</h2>
        <div class="grid grid-cols-4 gap-2 max-md:grid-cols-2">
          ${s.map(n=>{let r=t[n.id];return l`
              <div class="flex flex-col items-center gap-1 px-2 py-3 rounded border text-center ${r?"":"opacity-35"}"
                style="border-color: ${r?"color-mix(in srgb, var(--color-primary) 40%, transparent)":"var(--border-color)"}; background: var(--color-surface-darker);">
                <lc-icon name=${n.icon} size="18" class=${r?"text-primary":"text-muted"}></lc-icon>
                <span class="text-[10px] font-semibold leading-tight">${n.label}</span>
                <span class="text-[9px] text-muted">${r?new Date(r).toLocaleDateString():"locked"}</span>
              </div>
            `})}
        </div>
      </section>
    `},render(){return l`
      <div class="block w-full h-full overflow-y-auto bg-surface">
        <div class="max-w-[900px] mx-auto px-8 pt-6 pb-16 flex flex-col gap-4">
          <header class="flex flex-col gap-0.5">
            <h1 class="m-0 text-2xl font-semibold text-default tracking-tight">Goals</h1>
            <p class="m-0 text-[13px] text-muted">Targets, milestones and the streak that keeps you shipping.</p>
          </header>
          <div class="grid grid-cols-2 gap-3 max-md:grid-cols-1">
            ${this._renderLevelHeader()}
            ${this._renderStreak()}
          </div>
          ${this._renderGoals()}
          ${this._renderLadders()}
          ${this._renderAchievements()}
        </div>
      </div>
    `}});var xx=[["year",31536e6],["month",2592e6],["week",6048e5],["day",864e5],["hour",36e5],["minute",6e4]],Vt=(e,t="en",s=Date.now())=>{let n=Date.parse(e||"");if(Number.isNaN(n))return"";let r=n-s;try{let o=new Intl.RelativeTimeFormat(t,{numeric:"auto"});for(let[i,a]of xx)if(Math.abs(r)>=a)return o.format(Math.round(r/a),i);return o.format(0,"second")}catch{return""}};var Xa=[["views","Views"],["likes","Likes"],["comments","Comm."],["saves","Saves"],["shares","Shares"],["follows","Follows"]],$x=e=>{if(!e)return"";let t=Date.now()-new Date(e).getTime();if(!Number.isFinite(t))return"";let s=Math.floor(t/864e5);return s<1?`${Math.max(1,Math.floor(t/36e5))}h ago`:`${s}d ago`},kx=e=>A.platforms().find(t=>t.id===e)?.icon||"globe",cf=e=>Object.values(e.publications||{}).some(t=>t.mediaId),df=(e,t)=>`${e} ${t}${e===1?"":"s"}`,uf=T({tag:"insights-journal-view",props:{uri:"",posts:p.array({defaultValue:[],sync:"insights"}),profiles:p.array({defaultValue:[],sync:"insights"}),drafts:p.object({defaultValue:{}}),followerDrafts:p.object({defaultValue:{}}),savingAll:!1,canFetchStats:!1,fetchingId:"",statsError:"",insightsPulledAt:p.string({defaultValue:"",sync:"social"}),pulling:!1},connected(){A.importerAvailable("yt-dlp").then(e=>{this.canFetchStats=e}).catch(()=>{})},_openPost(e){N(`social://post/${e.id}`)},_logRows(){return this.posts.filter(t=>t.status==="posted"&&t.postedAt).sort((t,s)=>{let n=Be(t)?0:1,r=Be(s)?0:1;return n!==r?n-r:(s.postedAt||"")<(t.postedAt||"")?-1:1})},_setDraft(e,t,s){let n=this.drafts;this.drafts={...n,[e]:{...n[e]||{},[t]:s}}},_draftHasEdits(e){let t=this.drafts[e];return t&&Object.values(t).some(s=>s!==""&&s!=null)},async _logRow(e){let t=this.drafts[e.id]||{},s=K(e)||{},n={at:new Date().toISOString()};for(let[o]of Xa)n[o]=t[o]!==void 0&&t[o]!==""?Number(t[o])||0:Number(s[o])||0;await A.savePost({...e,metrics:[...e.metrics||[],n]});let r={...this.drafts};delete r[e.id],this.drafts=r},async _logAll(){if(!this.savingAll){this.savingAll=!0;try{let e=this._logRows().filter(t=>this._draftHasEdits(t.id));for(let t of e)await this._logRow(t);e.length&&q.notify({title:"Metrics logged",body:`${e.length} post${e.length===1?"":"s"} updated`,kind:"info"})}finally{this.savingAll=!1}}},async _logFollowers(e){let t=this.followerDrafts[e.id];t===void 0||t===""||(await A.logFollowerCount(e.id,Number(t)),this.followerDrafts={...this.followerDrafts,[e.id]:""},le.refresh())},_postUrl(e){return Object.values(e.postedUrls||{}).find(Boolean)||""},async _fetchRow(e){let t=this._postUrl(e);if(!t)return!1;this.fetchingId=e.id;try{let s=await A.fetchPostStats(t),n=this.drafts,r={...n[e.id]||{}},o=!1;for(let i of["views","likes","comments"])s?.[i]!=null&&(r[i]=String(s[i]),o=!0);return this.drafts={...n,[e.id]:r},o}catch(s){return this.statsError=s?.message||String(s),!1}finally{this.fetchingId=""}},async _pullInstagram(){if(!this.pulling){this.pulling=!0;try{let{posts:e,profiles:t}=await A.pullInsights();await le.refresh(),q.notify({title:"Insights pulled",body:`${df(t,"account")} and ${df(e,"post")} updated from Instagram.`,kind:"info"})}catch(e){q.notify({title:"Pulling insights failed",body:e instanceof Error?e.message:String(e),kind:"error"})}finally{this.pulling=!1}}},async _fetchAllDue(){this.statsError="";let e=this._logRows().filter(t=>Be(t)&&this._postUrl(t)&&!cf(t));for(let t of e)await this._fetchRow(t)},_renderProfilesSection(){let e=this.profiles;return e.length?l`
      <lc-card padding="sm" gap="sm">
        <div class="text-[11px] font-semibold uppercase tracking-wider text-muted">Follower counts</div>
        <div class="flex flex-col gap-1.5">
          ${e.map(t=>{let s=ka(t),n=t.followerSnapshots||[];return l`
              <div class="flex items-center gap-2">
                <lc-icon name=${kx(t.platform)} size="13" class="text-primary flex-shrink-0"></lc-icon>
                <span class="text-xs truncate flex-1">${t.displayName||t.handle}</span>
                ${n.length>1?l`<lc-sparkline .data=${n.map(r=>Number(r.count)||0)} width="60" height="16"></lc-sparkline>`:""}
                <span class="text-xs text-muted w-16 text-right">${s?se(s):"-"}</span>
                <input type="number" min="0"
                  class="bg-surface-darker border border-dim rounded px-1 py-0.5 text-xs text-default w-[88px] text-right"
                  placeholder="new count"
                  .value=${this.followerDrafts[t.id]??""}
                  @input=${r=>this.followerDrafts={...this.followerDrafts,[t.id]:r.target.value}}
                  @keydown=${r=>{r.key==="Enter"&&this._logFollowers(t)}} />
                <lc-button size="xs" variant="ghost" @click=${()=>this._logFollowers(t)}>Log</lc-button>
              </div>
            `})}
        </div>
      </lc-card>
    `:""},render(){let e=this._logRows(),t=e.some(s=>this._draftHasEdits(s.id));return l`
      <div class="block w-full h-full overflow-y-auto bg-surface">
        <div class="max-w-[1100px] mx-auto px-8 pt-6 pb-16 flex flex-col gap-4">
          <header class="flex items-start justify-between gap-4 flex-wrap">
            <div class="flex flex-col gap-0.5">
              <h1 class="m-0 text-2xl font-semibold text-default tracking-tight">Log metrics</h1>
              <p class="m-0 text-[13px] text-muted">Snapshot follower counts and post performance: the data behind the dashboard.</p>
            </div>
            <div class="flex items-center gap-2">
              ${this.insightsPulledAt?l`<span class="text-[11px] text-muted">Last pulled ${Vt(this.insightsPulledAt)}</span>`:""}
              ${A.hasConnectedProfiles()?l`
                <lc-button size="sm" variant="ghost" ?disabled=${this.pulling} @click=${()=>this._pullInstagram()}>
                  <lc-icon name="instagram" size="13"></lc-icon> ${this.pulling?"Pulling\u2026":"Pull from Instagram"}
                </lc-button>
              `:""}
              ${this.canFetchStats?l`
                <lc-button size="sm" variant="ghost" ?disabled=${!!this.fetchingId} @click=${()=>this._fetchAllDue()}>
                  <lc-icon name="download" size="13"></lc-icon> Fetch due
                </lc-button>
              `:""}
              <lc-button size="sm" variant="primary" ?disabled=${!t||this.savingAll} @click=${()=>this._logAll()}>
                ${this.savingAll?"Saving\u2026":"Save all"}
              </lc-button>
            </div>
          </header>

          ${this._renderProfilesSection()}
          ${this.statsError?l`<div class="text-[11px] text-warning leading-snug">${this.statsError}</div>`:""}

          ${e.length===0?l`
            <lc-empty-state icon="send" description="Nothing posted yet. Mark a post as posted to log metrics."></lc-empty-state>
          `:l`
            <div class="overflow-x-auto">
              <table class="w-full text-xs" style="min-width:760px;">
                <thead>
                  <tr class="text-[10px] text-muted text-left">
                    <th class="font-medium py-1 pr-2">Post</th>
                    <th class="font-medium pr-2">Posted</th>
                    <th class="font-medium pr-2">Trend</th>
                    ${Xa.map(([,s])=>l`<th class="font-medium text-right pr-1">${s}</th>`)}
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  ${e.map(s=>{let n=Be(s),r=K(s)||{},o=this.drafts[s.id]||{},i=s.metrics||[];return l`
                      <tr class="border-t border-dim align-middle">
                        <td class="py-1.5 pr-2 max-w-[220px]">
                          <div class="flex items-center gap-1.5">
                            ${n?l`<span class="w-1.5 h-1.5 rounded-full bg-warning flex-shrink-0" title="Snapshot due (${n})"></span>`:""}
                            <a class="truncate text-default hover:text-primary cursor-pointer" @click=${()=>this._openPost(s)}>
                              ${s.title||"Untitled"}
                            </a>
                            ${n?l`<lc-tag size="sm" variant="warning">${n}</lc-tag>`:""}
                          </div>
                        </td>
                        <td class="pr-2 text-muted whitespace-nowrap">${$x(s.postedAt)}</td>
                        <td class="pr-2">
                          ${i.length>1?l`<lc-sparkline .data=${i.map(a=>Number(a.views)||0)} width="60" height="18"></lc-sparkline>`:l`<span class="text-[10px] text-muted">${i.length?se(r.views):"-"}</span>`}
                        </td>
                        ${Xa.map(([a])=>l`
                          <td class="text-right pr-1">
                            <input type="number" min="0"
                              class="bg-surface-darker border border-dim rounded px-1 py-0.5 text-xs text-default w-[64px] text-right"
                              placeholder=${String(r[a]??0)}
                              .value=${o[a]??""}
                              @input=${c=>this._setDraft(s.id,a,c.target.value)} />
                          </td>
                        `)}
                        <td class="pl-1 whitespace-nowrap">
                          ${cf(s)?l`
                            <lc-tag size="sm" variant="info" class="align-middle mr-1" title="Pulled from Instagram">auto</lc-tag>
                          `:this.canFetchStats&&this._postUrl(s)?l`
                            <button class="text-muted hover:text-primary align-middle mr-1 bg-transparent border-none cursor-pointer" title="Fetch views/likes/comments"
                              ?disabled=${!!this.fetchingId}
                              @click=${()=>{this.statsError="",this._fetchRow(s)}}>
                              <lc-icon name=${this.fetchingId===s.id?"loader":"download"} size="13"></lc-icon>
                            </button>
                          `:""}
                          <lc-button size="xs" variant="ghost" ?disabled=${!this._draftHasEdits(s.id)}
                            @click=${()=>this._logRow(s)}>Log</lc-button>
                        </td>
                      </tr>
                    `})}
                </tbody>
              </table>
            </div>
          `}
        </div>
      </div>
    `}});var Za=5,_x=/\.(png|jpe?g|webp|gif|avif)$/i,Sx={video:"Reel",carousel:"Carousel",image:"Image"},ns=e=>Math.round(e).toLocaleString("en-US"),el=e=>e.coverUri||e.assets.find(t=>_x.test(t))||"",Ax=e=>{let t=new Date(e||"");if(Number.isNaN(t.getTime()))return"";let s=t.toLocaleDateString("en-GB",{day:"numeric",month:"short"}),n=t.toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit",hourCycle:"h23"});return`${s} ${n}`},Ix=e=>String(e.handle||e.displayName||"").replace(/^@+/,""),pf=T({tag:"insights-results-view",style:!0,props:{uri:"",scope:p.string({defaultValue:"all",sync:"social"}),posts:p.array({defaultValue:[],sync:"insights"}),profiles:p.array({defaultValue:[],sync:"insights"}),accountDays:p.object({defaultValue:{},sync:"insights"}),period:p.string({defaultValue:"30",sync:"insights"}),_all:!1,_thumbs:p.object({defaultValue:{}})},connected(){return this._loadThumbs()},updated({changedProps:e}){if(e.has("posts"))return this._loadThumbs()},async _loadThumbs(){let e=this.posts.filter(n=>!(n.id in this._thumbs)&&(el(n)||n.remoteMedia?.thumbnailUrl));if(!e.length)return;let t=await Et(e.map(el).filter(Boolean)),s={...this._thumbs};for(let n of e)s[n.id]=t[el(n)]||n.remoteMedia?.thumbnailUrl||"";this._thumbs=s},_renderStats(e){let t=e.days,s=r=>r?`vs previous ${t} days`:`last ${t} days`,n=(r,o,i,a,c,d="")=>l`
      <lc-card class="rv-stat" padding="md" gap="sm" data-stat=${r}>
        <lc-stat title=${o} value=${i} delta=${a?.delta??""} trend=${a?.trend??"flat"} desc=${s(a)}></lc-stat>
        <lc-sparkline class="rv-spark" .data=${c} width="220" height="36" show-area></lc-sparkline>
        ${d}
      </lc-card>
    `;return l`
      <lc-grid class="rv-stats" min-column-width="200px" gap="md">
        ${n("followers","Followers",e.followers.known?ns(e.followers.value):"0",e.followers.known?e.followers.change:null,e.followers.series,e.followers.known?"":l`<span class="rv-muted">No follower counts yet.</span>`)}
        ${n("reach","Reach",ns(e.reach.value),e.reach.change,e.reach.series,l`<span class="rv-muted">${se(e.reach.views)} views</span>`)}
        ${n("engagement","Engagement",kt(e.engagement.value),e.engagement.change,e.engagement.series)}
        ${n("saves","Saves",ns(e.saves.value),e.saves.change,e.saves.series)}
      </lc-grid>
    `},_renderFollowers(e){let t=e.at(-1)?.value??0,s=e.at(-2)?.value??t,n=t-s,r=`${n>0?"+":n<0?"-":""}${Math.abs(n).toLocaleString("en-US")} followers`;return l`
      <lc-card class="rv-followers" icon="users" heading="Followers" padding="md">
        <span slot="actions" class="rv-muted">${e.length} months</span>
        ${e.length?l`<lc-bar-chart .data=${e} height="180" show-axis .currentIndex=${e.length-1} callout=${r}></lc-bar-chart>`:l`<lc-empty-state size="sm" icon="users" description="Pull insights or connect an account to track followers."></lc-empty-state>`}
      </lc-card>
    `},_renderWorks(e){let t=Math.max(...e.map(s=>s.ratio),1);return l`
      <lc-card class="rv-works" icon="sparkles" heading="What works" padding="md">
        <span slot="actions" class="rv-muted">Views vs your average</span>
        ${e.length?e.map(s=>l`
              <div class="rv-work" data-work=${s.label}>
                <span class="rv-work-label" title=${`${s.n} posts`}>${s.label}</span>
                <lc-progress-bar class="rv-work-bar" size="sm" .value=${s.ratio} .max=${t} variant=${s.ratio>=1?"success":"default"}></lc-progress-bar>
                <span class="rv-work-value" ?data-up=${s.ratio>=1}>${Ma(s.ratio)}</span>
              </div>
            `):l`<lc-empty-state size="sm" icon="sparkles" description="Posts with numbers show what works here."></lc-empty-state>`}
      </lc-card>
    `},_renderPosts(e){let t=this.scope==="all"&&this.profiles.length>1,s=this._all?e:e.slice(0,Za),n=new Map(s.map(a=>[a.post.id,a.post])),r=a=>{let c=this.profiles.find(d=>a.profileIds.includes(d.id));return t&&c?l`<lc-badge soft dot size="xs">@${Ix(c)}</lc-badge>`:""},o=[{name:"Post",render:(a,c)=>{let d=n.get(String(c.id));if(!d)return"";let u=this._thumbs[d.id];return l`
            <span class="rv-post">
              <span class="rv-thumb">${u?l`<img src=${u} alt="" />`:l`<lc-icon name="image" size="14"></lc-icon>`}</span>
              <span class="rv-post-text">
                <span class="rv-post-title">${d.title||"Untitled"}</span>
                <span class="rv-post-meta">${r(d)} ${Sx[mn(d)]||"Post"}, ${Ax(d.postedAt)}</span>
              </span>
            </span>
          `}},{name:"Reach",align:"right"},{name:"Views",align:"right"},{name:"Likes",align:"right"},{name:"Saves",align:"right"},{name:"vs avg",align:"right",render:(a,c)=>l`<span class="rv-ratio" ?data-up=${!!c.up}>${a}</span>`}],i=s.map(a=>({id:a.post.id,Reach:ns(a.reach),Views:ns(a.views),Likes:ns(a.likes),Saves:ns(a.saves),"vs avg":Ma(a.vsAvg),up:a.vsAvg>=1}));return l`
      <lc-card class="rv-posts" icon="send" heading="Posts" padding="none">
        ${e.length>Za?l`<lc-button slot="actions" size="xs" ghost data-all @click=${()=>{this._all=!this._all}}>
              ${this._all?`Top ${Za}`:`All ${e.length} posts`}
            </lc-button>`:""}
        ${e.length?l`<lc-table .columns=${o} .rows=${i}
              .selectRow=${a=>N(`social://post/${String(a.id)}`)}></lc-table>`:l`<lc-empty-state size="sm" icon="send" description="No measured posts in this period."></lc-empty-state>`}
      </lc-card>
    `},render(){let e=le.results();return l`
      <div class="rv-inner">
        ${this._renderStats(e.stats)}
        <div class="rv-row">
          ${this._renderFollowers(e.months)}
          ${this._renderWorks(e.works)}
        </div>
        ${this._renderPosts(e.posts)}
      </div>
    `}});var Tx={worked:"",didNot:"",change:""},mf={now:{label:"Now",variant:"info"},done:{label:"Done",variant:"success"},skipped:{label:"Skipped",variant:"default"}},Ex={worked:"The posts, times and hooks that pulled their weight, and why.",didNot:"What missed, and what it cost.",change:"One thing to do differently next week."},Dx=e=>e instanceof Error?e.message:String(e),hf=T({tag:"insights-reviews-view",style:!0,props:{uri:"",scope:p.string({defaultValue:"all",sync:"social"}),posts:p.array({defaultValue:[],sync:"insights"}),profiles:p.array({defaultValue:[],sync:"insights"}),accountDays:p.object({defaultValue:{},sync:"insights"}),reviews:p.array({defaultValue:[],sync:"insights"}),selectedWeek:p.string({defaultValue:"",sync:"insights"}),_drafts:p.object({defaultValue:null}),_busy:""},willUpdate({changedProps:e}){e.has("selectedWeek")&&(this._drafts=null)},_selected(){return this.selectedWeek||le.currentWeek()},_values(e){return this._drafts??e?.sections??Tx},_edit(e,t,s){this._drafts={...this._values(e),[t]:s}},async _run(e,t){if(this._busy)return null;this._busy=e;try{return await t()}catch(s){return q.message(Dx(s),{kind:"error"}),null}finally{this._busy=""}},async _save(e,t){let s=this._values(t);await this._run("save",()=>le.saveReview(e,s))&&(this._drafts=null,q.message("Review saved.",{kind:"info"}))},_promote(e){let t=e.hookPost;return t?this._run("promote",()=>W.saveHookToLibrary(t,{views:se(e.bestReach)})):null},_renderWeeks(e,t){return l`
      <lc-card class="rvw-weeks" icon="calendar" heading="Weeks" padding="none">
        ${e.map(s=>l`
          <lc-list-row flat class="rvw-week" data-week=${s.start} ?selected=${s.start===t}
            label=${s.state==="now"?`Week ${s.number}, ${Ps(s.start)}`:`Week ${s.number}`}
            hint=${dm(s)}
            @click=${()=>le.selectWeek(s.start)}>
            <lc-badge slot="trailing" soft size="sm" variant=${mf[s.state].variant} data-state=${s.state}>${mf[s.state].label}</lc-badge>
          </lc-list-row>
        `)}
      </lc-card>
    `},_renderDonut(e){let t=Math.max(0,e.target-e.posted),s=e.posted||t?[{label:"Posted",value:e.posted,color:"var(--color-primary)"},{label:"To go",value:t,color:"var(--color-surface-darker, var(--color-surface-dark))"}]:[{label:"To go",value:1,color:"var(--color-surface-darker, var(--color-surface-dark))"}];return l`
      <lc-pie-chart class="rvw-donut" donut .size=${104} .donutWidth=${12} .showLegend=${!1} .data=${s}
        center-label=${e.target?`${e.posted}/${e.target}`:String(e.posted)} center-sub="posts"></lc-pie-chart>
    `},_renderStrip(e){let t=e.followers;return l`
      <lc-grid class="rvw-strip" min-column-width="120px" gap="sm">
        <lc-stat size="sm" data-stat="followers" value=${`${t>0?"+":t<0?"-":""}${Math.abs(t).toLocaleString("en-US")}`} desc="followers"></lc-stat>
        <lc-stat size="sm" data-stat="reach" value=${e.reach.toLocaleString("en-US")} delta=${e.reachChange?.delta??""} trend=${e.reachChange?.trend??"flat"} desc="reach"></lc-stat>
        <lc-stat size="sm" data-stat="best" value=${e.bestReach.toLocaleString("en-US")} desc="best post reach"></lc-stat>
        ${e.editions==null?"":l`<lc-stat size="sm" data-stat="editions" value=${String(e.editions)} desc="series editions"></lc-stat>`}
      </lc-grid>
    `},_renderCard(e,t){let s=this._values(t),n=!!this._busy;return l`
      <lc-card class="rvw-card" padding="lg" gap="lg" data-review=${e.start}>
        <div class="rvw-head">
          <span class="rvw-number">${e.number}</span>
          <div class="rvw-titles">
            <span class="rvw-title">Week ${e.number}</span>
            <span class="rvw-sub">${e.range}, ${e.accounts}</span>
          </div>
          ${this._renderDonut(e)}
        </div>
        ${this._renderStrip(e)}
        ${Cs.map(({key:r,heading:o})=>l`
          <div class="rvw-field" data-section=${r}>
            <span class="rvw-label">${o}</span>
            <lc-textarea rows="3" fullWidth resize="vertical" placeholder=${Ex[r]} .value=${s[r]}
              @input=${i=>this._edit(t,r,i.detail.value)}></lc-textarea>
          </div>
        `)}
        <div class="rvw-actions">
          <lc-button size="sm" primary data-save ?disabled=${n} @click=${()=>this._save(e.start,t)}>Save the review</lc-button>
          <lc-button size="sm" ghost data-promote ?disabled=${n||!e.hookPost}
            title=${e.hookPost?`From ${e.hookPost.title||"the best post"}`:"No post of this week has a hook"}
            @click=${()=>this._promote(e)}>Promote the hook to the library</lc-button>
        </div>
      </lc-card>
    `},render(){let e=this._selected(),t=cm(this.reviews,le.currentWeek()),s=this.reviews.find(n=>n.week===e)??null;return l`
      <div class="rvw-inner">
        ${this._renderWeeks(t,e)}
        ${this._renderCard(le.weekSummary(e),s)}
      </div>
    `}});var Ox=/^[a-z][a-z\d+.-]*:/i,Mx=(e,t)=>{let s=new Date(e);if(Number.isNaN(s.getTime()))return"";try{return s.toLocaleString(t,{dateStyle:"medium",timeStyle:"short"})}catch{return s.toISOString()}},ff=T({tag:"lc-comment",style:!0,props:{author:"",avatar:"",at:"",body:"",concealed:!1,href:"",actions:p.function({defaultValue:null})},render(){let e=typeof document>"u"?"en":document.documentElement.lang||"en",t=Vt(this.at,e);return l`
      <lc-avatar class="comment-avatar" part="lc-comment-avatar" size="sm" src=${this.avatar} name=${this.author}></lc-avatar>
      <div class="comment-main" part="lc-comment-main">
        <div class="comment-header" part="lc-comment-header">
          ${this.href?l`<lc-link
                class="comment-author"
                part="lc-comment-author"
                href=${this.href}
                label=${this.author}
                ?external=${Ox.test(this.href)}
              ></lc-link>`:l`<span class="comment-author" part="lc-comment-author">${this.author}</span>`}
          ${t?l`<time class="comment-time" part="lc-comment-time" datetime=${this.at} title=${Mx(this.at,e)}>${t}</time>`:""}
          ${this.concealed?l`<lc-badge class="comment-hidden" part="lc-comment-hidden" size="xs">${U("lc-comment","hidden")}</lc-badge>`:""}
        </div>
        ${this.body?l`<p class="comment-body" part="lc-comment-body">${this.body}</p>`:""}
        ${this.actions?l`<div class="comment-actions" part="lc-comment-actions">${this.actions()}</div>`:""}
      </div>
    `}});var ze="lc-pagination",gf=T({tag:"lc-pagination",props:{current:1,total:1,siblings:1,showFirst:!0,showLast:!0,showPrevNext:!0,size:p.string({defaultValue:"md",enum:["sm","md","lg"]}),variant:p.string({defaultValue:"default",enum:["default","simple","loadmore","pager"]}),previousLink:p.object({attribute:!1,defaultValue:null}),nextLink:p.object({attribute:!1,defaultValue:null}),loadmoreText:"",hasMore:!0,hrefFor:p.function()},style:!0,goToPage(e){e<1||e>this.total||e===this.current||(this.current=e,this.$emit("change",{page:this.current}))},next(){this.goToPage(this.current+1)},prev(){this.goToPage(this.current-1)},_loadMore(){this.$emit("loadmore")},_getPageNumbers(){let e=[],t=Math.max(1,this.current-this.siblings),s=Math.min(this.total,this.current+this.siblings);this.showFirst&&t>1&&(e.push(1),t>2&&e.push("..."));for(let n=t;n<=s;n++)e.push(n);return this.showLast&&s<this.total&&(s<this.total-1&&e.push("..."),e.push(this.total)),e},_ctrl(e,{cls:t="",label:s,content:n,disabled:r=!1}){let o=e===this.current,i=`pagination-button ${t} ${o?"active":""} ${r?"disabled":""}`.replace(/\s+/g," ").trim();return this.hrefFor?r?l`<span class=${i} aria-label=${s} aria-disabled="true">${n}</span>`:l`<lc-link class=${i} href=${this.hrefFor(e)} aria-label=${s} aria-current=${o?"page":P}>${n}</lc-link>`:l`<button type="button" class=${i} ?disabled=${r} @click=${()=>this.goToPage(e)} aria-label=${s} aria-current=${o?"page":"false"}>${n}</button>`},renderDefault(){let e=this._getPageNumbers(),t=this.current>1,s=this.current<this.total;return l`
      <nav class="pagination" role="navigation" aria-label=${U(ze,"nav")}>
        <ul class="pagination-list">
          ${this.showPrevNext?l`<li>${this._ctrl(this.current-1,{cls:"prev",label:U(ze,"prevPage"),disabled:!t,content:l`<lc-icon name="chevron-left" size="14"></lc-icon>`})}</li>`:P}

          ${e.map(n=>n==="..."?l`<li><span class="pagination-ellipsis">&hellip;</span></li>`:l`<li>${this._ctrl(n,{label:U(ze,"page",{page:n}),content:n})}</li>`)}

          ${this.showPrevNext?l`<li>${this._ctrl(this.current+1,{cls:"next",label:U(ze,"nextPage"),disabled:!s,content:l`<lc-icon name="chevron-right" size="14"></lc-icon>`})}</li>`:P}
        </ul>
      </nav>
    `},renderSimple(){let e=this.current>1,t=this.current<this.total;return l`
      <nav class="pagination" role="navigation" aria-label=${U(ze,"nav")}>
        <div class="pagination-simple">
          ${this._ctrl(this.current-1,{cls:"prev",label:U(ze,"prevPage"),disabled:!e,content:l`<lc-icon name="chevron-left" size="14"></lc-icon><span>${U(ze,"prev")}</span>`})}
          <span class="pagination-info">${U(ze,"pageOf",{current:this.current,total:this.total})}</span>
          ${this._ctrl(this.current+1,{cls:"next",label:U(ze,"nextPage"),disabled:!t,content:l`<span>${U(ze,"next")}</span><lc-icon name="chevron-right" size="14"></lc-icon>`})}
        </div>
      </nav>
    `},renderLoadmore(){return l`
      <div class="pagination-loadmore">
        <button type="button"
          class="pagination-button loadmore"
          ?disabled=${!this.hasMore}
          @click=${this._loadMore}
        >
          ${this.loadmoreText||U(ze,"loadMore")}
        </button>
      </div>
    `},_pagerLink(e,t){let s=t==="previous"?"chevron-left":"chevron-right",n=U(ze,t==="previous"?"prevPage":"nextPage");return e?l`
      <lc-link class="pagination-pager-link ${t}" href=${e.href} aria-label=${`${n}: ${e.label}`}>
        ${t==="previous"?l`<lc-icon name=${s} size="16"></lc-icon>`:P}
        <span class="pagination-pager-text">
          <span class="pagination-pager-hint">${e.hint||n}</span>
          <span class="pagination-pager-label">${e.label}</span>
        </span>
        ${t==="next"?l`<lc-icon name=${s} size="16"></lc-icon>`:P}
      </lc-link>
    `:l`<span class="pagination-pager-link ${t}" aria-disabled="true"></span>`},renderPager(){return l`
      <nav class="pagination pagination-pager" role="navigation" aria-label=${U(ze,"nav")}>
        ${this._pagerLink(this.previousLink,"previous")}
        ${this._pagerLink(this.nextLink,"next")}
      </nav>
    `},render(){return this.variant==="pager"?this.renderPager():this.variant==="simple"?this.renderSimple():this.variant==="loadmore"?this.renderLoadmore():this.renderDefault()}});var Cx=(e,t)=>{let s=e.schema?.[t]?.targetModel;return Array.isArray(s)?s:typeof s=="string"&&s!=="*"?[s]:[]},Px=e=>{let t={};for(let[s,n]of Object.entries(e))t[s]=n;return t},Rx=(e,t,{name:s,eager:n,ready:r})=>{let o=0,i=!1,a=!1,c=!1,d=()=>{if(!i){a=!0;return}c||(c=!0,queueMicrotask(()=>{c=!1,u.refresh().catch(()=>{})}))},u=xe(async()=>{a=!1;let g=await e.query(t);return o=g.total,i=!0,a&&queueMicrotask(d),g.rows},{name:`query:${s}`,eager:n,ready:r});u.own(hr(e.name,void 0,d));for(let g of t.includes??[])for(let h of Cx(e,g))u.own(hr(h,void 0,d));return{name:u.name,value:u.value,pending:u.pending,error:u.error,ensure:()=>u.ensure(),refresh:()=>u.refresh(),invalidate:()=>u.invalidate(),mutate:g=>u.mutate(g),peek:()=>u.peek(),subscribe:g=>u.subscribe(g),own:g=>u.own(g),dispose:()=>u.dispose(),get total(){return o}}},bf=(e,t={})=>{let{name:s=e.name,eager:n=!0,ready:r,...o}=t;return Rx(e,Px(o),{name:s,eager:n,ready:r})};var yo="lc-data-table",yf=T({tag:"lc-data-table",style:!0,props:{columns:p.array({defaultValue:[]}),rows:p.array({defaultValue:[]}),query:p.object({attribute:!1,defaultValue:null}),pageSize:25,pageSizes:p.array({defaultValue:[25,50,100]}),page:1,sortBy:"",sortDir:p.string({defaultValue:"asc",enum:["asc","desc"]}),sortable:!0,selectRow:p.function(),isSelected:p.function(),emptyMessage:"",compact:!1,_queryKey:p.string({reactive:!1,defaultValue:""}),_resource:p.object({reactive:!1,defaultValue:null}),_queryOffs:p.array({reactive:!1,defaultValue:[]})},events:{"page-change":p.object({page:p.number(),pageSize:p.number()}),sort:p.object({sortBy:p.string(),sortDir:p.string()})},connected(){this._syncQuery(),this.$own(()=>this._disposeQuery())},willUpdate({changedProps:e}){let t=e.get("rows"),s=e.has("rows")&&t!==void 0&&t.length!==this.rows.length,n=["sortBy","sortDir","pageSize"].some(o=>e.has(o)&&e.get(o)!==void 0),r=e.has("query")&&e.get("query")!==void 0&&JSON.stringify(e.get("query"))!==JSON.stringify(this.query);(s||n||r)&&(this.page=1),this._syncQuery()},_syncQuery(){let e=this.query;if(!e?.model){this._resource!==null&&(this._disposeQuery(),this._queryKey="");return}let t=typeof e.model=="string"?pi(e.model,()=>{}):e.model;if(!ui(t))return;let s=JSON.stringify([t.name,e.where??null,e.includes??null,this.page,this.pageSize,this.sortBy,this.sortDir]);if(s===this._queryKey&&this._resource!==null)return;this._queryKey=s,this._disposeQuery();let n=bf(t,{where:e.where,includes:e.includes,order:this.sortBy?this.sortDir==="desc"?`-${this.sortBy}`:this.sortBy:void 0,limit:this.pageSize,offset:(this.page-1)*this.pageSize}),r=()=>this.$requestUpdate();this._resource=n,this._queryOffs=[n.value.subscribe(r),n.pending.subscribe(r),n.error.subscribe(r)],n.ensure().catch(()=>{})},_disposeQuery(){let e=this._queryOffs;this._queryOffs=[];for(let s of e)s();let t=this._resource;this._resource=null,t?.dispose()},_count(){if(this.query?.model){let e=this._resource;return e!==null?e.total:0}return this.rows.length},_queryRows(){let e=this._resource,t=e!==null?e.value.value:void 0;return Array.isArray(t)?t:[]},_emptyMessage(){let e=this._resource;return e===null?this.emptyMessage:e.error.value?U(yo,"failed"):e.pending.value&&this._queryRows().length===0?U(yo,"loading"):this.emptyMessage},_go(e){let t=go(e,this._count(),this.pageSize);t!==this.page&&(this.page=t,this.$emit("page-change",{page:t,pageSize:this.pageSize}))},_resize(e){!(e>0)||e===this.pageSize||(this.pageSize=e,this.$emit("page-change",{page:1,pageSize:e}))},_sort(e){e.stopPropagation(),this.sortBy=e.detail.sortBy,this.sortDir=e.detail.sortDir,this.$emit("sort",{sortBy:this.sortBy,sortDir:this.sortDir})},_renderFooter(){let e=this._count();if(!e)return"";let t=Ja(e,this.pageSize),s=go(this.page,e,this.pageSize),n=this.pageSizes.filter(r=>r>0);return l`
      <div class="lc-data-table-footer" data-range>
        <span class="lc-data-table-range">${U(yo,"range",Bh(s,this.pageSize,e))}</span>
        ${n.length>1&&e>Math.min(...n)?l`
          <label class="lc-data-table-size">
            <span>${U(yo,"perPage")}</span>
            <lc-select size="sm" data-page-size .value=${String(this.pageSize)} .options=${n.map(r=>({value:String(r),label:String(r)}))}
              @change=${r=>this._resize(Number(r.detail.value))}></lc-select>
          </label>
        `:""}
        ${t>1?l`<lc-pagination size="sm" .current=${s} .total=${t} @change=${r=>this._go(r.detail.page)}></lc-pagination>`:""}
      </div>
    `},render(){let e=r=>this._sort(r),t=!!this.query?.model,s=go(this.page,this._count(),this.pageSize),n=t?this._queryRows():Vh(Uh(this.rows,this.columns,this.sortBy,this.sortDir),s,this.pageSize);return l`
      <lc-table
        .columns=${this.columns}
        .rows=${n}
        .selectRow=${this.selectRow}
        .isSelected=${this.isSelected}
        ?sortable=${this.sortable}
        .sortBy=${this.sortBy}
        .sortDir=${this.sortDir}
        .emptyMessage=${this._emptyMessage()}
        ?compact=${this.compact}
        @sort=${e}
      ></lc-table>
      ${this._renderFooter()}
    `}});var Lx=400,Nx=[{value:"",label:"Not decided"},{value:"reel",label:"Reel"},{value:"carousel",label:"Carousel"},{value:"image",label:"Image"},{value:"story",label:"Story"}],jx=[{value:"captured",label:"Captured"},{value:"scripted",label:"Scripted"},{value:"filming",label:"Filming"},{value:"studio",label:"In the studio"},{value:"done",label:"Done"}],wf=T({tag:"planning-idea-editor",style:!0,props:{id:"",idea:p.object({attribute:!1,defaultValue:null}),niches:p.array({attribute:!1,defaultValue:[]}),missing:!1,busy:!1,_current:p.object({reactive:!1,defaultValue:null}),_dirty:p.boolean({reactive:!1,defaultValue:!1}),_timer:p.number({reactive:!1,defaultValue:0})},connected(){return this.$own(A.$state.subscribe("profiles",()=>this.$requestUpdate())),this.$own(()=>{this.flush()}),Promise.all([this._load(),W.getPositioning().then(e=>{this.niches=e?.niches??[]}).catch(()=>{})])},willUpdate({changedProps:e}){if(e.has("id")&&this.id!==this.idea?.id)return this._load()},async _load(){await this.flush();let e=this.id?await X.getIdea(this.id):null;this._current=e,this.idea=e,this.missing=!e},_fields(){let e=this.idea,t=[...new Set([...this.niches,e?.topic||""].filter(Boolean))],s=A.profiles;return[{name:"title",label:"Title",type:"text",required:!0},{name:"hook",label:"Hook",type:"text",placeholder:"The first line they hear"},{name:"topic",label:"Topic",type:"select",options:[{value:"",label:"No topic"},...t.map(n=>({value:n,label:n}))]},{name:"accountId",label:"Account",type:"select",options:[{value:"",label:"Any account"},...s.map(n=>({value:n.id,label:`@${String(n.handle||n.displayName||"").replace(/^@+/,"")}`}))]},{name:"format",label:"Format",type:"select",options:Nx},{name:"stage",label:"Stage",type:"select",options:jx},{name:"shotList",label:"Shot list",type:"array",addLabel:"Add a shot",emptyLabel:"No shots listed yet.",itemFields:[{name:"text",label:"Shot",type:"text"},{name:"done",label:"Done",type:"checkbox"}]},{name:"body",label:"Script",type:"textarea",rows:10,placeholder:"What you say, beat by beat"}]},edit(e,t){this._current&&(this._current={...this._current,[e]:t},this._dirty=!0,clearTimeout(this._timer),this._timer=window.setTimeout(()=>this.flush(),Lx))},async flush(){clearTimeout(this._timer);let e=this._current;return!e||!this._dirty?e:(this._dirty=!1,X.saveIdea(e))},async _run(e){let t=this.idea;if(!t||this.busy)return null;this.busy=!0;try{await this.flush();let s=await e(t.id);return this._current=s,this.idea=s,s}finally{this.busy=!1}},_script(){return this._run(e=>X.scriptIdea(e))},async _startProject(){let e=await this._run(t=>X.startProject(t));e?.projectSlug&&await N(`studio://project/${e.projectSlug}`)},async _delete(){let e=this._current;e&&await q.confirm(`Delete "${e.title}"?`,{confirmLabel:"Delete"})&&(clearTimeout(this._timer),this._dirty=!1,await X.deleteIdea(e.id),this._current=null,this.idea=null,await N("planning://ideas"))},render(){let e=this.idea;return e?l`
      <div class="idea-editor-page">
        <div class="idea-editor-actions">
          <lc-button size="sm" ghost icon="arrow-left" @click=${()=>N("planning://ideas")}>Ideas</lc-button>
          <span class="idea-editor-spacer"></span>
          <lc-button size="sm" icon="file-text" data-script ?disabled=${this.busy} @click=${()=>this._script()}>Script it</lc-button>
          ${e.projectSlug?l`<lc-button size="sm" primary icon="clapperboard" @click=${()=>N(`studio://project/${e.projectSlug}`)}>Open in Projects</lc-button>`:l`<lc-button size="sm" primary icon="clapperboard" data-start ?disabled=${this.busy} @click=${()=>this._startProject()}>Start a project</lc-button>`}
          <lc-button size="sm" ghost icon="trash-2" data-delete ?disabled=${this.busy} @click=${()=>this._delete()}>Delete</lc-button>
        </div>
        <lc-card class="idea-editor-card">
          <lc-form class="idea-editor-form" layout="stacked" .fields=${this._fields()} .data=${e}
            @field-change=${t=>this.edit(t.detail.name,t.detail.value)}></lc-form>
        </lc-card>
      </div>
    `:l`
        <div class="idea-editor-page">
          ${this.missing?l`<lc-empty-state icon="lightbulb" title="This idea is gone" description="It was deleted or never saved.">
            <lc-button size="sm" @click=${()=>N("planning://ideas")}>Back to ideas</lc-button>
          </lc-empty-state>`:""}
        </div>
      `}});var vf=[{name:"captured",label:"Captured",icon:"lightbulb"},{name:"scripted",label:"Scripted",icon:"file-text"},{name:"filming",label:"Filming",icon:"video"},{name:"studio",label:"In the studio",icon:"clapperboard"}],zx=vf.map(e=>e.name),Fx={reel:"Reel",carousel:"Carousel",image:"Image",story:"Story"},Ux=(e,t)=>{let s=e.postId?A.posts.find(n=>n.id===e.postId):null;return s?.scheduledAt&&ti(s.scheduledAt,W.audienceTz())===t?{label:"Today",variant:"warning"}:e.seriesId?{label:"Series",variant:"info"}:e.projectSlug?{label:"Editing",variant:"primary"}:e.stage==="scripted"?{label:"Ready",variant:"success"}:e.score!=null?{label:`Hook ${Math.round(e.score)}/10`,variant:"success"}:null},Vx=e=>e.projectSlug?{label:"Open in Projects",uri:`studio://project/${e.projectSlug}`}:e.stage==="captured"?{label:"Script it",uri:`planning://idea/${e.id}`}:{label:"Continue",uri:`planning://idea/${e.id}`},Bx=e=>{let t=e.shotList.length?`shot list ${e.shotList.filter(s=>s.done).length} of ${e.shotList.length}`:"";return[Fx[e.format]||"",t,e.topic].filter(Boolean).join(", ")},xf=T({tag:"planning-ideas-view",style:!0,props:{id:"",ideas:p.array({defaultValue:[],sync:"planning"}),ideasMode:p.string({defaultValue:"board",sync:"planning"}),topic:"",draft:"",niches:p.array({attribute:!1,defaultValue:[]}),covers:p.object({attribute:!1,defaultValue:{}}),best:p.object({attribute:!1,defaultValue:null}),busy:!1,_covering:p.object({reactive:!1,defaultValue:null})},connected(){this._covering=new Set;let e=()=>this.$requestUpdate();return this.$own([A.$state.subscribe("scope",e),A.$state.subscribe("profiles",e)]),this.$own(cc(lc,()=>this._loadNiches())),this._loadCovers(),Promise.all([this._loadNiches(),this._loadBest()])},updated({changedProps:e}){if(e.has("ideas"))return this._loadCovers()},focusCapture(){requestAnimationFrame(()=>this.querySelector("[data-capture] input")?.focus())},async _loadNiches(){let e=await W.getPositioning().catch(()=>null);this.niches=e?.niches??[]},async _loadBest(){this.best=await X.bestHook().catch(()=>null)},async _loadCovers(){let e=this.ideas.filter(t=>t.projectSlug&&!this._covering.has(t.projectSlug));for(let t of e){this._covering.add(t.projectSlug);let s=await W.projectCover({slug:t.projectSlug,name:t.title}).catch(()=>null);s&&(this.covers={...this.covers,[t.projectSlug]:s})}},_scope(){return A.scope},_visible(){let e=this._scope(),t=this.topic.toLowerCase();return this.ideas.filter(s=>s.stage!=="done"&&(e==="all"||!s.accountId||s.accountId===e)&&(!t||s.topic.toLowerCase()===t))},async capture(){let e=this.draft.trim();if(!e||this.busy)return null;let t=this._scope();this.busy=!0;try{let s=await X.saveIdea(X.newIdea({title:e,topic:this.topic,source:"manual",accountId:t==="all"?"":t}));return this.draft="",s}finally{this.busy=!1}},async _useHook(){let e=this.best;if(!e)return;let t=this._scope(),s=await X.saveIdea(X.newIdea({title:e.hook,hook:e.hook,topic:this.topic,source:"hook",accountId:t==="all"?"":t}));await N(`planning://idea/${s.id}`)},async _move(e,t){let s=this.ideas.find(n=>n.id===e);!s||s.stage===t||!zx.includes(t)||await X.moveIdea(e,t)},_pickTopic(e){this.topic=this.topic===e?"":e},_renderAccount(e){let t=e?A.profiles.find(s=>s.id===e):null;return t?l`<span class="ideas-account"><span class="ideas-dot" style="background:${qt(t.id)}"></span>@${String(t.handle||t.displayName||"").replace(/^@+/,"")}</span>`:""},_renderCard(e,t){let s=Ux(e,t),n=Vx(e),r=e.projectSlug?this.covers[e.projectSlug]:"",o=Bx(e),i=l`
      ${r?"":s?l`<lc-badge soft size="sm" variant=${s.variant} data-tag>${s.label}</lc-badge>`:""}
      <span class="ideas-card-title">${e.title}</span>
      ${this._renderAccount(e.accountId)||o?l`<span class="ideas-card-meta">${this._renderAccount(e.accountId)}<span>${o}</span></span>`:""}
      <lc-button size="xs" ghost class="ideas-card-action" data-action
        @click=${a=>{a.stopPropagation(),N(n.uri)}}>${n.label}</lc-button>
    `;return r?l`
        <lc-media-card class="ideas-card" aspect="16/9" src=${r} data-idea=${e.id} @click=${()=>N(`planning://idea/${e.id}`)}>
          ${s?l`<lc-badge slot="top" soft size="sm" variant=${s.variant} data-tag>${s.label}</lc-badge>`:""}
          <div class="ideas-card-body">${i}</div>
        </lc-media-card>
      `:l`
        <lc-card class="ideas-card" hover padding="sm" data-idea=${e.id} @click=${()=>N(`planning://idea/${e.id}`)}>
          <div class="ideas-card-body">${i}</div>
        </lc-card>
      `},_renderCapture(){return l`
      <lc-card class="ideas-capture" padding="sm">
        <div class="ideas-capture-row">
          <lc-icon name="lightbulb" size="16"></lc-icon>
          <lc-input class="ideas-capture-input" data-capture size="sm" full-width
            placeholder=${this.topic?`An idea about ${this.topic}`:"An idea, a hook, a place to film"}
            .value=${this.draft}
            @input=${e=>{this.draft=e.detail.value}}
            @keydown=${e=>{e.key==="Enter"&&this.capture()}}></lc-input>
          <lc-button size="sm" primary data-capture-add ?disabled=${this.busy||!this.draft.trim()} @click=${()=>this.capture()}>Add</lc-button>
        </div>
      </lc-card>
    `},_renderTopics(){return this.niches.length?l`
      <div class="ideas-topics">
        ${this.niches.map(e=>l`
          <lc-tag clickable ?selected=${this.topic===e} data-topic=${e} @click=${()=>this._pickTopic(e)}>${e}</lc-tag>
        `)}
      </div>
    `:""},_renderHookNotice(){let e=this.best;if(!e)return"";let t=e.reach,s=[`${e.posts} ${e.posts===1?"post":"posts"}`,t?`${t}x average reach`:""].filter(Boolean).join(", ");return l`
      <lc-alert variant="tip" title="Hook library." data-hook-notice>
        <span>"${e.hook}" is your best pattern: ${s}.</span>
        <div class="ideas-notice-actions">
          <lc-button size="xs" data-use-hook @click=${()=>this._useHook()}>Use it again</lc-button>
        </div>
      </lc-alert>
    `},render(){if(this.ideasMode==="hooks")return l`<div class="ideas-page"><planning-hooks-view></planning-hooks-view></div>`;let e=ti(new Date().toISOString(),W.audienceTz())||"";return l`
      <div class="ideas-page">
        ${this._renderTopics()}
        ${this._renderCapture()}
        <lc-kanban class="ideas-board"
          .rows=${this._visible()}
          .columns=${vf}
          group-by-field="stage"
          .renderItem=${t=>this._renderCard(t,e)}
          .onMove=${(t,s)=>this._move(t,s)}></lc-kanban>
        ${this._renderHookNotice()}
      </div>
    `}});var $f=T({tag:"planning-strategy-view",style:!0,props:{id:"",strategyDocs:p.array({defaultValue:[],sync:"planning"}),doc:p.object({attribute:!1,defaultValue:null})},connected(){return this._load()},willUpdate({changedProps:e}){if(e.has("id"))return this._load()},async _load(){let e=this.id||this.strategyDocs[0]?.slug||"";this.doc=e?await X.getStrategyDoc(e):null},_select(e){N(`planning://strategy/${e.slug.split("/").pop()}`)},render(){let e=this.strategyDocs;if(!e.length)return l`
        <lc-empty-state icon="compass" title="No strategy docs yet"
          description="Strategy docs live under strategy/ in the workspace. Add one there and it shows here."></lc-empty-state>
      `;let t=this.doc;return l`
      <div class="strategy-page">
        <lc-card class="strategy-list" icon="compass" heading="Strategy docs" padding="none">
          ${e.map(s=>l`
            <lc-list-row flat class="strategy-row" label=${s.title} meta=${s.template||s.tags.join(", ")}
              ?selected=${t?.slug===s.slug} data-strategy=${s.slug} @click=${()=>this._select(s)}></lc-list-row>
          `)}
        </lc-card>
        ${t?l`
            <lc-card class="strategy-doc" icon="file-text" heading=${t.title} padding="md">
              <pre class="strategy-body" data-strategy-body>${t.body}</pre>
            </lc-card>
          `:P}
      </div>
    `}});var qx=[{value:"week",label:"Every week"},{value:"2-weeks",label:"Every other week"},{value:"month",label:"Every month"},{value:"after-event",label:"After each event"}],Wx=[...Array.from({length:28},(e,t)=>({value:String(t+1),label:String(t+1)})),{value:"last",label:"Last day"}],Hx=e=>({title:e.title,accountId:e.accountId||"",sourceId:e.sourceId,templateId:e.templateId||"",every:e.cadence.every,weekday:String(e.cadence.weekday),day:String(e.cadence.day),time:e.cadence.time,tz:e.cadence.tz,anchor:e.cadence.anchor,mode:e.mode,leadTimeHours:e.leadTimeHours,minItems:e.minItems,enabled:e.enabled}),Kx=(e,t,s)=>{let n=String(t.templateId||"")||null,r={every:t.every||"week",weekday:Number(t.weekday),day:t.day==="last"?"last":Number(t.day)||1,time:String(t.time||"16:00"),tz:String(t.tz||e.cadence.tz),anchor:String(t.anchor||"")};return{...e,title:String(t.title||"").trim()||"Untitled series",accountId:String(t.accountId||"")||null,sourceId:String(t.sourceId||"list"),templateId:n,kind:s.find(o=>o.id===n)?.kind??(n===e.templateId?e.kind:null),cadence:r,mode:t.mode==="auto"?"auto":"review",leadTimeHours:Number(t.leadTimeHours)||0,minItems:Number(t.minItems)||0,enabled:t.enabled!==!1}},kf=T({tag:"series-editor",style:!0,props:{id:"",profiles:p.array({defaultValue:[],sync:"social"}),scope:p.string({defaultValue:"all",sync:"social"}),_base:p.object({defaultValue:null}),_values:p.object({defaultValue:{}}),_templates:p.array({defaultValue:[]}),_saving:!1},connected(){this._load()},_editingId(){return decodeURIComponent(String(this.id||""))},async _load(){let e=this._editingId(),t=this.scope!=="all"?this.scope:this.profiles[0]?.id,s=e?await Z.getSeries(e):Z.newSeries({accountId:t||null});s&&(this._base=s,this._values=Hx(s),this._templates=await W.templateEntries().catch(()=>[]))},_spec(){let e=this._values,t=Z.sources(),s=Z.source(String(e.sourceId||"list")),n=new Set(Z.sourceKinds(s)),r=this._templates.filter(a=>n.has(a.kind)),o=String(e.every||"week"),i=[{key:"title",label:"Title",type:"text",required:!0,placeholder:"Top 5 in Rio"},{key:"accountId",label:"Account",type:"select",options:this.profiles.map(a=>({value:a.id,label:`@${a.handle||a.displayName}`}))},{key:"sourceId",label:"Editions come from",type:"select",options:t.map(a=>({value:a.id,label:a.label}))},{key:"templateId",label:"Template",type:"select",required:!0,options:r.map(a=>({value:a.id,label:a.name}))},{key:"every",label:"Cadence",type:"select",options:qx}];return(o==="week"||o==="2-weeks")&&i.push({key:"weekday",label:"Day",type:"select",options:ta.map((a,c)=>({value:String(c),label:a}))}),o==="month"&&i.push({key:"day",label:"Day of the month",type:"select",options:Wx}),o==="2-weeks"&&i.push({key:"anchor",label:"Starting from",type:"date",help:"The first edition goes out on the chosen day on or after this date."}),o!=="after-event"&&i.push({key:"time",label:"Time",type:"time"}),i.push({key:"tz",label:"Timezone",type:"text",placeholder:"America/Sao_Paulo"},{key:"mode",label:"Mode",type:"select",options:[{value:"review",label:"Review first: each edition waits for your approval"},{value:"auto",label:"Auto-publish: each edition is scheduled as soon as it renders"}]},{key:"leadTimeHours",label:"Make each edition this many hours ahead",type:"number",min:1,step:1},{key:"minItems",label:"Fewest entries an edition goes out with",type:"number",min:1,step:1},{key:"enabled",label:"Make editions on their own",type:"boolean"}),i},async _save(){let e=this._base;if(!(!e||this._saving)){this._saving=!0;try{let t=await Z.saveSeries(Kx(e,this._values,this._templates));N(`series://${t.id}`)}catch(t){q.message(t instanceof Error?t.message:String(t),{kind:"error"})}finally{this._saving=!1}}},async _delete(){let e=this._base;!e||!await q.confirm(`Delete "${e.title}"? Its posts and projects stay.`,{confirmLabel:"Delete"})||(await Z.deleteSeries(e.id),N("series://list"))},render(){if(!this._base)return l`<lc-empty-state icon="repeat" title="Loading"></lc-empty-state>`;let e=!!this._editingId();return l`
      <div class="series-editor">
        <lc-card icon="repeat" heading=${e?"Edit series":"New series"} padding="md">
          ${rp(this._spec(),this._values,(t,s)=>{this._values={...this._values,[t]:s}})}
          <div slot="footer" class="series-editor-actions">
            ${e?l`<lc-button variant="ghost" @click=${()=>this._delete()}>Delete</lc-button>`:P}
            <lc-button variant="primary" ?disabled=${this._saving||!String(this._values.templateId||"")} @click=${()=>this._save()}>
              ${e?"Save":"Create series"}
            </lc-button>
          </div>
        </lc-card>
      </div>`}});var Yx=(e,t,s)=>{let n={};for(let r of new Intl.DateTimeFormat("en-US",{...s,timeZone:t||void 0}).formatToParts(new Date(e)))n[r.type]=r.value;return n};var _f=(e,t)=>{let s=Yx(e,t,{weekday:"short",day:"numeric",month:"short"});return`${s.weekday} ${s.day} ${s.month}`};var Sf=T({tag:"series-list-view",style:!0,props:{id:"",series:p.array({defaultValue:[],sync:"series"}),busy:p.object({defaultValue:{},sync:"series"}),scope:p.string({defaultValue:"all",sync:"social"}),profiles:p.array({defaultValue:[],sync:"social"}),selected:"",_templateNames:p.object({defaultValue:{}})},connected(){W.templateEntries().then(e=>{this._templateNames=Object.fromEntries(e.map(t=>[t.id,t.name]))}).catch(()=>{})},willUpdate({changedProps:e}){e.has("id")&&(this.selected=this.id)},_inScope(){let e=this.scope==="all"?this.series:this.series.filter(s=>s.accountId===this.scope),t=this.series.find(s=>s.id===this.selected);return t&&!e.includes(t)?[t,...e]:e},_renderAccount(e){let t=this.profiles.find(s=>s.id===e.accountId);return t?l`<span class="series-card-account"><span class="series-card-dot" style="background:${qt(t.id)}"></span>@${String(t.handle||t.displayName).replace(/^@/,"")}</span>`:l`<span class="series-card-muted">No account</span>`},_template(e){return e.templateId?this._templateNames[e.templateId]||e.templateId:"No template"},_nextLine(e){if(this.busy[e.id])return"Rendering now";let t=Z.nextEdition(e);if(!t)return"Waits for the next event";let s=Z.editionLabel(e,t),n=_f(t.at,e.cadence.tz),r=t.status==="listed"?"":`, ${Wu[t.status].label.toLowerCase()}`;return`${s===e.title?n:`${s}, ${n}`}${r}`},_renderCard(e,t){let s=e.mode==="auto";return l`
      <lc-card class=${t?"series-card series-card-active":"series-card"} icon="repeat" heading=${e.title} padding="md" hover
        data-series=${e.id} @click=${()=>{N(`series://${e.id}`)}}>
        <lc-badge slot="actions" soft dot data-mode-pill variant=${s?"success":"warning"}>${s?"Auto-publish":"Review first"}</lc-badge>
        <div class="series-card-lines">
          <span data-cadence>${Z.describeCadence(e.cadence)}${e.enabled?"":" (paused)"}</span>
          <span class="series-card-muted">${this._renderAccount(e)} · ${this._template(e)}</span>
          <span data-next><span class="series-card-muted">Next</span> ${this._nextLine(e)}</span>
        </div>
      </lc-card>`},render(){let e=this._inScope();if(!e.length)return l`
      <div class="series-list-empty">
        <lc-empty-state icon="repeat" title="No series yet" description="A series is a post that comes back on a cadence. Each edition fills one template and lands on your calendar.">
          <lc-button variant="primary" @click=${()=>N("series://new")}>
            <lc-icon name="plus" size="14"></lc-icon> New series
          </lc-button>
        </lc-empty-state>
      </div>`;let t=e.find(s=>s.id===this.selected)??e[0];return l`
      <div class="series-list-page">
        <div class="series-list-column">
          ${e.map(s=>this._renderCard(s,s.id===t.id))}
          <lc-alert variant="info" class="series-list-note">A series publishes through the same queue as a scheduled post, so an edition you approve goes out on time without you.</lc-alert>
        </div>
        ${t?l`<series-detail-view class="series-list-detail" .seriesId=${t.id}></series-detail-view>`:P}
      </div>`}});var Ns=cs({props:{accounts:p.array({defaultValue:[]})},connected(){this.accounts=A.instagramAccounts,this.$own(A.$state.subscribe("instagramAccounts",e=>{this.accounts=e}))}});var Gx=pt.map(e=>({value:e.id,label:e.label})),Qx={connected:{label:"Connected",variant:"success"},expired:{label:"Expired",variant:"warning"},revoked:{label:"Revoked",variant:"danger"},none:{label:"Not connected",variant:"default"}},Jx=e=>e instanceof Error?e.message:String(e),tl=(e,t)=>`${e} ${t}${e===1?"":"s"}`,Xx=e=>{let t=new Date(e||"");return Number.isNaN(t.getTime())?"":t.toLocaleDateString(void 0,{dateStyle:"medium"})},Zx=e=>({instagramAccountId:e.instagramAccountId,connectedAt:e.connectedAt,insightsPulledAt:e.insightsPulledAt,followerSnapshots:e.followerSnapshots}),e$=[{term:"Profile and media",detail:"posts, reach, views"},{term:"Publishing",detail:"reels, carousels, images, stories"},{term:"Comments",detail:"read, reply, hide"},{term:"Messages",detail:"reply within 24 hours"}],On=e=>{let t=String(e||"").match(/^social:\/\/account\/([^?]+)/);return t?decodeURIComponent(t[1]):"new"},Af=T({tag:"social-account-view",style:!0,mixins:[Ns],props:{_loadedUri:p.object({reactive:!1,defaultValue:null}),uri:"",account:p.object(),profiles:p.array({defaultValue:[],sync:"social"}),loading:!0,saving:!1,_busy:"",_tokenOpen:!1,_token:"",_isDefault:!1,_byHand:!1},async connected(){(await de()).ready&&(this._loadedUri=this.uri,await this._load())},updated(){if(this.uri!==this._loadedUri)return this._loadedUri=this.uri,this._load()},async _load(){this.loading=!0;let e=On(this.uri);this.account=e==="new"?Yt({platform:"instagram"}):await ut(e)||Yt({platform:"instagram"}),this._isDefault=e!=="new"&&(await A.getSettings()).defaultProfileId===this.account.id,this.loading=!1},async _setDefault(e){let t=await A.getSettings(),s=e?this.account.id:t.defaultProfileId===this.account.id?"":t.defaultProfileId;await A.saveSettings({...t,defaultProfileId:s}),this._isDefault=s===this.account.id},_patch(e){this.account={...this.account,...e}},async _save(){if(!this.account?.handle?.trim()||this.saving)return;this.saving=!0;let e=On(this.uri)==="new",t=e?null:await ut(this.account.id),s=await Rt(t?{...this.account,...Zx(t)}:this.account);this.saving=!1,this.account={...this.account,...s},e&&N(`social://account/${s.id}`)},_stored(){let e=this.profiles.find(t=>t.id===this.account.id);return e&&(e.updatedAt||"")>=(this.account.updatedAt||"")?e:this.account},async _run(e,t){if(this._busy)return null;this._busy=e;try{return await t()}catch(s){return q.message(Jx(s),{kind:"error"}),null}finally{this._busy=""}},_linked(e){if(this._token="",this._tokenOpen=!1,On(this.uri)!=="new"){this.account={...this.account,...e};return}N(`social://account/${e.id}`)},_profileIdForLink(){return On(this.uri)==="new"?null:this.account.id},async _connect(){let e=await this._run("connect",()=>A.connectInstagram({profileId:this._profileIdForLink()}));e&&this._linked(e)},async _connectWithToken(){let e=this._token.trim();if(!e)return;let t=await this._run("token",()=>A.connectInstagramWithToken(this._profileIdForLink(),e));t&&this._linked(t)},async _replaceToken(){let e=this._token.trim();if(!e)return;let t=await this._run("token",()=>A.replaceInstagramToken(this.account.id,e));t&&(this._linked(t),q.message("The new token is in place.",{kind:"info"}))},async _disconnect(){let t=`Disconnect @${String(this.account.handle||"").replace(/^@+/,"")} from Instagram? Posts queued for it are cancelled.`;if(!await q.confirm(t,{confirmLabel:"Disconnect"}))return;let s=await this._run("disconnect",()=>A.disconnectInstagram(this.account.id));s&&(this.account={...this.account,...s})},async _sync(){let e=await this._run("sync",()=>A.syncInstagram(this.account.id));e&&q.message(`Added ${tl(e.created,"post")} from Instagram. Matched ${tl(e.matched,"existing post")}.`,{kind:"info"})},async _pull(){let e=await this._run("pull",()=>A.pullInsights({profileIds:[this.account.id]}));e&&q.message(`Updated insights for ${tl(e.posts,"post")}.`,{kind:"info"})},async _enableMessages(e){let t=await this._run("messages",()=>A.enableMessages(e));t&&q.message(t,{kind:"error"})},_renderMessages(e,t){return A.messagesAvailable(e)?l`
        <div class="sa-section">
          <span class="sa-note">Direct messages are on for this account.</span>
          <lc-button size="sm" ghost icon="message-circle" @click=${()=>N("social://messages")}>Open messages</lc-button>
        </div>
      `:l`
      <div class="sa-section" data-enable-messages>
        <span class="sa-note">Reading and answering direct messages needs Meta's instagram_business_manage_messages permission. You sign in to Instagram once more to grant it.</span>
        <lc-button size="sm" icon="message-circle" ?disabled=${!!this._busy} @click=${()=>this._enableMessages(t)}>
          ${this._busy==="messages"?"Enabling\u2026":"Enable messages"}
        </lc-button>
      </div>
    `},_renderTokenRow({replace:e=!1}={}){return l`
      <div class="sa-token">
        <lc-input class="sa-token-input" type="password" fullWidth placeholder="IGAA…"
          .value=${this._token}
          @input=${t=>{this._token=t.detail.value}}></lc-input>
        <lc-button size="sm" data-token-submit ?disabled=${!this._token.trim()||!!this._busy} @click=${()=>e?this._replaceToken():this._connectWithToken()}>
          ${this._busy==="token"?e?"Replacing\u2026":"Connecting\u2026":e?"Replace":"Connect"}
        </lc-button>
      </div>
    `},_renderTokenForm({replace:e=!1}={}){return l`
      <div class="sa-section sa-section-stack" data-token-form=${e?"replace":"connect"}>
        <lc-button size="sm" ghost class="sa-toggle" icon=${this._tokenOpen?"chevron-down":"chevron-right"}
          @click=${()=>{this._tokenOpen=!this._tokenOpen}}>${e?"Replace the token":"Paste a token"}</lc-button>
        ${this._tokenOpen?l`
          <p class="sa-lead">${e?"A new long-lived token for this account, from the Meta dashboard. It takes the place of the one this browser holds.":"For testers of the Meta app. The token comes from the Meta dashboard."}</p>
          ${this._renderTokenRow({replace:e})}
        `:""}
      </div>
    `},_renderConnection(){let e=this._stored(),t=A.connection(e),s=Qx[t],n=t==="connected",r=this.accounts.find(a=>a.id===e.instagramAccountId)||null,o=!!this._busy,i=document.documentElement.lang||"en";return l`
      <lc-card class="sa-card" icon="instagram" heading="Instagram connection" data-card="connection">
        <lc-badge slot="actions" soft size="xs" variant=${s.variant}>${s.label}</lc-badge>
        ${n?l`
          ${r?.expiresAt||e.insightsPulledAt?l`
            <div class="sa-facts">
              ${r?.expiresAt?l`<span>Token valid until ${Xx(r.expiresAt)}.</span>`:""}
              ${e.insightsPulledAt?l`<span>Last pulled ${Vt(e.insightsPulledAt,i)}.</span>`:""}
            </div>
          `:""}
          <div class="sa-buttons">
            <lc-button size="sm" icon="refresh-cw" ?disabled=${o} @click=${()=>this._sync()}>
              ${this._busy==="sync"?"Syncing\u2026":"Sync media"}
            </lc-button>
            <lc-button size="sm" icon="chart-line" ?disabled=${o} @click=${()=>this._pull()}>
              ${this._busy==="pull"?"Pulling\u2026":"Pull insights"}
            </lc-button>
          </div>
          ${e.instagramAccountId?this._renderMessages(e,e.instagramAccountId):""}
          ${this._renderTokenForm({replace:!0})}
        `:l`
          <div class="sa-buttons">
            <lc-button size="sm" primary icon="instagram" ?disabled=${o} @click=${()=>this._connect()}>
              ${this._busy==="connect"?"Connecting\u2026":t==="none"?"Connect Instagram":"Reconnect"}
            </lc-button>
          </div>
          ${this._renderTokenForm()}
        `}
        ${e.instagramAccountId?l`
          <div class="sa-section">
            <lc-button size="sm" ghost icon="unlink" ?disabled=${o} @click=${()=>this._disconnect()}>Disconnect</lc-button>
          </div>
        `:""}
      </lc-card>
    `},async _delete(){this.account?.id&&await q.confirm(`Delete account "${this.account.displayName||this.account.handle}"?`)&&(await Er(this.account.id),N("social://accounts"))},_field(e,t,s,n=""){return l`
      <lc-input type="text" size="sm" fullWidth label=${e} placeholder=${n}
        .value=${t||""}
        @input=${r=>this._patch({[s]:r.detail.value})}></lc-input>
    `},_renderDetails(e){let t=this.account,s=re(t.platform);return l`
      <lc-card class="sa-card" icon="at-sign" heading="Details" data-card="details">
        <div class="sa-fields">
          <lc-select size="sm" fullWidth label="Platform" .value=${t.platform} .options=${Gx}
            @change=${n=>this._patch({platform:n.detail.value})}></lc-select>
          ${this._field("Handle",t.handle,"handle","@yourhandle")}
          ${this._field("Display name",t.displayName,"displayName","Your Brand")}
          ${this._field("Avatar URL",t.avatar,"avatar","https://\u2026 or a library asset URI")}
          <lc-input class="sa-wide" type="text" size="sm" fullWidth label="Default hashtags" placeholder="#brand, #creator"
            .value=${(t.defaultHashtags||[]).join(", ")}
            @input=${n=>this._patch({defaultHashtags:n.detail.value.split(",").map(r=>r.trim()).filter(Boolean)})}></lc-input>
        </div>
        ${s.captionLimit?l`
          <span class="sa-note">${s.label} captions: up to ${s.captionLimit.toLocaleString()} chars, ${s.hashtagLimit} hashtags max.</span>
        `:""}
        <div class="sa-save">
          ${e?"":l`
            <lc-switch size="sm" label="Use as default" ?checked=${this._isDefault}
              @change=${n=>this._setDefault(!!n.detail.checked)}></lc-switch>
          `}
          <lc-button size="sm" primary icon="check" ?disabled=${!t.handle?.trim()||this.saving} @click=${()=>this._save()}>
            ${this.saving?"Saving\u2026":"Save"}
          </lc-button>
        </div>
      </lc-card>
    `},_renderNew(){return A.available()?l`
      <div class="sa-grid" data-layout="new">
        <lc-card class="sa-card" icon="instagram" heading="Log in with Instagram" data-card="login">
          <lc-badge slot="actions" soft size="xs" variant="success">Recommended</lc-badge>
          <p class="sa-lead">Instagram asks for these permissions once.</p>
          <ul class="sa-perms">
            ${e$.map(({term:e,detail:t})=>l`
              <li class="sa-perm">
                <span class="sa-check"><lc-icon name="check" size="12"></lc-icon></span>
                <span><b>${e}</b> <span class="sa-dim">${t}</span></span>
              </li>
            `)}
          </ul>
          <div class="sa-buttons sa-login">
            <lc-button size="sm" primary icon="instagram" ?disabled=${!!this._busy} @click=${()=>this._connect()}>
              ${this._busy==="connect"?"Connecting\u2026":"Log in with Instagram"}
            </lc-button>
          </div>
        </lc-card>
        <lc-card class="sa-card" icon="key" heading="Paste a token" data-card="token">
          <p class="sa-lead">For testers of the Meta app. The token comes from the Meta dashboard.</p>
          ${this._renderTokenRow()}
        </lc-card>
      </div>
      <lc-button size="sm" ghost class="sa-by-hand" data-by-hand icon=${this._byHand?"chevron-down":"chevron-right"}
        @click=${()=>{this._byHand=!this._byHand}}>Add by hand</lc-button>
      ${this._byHand?l`<div class="sa-grid" data-layout="new">${this._renderDetails(!0)}</div>`:""}
    `:l`<div class="sa-grid" data-layout="new">${this._renderDetails(!0)}</div>`},_renderAccount(){let e=this.account,t=re(e.platform),s=String(e.handle||"").replace(/^@+/,""),n=e.platform==="instagram"&&A.available();return l`
      <header class="sa-head">
        <lc-avatar size="lg" src=${e.avatar||""} name=${e.displayName||s}></lc-avatar>
        <div class="sa-head-text">
          <h1 class="sa-title">${s?`@${s}`:"Account"}</h1>
          <span class="sa-sub">${t.label} account</span>
        </div>
      </header>
      <div class="sa-grid" data-layout=${n?"account":"single"}>
        ${n?this._renderConnection():""}
        ${this._renderDetails(!1)}
      </div>
      <lc-button size="sm" ghost class="sa-delete" icon="trash-2" @click=${()=>this._delete()}>Delete</lc-button>
    `},render(){return this.loading||!this.account?l`<div class="sa-page"><span class="sa-note">Loading…</span></div>`:l`
      <div class="sa-page">
        ${On(this.uri)==="new"?this._renderNew():this._renderAccount()}
      </div>
    `}});var If=e=>{let t={};for(let s of e||[])for(let n of s.profileIds||[])t[n]=(t[n]||0)+1;return t},Tf=e=>{let t=[];for(let s of e||[])typeof s.series=="string"&&s.series&&!t.includes(s.series)&&t.push(s.series);return t};var t$={connected:{label:"Connected",variant:"success"},none:{label:"Not connected",variant:"default"},expired:{label:"Expired",variant:"warning"}},Ef=T({tag:"social-accounts-view",style:!0,mixins:[Ns],props:{uri:"",profiles:p.array({defaultValue:[],sync:"social"}),posts:p.array({defaultValue:[],sync:"social"}),instagramSyncedAt:p.object({defaultValue:{},sync:"social"})},async connected(){if((await de()).ready)return A.refresh()},_connection(e){if(e.platform!=="instagram"||!A.available())return null;let t=A.connection(e);return t$[t]??{label:t,variant:"warning"}},_columns(){let e=If(this.posts);return[{name:"Account",sortValue:t=>t.handle,render:(t,s)=>l`
          <span class="sav-account">
            <span class="sav-avatar" style=${s.avatar?`background-image:url(${s.avatar})`:""}>
              ${s.avatar?"":l`<lc-icon name=${re(s.platform).icon} size="16"></lc-icon>`}
            </span>
            <span class="sav-names">
              <strong>@${s.handle}</strong>
              ${s.displayName?l`<span>${s.displayName}</span>`:""}
            </span>
          </span>`},{name:"Platform",sortValue:t=>t.platform,render:(t,s)=>re(s.platform).label},{name:"Instagram",sortValue:t=>this._connection(t)?.label??"",render:(t,s)=>{let n=this._connection(s);return n?l`<lc-badge size="sm" soft variant=${n.variant}>${n.label}</lc-badge>`:""}},{name:"Messages",sortValue:t=>A.available()&&A.messagesAvailable(t)?1:0,render:(t,s)=>this._connection(s)?.label==="Connected"?A.messagesAvailable(s)?"On":"Off":""},{name:"Synced",sortValue:t=>this.instagramSyncedAt[t.id]??"",render:(t,s)=>this.instagramSyncedAt[s.id]?Vt(this.instagramSyncedAt[s.id]):""},{name:"Posts",align:"right",sortValue:t=>e[t.id]??0,render:(t,s)=>String(e[s.id]??0)}]},render(){return l`
      <div class="sav-page">
        <lc-data-table
          data-social-accounts
          .columns=${this._columns()}
          .rows=${this.profiles}
          .selectRow=${e=>N(`social://account/${e.id}`)}
          emptyMessage="No accounts yet."
        ></lc-data-table>
      </div>
    `}});var s$={danger:"danger",warning:"warning",success:"success",info:"info"},Df=T({tag:"social-calendar-event",style:!0,props:{event:p.object({attribute:!1,defaultValue:null}),profile:p.object({attribute:!1,defaultValue:null}),thumb:"",compact:!1},_dragStart(e){let t=this.event;t&&(e.stopPropagation(),e.dataTransfer?.setData("text/plain",t.id),e.dataTransfer&&(e.dataTransfer.effectAllowed="move"))},_renderAccount(){let e=this.profile;if(!e)return"";let t=`@${String(e.handle||e.displayName||"").replace(/^@+/,"")}`;return l`<span class="social-cal-account"><span class="social-cal-dot" style="background:${qt(e.id)}"></span>${t}</span>`},render(){let e=this.event;if(!e)return"";if(e.kind==="slot")return l`
        <div class="social-cal-slot" data-slot=${e.date} data-time=${e.time}>
          <lc-icon name="plus" size="14"></lc-icon>
          <span>Open slot, ${e.reason}</span>
        </div>
      `;let t=e.color||(this.profile?qt(this.profile.id):"var(--color-surface-darker, var(--border-color))"),s=e.kind==="entry"?e.icon||"calendar":e.kind==="edition"?"repeat":"",n=e.kind==="post"&&e.status!=="posted",r=n?o=>this._dragStart(o):null;return this.compact?l`
        <div class="social-cal-chip" data-event=${e.id} data-kind=${e.kind} style="--social-cal-edge:${t}"
          draggable=${n?"true":"false"} @dragstart=${r}>
          ${s?l`<lc-icon name=${s} size="10"></lc-icon>`:""}
          <span class="social-cal-chip-time">${e.time}</span>
          <span class="social-cal-chip-title">${e.title}</span>
        </div>
      `:l`
      <div class="social-cal-event" data-event=${e.id} data-kind=${e.kind} style="--social-cal-edge:${t}"
        draggable=${n?"true":"false"} @dragstart=${r}>
        <span class="social-cal-time">${e.time}</span>
        <span class="social-cal-thumb">
          ${this.thumb?l`<img src=${this.thumb} alt="" loading="lazy" />`:l`<lc-icon name=${s||"image"} size="16"></lc-icon>`}
        </span>
        <span class="social-cal-text">
          <span class="social-cal-title">
            ${e.kind==="edition"?l`<lc-icon name="repeat" size="12" data-repeat></lc-icon>`:""}
            <span>${e.title}</span>
          </span>
          <span class="social-cal-sub">${this._renderAccount()}<span>${e.detail}</span></span>
        </span>
        <lc-badge soft dot size="sm" variant=${s$[e.tone]||"default"} data-note>${e.note}</lc-badge>
      </div>
    `}});var Of=Je(0),L2=Je(0),Mf=(e,t)=>()=>{};var Lf=[{value:"day",label:"Day"},{value:"week",label:"Week"},{value:"month",label:"Month"}],sl=Lf.map(e=>e.value),Cf="Social",n$=new Set(["series","planning","insights","studio","library"]),Mn=e=>n$.has(e)||ds.value.includes(e),r$=e=>new URLSearchParams(String(e||"").split("?")[1]||""),Pf=e=>/^\d{4}-\d{2}-\d{2}$/.test(e),Rf=(e,t)=>{let[s,n]=e.split("-").map(Number);return new Date(Date.UTC(s,n-1+t,1)).toISOString().slice(0,10)},wo=(e,t)=>new Intl.DateTimeFormat("en",{...t,timeZone:"UTC"}).format(new Date(`${e}T00:00:00Z`)),o$=(e,t)=>`${e} ${t}${e===1?"":"s"}`,i$=["No","One","Two","Three","Four","Five","Six","Seven","Eight","Nine"],a$=e=>i$[e]??String(e),Nf=T({tag:"social-calendar-view",style:!0,props:{uri:"",posts:p.array({defaultValue:[],sync:"social"}),profiles:p.array({defaultValue:[],sync:"social"}),scope:p.string({defaultValue:"all",sync:"social"}),mode:p.string({defaultValue:"week",enum:sl}),anchor:"",positioning:p.object({attribute:!1,defaultValue:null}),thumbs:p.object({attribute:!1,defaultValue:{}}),space:"all",sourced:p.array({attribute:!1,defaultValue:[]}),_sourcedKey:p.string({reactive:!1,defaultValue:""}),_thumbing:p.object({reactive:!1,defaultValue:null})},async connected(){if(!(await de()).ready)return;this._thumbing=new Set,await A.refresh(),this._applyUri();let e=()=>this.$requestUpdate();return this.$own(Mf(Of,()=>this._loadPositioning())),Mn("series")&&this.$own(Z.$state.subscribe("series",e)),Mn("planning")&&this.$own(X.$state.subscribe("ideas",e)),this.$own(ge(Fd,()=>(this._sourcedKey="",this._loadSourced()))),this._loadThumbs(),this._loadPositioning().then(()=>this._loadSourced())},willUpdate({changedProps:e}){e.has("uri")&&this._applyUri()},updated({changedProps:e}){if(e.has("anchor")||e.has("mode"))return Promise.all([this._loadThumbs(),this._loadSourced()]);if(e.has("posts"))return this._loadThumbs()},_sources(){return[]},_spaces(){return[Cf,...new Set(this._sources().map(e=>e.space))]},async _loadSourced(){let e=this._sources(),{from:t,to:s}=this._range(),n=`${e.map(i=>i.id).join(",")}|${t}|${s}`;if(n===this._sourcedKey)return;this._sourcedKey=n;let r=this._tz(),o=await Promise.all(e.map(async i=>{let a=await i.entries(t,s).catch(()=>[]),c=new Map(i.kinds.map(d=>[d.id,d]));return a.map(d=>Em(d,{source:i.id,space:i.space,kind:c.get(d.kind),tz:r}))}));n===this._sourcedKey&&(this.sourced=o.flat())},_inSpace(e){return this.space==="all"?!0:e.kind==="entry"?e.space===this.space:this.space===Cf},_applyUri(){let e=r$(this.uri),t=e.get("view")||"",s=e.get("date")||"";sl.includes(t)&&(this.mode=t),Pf(s)&&(this.anchor=s)},async _loadPositioning(){this.positioning=null},_tz(){return this.positioning?.timezone||Me()},_today(){return Ke(Date.now(),this._tz())},_day(){return Pf(this.anchor)?this.anchor:this._today()},_inScope(e){return this.scope==="all"||e.profileIds.includes(this.scope)},_scopedPosts(){return this.posts.filter(e=>this._inScope(e))},_profile(e){return this.profiles.find(t=>t.id===e)??null},_range(){let e=this._tz(),t=this._day();if(this.mode==="month"){let n=`${t.slice(0,7)}-01`;return{from:In(Ut(n,-7),"00:00",e),to:In(Ut(Rf(n,1),14),"00:00",e)}}let s=$e(t,e);return{from:s.from,to:s.to}},_forecast(e,t){return Mn("series")?Z.forecast(e,t,{scope:this.scope}):[]},_events(){let e=this._tz(),t=this._scopedPosts().map(i=>Im(i,e)).filter(i=>!!i),s=new Set(t.map(i=>i.postId)),{from:n,to:r}=this._range(),o=this._forecast(n,r).filter(i=>!i.postId||!s.has(i.postId)).map(i=>Tm(i,e,Z.uri(i.seriesId)));return[...t,...o].sort((i,a)=>i.date===a.date?i.time.localeCompare(a.time):i.date.localeCompare(a.date))},_stats(){let e=this._tz(),t=$e(this._day(),e);return io({posts:this._scopedPosts(),editions:this._forecast(t.from,t.to),cadence:this.positioning?.cadence??null,now:Date.now(),tz:e,day:this._day()})},_slots(e,t){return this.mode==="month"?[]:Dm({days:$e(this._day(),this._tz()).days,events:e,cadence:this.positioning?.cadence??null,openSlots:t.openSlots,bestHours:t.bestHours,today:this._today()})},async _loadThumbs(){let e=this._scopedPosts().filter(r=>!this._thumbing.has(r.id)&&(r.coverUri||r.carouselSlug)&&!r.remoteMedia?.thumbnailUrl);if(!e.length)return;for(let r of e)this._thumbing.add(r.id);let t=e.map(r=>r.coverUri).filter(r=>!!r&&!/\.(mp4|webm|mov|mkv)$/i.test(r)),s=t.length?await Et(t).catch(()=>({})):{},n={};for(let r of e){let o=r.coverUri?s[r.coverUri]:null;if(o)n[r.id]=o;else if(r.carouselSlug&&Mn("studio")){let i=await W.projectCover({slug:r.carouselSlug,name:r.title}).catch(()=>null);i&&(n[r.id]=i)}}Object.keys(n).length&&(this.thumbs={...this.thumbs,...n})},_thumbOf(e){return e.kind==="entry"?e.thumb||"":e.kind!=="post"||!e.postId?"":this.thumbs[e.postId]||(e.thumb&&/^https?:/.test(e.thumb)?e.thumb:"")},async _dropOnDay(e,t){if(!t?.startsWith("post:"))return;let s=this.posts.find(i=>i.id===t.slice(5));if(!s||s.status==="posted")return;let n=this._tz(),r=s.scheduledAt&&vt(s.scheduledAt,n).time||"12:00",o=dt(e,r,n);!o||o===s.scheduledAt||await A.savePost({...s,scheduledAt:o})},async _newPost(e,t){let s=e?dt(e,t||"12:00",this._tz()):null,n=A.newPost({title:"New post",scheduledAt:s,profileIds:this.scope==="all"?[]:[this.scope]}),r=await A.savePost(n);await N(`social://post/${r.id}`)},_open(e){if(e.kind==="slot")return this._newPost(e.date,e.time);if(e.uri)return N(e.uri)},_step(e){let t=this._day();this.anchor=this.mode==="month"?Rf(t,e):Ut(t,e*(this.mode==="day"?1:7))},_setMode(e){sl.includes(e)&&(this.mode=e)},_renderEvent(e,t=!1){let s=e.kind!=="slot"&&e.accountId?this._profile(e.accountId):null,n=e.kind==="slot"?"":this._thumbOf(e);return l`<social-calendar-event .event=${e} .profile=${s} thumb=${n} ?compact=${t}></social-calendar-event>`},_renderTopStrip(){let e=this._day(),t=this.mode==="day"?wo(e,{weekday:"long",month:"long",day:"numeric",year:"numeric"}):wo(e,{month:"long",year:"numeric"});return l`
      <div class="social-cal-strip">
        <div class="social-cal-switch">
          <lc-button size="sm" ghost iconOnly icon="chevron-left" tooltip="Previous" data-nav="prev" @click=${()=>this._step(-1)}></lc-button>
          <button class="social-cal-label" type="button" title="Back to today" data-month-label @click=${()=>{this.anchor=""}}>${t}</button>
          <lc-button size="sm" ghost iconOnly icon="chevron-right" tooltip="Next" data-nav="next" @click=${()=>this._step(1)}></lc-button>
        </div>
        <lc-segmented size="sm" .options=${Lf} value=${this.mode}
          @change=${s=>this._setMode(s.detail.value)}></lc-segmented>
        <lc-button size="sm" primary icon="plus" data-new-post @click=${()=>this._newPost()}>New post</lc-button>
      </div>
    `},_renderWeekCard(e){let t=$e(this._day(),this._tz()),n=t.days.some(o=>o.isToday)?"This week":`Week of ${wo(t.start,{month:"short",day:"numeric"})}`,r=[{id:"posted",label:"Posted",value:String(e.posted)},{id:"scheduled",label:"Scheduled",value:String(e.scheduled)},{id:"editions",label:"Series editions",value:String(e.editions)},{id:"open",label:"Open slots",value:e.target?String(e.openSlots):"No target"},{id:"best",label:"Best hours",value:e.bestHours?.label||"Not measured yet"},{id:"streak",label:"Streak",value:o$(e.streak,"week")}];return l`
      <lc-card class="social-cal-week-card" icon="calendar-check" heading=${n} data-week-card>
        <dl class="social-cal-stats">
          ${r.map(o=>l`
            <div class="social-cal-stat" data-stat=${o.id}>
              <dt>${o.label}</dt>
              <dd data-value>${o.value}</dd>
            </div>
          `)}
        </dl>
      </lc-card>
    `},_renderNotice(e,t){let s=t[0],n=Mn("planning")?X.ideasReady().length:0;if(!s&&!n)return"";let r=s&&e.bestHours&&Number(s.time.slice(0,2))>=e.bestHours.start&&Number(s.time.slice(0,2))<e.bestHours.end,o=[s?`${wo(s.date,{weekday:"long"})} ${s.time} is open${r?" and it is your best hour.":"."}`:"",n?`${a$(n)} ${n===1?"idea is":"ideas are"} scripted.`:""].filter(Boolean);return l`
      <lc-alert variant="tip" data-notice>
        <span>${o.join(" ")}</span>
        <div class="social-cal-notice-actions">
          ${s?l`<lc-button size="xs" @click=${()=>this._newPost(s.date,s.time)}>Plan a post</lc-button>`:""}
          ${n?l`<lc-button size="xs" ghost @click=${()=>N("planning://ideas")}>Open ideas</lc-button>`:""}
        </div>
      </lc-alert>
    `},_renderMini(){let e=this._day(),[t,s]=e.split("-").map(Number);return l`
      <lc-card class="social-cal-mini-card" padding="sm">
        <lc-calendar class="social-cal-mini" view-mode="month"
          .showViewToggle=${!1} .showNavigation=${!1} .showTodayButton=${!1} .dayPanel=${!1}
          .currentMonth=${s-1} .currentYear=${t} .selectedDate=${e}
          @day-click=${n=>{this.anchor=n.detail.date}}></lc-calendar>
      </lc-card>
    `},_renderDay(e){let t=this._day(),s=e.filter(n=>n.date===t);return l`
      <lc-card class="social-cal-day" padding="sm" data-day=${t}>
        ${s.length?s.map(n=>l`<div class="social-cal-day-row" @click=${()=>this._open(n)}>${this._renderEvent(n)}</div>`):l`<lc-empty-state size="sm" icon="calendar" description="Nothing on this day."></lc-empty-state>`}
      </lc-card>
    `},_renderCalendar(e){let t=this._day(),[s,n]=t.split("-").map(Number),r=this.mode==="month";return l`
      <lc-calendar class=${r?"social-cal-month":"social-cal-week"} view-mode=${r?"month":"week"}
        .showViewToggle=${!1} .showNavigation=${!1} .showTodayButton=${!1} .dayPanel=${!1}
        .currentMonth=${n-1} .currentYear=${s} .selectedDate=${t}
        .events=${e}
        .renderEvent=${o=>this._renderEvent(o,r)}
        .onDayDrop=${(o,i)=>this._dropOnDay(o,i)}
        @day-click=${o=>{this.anchor=o.detail.date}}
        @event-click=${o=>this._open(o.detail.event)}></lc-calendar>
    `},_renderSpaces(){let e=this._spaces();if(e.length<2)return"";let t=[{value:"all",label:e.length===2?"Both":"All"},...e.map(n=>({value:n,label:n}))],s=this._sources().flatMap(n=>n.kinds.map(r=>({...r,space:n.space})));return l`
      <div class="social-cal-spaces">
        <lc-segmented size="sm" data-cal-spaces .options=${t} value=${this.space}
          @change=${n=>{this.space=n.detail.value}}></lc-segmented>
        <span class="social-cal-legend" data-cal-legend>
          ${s.map(n=>l`<span class="social-cal-legend-item" data-kind=${n.id}><span class="social-cal-dot" style="background:${n.color}"></span>${n.label}<span class="social-cal-legend-space">${n.space}</span></span>`)}
        </span>
      </div>
    `},render(){let e=this._events(),t=this._stats(),s=this._slots(e,t),n=[...e,...this.sourced,...s].filter(r=>this._inSpace(r)).sort((r,o)=>r.date===o.date?r.time.localeCompare(o.time):r.date.localeCompare(o.date));return l`
      <div class="social-cal-page">
        ${this._renderTopStrip()}
        ${this._renderSpaces()}
        <div class="social-cal-body">
          <aside class="social-cal-side">
            ${this._renderMini()}
            ${this._renderWeekCard(t)}
            ${this._renderNotice(t,s)}
          </aside>
          <main class="social-cal-main">
            ${this.mode==="day"?this._renderDay(n):this._renderCalendar(n)}
            ${this.mode==="month"?l`<p class="social-cal-hint">Drag a post to another day to move it.</p>`:""}
          </main>
        </div>
      </div>
    `}});var vo=(e,t,{loading:s,empty:n,error:r,ensure:o=!0}={})=>()=>{o&&Promise.resolve(e.ensure()).catch(()=>{});let i=e.value.value;if(i!=null)return n&&Array.isArray(i)&&i.length===0?n():t(i);let a=e.error.value;return a?r?r(a):l`<lc-flex justify="center" class="py-16"><lc-text size="sm" class="text-muted">${U("lc-async","failed")}</lc-text></lc-flex>`:(e.pending.value,s?s():l`<lc-flex justify="center" class="py-16"><lc-spinner></lc-spinner></lc-flex>`)};var jf=e=>e instanceof Error?e.message:String(e),zf=e=>String(e.handle||e.displayName||"").replace(/^@+/,""),nl=e=>e.username||e.from?.username||"",rl=e=>`new:${e}`,Ff=T({tag:"social-post-comments-panel",props:{post:p.object({attribute:!1,defaultValue:null}),profiles:p.array({attribute:!1,defaultValue:[]}),_active:"",_commentsEnabled:p.object({defaultValue:{}}),_reply:p.object({defaultValue:{open:"",drafts:{}}}),_busy:"",_checked:p.object({reactive:!1,defaultValue:()=>new Set})},updated(){let e=this.post,t=this._activeTarget();if(!e||!t)return;let s=`${e.id}:${t.mediaId}`;if(!this._checked.has(s))return this._checked.add(s),A.checkComments(e.id,t.profileId).catch(()=>[])},_targets(){let e=this.post;if(!e||!A.available())return[];let t=[];for(let[s,n]of Object.entries(e.publications)){let r=this.profiles.find(o=>o.id===s);n.mediaId&&r&&t.push({profileId:s,mediaId:n.mediaId,profile:r})}return t},_activeTarget(){let e=this._targets();return e.find(t=>t.profileId===this._active)||e[0]||null},async _run(e,t){if(this._busy)return null;this._busy=e;try{return await t()}catch(s){return q.message(jf(s),{kind:"error"}),null}finally{this._busy=""}},_setDraft(e,t){this._reply={...this._reply,drafts:{...this._reply.drafts,[e]:t}}},_clearDraft(e){let t=Object.fromEntries(Object.entries(this._reply.drafts).filter(([s])=>s!==e));this._reply={open:this._reply.open===e?"":this._reply.open,drafts:t}},_toggleReply(e){this._reply={...this._reply,open:this._reply.open===e?"":e}},async _setEnabled(e,t){let s=this.post;if(!s)return;let n=this._commentsEnabled[e.mediaId]??!0;this._commentsEnabled={...this._commentsEnabled,[e.mediaId]:t},await this._run(`toggle:${e.mediaId}`,()=>A.setCommentsEnabled(s.id,e.profileId,t))||(this._commentsEnabled={...this._commentsEnabled,[e.mediaId]:n})},async _refresh(e){let t=this.post;t&&await this._run(`refresh:${e.mediaId}`,()=>A.checkComments(t.id,e.profileId))},async _comment(e){let t=this.post,s=rl(e.mediaId),n=(this._reply.drafts[s]||"").trim();if(!t||!n)return;await this._run(`comment:${e.mediaId}`,()=>A.createComment(t.id,e.profileId,n))&&this._clearDraft(s)},async _sendReply(e,t){let s=this.post,n=(this._reply.drafts[t.id]||"").trim();if(!s||!n)return;await this._run(`reply:${t.id}`,()=>A.replyComment(s.id,e.profileId,t.id,n))&&this._clearDraft(t.id)},async _hide(e,t){let s=this.post;s&&await this._run(`hide:${t.id}`,()=>A.hideComment(s.id,e.profileId,t.id,!t.hidden))},async _delete(e,t){let s=this.post;if(!s)return;let n=nl(t),r=n?`Delete the comment from @${n}? This cannot be undone.`:"Delete this comment? This cannot be undone.";await q.confirm(r,{confirmLabel:"Delete"})&&await this._run(`delete:${t.id}`,()=>A.deleteComment(s.id,e.profileId,t.id))},_renderCommentActions(e,t,s){let n=!!this._busy;return l`
      ${s?l`<lc-button size="xs" variant="ghost" @click=${()=>this._toggleReply(t.id)}>Reply</lc-button>`:""}
      <lc-button size="xs" variant="ghost" ?disabled=${n} @click=${()=>this._hide(e,t)}>${t.hidden?"Unhide":"Hide"}</lc-button>
      <lc-button size="xs" variant="ghost" ?disabled=${n} @click=${()=>this._delete(e,t)}>Delete</lc-button>
    `},_renderComment(e,t,s){let n=nl(t);return l`
      <lc-comment
        author=${n||"Instagram user"}
        at=${t.timestamp||""}
        body=${t.text||""}
        href=${n?`https://www.instagram.com/${n}`:""}
        ?concealed=${!!t.hidden}
        .actions=${()=>this._renderCommentActions(e,t,s)}
      ></lc-comment>
    `},_renderReplyComposer(e,t){let s=this._reply.drafts[t.id]||"",n=nl(t);return l`
      <div class="flex flex-col gap-1.5 pl-10">
        <lc-textarea rows="2" fullWidth placeholder=${n?`Reply to @${n}`:"Reply"}
          .value=${s}
          @input=${r=>this._setDraft(t.id,r.detail.value)}></lc-textarea>
        <div class="flex items-center justify-end gap-1.5">
          <lc-button size="sm" variant="ghost" @click=${()=>this._toggleReply(t.id)}>Cancel</lc-button>
          <lc-button size="sm" variant="primary" ?disabled=${!s.trim()||!!this._busy}
            @click=${()=>this._sendReply(e,t)}>Reply</lc-button>
        </div>
      </div>
    `},_renderThread(e,t){let s=t.replies?.data||[];return l`
      <div class="flex flex-col gap-2">
        ${this._renderComment(e,t,!0)}
        ${this._reply.open===t.id?this._renderReplyComposer(e,t):""}
        ${s.length?l`<div class="flex flex-col gap-2 pl-10">${s.map(n=>this._renderComment(e,n,!1))}</div>`:""}
      </div>
    `},_renderPanel(e){let t=this.post,s=A.comments(t.id,e.profileId),n=this._commentsEnabled[e.mediaId]??!0,r=!!this._busy,o=this._reply.drafts[rl(e.mediaId)]||"",i=l`
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <lc-switch size="sm" label="Comments enabled" ?checked=${n} ?disabled=${!s||r}
          @change=${a=>this._setEnabled(e,a.detail.checked)}></lc-switch>
        <lc-button size="sm" variant="ghost" ?disabled=${!s||r} @click=${()=>this._refresh(e)}>
          <lc-icon name="refresh-cw" size="13"></lc-icon> Refresh
        </lc-button>
      </div>
    `;return s?l`
      ${i}
      ${vo(s,a=>l`<div class="flex flex-col gap-3">${a.map(c=>this._renderThread(e,c))}</div>`,{empty:()=>l`<lc-empty-state size="sm" icon="message-circle" description="No comments yet."></lc-empty-state>`,loading:()=>l`<div class="flex justify-center py-4"><lc-spinner size="sm"></lc-spinner></div>`,error:a=>l`<lc-alert variant="error">${jf(a)}</lc-alert>`})}
      <div class="flex flex-col gap-1.5">
        <lc-textarea rows="2" fullWidth placeholder="Add a comment"
          .value=${o}
          @input=${a=>this._setDraft(rl(e.mediaId),a.detail.value)}></lc-textarea>
        <lc-button size="sm" variant="primary" class="self-end" ?disabled=${!o.trim()||r}
          @click=${()=>this._comment(e)}>Comment</lc-button>
      </div>
    `:l`
        ${i}
        <span class="text-[11px] text-muted">Connect @${zf(e.profile)} to read the comments.</span>
      `},render(){let e=this._targets(),t=this._activeTarget();if(!t)return"";let s=e.indexOf(t);return l`
      <div class="flex flex-col gap-3">
        ${e.length>1?l`
            <lc-tabs variant="underline" .activeTab=${s}
              @tab-change=${n=>{this._active=e[n.detail]?.profileId||""}}>
              ${e.map(n=>l`<button slot="tab">@${zf(n.profile)}</button>`)}
              <div slot="panel" class="flex flex-col gap-3 pt-3">${this._renderPanel(t)}</div>
            </lc-tabs>
          `:l`<div class="flex flex-col gap-3">${this._renderPanel(t)}</div>`}
      </div>
    `}});var Vf=/\.(mp4|mov|webm)$/i,l$={expired:{label:"Expired",variant:"warning"},revoked:{label:"Revoked",variant:"danger"},none:{label:"Not connected",variant:"default"}},c$={connected:"Instagram, connected",expired:"Instagram, the connection expired",revoked:"Instagram, access removed",none:"Instagram, not connected"},d$={feed:"Reel, shared to feed",reel:"Reel only",story:"Story"},u$=e=>e instanceof Error?e.message:String(e),p$=e=>e?.platform==="instagram",m$=e=>String(e.handle||e.displayName||"").replace(/^@+/,""),Uf=e=>{let t=new Date(e||"");if(Number.isNaN(t.getTime()))return"";try{return t.toLocaleString(void 0,{dateStyle:"medium",timeStyle:"short",timeZone:Me()})}catch{return t.toLocaleString()}},h$=e=>e.format==="carousel"||e.assets.length>1?["feed"]:e.assets.length&&!Vf.test(e.assets[0])?["feed","story"]:["feed","reel","story"],Bf=T({tag:"social-post-publish-panel",mixins:[Ns],props:{post:p.object({attribute:!1,defaultValue:null}),profiles:p.array({attribute:!1,defaultValue:[]}),publishing:p.object({defaultValue:{},sync:"social"}),_pending:"",_errors:p.object({defaultValue:{}})},events:{"placement-change":p.object({placement:p.string()})},_setPlacement(e){!this.post||e===this.post.placement||this.$emit("placement-change",{placement:e})},async _publish(e){let t=this.post;if(!t||this._pending)return;let s=`${t.id}:${e}`;this._errors=Object.fromEntries(Object.entries(this._errors).filter(([n])=>n!==s)),this._pending=e;try{await A.publishPost(t.id,{profileIds:[e]})}catch(n){this._errors={...this._errors,[s]:u$(n)}}finally{this._pending=""}},_status(e,t,{running:s,error:n}){let r=e.publications[t.id];return s?{label:"Publishing",variant:"info"}:r?.mediaId?{label:"Published",variant:"success"}:n?{label:"Failed",variant:"danger"}:r?.jobId?{label:"Queued",variant:"warning"}:l$[A.connection(t)]||{label:"Not published",variant:"default"}},_renderPlacement(e){let t=h$(e),s=Vf.test(e.assets[0]||"")&&e.assets.length===1,n=su.filter(r=>t.includes(r.id)).map(r=>({value:r.id,label:s&&d$[r.id]||r.label}));return l`
      <div class="flex flex-col gap-1.5">
        <span class="text-[11px] font-semibold uppercase tracking-wider text-muted">Placement</span>
        <lc-segmented size="sm" block data-placement .value=${e.placement} .options=${n}
          @change=${r=>this._setPlacement(r.detail.value)}></lc-segmented>
      </div>
    `},_renderPublished(e){return l`
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <span class="text-[11px] text-muted">${e.publishedAt?`Published ${Uf(e.publishedAt)}`:"Published"}</span>
        ${e.permalink?l`<lc-link class="text-[11px]" href=${e.permalink} external label="View on Instagram"></lc-link>`:""}
      </div>
    `},_renderActions(e,t,s,n){let r=A.blockers(e,t.id),o=!!this._pending||!!this.publishing[e.id],i=A.connection(t)==="connected";return l`
      <div class="flex items-center gap-2 flex-wrap">
        ${n?l`<lc-badge soft size="xs" data-quota variant=${n.used>=n.total?"danger":"success"}>${n.used} of ${n.total} today</lc-badge>`:""}
        <span class="flex-1"></span>
        ${i?l`<lc-button size="xs" ghost title=${r[0]||""} ?disabled=${r.length>0||o}
              @click=${()=>this._publish(t.id)}>
              <lc-icon name=${s?"rotate-ccw":"send"} size="12"></lc-icon> ${s?"Retry":"Publish to this account"}
            </lc-button>`:l`<lc-button size="xs" ghost @click=${()=>N(`social://account/${t.id}`)}>Open account</lc-button>`}
      </div>
    `},_renderQuotaActions(e,t,s){let n=A.connection(t)==="connected"?A.accountFor(t):null;if(!n)return this._renderActions(e,t,s,null);let r=()=>this._renderActions(e,t,s,null);return vo(A.quota(n.id),o=>this._renderActions(e,t,s,o),{loading:r,error:r})},_renderTarget(e,t){let s=e.publications[t.id]||{},n=this.publishing[e.id],r=n?.profileId===t.id?n:this._pending===t.id?{profileId:t.id,stage:"hosting"}:null,o=s.error||this._errors[`${e.id}:${t.id}`]||"",i=this._status(e,t,{running:r,error:o});return l`
      <div class="flex flex-col gap-2" data-profile=${t.id}>
        <div class="flex items-center gap-2 min-w-0">
          <lc-avatar size="sm" name=${t.displayName||t.handle} src=${t.avatar||""}></lc-avatar>
          <div class="flex flex-col min-w-0 flex-1">
            <span class="text-xs font-medium text-default truncate">@${m$(t)}</span>
            <span class="text-[11px] text-muted truncate">${c$[A.connection(t)]||""}</span>
          </div>
          <lc-badge soft dot size="xs" variant=${i.variant}>${i.label}</lc-badge>
        </div>
        ${s.mediaId&&!r?this._renderPublished(s):l`
            ${o&&!r?l`<lc-alert variant="error">${o}</lc-alert>`:""}
            ${s.jobId?l`<span class="text-[11px] text-muted">Queued for ${Uf(s.dueAt)}</span>`:""}
            ${r?"":this._renderQuotaActions(e,t,o)}
          `}
      </div>
    `},render(){let e=this.post;if(!e)return"";let t=e.profileIds.map(n=>this.profiles.find(r=>r.id===n)).filter(p$);if(!t.length)return"";let s=t.some(n=>!e.publications[n.id]?.mediaId);return l`
      <div class="flex flex-col gap-3">
        <span class="text-[11px] font-semibold uppercase tracking-wider text-muted">Account</span>
        ${t.map(n=>this._renderTarget(e,n))}
        ${A.available()?"":l`<span class="text-[11px] text-muted">Publishing needs the host\u2019s Instagram provider; none is connected yet.</span>`}
        ${s?this._renderPlacement(e):""}
      </div>
    `}});var f$=(e,t)=>A.fetchPostStats(e,t),g$=e=>A.importerAvailable(e),b$=new Set(["series","planning","insights","studio","library"]),Bt=e=>b$.has(e),y$=mt.map(e=>({value:e.id,label:e.label})),Cn=/\.(mp4|webm|mov|mkv)$/i,w$=/\.(png|jpe?g|webp|gif|avif)$/i,v$=/(?<![\p{L}\p{N}_&])#[\p{L}\p{N}_]+/gu,x$=/^(The caption|Add an image or a video)/,$$=[["9:16",9/16],["4:5",4/5],["1:1",1],["16:9",16/9],["3:4",3/4],["4:3",4/3],["1.91:1",1.91]],k$=[{id:"hosting",label:"Hosted"},{id:"container",label:"Container created"},{id:"processing",label:"Instagram is processing the media"},{id:"publishing",label:"Published"}],_$=(e,t)=>{let s=e/t,n=$$.find(([,r])=>Math.abs(r-s)/r<.02);return n?n[0]:`${e}x${t}`},qf=e=>(String(e||"").match(v$)||[]).length,xo=e=>e.toLocaleString("en-US"),S$=e=>vt(e||"",Me()),A$=(e,t)=>e?dt(e,t||"",Me()):null,ol=e=>e!==void 0,I$=(e,t)=>{if(!t)return e;let s=n=>Object.entries(t.publications).some(([r,o])=>o[n]&&o[n]!==e.publications[r]?.[n]);return{...e,publications:t.publications,remoteMedia:t.remoteMedia,...s("mediaId")||s("error")?{status:t.status,postedAt:t.postedAt,postedUrls:{...e.postedUrls,...t.postedUrls}}:{}}},Wf=e=>new URLSearchParams(String(e||"").split("?")[1]||"").get("tab")||"",T$=e=>{let t=new Date(e||"");if(Number.isNaN(t.getTime()))return"";try{return t.toLocaleString(void 0,{dateStyle:"medium",timeStyle:"short",timeZone:Me()})}catch{return t.toLocaleString()}},Hf=T({tag:"social-post-editor-view",props:{_saveTimer:p.object({reactive:!1,defaultValue:null}),_inflightSave:p.object({reactive:!1,defaultValue:null}),_focusTab:p.string({reactive:!1,defaultValue:""}),_reloadSeq:p.number({reactive:!1,defaultValue:0}),uri:"",id:"",postId:"",post:p.object(),profiles:p.array({defaultValue:[],sync:"social"}),pickerOpen:!1,saving:!1,savedAt:0,error:"",slideIndex:0,dragFrom:-1,downloading:!1,experiments:p.array({defaultValue:[],sync:"social"}),posts:p.array({defaultValue:[],sync:"social"}),metricsDraft:p.object({defaultValue:{}}),fetchingStats:!1,statsError:"",canFetchStats:!1,assetUrls:p.object({defaultValue:{}}),settings:p.object({defaultValue:{}}),activeProfile:p.object(),tagDraft:"",seoDraft:"",activeChannel:"base",publishing:p.object({defaultValue:{},sync:"social"}),_pickMode:"add",_mediaFacts:p.object({defaultValue:null}),_releaseEdits:p.object({reactive:!1,defaultValue:null}),_connecting:p.object({reactive:!1,defaultValue:!0})},_assetUrl(e){return this.assetUrls[e]||""},async _refreshAssetUrls(){let e=this.post,t=[...e?.assets||[],...e?.coverUri?[e.coverUri]:[]];if(!t.length){this.assetUrls={};return}this.assetUrls=await Et(t),await this._probeMedia()},async _probeMedia(){let e=this.post?.assets[0]||"";if(!e){this._mediaFacts=null;return}if(this._mediaFacts?.uri===e)return;let t=await ms(e),s=t?await ac(t,Cn.test(e)?"video":"image"):{};this.post?.assets[0]===e&&(this._mediaFacts={uri:e,...s})},_holdEdits(){this._releaseEdits?.(),this._releaseEdits=this.postId?A.holdPostEdits(this.postId,()=>this._flushSave()):null},async connected(){if(this._connecting=!0,!(await de()).ready)return;await A.refresh();let e=this._postUri();this.postId=this._idFromUri(e),this._focusTab=Wf(e),await this._load(),this._connecting=!1,g$("yt-dlp").then(t=>{this.canFetchStats=t}).catch(()=>{}),this.$own([Ee.on(()=>this._reload())]),this.$own(ge(Re,()=>this._reload()))},_postUri(){return this.uri?this.uri:this.id?`social://post/${this.id}`:""},disconnected(){this._saveTimer&&clearTimeout(this._saveTimer),this._releaseEdits?.(),this._releaseEdits=null},willUpdate({changedProps:e}){if(e.has("uri")||e.has("id")){let t=this._postUri();this._focusTab=Wf(t);let s=this._idFromUri(t);s!==this.postId&&(this.postId=s,this._connecting||A.refresh().then(()=>this._load()).catch(()=>this._load()))}},updated(){if(this._focusTab!=="comments")return;let e=this.querySelector("[data-section=comments]");e&&(this._focusTab="",e.scrollIntoView({block:"start",behavior:"smooth"}))},_idFromUri(e){let t=String(e||"").match(/social:\/\/post\/([^?]+)/);return t?decodeURIComponent(t[1]):""},async _load(){if(this.error="",this.activeChannel="base",await Ar(),this.settings=await Kn(),this.activeProfile=await Tr()||null,!this.postId||this.postId==="new"){let t=Nt({title:"New post"});await Pt(t),this.postId=t.id,this._holdEdits(),N(`social://post/${t.id}`),this.post=await Ve(t.id),this._refreshAssetUrls();return}this._holdEdits();let e=await Ve(this.postId);if(!e){this.error=`Post ${this.postId} not found.`;return}this.post=e,this._refreshAssetUrls()},async _reload(){if(!this.postId)return;let e=++this._reloadSeq,t=await Ve(this.postId);e===this._reloadSeq&&(t&&(this.post=t),this._refreshAssetUrls())},_patch(e){this.post={...this.post||{},...e},this._scheduleSave()},_scheduleSave(){this._saveTimer&&clearTimeout(this._saveTimer),this._saveTimer=setTimeout(()=>{this._saveTimer=null,this._save()},600)},async _save(){let e=this.post;if(!e?.id)return;this.saving=!0;let t=Ve(e.id).then(s=>Pt(I$(e,s)));this._inflightSave=t;try{await t,this.savedAt=Date.now()}catch(s){this.error=s?.message||String(s)}this._inflightSave===t&&(this._inflightSave=null),this.saving=!1},async _flushSave(){if(this._saveTimer)return clearTimeout(this._saveTimer),this._saveTimer=null,this._save();this._inflightSave&&await this._inflightSave.catch(()=>null)},async _delete(){let e=this.post;e?.id&&await q.confirm(`Delete post "${e.title}"? This cannot be undone.`)&&(await A.deletePost(e.id),N("social://posts"))},async _saveHookToLibrary(){let e=this.post;if(e)try{await W.saveHookToLibrary(e)}catch(t){this.error=t?.message||String(t)}},_toggleProfile(e){let t=this.post,s=new Set(t?.profileIds||[]);s.has(e)?s.delete(e):s.add(e),this._patch({profileIds:[...s]})},_removeAsset(e){let t=this.post;this._patch({assets:(t?.assets||[]).filter(s=>s!==e)})},_openPicker(e){this._pickMode=e,this.pickerOpen=!0},_addAssetsFromPick(e){let t=this.post,s=Array.isArray(e?.uris)?e.uris:e?.uri?[e.uri]:[];if(this._pickMode==="cover"||this._pickMode==="replace"){s.length&&this._patch(this._pickMode==="cover"?{coverUri:s[0]}:{assets:s}),this.pickerOpen=!1,this._pickMode="add";return}let n=t?.assets||[],r=[...n];for(let o of s)o&&!r.includes(o)&&r.push(o);r.length!==n.length&&this._patch({assets:r}),this.pickerOpen=!1},_addAsset(e){let t=this.post;if(!e||(t?.assets||[]).includes(e)){this.pickerOpen=!1;return}this._patch({assets:[...t?.assets||[],e]}),this.pickerOpen=!1},_setStatus(e){let t=this.post;if(!t)return;let s=Lt(t,e);this._patch({status:s.status,postedAt:s.postedAt,scheduledAt:e==="scheduled"?s.scheduledAt:null})},_setPlacement(e){if(!(!this.post||this.post.placement===e))return this._patch({placement:e}),this._flushSave()},_hasInstagramTarget(e){return e.profileIds.some(t=>this.profiles.find(s=>s.id===t)?.platform==="instagram")},_hasPublishedMedia(e){return A.available()&&Object.values(e.publications).some(t=>t.mediaId)},_handleOf(e){let t=this.profiles.find(s=>s.id===e);return String(t?.handle||t?.displayName||e).replace(/^@+/,"")},_remoteThumb(){let e=this.post;return e&&!e.assets.length&&e.remoteMedia?.thumbnailUrl||""},_setScheduledDateTime(e,t){this._patch({scheduledAt:A$(e,t)})},_setPostedUrl(e,t){let s=this.post;this._patch({postedUrls:{...s?.postedUrls||{},[e]:t}})},_captionLimits(){let e=this.post,t=this.profiles,s=(e?.profileIds||[]).map(n=>t.find(r=>r.id===n)).filter(Boolean).map(n=>re(n.platform).captionLimit).filter(n=>n>0);return s.length?Math.min(...s):null},_channels(){let e=this.post,t=this.profiles||[],s=(e?.profileIds||[]).map(o=>t.find(i=>i.id===o)).filter(ol).map(o=>o.platform),n=new Set([...s,...Object.keys(e?.captions||{})]);return["base",...pt.map(o=>o.id).filter(o=>n.has(o))]},_activeCaptionGet(){let e=this.post;return this.activeChannel==="base"?e?.body||"":e?.captions&&e.captions[this.activeChannel]||""},_activeCaptionSet(e){if(this.activeChannel==="base"){this._patch({body:e});return}let t={...this.post?.captions||{}};e?t[this.activeChannel]=e:delete t[this.activeChannel],this._patch({captions:t})},_setChannel(e){if(e&&e!=="base"){let t={...this.post?.captions||{}};t[e]==null&&(t[e]=this.post?.body||"",this._patch({captions:t}))}this.activeChannel=e},_limitForChannel(){if(this.activeChannel==="base")return this._captionLimits();let e=re(this.activeChannel).captionLimit;return e>0?e:null},_renderChannelTabs(){let e=this.post,t=this._channels(),s=r=>(r==="base"?e?.body||"":(e?.captions||{})[r]||"").length,n=pt.filter(r=>r.captionLimit!==0&&r.id!=="custom"&&!t.includes(r.id));return l`
      <div class="flex items-center gap-1 flex-wrap">
        ${t.map(r=>{let o=this.activeChannel===r,i=r==="base"?{label:"Base",icon:"layers"}:re(r);return l`
            <button class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${o?"bg-primary text-inverse border-primary":"bg-surface-darker text-muted border-dim hover:text-default"}"
              @click=${()=>this._setChannel(r)}>
              <lc-icon name=${i.icon} size="12"></lc-icon>
              <span>${i.label}</span>
              <span class="opacity-60 tabular-nums">${s(r)}</span>
            </button>
          `})}
        ${n.length?l`
          <lc-select size="sm" placeholder="+ platform" .value=${""}
            .options=${n.map(r=>({label:r.label,value:r.id}))}
            @change=${r=>{r.detail.value&&this._setChannel(r.detail.value)}}></lc-select>
        `:""}
      </div>
    `},_renderHeader(){let e=this.post,t=Qt(e.status);return l`
      <header class="flex items-center gap-3 flex-wrap" data-strip>
        <input type="text" class="bg-transparent border-0 outline-none text-lg font-semibold text-default flex-1 min-w-[200px]"
          placeholder="Post title"
          .value=${e.title||""}
          @input=${s=>this._patch({title:s.target.value})} />
        <lc-badge soft dot size="sm" variant=${t.variant} data-status=${e.status}>${t.label}</lc-badge>
        <span class="text-[11px] text-muted" data-saved>${this.saving?"Saving":this.savedAt?"Saved":""}</span>
        <lc-button size="sm" ghost @click=${()=>this._delete()}>
          <lc-icon name="trash-2" size="13"></lc-icon> Delete
        </lc-button>
      </header>
    `},_instagramCaption(){let e=this.post;return String(e.captions.instagram||e.body||"")},async _useHook(){let e=this.post;if(!e)return;let t=String(e.hook||"").trim();if(!t&&Bt("planning")&&(t=String((await X.bestHook())?.hook||"").trim()),!t){q.message("Write a hook under Strategy first.",{kind:"warning"});return}let s=this._activeCaptionGet(),[n="",...r]=s.split(`
`);n.trim()!==t&&this._activeCaptionSet(n.trim()?`${t}
${s}`:[t,...r].join(`
`))},_useDefaultHashtags(){let e=this.post,t=this.profiles.find(r=>e.profileIds.includes(r.id)&&r.defaultHashtags.length)||this.activeProfile,s=(t?.defaultHashtags||[]).map(r=>`#${String(r).replace(/^#+/,"")}`).filter(r=>!this._captionHas(r));if(!s.length){q.message(t?.defaultHashtags.length?"The default hashtags are already in.":"Set default hashtags on the account first.",{kind:"info"});return}let n=this._activeCaptionGet();this._activeCaptionSet(`${n.trimEnd()}${n.trim()?`

`:""}${s.join(" ")}`)},_renderCaption(){let e=this._limitForChannel()||re("instagram").captionLimit,t=re(this.activeChannel==="base"?"instagram":this.activeChannel).hashtagLimit||re("instagram").hashtagLimit,s=this._activeCaptionGet(),n=s.length,r=qf(s),o=this.activeChannel==="base",i=o?"":re(this.activeChannel).label;return l`
      <div class="flex flex-col gap-2">
        ${this._renderChannelTabs()}
        <lc-textarea
          rows="10"
          fullWidth
          resize="vertical"
          data-caption
          placeholder=${o?"Write your caption. Use #hashtags inline.":`Caption for ${i}; swap in this platform's handles and tags.`}
          .value=${s}
          @input=${a=>this._activeCaptionSet(a.detail.value)}></lc-textarea>
        <div class="flex items-center gap-3 flex-wrap">
          <span class="text-[11px] tabular-nums ${n>e?"text-danger":"text-muted"}" data-count="chars">${xo(n)} of ${xo(e)}</span>
          <span class="text-[11px] tabular-nums ${r>t?"text-danger":"text-muted"}" data-count="hashtags">${r} of ${t} hashtags</span>
          <span class="flex-1"></span>
          <lc-button size="xs" @click=${()=>this._useHook()}>Use the hook</lc-button>
          <lc-button size="xs" @click=${()=>this._useDefaultHashtags()}>Default hashtags</lc-button>
        </div>
        ${o?"":l`<span class="text-[10px] text-muted">Leave empty to fall back to the Base caption when posting to ${i}.</span>`}
        ${this._renderCaptionTools()}
      </div>
    `},_captionHas(e){let t=String(e||"").trim();if(!t)return!1;let s=t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");return new RegExp(`(^|\\s)${s}(?=\\s|$)`,"i").test(this._activeCaptionGet())},_toggleCaptionToken(e){let t=String(e||"").trim();if(!t)return;let s=this._activeCaptionGet(),n;if(this._captionHas(t)){let r=t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");n=s.replace(new RegExp(`\\s*${r}(?=\\s|$)`,"i"),"")}else n=s.trimEnd()+(s.trim()?" ":"")+t;n=n.replace(/[ \t]{2,}/g," ").replace(/\n{3,}/g,`

`),this._activeCaptionSet(n)},async _addHashtag(){let e=String(this.tagDraft||"").trim().replace(/^#/,"");if(!e)return;let t=e.replace(/\s+/g,""),s=this.activeProfile;if(!s?.id)return;let n=Array.isArray(s.defaultHashtags)?s.defaultHashtags:[];if(!n.some(r=>r.replace(/^#/,"").toLowerCase()===t.toLowerCase())){let r={...s,defaultHashtags:[...n,t]};this.activeProfile=r,await Rt(r)}this.tagDraft="",this._toggleCaptionToken(`#${t}`)},async _addSeoKeyword(){let e=String(this.seoDraft||"").trim();if(!e)return;let t=this.settings||{},s=Array.isArray(t.seoKeywords)?t.seoKeywords:[];s.some(n=>n.toLowerCase()===e.toLowerCase())||(this.settings={...t,seoKeywords:[...s,e]},await Yn(this.settings)),this.seoDraft="",this._toggleCaptionToken(e)},_renderChip(e,t){let s=this._captionHas(e);return l`
      <button
        class="text-[11px] px-2 py-0.5 rounded-full border cursor-pointer transition-colors ${s?"bg-accent text-accent-fg border-accent":"bg-surface-darker text-muted border-dim hover:text-default"}"
        @click=${()=>this._toggleCaptionToken(e)}>${t}</button>
    `},_renderCaptionTools(){let e=this.activeProfile,t=this.settings||{},s=(Array.isArray(e?.defaultHashtags)?e.defaultHashtags:[]).map(r=>`#${String(r).replace(/^#/,"")}`),n=Array.isArray(t.seoKeywords)?t.seoKeywords:[];return l`
      <div class="flex flex-col gap-2 mt-1 rounded-md border border-dim bg-surface-darker/40 p-2">
        <div class="flex flex-col gap-1">
          <span class="text-[10px] font-semibold uppercase tracking-wider text-muted">Hashtags</span>
          <div class="flex flex-wrap items-center gap-1">
            ${s.length?s.map(r=>this._renderChip(r,r)):l`<span class="text-[11px] text-muted">No profile hashtags yet.</span>`}
            <lc-input
              size="sm"
              placeholder="add tag"
              class="w-24"
              .value=${this.tagDraft||""}
              @input=${r=>{this.tagDraft=r.detail.value}}
              @keydown=${r=>{r.key==="Enter"&&(r.preventDefault(),this._addHashtag())}}></lc-input>
            <lc-button size="sm" variant="ghost" @click=${()=>this._addHashtag()}>
              <lc-icon name="plus" size="13"></lc-icon>
            </lc-button>
          </div>
        </div>
        <div class="flex flex-col gap-1">
          <span class="text-[10px] font-semibold uppercase tracking-wider text-muted">SEO keywords</span>
          <div class="flex flex-wrap items-center gap-1">
            ${n.length?n.map(r=>this._renderChip(r,r)):l`<span class="text-[11px] text-muted">No SEO keywords yet.</span>`}
            <lc-input
              size="sm"
              placeholder="add keyword"
              class="w-32"
              .value=${this.seoDraft||""}
              @input=${r=>{this.seoDraft=r.detail.value}}
              @keydown=${r=>{r.key==="Enter"&&(r.preventDefault(),this._addSeoKeyword())}}></lc-input>
            <lc-button size="sm" variant="ghost" @click=${()=>this._addSeoKeyword()}>
              <lc-icon name="plus" size="13"></lc-icon>
            </lc-button>
          </div>
        </div>
      </div>
    `},_isCarousel(){let e=this.post;return e?.format==="carousel"||(e?.assets||[]).length>1},_moveAsset(e,t){let s=[...this.post.assets||[]];if(e<0||t<0||e>=s.length||t>=s.length||e===t)return;let[n]=s.splice(e,1);s.splice(t,0,n),this._patch({assets:s})},async _collectSlideFiles(){let t=this.post.assets||[],s=[],n=0;for(let r of t){n++;let o=await ms(r);if(!o)continue;let i=(r.split(".").pop()||"png").toLowerCase();s.push({name:`${String(n).padStart(2,"0")}.${i}`,blob:o})}return s},_slug(){return(this.post.title||"carousel").replace(/[^a-z0-9]+/gi,"-").toLowerCase()},_triggerDownload(e,t){let s=document.createElement("a");s.href=URL.createObjectURL(e),s.download=t,s.click(),setTimeout(()=>URL.revokeObjectURL(s.href),2e3)},async _downloadEachSlide(){if(!this.downloading){this.downloading=!0;try{let e=await this._collectSlideFiles();for(let t of e)this._triggerDownload(t.blob,`${this._slug()}-${t.name}`),await new Promise(s=>setTimeout(s,250))}finally{this.downloading=!1}}},async _downloadZip(){if(!this.downloading){this.downloading=!0;try{let e=await this._collectSlideFiles();if(!e.length)return;this._triggerDownload(await fc(e),`${this._slug()}.zip`)}finally{this.downloading=!1}}},_renderAssets(){let e=this.post,t=e.assets||[];return this._isCarousel()?this._renderCarousel(t):l`
      <div class="flex flex-col gap-1.5">
        <label class="text-[11px] font-semibold uppercase tracking-wider text-muted">Assets (${t.length})</label>
        <div class="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-2">
          ${this._remoteThumb()?l`
            <div class="relative rounded-md overflow-hidden border border-dim bg-surface-darker" style="aspect-ratio:1/1;">
              <img class="absolute inset-0 w-full h-full object-cover" src=${this._remoteThumb()} alt=${e.title||""} loading="lazy" />
            </div>
          `:""}
          ${t.map(s=>{let n=/\.(mp4|webm|mov|mkv)$/i.test(s);return l`
              <div class="relative group rounded-md overflow-hidden border border-dim bg-surface-darker" style="aspect-ratio:1/1;">
                ${n?l`
                  <div class="absolute inset-0 flex items-center justify-center text-muted">
                    <lc-icon name="film" size="32" class="opacity-60"></lc-icon>
                  </div>
                `:l`
                  <div class="absolute inset-0" style="background-image:url(${this._assetUrl(s)});background-size:cover;background-position:center;"></div>
                `}
                <div class="absolute bottom-1 left-1 right-1 text-[9px] text-white bg-black/70 px-1.5 py-0.5 rounded font-mono truncate">${s.split("/").pop()}</div>
                <button class="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 cursor-pointer"
                  title="Remove" @click=${()=>this._removeAsset(s)}>
                  <lc-icon name="x" size="11"></lc-icon>
                </button>
              </div>
            `})}
          ${Bt("library")?l`
            <button class="flex flex-col items-center justify-center gap-1 text-muted bg-surface-darker border border-dashed border-dim rounded-md cursor-pointer hover:border-primary hover:text-primary"
              style="aspect-ratio:1/1;"
              @click=${()=>this._openPicker("add")}>
              <lc-icon name="plus" size="22"></lc-icon>
              <span class="text-[10px]">Add asset</span>
            </button>
          `:""}
        </div>
      </div>
    `},_renderCarousel(e){let t=this.post,s=Math.max(0,Math.min(this.slideIndex,e.length-1)),n=e[s],r=n&&/\.(mp4|webm|mov|mkv)$/i.test(n);return l`
      <div class="flex flex-col gap-2.5">
        <div class="flex items-center justify-between">
          <label class="text-[11px] font-semibold uppercase tracking-wider text-muted">Carousel · ${e.length} slide${e.length===1?"":"s"}</label>
          <div class="flex items-center gap-1.5">
            ${t.carouselSlug?l`
              <lc-button size="xs" variant="ghost" @click=${()=>N(`studio://project/${t.carouselSlug}`)}>
                <lc-icon name="pencil" size="12"></lc-icon> Edit slides
              </lc-button>
            `:""}
            <lc-join>
              <lc-button size="xs" border ?disabled=${this.downloading} @click=${()=>this._downloadEachSlide()}>
                <lc-icon name="download" size="12"></lc-icon> ${this.downloading?"Downloading\u2026":"Download all"}
              </lc-button>
              <lc-button size="xs" border ?disabled=${this.downloading} title="Download as .zip" @click=${()=>this._downloadZip()}>
                <lc-icon name="file-archive" size="12"></lc-icon>
              </lc-button>
            </lc-join>
          </div>
        </div>

        <div class="relative mx-auto w-full max-w-[300px] rounded-xl overflow-hidden border border-dim bg-surface-darker" style="aspect-ratio:4/5;">
          ${n&&!r?l`
            <div class="absolute inset-0" style="background-image:url(${this._assetUrl(n)});background-size:cover;background-position:center;"></div>
          `:!n&&this._remoteThumb()?l`
            <img class="absolute inset-0 w-full h-full object-cover" src=${this._remoteThumb()} alt=${t.title||""} loading="lazy" />
          `:l`
            <div class="absolute inset-0 flex items-center justify-center text-muted">
              <lc-icon name=${r?"film":"image"} size="36" class="opacity-40"></lc-icon>
            </div>
          `}
          ${e.length>1?l`
            <button class="absolute left-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center"
              @click=${()=>this.slideIndex=(s-1+e.length)%e.length}>
              <lc-icon name="chevron-left" size="16"></lc-icon>
            </button>
            <button class="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center"
              @click=${()=>this.slideIndex=(s+1)%e.length}>
              <lc-icon name="chevron-right" size="16"></lc-icon>
            </button>
          `:""}
          ${e.length?l`<div class="absolute top-2 right-2 text-[10px] text-white bg-black/60 px-2 py-0.5 rounded-full">${s+1}/${e.length}</div>`:""}
        </div>

        ${e.length>1?l`
          <div class="flex items-center justify-center gap-1.5">
            ${e.map((o,i)=>l`
              <span class="w-1.5 h-1.5 rounded-full ${i===s?"bg-primary":"bg-surface-light"}"
                @click=${()=>this.slideIndex=i}></span>
            `)}
          </div>
        `:""}

        <div class="flex items-center gap-2 overflow-x-auto pb-1">
          ${e.map((o,i)=>{let a=/\.(mp4|webm|mov|mkv)$/i.test(o);return l`
              <div class="relative group flex-shrink-0 rounded-md overflow-hidden border-2 ${i===s?"border-primary":"border-dim"} bg-surface-darker cursor-pointer"
                style="width:54px;height:67px;" draggable="true"
                @click=${()=>this.slideIndex=i}
                @dragstart=${()=>this.dragFrom=i}
                @dragover=${c=>c.preventDefault()}
                @drop=${c=>{c.preventDefault(),this._moveAsset(this.dragFrom,i),this.dragFrom=-1}}>
                ${a?l`<div class="absolute inset-0 flex items-center justify-center text-muted"><lc-icon name="film" size="18"></lc-icon></div>`:l`<div class="absolute inset-0" style="background-image:url(${this._assetUrl(o)});background-size:cover;background-position:center;"></div>`}
                <span class="absolute top-0.5 left-0.5 text-[8px] text-white bg-black/60 px-1 rounded">${i===0?"\u2605":i+1}</span>
                ${t.perSlideCaptions&&(t.slideCaptions||[])[i]?l`<span class="absolute top-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-primary text-inverse flex items-center justify-center"><lc-icon name="pencil" size="8"></lc-icon></span>`:""}
                <button class="absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100"
                  @click=${c=>{c.stopPropagation(),this._removeAsset(o)}}>
                  <lc-icon name="x" size="9"></lc-icon>
                </button>
              </div>
            `})}
          ${Bt("library")?l`
            <button class="flex-shrink-0 flex flex-col items-center justify-center gap-0.5 text-muted bg-surface-darker border border-dashed border-dim rounded-md cursor-pointer hover:border-primary hover:text-primary"
              style="width:54px;height:67px;" @click=${()=>this._openPicker("add")}>
              <lc-icon name="plus" size="16"></lc-icon>
            </button>
          `:""}
        </div>

        ${this._renderSlideCaptions(s,e.length)}
      </div>
    `},_togglePerSlide(e){this._patch({perSlideCaptions:!!e})},_setSlideCaption(e,t){let s=this.post,n=Array.isArray(s?.slideCaptions)?[...s.slideCaptions]:[];for(;n.length<=e;)n.push("");n[e]=t,this._patch({slideCaptions:n})},_renderSlideCaptions(e,t){let s=this.post,n=!!s?.perSlideCaptions,r=(Array.isArray(s?.slideCaptions)?s.slideCaptions[e]:"")||"";return l`
      <div class="flex flex-col gap-2 mt-1 pt-2.5 border-t border-dim">
        <label class="flex items-center justify-between cursor-pointer">
          <span class="text-[11px] font-semibold uppercase tracking-wider text-muted">Per-slide captions</span>
          <input type="checkbox" .checked=${n}
            @change=${o=>this._togglePerSlide(o.target.checked)} />
        </label>
        ${n?l`
          <div class="flex items-center justify-between">
            <span class="text-[11px] text-muted">Caption · Slide ${e+1}/${t}</span>
            <span class="text-[10px] text-muted">${r.length} chars</span>
          </div>
          <lc-textarea rows="4" fullWidth resize="vertical"
            placeholder=${`Caption for slide ${e+1}\u2026 Instagram shows this under this image.`}
            .value=${r}
            @input=${o=>this._setSlideCaption(e,o.detail.value)}></lc-textarea>
          <span class="text-[10px] text-muted">Navigate the slides above to caption each one. Empty slides fall back to the main caption.</span>
        `:""}
      </div>
    `},_renderProfiles(){if(!this.profiles.length)return l`
      <div class="flex flex-col gap-1.5">
        <label class="text-[11px] font-semibold uppercase tracking-wider text-muted">Profiles</label>
        <div class="text-[11px] text-muted p-3 border border-dim border-dashed rounded">
          No profiles yet.
          <a class="text-primary cursor-pointer hover:underline"
            @click=${()=>N("social://account/new")}>Add one</a>
        </div>
      </div>
    `;let e=this.post,t=new Set(e.profileIds||[]);return l`
      <div class="flex flex-col gap-1.5">
        <label class="text-[11px] font-semibold uppercase tracking-wider text-muted">Channels (${t.size})</label>
        <div class="flex flex-wrap gap-1.5">
          ${this.profiles.map(s=>{let n=t.has(s.id),r=re(s.platform);return l`
              <button class="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full border text-xs font-medium ${n?"bg-primary text-inverse border-primary":"bg-surface-darker text-default border-dim hover:border-primary"}"
                title=${r.label}
                @click=${()=>this._toggleProfile(s.id)}>
                <lc-avatar size="xs" name=${s.displayName||s.handle} src=${s.avatar||""}></lc-avatar>
                <lc-icon name=${r.icon} size="11"></lc-icon>
                <span>${s.handle||s.displayName}</span>
              </button>
            `})}
        </div>
      </div>
    `},_renderSchedule(){let e=this.post,{date:t,time:s}=S$(e.scheduledAt),n=Object.entries(e.publications).filter(([,r])=>r.jobId);return l`
      <div class="flex flex-col gap-1.5" data-section="when">
        <label class="text-[11px] font-semibold uppercase tracking-wider text-muted">When <span class="text-muted/70 normal-case">(${yc(Me())})</span></label>
        <div class="flex items-center gap-2">
          <input type="date" class="bg-surface-darker border border-dim rounded px-2 py-1 text-xs text-default flex-1"
            .value=${t}
            @change=${r=>this._setScheduledDateTime(r.target.value,s)} />
          <input type="time" class="bg-surface-darker border border-dim rounded px-2 py-1 text-xs text-default w-24"
            .value=${s}
            @change=${r=>this._setScheduledDateTime(t,r.target.value)} />
        </div>
        ${e.status==="scheduled"?l`
          <div class="flex flex-col gap-1">
            ${n.map(([r,o])=>l`
              <span class="text-[11px] text-muted">Queued for ${T$(o.dueAt)} on @${this._handleOf(r)}</span>
            `)}
            <lc-button size="xs" variant="ghost" class="self-start" @click=${()=>this._setStatus("draft")}>
              <lc-icon name="calendar-x" size="12"></lc-icon> Unschedule
            </lc-button>
          </div>
        `:l`<span class="text-[11px] text-muted">Schedule puts the post in the queue for this time.</span>`}
      </div>
    `},_renderPostedUrls(){let e=this.post,t=this.profiles,s=(e.profileIds||[]).map(n=>t.find(r=>r.id===n)).filter(ol);return s.length?l`
      <div class="flex flex-col gap-1.5">
        <label class="text-[11px] font-semibold uppercase tracking-wider text-muted">Posted URLs</label>
        <div class="flex flex-col gap-2">
          ${s.map(n=>{let r=re(n.platform);return l`
              <div class="flex flex-col gap-1">
                <div class="inline-flex items-center gap-1 text-[11px] text-muted">
                  <lc-icon name=${r.icon} size="11"></lc-icon>
                  <span class="truncate">${n.handle||n.displayName}</span>
                </div>
                <lc-input type="url" size="sm" fullWidth
                  placeholder="https://…"
                  .value=${(e.postedUrls||{})[n.id]||""}
                  @input=${o=>this._setPostedUrl(n.id,o.detail.value)}></lc-input>
              </div>
            `})}
        </div>
      </div>
    `:""},_seriesOptions(){return Tf(this.posts)},_seriesSelectOptions(){let e=String(this.post?.series||""),t=[{value:"",label:"None"},...Z.listSeries().map(s=>({value:s.id,label:s.title}))];return e&&!t.some(s=>s.value===e)&&t.push({value:e,label:e}),t},async _createExperiment(){let e=this.post,t=Or({title:e.series?`${e.series} experiment`:"New experiment"});await Dr(t),this._patch({experimentId:t.id,variant:t.variants?.[0]||null}),N(`social://experiment/${t.id}`)},_renderStrategy(){let e=this.post,t=this.experiments.filter(o=>o.status==="running"),s=this.experiments.find(o=>o.id===e.experimentId),n=[{value:"",label:"None"},...t.map(o=>({value:o.id,label:o.title}))];e.experimentId&&!t.some(o=>o.id===e.experimentId)&&s&&n.push({value:s.id,label:`${s.title} (concluded)`});let r=s?[{value:"",label:"-"},...(s.variants||[]).map(o=>({value:o,label:o}))]:[];return l`
      <div class="flex flex-col gap-2.5">
        <div class="flex flex-col gap-1">
          <span class="text-[10px] text-muted">Series</span>
          ${Bt("series")?l`
            <lc-select size="sm" fullWidth .value=${String(e.series||"")} .options=${this._seriesSelectOptions()}
              @change=${o=>this._patch({series:o.detail.value||null})}></lc-select>
          `:l`
            <input type="text" class="bg-surface-darker border border-dim rounded px-2 py-1 text-xs text-default"
              list="series-options" placeholder="e.g. places-pt"
              .value=${e.series||""}
              @change=${o=>this._patch({series:o.target.value.trim()||null})} />
            <datalist id="series-options">
              ${this._seriesOptions().map(o=>l`<option value=${o}></option>`)}
            </datalist>
          `}
        </div>
        <div class="flex flex-col gap-1">
          <div class="flex items-center justify-between">
            <span class="text-[10px] text-muted">Hook</span>
            ${e.hook&&Bt("insights")?l`
              <button class="text-[10px] text-primary hover:underline inline-flex items-center gap-0.5"
                @click=${()=>this._saveHookToLibrary()}>
                <lc-icon name="bookmark-plus" size="10"></lc-icon> Save to library
              </button>
            `:""}
          </div>
          <input type="text" class="bg-surface-darker border border-dim rounded px-2 py-1 text-xs text-default"
            placeholder="Auto-derived from caption"
            .value=${e.hook||""}
            @change=${o=>this._patch({hook:o.target.value.trim()||null})} />
        </div>
        <div class="flex flex-col gap-1">
          <span class="text-[10px] text-muted">Objective</span>
          <lc-select size="sm" fullWidth .value=${e.objective||""}
            .options=${[{value:"",label:"None"},...mc.map(o=>({value:o.id,label:o.label}))]}
            @change=${o=>this._patch({objective:o.detail.value||null})}></lc-select>
        </div>
        <div class="flex flex-col gap-1">
          <div class="flex items-center justify-between">
            <span class="text-[10px] text-muted">Experiment</span>
            <button class="text-[10px] text-primary hover:underline inline-flex items-center gap-0.5"
              @click=${()=>this._createExperiment()}>
              <lc-icon name="plus" size="10"></lc-icon> New
            </button>
          </div>
          <lc-select size="sm" fullWidth .value=${e.experimentId||""}
            .options=${n}
            @change=${o=>this._patch({experimentId:o.detail.value||null,variant:null})}></lc-select>
          ${s?l`
            <a class="text-[10px] text-muted hover:text-primary hover:underline mt-0.5"
              @click=${()=>N(`social://experiment/${s.id}`)}>
              Edit hypothesis & variants ↗
            </a>
          `:""}
        </div>
        ${s?l`
          <div class="flex flex-col gap-1">
            <span class="text-[10px] text-muted">Variant</span>
            <lc-select size="sm" fullWidth .value=${e.variant||""}
              .options=${r}
              @change=${o=>this._patch({variant:o.detail.value||null})}></lc-select>
          </div>
        `:""}
      </div>
    `},_logSnapshot(){let e=this.post,t=this.metricsDraft||{},s={at:new Date().toISOString(),views:Number(t.views)||0,likes:Number(t.likes)||0,comments:Number(t.comments)||0,saves:Number(t.saves)||0,shares:Number(t.shares)||0,follows:Number(t.follows)||0};this._patch({metrics:[...e.metrics||[],s]}),this.metricsDraft={}},async _fetchStats(){let e=this.post,t=Object.values(e.postedUrls||{}).find(Boolean);if(!t){this.statsError="Add a posted URL first.";return}this.statsError="",this.fetchingStats=!0;try{let s=await f$(t),n={...this.metricsDraft};for(let r of["views","likes","comments"])s[r]!=null&&(n[r]=String(s[r]));this.metricsDraft=n,s.views==null&&s.likes==null&&s.comments==null&&(this.statsError="Fetched, but the platform exposed no counts. Enter manually.")}catch(s){this.statsError=s?.message||String(s)}finally{this.fetchingStats=!1}},_renderMetrics(){let e=this.post,t=e.metrics||[],s=K(e),n=this.metricsDraft||{},r=Object.values(e.postedUrls||{}).find(Boolean),o=[["views","Views"],["likes","Likes"],["comments","Comm."],["saves","Saves"],["shares","Shares"],["follows","Follows"]],i=(a,c)=>{this.metricsDraft={...n,[a]:c}};return l`
      <div class="flex flex-col gap-2">
        <div class="flex items-center justify-between">
          <label class="text-[11px] font-semibold uppercase tracking-wider text-muted">Metrics</label>
          ${r?l`
            <a class="text-[10px] text-primary hover:underline" href=${r} target="_blank" rel="noopener">open ↗</a>
          `:""}
        </div>
        ${this.canFetchStats&&r?l`
          <lc-button size="xs" variant="ghost" fullWidth ?disabled=${this.fetchingStats} @click=${()=>this._fetchStats()}>
            <lc-icon name=${this.fetchingStats?"loader":"download"} size="12"></lc-icon>
            ${this.fetchingStats?"Fetching\u2026":"Fetch views/likes/comments"}
          </lc-button>
        `:""}
        ${this.statsError?l`<div class="text-[10px] text-warning leading-snug">${this.statsError}</div>`:""}
        <div class="grid grid-cols-3 gap-1.5">
          ${o.map(([a,c])=>l`
            <div class="flex flex-col gap-0.5">
              <span class="text-[9px] text-muted">${c}</span>
              <input type="number" min="0" class="bg-surface-darker border border-dim rounded px-1.5 py-1 text-xs text-default w-full"
                placeholder=${s?String(s[a]??0):"0"}
                .value=${n[a]??""}
                @input=${d=>i(a,d.target.value)} />
            </div>
          `)}
        </div>
        <lc-button size="sm" variant="primary" fullWidth @click=${()=>this._logSnapshot()}>
          <lc-icon name="plus" size="12"></lc-icon> Log snapshot
        </lc-button>
        ${t.length?l`
          <div class="flex flex-col gap-1 pt-1 border-t border-dim">
            ${t.length>1?l`
              <lc-sparkline .data=${t.map(a=>Number(a.views)||0)} width="220" height="28" showArea></lc-sparkline>
            `:""}
            ${[...t].reverse().slice(0,5).map(a=>l`
              <div class="flex items-center justify-between text-[10px] text-muted">
                <span>${new Date(a.at).toLocaleString()}</span>
                <span class="text-default">${se(a.views)} views · ${kt(et(a))} ER</span>
              </div>
            `)}
          </div>
        `:l`<div class="text-[10px] text-muted">No snapshots yet. Log views at ~24h and ~7d.</div>`}
      </div>
    `},_instagramTargets(){return this.post.profileIds.map(t=>this.profiles.find(s=>s.id===t)).filter(ol).filter(t=>t.platform==="instagram")},_renderPreview(){let e=this.post,t=e.assets[0]||"",s=Cn.test(t),n=e.coverUri&&this._assetUrl(e.coverUri)||(t&&!s?this._assetUrl(t):"")||e.remoteMedia?.thumbnailUrl||"",r=this._instagramTargets()[0]||this.profiles.find(a=>e.profileIds.includes(a.id))||null,o=this._instagramCaption().trim(),i=Bt("library");return l`
      <lc-device width="264px" height="540px" data-preview>
        <lc-media-card src=${n} alt=${e.title||""} aspect="240/516">
          ${n?"":l`<lc-icon slot="top" name=${s?"film":"image"} size="28"></lc-icon>`}
          <span slot="bottom" class="flex flex-col gap-1">
            <span class="text-xs font-semibold">@${r?this._handleOf(r.id):"account"}</span>
            <span class="text-[11px] leading-snug whitespace-pre-line line-clamp-5" data-preview-caption>${o||"Your caption shows here as it will read on Instagram."}</span>
          </span>
        </lc-media-card>
      </lc-device>
      <div class="flex items-center justify-center gap-2 flex-wrap">
        ${i?l`<lc-button size="sm" @click=${()=>this._openPicker("replace")}>Change the render</lc-button>`:""}
        ${e.carouselSlug?l`<lc-button size="sm" @click=${()=>N(`studio://project/${e.carouselSlug}`)}>Edit in Projects</lc-button>`:""}
      </div>
    `},_renderCover(){let e=this.post,t=[...new Set([e.coverUri,...e.assets.filter(n=>w$.test(n))].filter(Boolean))],s=Cn.test(e.assets[0]||"");return l`
      <lc-card icon="image" heading="Cover" data-section="cover">
        ${e.coverUri&&this._assetUrl(e.coverUri)?l`<a slot="actions" class="text-[11px] text-primary hover:underline" href=${this._assetUrl(e.coverUri)} download="cover.jpg">Download</a>`:""}
        <div class="flex flex-wrap gap-2">
          ${t.map(n=>l`
            <button class="relative w-[72px] rounded-md overflow-hidden border-2 cursor-pointer bg-surface-darker ${n===e.coverUri?"border-primary":"border-dim"}"
              style="aspect-ratio:9/16;" title=${n.split("/").pop()||""} data-cover=${n}
              @click=${()=>this._patch({coverUri:n===e.coverUri?null:n})}>
              <div class="absolute inset-0" style="background-image:url(${this._assetUrl(n)});background-size:cover;background-position:center;"></div>
            </button>
          `)}
          ${Bt("library")?l`
            <button class="w-[72px] flex flex-col items-center justify-center gap-1 text-muted bg-surface-darker border border-dashed border-dim rounded-md cursor-pointer hover:border-primary hover:text-primary"
              style="aspect-ratio:9/16;" @click=${()=>this._openPicker("cover")}>
              <lc-icon name="plus" size="16"></lc-icon>
              <span class="text-[10px]">Pick</span>
            </button>
          `:""}
        </div>
        <span class="text-[11px] text-muted">${s?"The frame Instagram shows before the reel plays.":"The image the grid and the preview show first."}</span>
      </lc-card>
    `},_renderPublish(){let e=this.post;return l`
      <lc-card icon="send" heading="Publish" data-section="publish">
        ${this._renderProfiles()}
        ${this._hasInstagramTarget(e)?l`
          <social-post-publish-panel
            .post=${e}
            .profiles=${this.profiles}
            @placement-change=${t=>this._setPlacement(t.detail.placement)}
          ></social-post-publish-panel>
        `:""}
        ${this._renderSchedule()}
        <div class="flex flex-col gap-1.5">
          <label class="text-[11px] font-semibold uppercase tracking-wider text-muted">Status</label>
          <lc-select size="sm" fullWidth .value=${e.status}
            .options=${y$}
            @change=${t=>this._setStatus(t.detail.value)}></lc-select>
        </div>
      </lc-card>
    `},_mediaStep(){let e=this.post,t=e.assets.length;if(!t&&!e.remoteMedia)return{id:"media",label:"Add an image or a video",done:!1};if(this._isCarousel())return{id:"media",label:`${t} slides`,done:!0};let s=this._mediaFacts?.uri===e.assets[0]?this._mediaFacts:null,n=Cn.test(e.assets[0]||""),r=s?.width&&s.height?_$(s.width,s.height):"",o=s?.duration?Math.round(s.duration/1e3):0;return n?{id:"media",label:[r?`Render is ${r}`:"Render added",o?`${o} seconds`:""].filter(Boolean).join(", "),done:!0}:{id:"media",label:r?`Image is ${r}`:"Image added",done:!0}},_readiness(){let e=this.post,{captionLimit:t,hashtagLimit:s}=re("instagram"),n=[this._mediaStep()];if(Cn.test(e.assets[0]||"")&&n.push({id:"cover",label:"Cover chosen",description:e.coverUri?"":"Pick one under Cover.",done:!!e.coverUri}),e.placement!=="story"){let o=this._instagramCaption(),i=qf(o);n.push({id:"caption",label:"Caption",description:o.trim()?`${xo(o.length)} of ${xo(t)} characters`:"Write the caption.",done:!!o.trim()&&o.length<=t}),n.push({id:"hashtags",label:`Hashtags within ${s}`,description:`${i} of ${s}`,done:i<=s})}if(!A.available())return n;let r=this._instagramTargets();r.length||n.push({id:"account",label:"Pick an Instagram account",description:"Choose one under Publish.",done:!1});for(let o of r)A.blockers(e,o.id).filter(i=>!x$.test(i)).forEach((i,a)=>n.push({id:`${o.id}:${a}`,label:i,description:r.length>1?`@${this._handleOf(o.id)}`:"",done:!1}));return n},_renderStages(e){let t=e.stage==="done",s=k$.map(n=>n.id===e.stage&&e.total&&e.total>1&&e.index!=null?{...n,description:`Item ${e.index+1} of ${e.total}`}:n);return l`
      <label class="text-[11px] font-semibold uppercase tracking-wider text-muted">Publishing${this._instagramTargets().length>1?` to @${this._handleOf(e.profileId)}`:""}</label>
      <lc-stepper vertical size="sm" data-stages .steps=${s} current=${t?"":e.stage} state=${t?"done":"running"}></lc-stepper>
    `},_renderChecklist(){let e=this.post,t=this._readiness(),s=t.find(r=>!r.done),n=this.publishing[e.id];return l`
      <lc-card icon="list-checks" heading="Before it goes out" data-section="checklist">
        <lc-stepper vertical size="sm" data-checklist .steps=${t} current=${s?.id||""} state=${s?"idle":"done"}></lc-stepper>
        ${n?this._renderStages(n):""}
      </lc-card>
    `},_renderExperiment(){let e=this.post;if(!e.experimentId)return"";let t=this.experiments.find(r=>r.id===e.experimentId),s=t?t.title:"an experiment",n=e.variant?`, variant ${e.variant}`:"";return l`<lc-alert variant="info" data-experiment>Part of ${s}${n}. Its numbers land in Results after 48 hours.</lc-alert>`},_renderStrategyCard(){let e=this.post;return l`
      <lc-card icon="compass" heading="Strategy">
        ${this._renderStrategy()}
        <div class="flex flex-col gap-1.5">
          <label class="text-[11px] font-semibold uppercase tracking-wider text-muted">Tags</label>
          <lc-input type="text" size="sm" fullWidth
            placeholder="comma,separated"
            .value=${(e.tags||[]).join(", ")}
            @input=${t=>this._patch({tags:t.detail.value.split(",").map(s=>s.trim()).filter(Boolean)})}></lc-input>
        </div>
        <div class="text-[10px] text-muted pt-2 border-t border-dim">
          <div>Created ${e.createdAt?new Date(e.createdAt).toLocaleString():"-"}</div>
          <div>Updated ${e.updatedAt?new Date(e.updatedAt).toLocaleString():"-"}</div>
        </div>
      </lc-card>
    `},render(){if(!this.post)return l`
      <div class="w-full h-full flex items-center justify-center text-muted text-sm">
        ${this.error?this.error:"Loading post"}
      </div>
    `;let e=this.post,t=e.status==="posted";return l`
      <div class="block w-full h-full overflow-y-auto bg-surface">
        <div class="max-w-[1320px] mx-auto px-6 pt-4 pb-16 flex flex-col gap-4">
          ${this._renderHeader()}
          ${this.error?l`<lc-alert variant="error">${this.error}</lc-alert>`:""}
          <div class="grid grid-cols-[288px_minmax(0,1fr)_340px] gap-5 items-start max-lg:grid-cols-1">
            <div class="flex flex-col items-center gap-3">${this._renderPreview()}</div>
            <div class="min-w-0 flex flex-col gap-4">
              <lc-card icon="type" heading="Caption" data-section="caption">${this._renderCaption()}</lc-card>
              <lc-card icon="images" heading="Media" data-section="media">${this._renderAssets()}</lc-card>
              ${this._renderCover()}
              ${this._hasPublishedMedia(e)?l`
                <lc-card icon="message-circle" heading="Comments" data-section="comments">
                  <span slot="actions" class="text-[11px] text-muted">On the last published version</span>
                  <social-post-comments-panel .post=${e} .profiles=${this.profiles}></social-post-comments-panel>
                </lc-card>
              `:""}
              ${t?l`
                <lc-card icon="chart-bar" heading="Results" data-section="results">
                  ${this._renderPostedUrls()}
                  ${this._renderMetrics()}
                </lc-card>
              `:""}
            </div>
            <div class="min-w-0 flex flex-col gap-4">
              ${this._renderPublish()}
              ${this._renderChecklist()}
              ${this._renderExperiment()}
              ${this._renderStrategyCard()}
            </div>
          </div>
        </div>

        ${Bt("library")?l`
          <library-asset-picker-modal
            ?open=${this.pickerOpen}
            ?multi=${this._pickMode==="add"&&this._isCarousel()}
            @pick=${s=>this._addAssetsFromPick(s.detail)}
            @close=${()=>{this.pickerOpen=!1,this._pickMode="add"}}>
          </library-asset-picker-modal>
        `:""}
      </div>
    `}});var E$=[{id:"all",label:"All"},...mt.map(e=>({id:e.id,label:e.label})),{id:"needs-metrics",label:"Needs metrics"}],D$=[{value:"updated",label:"Last updated"},{value:"scheduled",label:"Scheduled date"},{value:"title",label:"Title"}],O$=["grid","kanban"],M$=[{value:"here",label:"Made here"},{value:"instagram",label:"On Instagram"}],C$="instagram-sync",Kf=e=>Object.values(e.publications).map(t=>t.publishedAt||"").sort().pop()||e.postedAt||"",P$=[{id:"grid",icon:"layout-grid",label:"Grid"},{id:"kanban",icon:"square-kanban",label:"Kanban"}],rs=e=>{if(!e)return"";let t=new Date(e).getTime();if(!Number.isFinite(t))return"";let s=t-Date.now(),n=Math.abs(s),r=s<0?"ago":"in";return n<6e4?s<0?"just now":"soon":n<36e5?`${r==="ago"?"":"in "}${Math.round(n/6e4)}m${r==="ago"?" ago":""}`:n<864e5?`${r==="ago"?"":"in "}${Math.round(n/36e5)}h${r==="ago"?" ago":""}`:n<30*864e5?`${r==="ago"?"":"in "}${Math.round(n/864e5)}d${r==="ago"?" ago":""}`:new Date(e).toLocaleDateString()},Yf=T({tag:"social-posts-list-view",props:{uri:"",posts:p.array({defaultValue:[],sync:"social"}),profiles:p.array({defaultValue:[],sync:"social"}),scope:p.string({defaultValue:"all",sync:"social"}),instagramSyncedAt:p.object({defaultValue:{},sync:"social"}),syncingInstagram:p.boolean({defaultValue:!1,sync:"social"}),source:"here",statusFilter:"all",search:"",sortBy:"updated",viewMode:"grid",thumbs:p.object({defaultValue:{}})},async connected(){(await de()).ready&&(await A.refresh(),this._refresh(),this.$own(Ee.on(()=>this._refresh())),this.$own(ge(Re,()=>this._refresh())),this._applyUriParams())},willUpdate({changedProps:e}){e.has("uri")&&this._applyUriParams()},_applyUriParams(){try{let e=this.uri.split("?")[1];if(!e)return;let t=new URLSearchParams(e);t.get("status")&&(this.statusFilter=t.get("status")||""),t.get("q")&&(this.search=t.get("q")||""),t.get("source")==="instagram"&&this._setSource("instagram");let s=t.get("view");if(s==="calendar"){let n=t.get("date");N(n&&/^\d{4}-\d{2}-\d{2}$/.test(n)?`social://calendar?date=${n}`:"social://calendar");return}s&&O$.includes(s)&&(this.viewMode=s)}catch{}},_refresh(){this._refreshThumbs()},async _refreshThumbs(){let e=this.posts.map(t=>t.coverUri||t.assets?.[0]).filter(t=>t&&!/\.(mp4|webm|mov|mkv)$/i.test(t));e.length&&(this.thumbs={...this.thumbs,...await Et(e)})},_setSource(e){this.source=e==="instagram"?"instagram":"here",this.source==="instagram"&&this._sync()},_sync(e){return A.syncRecent(e).catch(t=>q.message(`Instagram: ${t?.message||t}`,{kind:"error"}))},_onInstagram(e){return Object.entries(e.publications).some(([t,s])=>!!s.mediaId&&(this.scope==="all"||t===this.scope))},_inSource(){return this.posts.filter(e=>(this.scope==="all"||e.profileIds.includes(this.scope))&&(this.source==="instagram"?this._onInstagram(e):!e.tags.includes(C$)))},_connectedInScope(){return A.available()?A.scopedProfiles().filter(e=>A.connection(e)==="connected"):[]},_filtered(){let e=this.search.trim().toLowerCase(),t=this.source==="instagram";return this._inSource().filter(s=>t||this.statusFilter==="all"?!0:this.statusFilter==="needs-metrics"?!!Be(s):s.status===this.statusFilter).filter(s=>e?(s.title||"").toLowerCase().includes(e)||(s.body||"").toLowerCase().includes(e)||(s.tags||[]).some(n=>n.toLowerCase().includes(e)):!0).sort((s,n)=>t?Kf(n).localeCompare(Kf(s)):this.sortBy==="title"?(s.title||"").localeCompare(n.title||""):this.sortBy==="scheduled"?(s.scheduledAt||"9999")<(n.scheduledAt||"9999")?-1:1:(n.updatedAt||"")<(s.updatedAt||"")?-1:1)},_statusCounts(){let e=this._inSource(),t={all:e.length,"needs-metrics":0};for(let s of mt)t[s.id]=0;for(let s of e)t[s.status||""]!=null&&t[s.status||""]++,Be(s)&&t["needs-metrics"]++;return t},_profileById(e){return this.profiles.find(t=>t.id===e)},async _create(){let e=Nt({title:"New post",profileIds:this.scope==="all"?[]:[this.scope]});await Pt(e),N(`social://post/${e.id}`)},_open(e){N(`social://post/${e.id}`)},_switchView(e){if(this.viewMode===e)return;this.viewMode=e;let t=(this.uri||"social://posts").split("?")[0],s=new URLSearchParams;e!=="grid"&&s.set("view",e),this.statusFilter&&this.statusFilter!=="all"&&s.set("status",this.statusFilter),this.search&&s.set("q",this.search);let n=s.toString();N(n?`${t}?${n}`:t)},_renderStatusPill(e){let t=Qt(e||"");return l`
      <lc-tag size="sm" variant=${t.variant==="default"?"outlined":t.variant}>
        <lc-icon name=${t.icon} size="10"></lc-icon> ${t.label}
      </lc-tag>
    `},_renderProfileChips(e,t=3){return e?.length?l`
      <div class="flex items-center gap-1 flex-wrap">
        ${e.slice(0,t).map(s=>{let n=this._profileById(s);if(!n)return l`<span class="text-[10px] text-muted">@unknown</span>`;let r=re(n.platform);return l`
            <span class="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-surface-light text-muted">
              <lc-icon name=${r.icon} size="10"></lc-icon>${n.handle||n.displayName}
            </span>
          `})}
        ${e.length>t?l`<span class="text-[10px] text-muted">+${e.length-t}</span>`:""}
      </div>
    `:""},_renderCard(e){let t=e.coverUri||e.assets?.[0],s=t&&/\.(mp4|webm|mov|mkv)$/i.test(t),n=t?this.thumbs[t]:"",r=t?"":e.remoteMedia?.thumbnailUrl||"",o=Object.values(e.publications).some(c=>c.mediaId),i=e.format==="carousel"||(e.assets||[]).length>1,a=(e.assets||[]).length;return l`
      <lc-card class="cursor-pointer overflow-hidden" hover gap="none" @click=${()=>this._open(e)}>
        <div class="relative w-full bg-surface-darker ${i?"carousel-cover":""}" style="aspect-ratio:16/9;">
          ${n&&!s?l`
            <div class="absolute inset-0" style="background-image:url(${n});background-size:cover;background-position:center;"></div>
          `:""}
          ${r?l`<img class="absolute inset-0 w-full h-full object-cover" src=${r} alt=${e.title||""} loading="lazy" />`:""}
          ${(!n||s)&&!r?l`
            <div class="absolute inset-0 flex items-center justify-center text-muted">
              <lc-icon name=${s?"film":"image"} size="32" class="opacity-30"></lc-icon>
            </div>
          `:""}
          <div class="absolute top-1.5 left-1.5">${this._renderStatusPill(e.status)}</div>
          ${i&&a?l`
            <div class="absolute top-1.5 right-1.5 inline-flex items-center gap-1 text-[10px] text-white bg-black/65 px-1.5 py-0.5 rounded-full">
              <lc-icon name="layers" size="10"></lc-icon> ${a}
            </div>
          `:""}
          ${o?l`
            <div class="absolute bottom-1.5 left-1.5">
              <lc-badge size="xs" variant="primary"><lc-icon name="instagram" size="10"></lc-icon> Instagram</lc-badge>
            </div>
          `:""}
        </div>
        <div class="p-2.5 flex flex-col gap-1">
          <div class="text-sm font-semibold text-default truncate">${e.title||"Untitled"}</div>
          ${e.body?l`<div class="text-[11px] text-muted line-clamp-2 leading-snug">${e.body}</div>`:""}
          <div class="flex items-center justify-between gap-2 mt-1">
            ${this._renderProfileChips(e.profileIds)}
            <span class="inline-flex items-center gap-2 text-[10px] text-muted">
              ${(()=>{let c=K(e),d=Be(e),u=Gt(e);return l`
                  ${e.series?l`<span class="px-1.5 py-0.5 rounded bg-surface-light">${e.series}</span>`:""}
                  ${u?l`<span class="inline-flex items-center gap-0.5 text-default" title=${u.label}><lc-icon name=${u.icon} size="10"></lc-icon>${u.formatted}</span>`:c?l`<span class="inline-flex items-center gap-0.5 text-default"><lc-icon name="eye" size="10"></lc-icon>${se(c.views)}</span>`:""}
                  ${d?l`<span class="w-1.5 h-1.5 rounded-full bg-warning" title="Metrics snapshot due (${d})"></span>`:""}
                `})()}
              ${e.status==="scheduled"&&e.scheduledAt?rs(e.scheduledAt):e.status==="posted"&&e.postedAt?rs(e.postedAt):rs(e.updatedAt)}
            </span>
          </div>
        </div>
      </lc-card>
    `},_renderKanbanCard(e){let t=e.coverUri||e.assets?.[0],s=t&&/\.(mp4|webm|mov|mkv)$/i.test(t),n=t?this.thumbs[t]:"",r=Qt(e.status),o=e.status==="scheduled"&&e.scheduledAt?rs(e.scheduledAt):e.status==="posted"&&e.postedAt?rs(e.postedAt):rs(e.updatedAt);return l`
      <lc-card hover gap="none" class="cursor-pointer overflow-hidden" @click=${()=>this._open(e)}>
        ${n&&!s?l`
          <div class="w-full h-[80px] bg-surface-darker" style="background-image:url(${n});background-size:cover;background-position:center;"></div>
        `:l`
          <div class="w-full h-[6px]" style="background:${r.color};"></div>
        `}
        <div class="p-2 flex flex-col gap-1">
          <div class="text-[13px] font-semibold text-default leading-tight" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">
            ${e.title||"Untitled"}
          </div>
          <div class="flex items-center justify-between gap-2">
            ${this._renderProfileChips(e.profileIds,2)}
            <span class="inline-flex items-center gap-1.5 text-[10px] text-muted whitespace-nowrap">
              ${(()=>{let i=K(e),a=Be(e),c=Gt(e);return l`
                  ${c?l`<span class="inline-flex items-center gap-0.5 text-default" title=${c.label}><lc-icon name=${c.icon} size="10"></lc-icon>${c.formatted}</span>`:i?l`<span class="inline-flex items-center gap-0.5 text-default"><lc-icon name="eye" size="10"></lc-icon>${se(i.views)}</span>`:""}
                  ${a?l`<span class="w-1.5 h-1.5 rounded-full bg-warning" title="Metrics due (${a})"></span>`:""}
                `})()}
              ${o}
            </span>
          </div>
        </div>
      </lc-card>
    `},async _handleKanbanMove(e,t){let s=this.posts.find(r=>r.id===e);if(!s||s.status===t)return;let n=Lt(s,t);await Pt(n)},_renderKanban(e){let t=mt.map(s=>({name:s.id,label:s.label,icon:s.icon,color:s.color}));return l`
      <div class="studio-posts-kanban">
        <lc-kanban
          .rows=${e}
          .columns=${t}
          groupByField="status"
          .renderItem=${s=>this._renderKanbanCard(s)}
          .onMove=${(s,n)=>this._handleKanbanMove(s,n)}
          .onSelect=${s=>this._open(s)}
        ></lc-kanban>
      </div>
    `},_renderViewToggle(){return l`
      <div class="inline-flex items-center rounded border border-muted bg-surface overflow-hidden">
        ${P$.map(e=>l`
          <button
            class="px-2 py-1 text-xs flex items-center gap-1 transition-colors ${this.viewMode===e.id?"bg-primary text-inverse":"text-muted hover:bg-surface-light hover:text-default"}"
            title=${e.label}
            @click=${()=>this._switchView(e.id)}>
            <lc-icon name=${e.icon} size="13"></lc-icon>
          </button>
        `)}
      </div>
    `},_renderInstagramAside(){let e=this._connectedInScope();return l`
      <lc-card gap="md" data-instagram-sync>
        <div class="text-[10px] font-semibold tracking-wider uppercase text-muted">On Instagram</div>
        ${e.length?l`
            <div class="flex flex-col gap-1.5">
              ${e.map(t=>l`
                <div class="flex flex-col text-xs">
                  <span class="text-default font-medium">@${t.handle}</span>
                  <span class="text-muted">${this.instagramSyncedAt[t.id]?`Synced ${rs(this.instagramSyncedAt[t.id])}`:"Not synced yet"}</span>
                </div>
              `)}
            </div>
            <lc-button size="sm" variant="ghost" icon="refresh-cw" ?disabled=${this.syncingInstagram} @click=${()=>this._sync({force:!0})}>
              ${this.syncingInstagram?"Syncing":"Sync now"}
            </lc-button>`:l`
            <span class="text-xs text-muted">No Instagram account connected here.</span>
            <lc-button size="sm" variant="ghost" icon="user-plus" @click=${()=>N("social://account/new")}>Connect account</lc-button>`}
      </lc-card>
    `},_renderInstagramEmpty(){return this._connectedInScope().length?this.syncingInstagram?l`<lc-empty-state icon="refresh-cw" description="Reading the posts on Instagram."></lc-empty-state>`:l`<lc-empty-state icon="instagram" description="Nothing on Instagram yet."></lc-empty-state>`:l`<lc-empty-state icon="instagram" description="Connect an Instagram account to see its posts here."></lc-empty-state>`},render(){let e=this._filtered(),t=this._statusCounts(),s=this.source==="instagram",n=this.viewMode==="kanban"&&!s,r=!n;return l`
      <div class="block w-full h-full overflow-y-auto bg-surface">
        <div class="mx-auto px-8 pt-6 pb-16 ${n?"max-w-none":"max-w-[1200px]"}">
          <header class="mb-5 flex items-start justify-between gap-4 flex-wrap">
            <div class="flex flex-col gap-0.5">
              <h1 class="m-0 text-2xl font-semibold text-default tracking-tight">Posts</h1>
              <p class="m-0 text-[13px] text-muted">Plan, schedule, and track everything you publish.</p>
            </div>
            <div class="flex items-center gap-2">
              <lc-segmented size="sm" data-posts-source .value=${this.source} .options=${M$}
                @change=${o=>this._setSource(o.detail.value)}></lc-segmented>
              ${s?"":this._renderViewToggle()}
              <lc-button size="sm" variant="ghost"
                @click=${()=>N("social://account/new")}>
                <lc-icon name="user-plus" size="13"></lc-icon> Connect account
              </lc-button>
              <lc-button size="sm" variant="primary" @click=${()=>this._create()}>
                <lc-icon name="plus" size="13"></lc-icon> New post
              </lc-button>
            </div>
          </header>

          ${r?l`
            <div class="grid grid-cols-[220px_minmax(0,1fr)] gap-6 items-start max-md:grid-cols-1">
              <aside class="sticky top-0">
                ${s?this._renderInstagramAside():l`
                <lc-card gap="md">
                  <div class="flex flex-col gap-2">
                    <div class="text-[10px] font-semibold tracking-wider uppercase text-muted">Status</div>
                    <div class="flex flex-col gap-1">
                      ${E$.map(o=>l`
                        <button class="flex items-center justify-between gap-2 px-2 py-1 rounded text-xs ${this.statusFilter===o.id?"bg-primary text-inverse":"hover:bg-surface-light text-default"}"
                          @click=${()=>this.statusFilter=o.id}>
                          <span>${o.label}</span>
                          <span class="text-[10px] opacity-70 px-1.5 ${this.statusFilter===o.id?"":"bg-surface-light"} rounded-full">${t[o.id]||0}</span>
                        </button>
                      `)}
                    </div>
                  </div>
                </lc-card>
                `}
              </aside>

              <div class="min-w-0 flex flex-col gap-4">
                <div class="flex items-center gap-3 flex-wrap">
                  <div class="flex-1 min-w-[220px]">
                    <lc-input type="search" size="sm" fullWidth
                      placeholder="Search posts…"
                      .value=${this.search}
                      @input=${o=>this.search=o.detail.value}></lc-input>
                  </div>
                  <span class="text-xs text-muted">${e.length} ${e.length===1?"post":"posts"}</span>
                  ${s?"":l`<lc-select size="sm" .value=${this.sortBy} .options=${D$}
                    @change=${o=>this.sortBy=o.detail.value}></lc-select>`}
                </div>

                ${e.length===0&&s?this._renderInstagramEmpty():e.length===0?l`
                  <lc-empty-state icon="send" description=${`No posts ${this.statusFilter==="all"?"yet":"with this status"}.`}>
                    ${this.statusFilter==="all"?l`
                      <lc-button size="sm" variant="primary" @click=${()=>this._create()}>
                        <lc-icon name="plus" size="13"></lc-icon> Create your first post
                      </lc-button>
                    `:l`
                      <lc-button size="sm" variant="ghost" @click=${()=>this.statusFilter="all"}>Show all</lc-button>
                    `}
                  </lc-empty-state>
                `:l`
                  <div class="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3">
                    ${e.map(o=>this._renderCard(o))}
                  </div>
                `}
              </div>
            </div>
          `:l`
            <div class="flex flex-col gap-4 min-w-0">
              <div class="flex items-center gap-3 flex-wrap">
                <div class="flex-1 min-w-[220px] max-w-[360px]">
                  <lc-input type="search" size="sm" fullWidth
                    placeholder="Search posts…"
                    .value=${this.search}
                    @input=${o=>this.search=o.detail.value}></lc-input>
                </div>
                <span class="text-xs text-muted ml-auto">${e.length} ${e.length===1?"post":"posts"}</span>
              </div>

              ${e.length===0?l`
                <lc-empty-state icon="send" description=${`No posts ${this.statusFilter==="all"?"yet":"with this status"}.`}>
                  ${this.statusFilter==="all"?l`
                    <lc-button size="sm" variant="primary" @click=${()=>this._create()}>
                      <lc-icon name="plus" size="13"></lc-icon> Create your first post
                    </lc-button>
                  `:l`
                    <lc-button size="sm" variant="ghost" @click=${()=>this.statusFilter="all"}>Show all</lc-button>
                  `}
                </lc-empty-state>
              `:this._renderKanban(e)}
            </div>
          `}
        </div>
      </div>
    `}});j("lc-badge",Fm);j("lc-bar-chart",qm);j("lc-calendar",Hm);j("lc-container",Km);j("lc-device",Ym);j("lc-draggable",Gm);j("lc-droparea",Qm);j("lc-grid",Xm);j("lc-icon",ah);j("lc-alert",lh);j("lc-avatar",dh);j("lc-card",uh);j("lc-empty-state",mh);j("lc-join",hh);j("lc-kanban",fh);j("lc-label",gh);j("lc-form",kh);j("lc-input",_h);j("lc-list-row",Sh);j("lc-media-card",Ah);j("lc-modal",Dh);j("lc-pie-chart",Oh);j("lc-progress-bar",Mh);j("lc-segmented",Ch);j("lc-sparkline",Ph);j("lc-spinner",Rh);j("lc-stat",Lh);j("lc-stepper",Nh);j("lc-switch",zh);j("lc-table",Hh);j("lc-tabs",Kh);j("lc-tag",Yh);j("lc-select",Qh);j("lc-textarea",Jh);j("lc-tooltip",tf);j("lc-link",nf);j("lc-button",rf);j("insights-goals-view",lf);j("insights-journal-view",uf);j("insights-results-view",pf);j("insights-reviews-view",hf);j("lc-comment",ff);j("lc-pagination",gf);j("lc-data-table",yf);j("planning-idea-editor",wf);j("planning-ideas-view",xf);j("planning-strategy-view",$f);j("series-editor",kf);j("series-list-view",Sf);j("social-account-view",Af);j("social-accounts-view",Ef);j("social-calendar-event",Df);j("social-calendar-view",Nf);j("social-post-comments-panel",Ff);j("social-post-publish-panel",Bf);j("social-post-editor-view",Hf);j("social-posts-list-view",Yf);wh(e=>e==="lc-accordion"?import("./accordion-HCQF2YUK.js").then(t=>j("lc-accordion",t.default)):e==="lc-checkbox"?import("./checkbox-SCFKUP42.js").then(t=>j("lc-checkbox",t.default)):e==="lc-color-picker"?import("./color-picker-7JJIMPJ7.js").then(t=>j("lc-color-picker",t.default)):e==="lc-file-upload"?import("./file-upload-GQHRVRGA.js").then(t=>j("lc-file-upload",t.default)):e==="lc-week-hours"?import("./week-hours-5L5A3LEQ.js").then(t=>j("lc-week-hours",t.default)):Promise.resolve());var Qf=Symbol("light.jsonSchema"),R$=new Set(["string","number","integer","boolean","array","object","null"]),L$=new Set(["$schema","$id","$comment","title","description","default","examples","format"]),N$=new Set([...L$,"type","enum","const","minLength","maxLength","pattern","minimum","maximum","exclusiveMinimum","exclusiveMaximum","multipleOf","properties","required","additionalProperties","items","minItems","maxItems","anyOf","oneOf","allOf","nullable"]),rt=e=>e!==null&&typeof e=="object"&&!Array.isArray(e),$o=(e,t)=>Object.prototype.hasOwnProperty.call(e,t),j$=(e,t)=>{switch(t){case"null":return e===null;case"object":return rt(e);case"array":return Array.isArray(e);case"string":return typeof e=="string";case"number":return typeof e=="number"&&Number.isFinite(e);case"integer":return typeof e=="number"&&Number.isFinite(e)&&Number.isInteger(e);case"boolean":return typeof e=="boolean";default:return!1}},ko=(e,t)=>e?`${e}.${t}`:t,z$=(e,t)=>`${e}[${t}]`,ke=(e,t,s)=>({code:t,message:e?`${e}: ${s}`:s}),_o=(e,t)=>{if(e===t||typeof e=="number"&&typeof t=="number"&&Number.isNaN(e)&&Number.isNaN(t))return!0;if(e===null||t===null||typeof e!="object"||typeof t!="object")return!1;if(Array.isArray(e)||Array.isArray(t))return!Array.isArray(e)||!Array.isArray(t)||e.length!==t.length?!1:e.every((o,i)=>_o(o,t[i]));let s=e,n=t,r=Object.keys(s);return r.length!==Object.keys(n).length?!1:r.every(o=>$o(n,o)&&_o(s[o],n[o]))},Gf=e=>{let t=JSON.stringify(e);return t===void 0?String(e):t},F$=e=>{if(e.length===1){let t=e[0];return t==="null"?"null":t==="integer"?"an integer":t==="object"?"an object":t==="array"?"an array":`a ${t}`}return`one of: ${e.join(", ")}`},U$=e=>{switch(e){case"string":return p.string();case"number":case"integer":return p.number();case"boolean":return p.boolean();case"array":return p.array();case"object":return p.object();default:return p.any()}},Pn=(e,t)=>{if(!rt(e))return{problem:`schema must be an object at ${t}`};let s=e;for(let $ of Object.keys(s))if(!N$.has($))return{problem:`unsupported keyword ${$} at ${t}`};for(let $ of["minimum","maximum","exclusiveMinimum","exclusiveMaximum","multipleOf"]){let M=s[$];if(M!==void 0&&!(typeof M=="number"&&Number.isFinite(M)))return{problem:`malformed ${$} at ${t}`}}if(typeof s.multipleOf=="number"&&s.multipleOf<=0)return{problem:`malformed multipleOf at ${t}`};for(let $ of["minLength","maxLength","minItems","maxItems"]){let M=s[$];if(M!==void 0&&!(typeof M=="number"&&Number.isInteger(M)&&M>=0))return{problem:`malformed ${$} at ${t}`}}let n=null;if(s.pattern!==void 0){if(typeof s.pattern!="string")return{problem:`malformed pattern at ${t}`};try{n=new RegExp(s.pattern)}catch($){let M=$ instanceof Error?$.message:String($);return{problem:`pattern at ${t} does not compile: ${M}`}}}let r=null;if(s.type!==void 0){if(typeof s.type=="string")r=[s.type];else if(Array.isArray(s.type)){let $=s.type;if(!$.every(M=>typeof M=="string"))return{problem:`malformed type at ${t}`};r=$}else return{problem:`malformed type at ${t}`};if(r.length===0)return{problem:`malformed type at ${t}`};for(let $ of r)if(!R$.has($))return{problem:`unsupported type "${$}" at ${t}`}}let o=!1;if(s.nullable!==void 0){if(typeof s.nullable!="boolean")return{problem:`malformed nullable at ${t}`};o=s.nullable}let i=o||r!==null&&r.includes("null"),a=null,c;if(s.properties!==void 0){if(!rt(s.properties))return{problem:`malformed properties at ${t}`};a=[],c={};for(let[$,M]of Object.entries(s.properties)){let F=Pn(M,`${t}.properties.${$}`);if("problem"in F)return F;a.push([$,F]),c[$]=F.descriptor}}let d=null;if(s.required!==void 0){if(!Array.isArray(s.required))return{problem:`malformed required at ${t}`};let $=s.required;if(!$.every(M=>typeof M=="string"))return{problem:`malformed required at ${t}`};d=$}let u=null;if(s.enum!==void 0){if(!Array.isArray(s.enum))return{problem:`malformed enum at ${t}`};u=s.enum}let g=$o(s,"const"),h=s.const,y=null;if(s.items!==void 0){if(Array.isArray(s.items))return{problem:`unsupported keyword items at ${t} (tuple form)`};if(!rt(s.items))return{problem:`malformed items at ${t}`};let $=Pn(s.items,`${t}.items`);if("problem"in $)return $;y=$}let w=null;if(s.additionalProperties!==void 0)if(typeof s.additionalProperties=="boolean")w=s.additionalProperties;else if(rt(s.additionalProperties)){let $=Pn(s.additionalProperties,`${t}.additionalProperties`);if("problem"in $)return $;w=$}else return{problem:`malformed additionalProperties at ${t}`};let v=$=>{let M=s[$];if(M===void 0)return{nodes:null,problem:null};if(!Array.isArray(M))return{nodes:null,problem:`malformed ${$} at ${t}`};let F=M,Y=[];for(let Q=0;Q<F.length;Q+=1){let fe=Pn(F[Q],`${t}.${$}[${Q}]`);if("problem"in fe)return{nodes:null,problem:fe.problem};Y.push(fe)}return{nodes:Y,problem:null}},_=v("anyOf");if(_.problem)return{problem:_.problem};let m=v("oneOf");if(m.problem)return{problem:m.problem};let f=v("allOf");if(f.problem)return{problem:f.problem};let b=s.minimum,x=s.maximum,E=s.exclusiveMinimum,L=s.exclusiveMaximum,I=s.multipleOf,z=s.minLength,G=s.maxLength,H=s.minItems,ue=s.maxItems,oe=new Set(a?a.map(([$])=>$):[]),ie=($,M)=>{if(r!==null&&!r.some(F=>j$($,F))&&!(o&&$===null))return ke(M,"type",`must be ${F$(r)}`);if(g&&!_o($,h))return ke(M,"const",`must equal ${Gf(h)}`);if(u!==null&&!u.some(F=>_o($,F)))return ke(M,"enum",`must be one of ${Gf(u)}`);if(typeof $=="string"){let F=[...$].length;if(z!==void 0&&F<z)return ke(M,"minLength",`must be at least ${z} characters`);if(G!==void 0&&F>G)return ke(M,"maxLength",`must be at most ${G} characters`);if(n!==null&&!n.test($))return ke(M,"pattern",`must match ${n}`)}if(typeof $=="number"&&Number.isFinite($)){if(b!==void 0&&$<b)return ke(M,"minimum",`must be at least ${b}`);if(x!==void 0&&$>x)return ke(M,"maximum",`must be at most ${x}`);if(E!==void 0&&$<=E)return ke(M,"exclusiveMinimum",`must be greater than ${E}`);if(L!==void 0&&$>=L)return ke(M,"exclusiveMaximum",`must be less than ${L}`);if(I!==void 0){let F=$/I;if(Math.abs(F-Math.round(F))>1e-9)return ke(M,"multipleOf",`must be a multiple of ${I}`)}}if(Array.isArray($)){if(H!==void 0&&$.length<H)return ke(M,"minItems",`must have at least ${H} items`);if(ue!==void 0&&$.length>ue)return ke(M,"maxItems",`must have at most ${ue} items`);if(y!==null)for(let F=0;F<$.length;F+=1){let Y=y.check($[F],z$(M,F));if(Y)return Y}}if(rt($)){if(d!==null){for(let F of d)if(!$o($,F))return ke(ko(M,F),"required","required")}if(a!==null){for(let[F,Y]of a)if($o($,F)){let Q=Y.check($[F],ko(M,F));if(Q)return Q}}if(w!==null&&w!==!0){for(let F of Object.keys($))if(!oe.has(F)){if(w===!1)return{code:"additionalProperties",message:M?`${M}: extra key: ${F}`:`extra key: ${F}`};let Y=w.check($[F],ko(M,F));if(Y)return Y}}}if(_.nodes!==null&&!_.nodes.some(Y=>Y.check($,M)===null))return ke(M,"anyOf","must match at least one schema in anyOf");if(m.nodes!==null){let F=m.nodes.filter(Y=>Y.check($,M)===null).length;if(F!==1)return ke(M,"oneOf",`must match exactly one schema in oneOf (matched ${F})`)}if(f.nodes!==null)for(let F of f.nodes){let Y=F.check($,M);if(Y)return Y}return null},O={nullable:i,customValidator:$=>{let M=ie($,"");return M?[M.code,M.message]:[null,$]}},C=r===null?null:r.filter($=>$!=="null"),D;if(C===null||C.length===0)D=p.any(O);else if(C.length===1){let $=C[0];switch($){case"string":D=p.string(O);break;case"number":case"integer":D=p.number({...O,...b!==void 0?{min:b}:{},...x!==void 0?{max:x}:{},...$==="integer"?{integer:!0}:{}});break;case"boolean":D=p.boolean(O);break;case"array":D=p.array({...O,...y!==null?{itemType:y.descriptor}:{}});break;case"object":D=p.object({...O,...c!==void 0?{props:c}:{}});break;default:D=p.any(O)}}else D=p.union({...O,types:C.map($=>U$($))});return{descriptor:V$(D,s),check:ie}},V$=(e,t)=>{let s=t;try{s=structuredClone(t)}catch{s=t}return Object.defineProperty(e,Qf,{value:s,enumerable:!0,configurable:!0}),e},il=e=>{let t=Pn(e,"$");return"problem"in t?{problem:t.problem}:{type:t.descriptor}},Jf=(e,t)=>{let s=il(e);if("problem"in s)return{ok:!1,problem:s.problem};let n=s.type.validate(t);return n.valid?{ok:!0,value:n.value}:{ok:!1,problem:typeof n.details=="string"?n.details:n.error??"invalid"}},al=e=>rt(e)&&"$type"in e,js=e=>rt(e)&&typeof e.problem=="string"&&Object.keys(e).length===1,B$=e=>{try{return structuredClone(e)}catch{return e}},q$=(e,t)=>{let s={...e};return typeof t.title=="string"&&(s.title=t.title),typeof t.description=="string"&&(s.description=t.description),s},W$=e=>typeof e.type=="string"?e.type==="null"?e:{...e,type:[e.type,"null"]}:Array.isArray(e.type)?e.type.includes("null")?e:{...e,type:[...e.type,"null"]}:Array.isArray(e.anyOf)?{...e,anyOf:[...e.anyOf,{type:"null"}]}:e,ll=(e,t)=>{let s={},n=[];for(let[r,o]of Object.entries(e)){let i=zl(o),a=So(i,ko(t,r));if(js(a))return{problem:a.problem};s[r]=a,i.required===!0&&n.push(r)}return{properties:s,required:n}},H$=(e,t)=>{if(al(e))return So(e,t);if(rt(e)){let s=ll(e,t);return js(s)?s:{type:"object",properties:s.properties,...s.required.length>0?{required:s.required}:{}}}return{problem:`malformed itemType at ${t}`}},So=(e,t)=>{if(!al(e))return{problem:`descriptor must be an object at ${t}`};let s=e,n=s[Qf];if(n!==void 0)return B$(n);if(s.relationship!==void 0)return{problem:`relationship cannot be expressed in JSON Schema at ${t}`};if(s.timestamp===!0)return{problem:`timestamp cannot be expressed in JSON Schema at ${t}`};if(s.fieldType==="file"||s.fieldType==="files")return{problem:`file cannot be expressed in JSON Schema at ${t}`};if(typeof s.customValidator=="function")return{problem:`customValidator cannot be expressed in JSON Schema at ${t}`};let r;switch(s.$type){case"any":r={};break;case"string":r={type:"string"},Array.isArray(s.enum)&&(r.enum=[...s.enum]);break;case"number":r={type:s.integer===!0?"integer":"number"},typeof s.min=="number"&&(r.minimum=s.min),typeof s.max=="number"&&(r.maximum=s.max);break;case"boolean":r={type:"boolean"};break;case"array":{if(r={type:"array"},s.itemType!==void 0){let i=H$(s.itemType,`${t}.items`);if(js(i))return i;r.items=i}typeof s.minItems=="number"&&(r.minItems=s.minItems),typeof s.maxItems=="number"&&(r.maxItems=s.maxItems);break}case"object":{if(r={type:"object"},s.props!==void 0){if(!rt(s.props))return{problem:`malformed props at ${t}`};let i=ll(s.props,`${t}.properties`);if(js(i))return i;r.properties=i.properties,i.required.length>0&&(r.required=i.required)}break}case"union":{let i=Array.isArray(s.types)?s.types:[],a=[];for(let c=0;c<i.length;c+=1){let d=So(i[c],`${t}.anyOf[${c}]`);if(js(d))return d;a.push(d)}r={anyOf:a};break}default:return{problem:`unsupported type "${String(s.$type)}" at ${t}`}}let o=q$(r,s);return s.nullable===!0?W$(o):o},Xf=e=>{if(al(e))return So(e,"$");if(rt(e)){let t=ll(e,"$.properties");return js(t)?t:{type:"object",properties:t.properties,...t.required.length>0?{required:t.required}:{},additionalProperties:!1}}return{problem:"toJsonSchema needs a T descriptor or a fields record at $"}};var K$=/^[A-Za-z0-9_.-]{1,128}$/,Y$=new Set(["$schema","$id","$comment","$ref","type","enum","const","title","description","default","examples","format","nullable","oneOf","anyOf","allOf","not","if","then","else","properties","patternProperties","additionalProperties","required","dependentRequired","items","minItems","maxItems","minLength","maxLength","pattern","minimum","maximum","exclusiveMinimum","exclusiveMaximum","multipleOf"]),sg=globalThis,zs=e=>e!==null&&typeof e=="object"&&!Array.isArray(e),Zf=e=>zs(e)&&typeof e.$type=="string",ng=e=>zs(e)&&typeof e.registerTool=="function",rg=e=>zs(e)&&typeof e.problem=="string"&&Object.keys(e).length===1,G$=()=>{let e=sg.document;if(!zs(e))return null;let t=e.modelContext;return ng(t)?t:null},Q$=()=>{let e=sg.window;if(!zs(e))return null;let t=e.toolManager;return ng(t)?t:null},J$=()=>{let e=Q$();if(e!==null)return{kind:"v2",registerTool:(s,n)=>e.registerTool(s,n)};let t=G$();return t!==null?{kind:"v1",registerTool:(s,n)=>t.registerTool(s,n)}:null};var eg=(e,t,s)=>{let n=Xf(e);if(rg(n))throw new Error(`webmcp: tool "${t}" has ${s} JSON Schema cannot express: ${n.problem}`);return n},tg=(e,t,s)=>{if(zs(e)&&!Zf(e)){let n=Object.keys(e),r=Object.values(e);if(!(r.some(Zf)||r.length>0&&!n.some(i=>Y$.has(i)))){let i=il(e);if(rg(i))throw new Error(`webmcp: tool "${t}" has ${s} schema that cannot be checked: ${i.problem}`);return eg(i.type,t,s)}}return eg(e,t,s)},X$=e=>{if(e===void 0)return;let t={};return e.readOnly!==void 0&&(t.readOnlyHint=e.readOnly),e.consequential!==void 0&&(t.consequentialHint=e.consequential),e.untrustedContent!==void 0&&(t.untrustedContentHint=e.untrustedContent),Object.keys(t).length>0?t:void 0},Z$=e=>{if(typeof e.name!="string"||!K$.test(e.name))throw new Error(`webmcp: tool name "${String(e.name)}" must be 1-128 characters of A-Z a-z 0-9 _ - .`);if(typeof e.description!="string"||e.description==="")throw new Error(`webmcp: tool "${e.name}" needs a description`);let t=tg(e.input,e.name,"an input"),s=e.output===void 0?void 0:tg(e.output,e.name,"an output"),n=X$(e.annotations),r=async(a,c)=>{let d=Jf(t,a);if(!d.ok)throw new Error(`webmcp: tool "${e.name}" got invalid input: ${d.problem}`);return await e.execute(a,{signal:c?.signal??new AbortController().signal})},o={name:e.name,description:e.description,inputSchema:t,execute:r};e.title!==void 0&&(o.title=e.title),s!==void 0&&(o.outputSchema=s),n!==void 0&&(o.annotations=n);let i={description:e.description,inputSchema:t,outputSchema:s??{}};return e.title!==void 0&&(i.title=e.title),n!==void 0&&(i.annotations=n),{v1:o,v2:{name:e.name,naturalLanguageProperties:i,execute:r}}},og=(e,t={})=>{let s=J$();if(s===null)return()=>{};let n=e.map(i=>Z$(i)),r=n.map(()=>new AbortController),o=()=>{for(let i of r)i.abort()};t.signal?.aborted?o():t.signal?.addEventListener("abort",o,{once:!0});for(let i=0;i<n.length;i+=1){let a=r[i],c=s.kind==="v2"?n[i].v2:n[i].v1;a.signal.aborted||s.registerTool(c,{signal:a.signal})}return o};var e0=20,Ao=e=>e!==null&&typeof e=="object"?e:{},os=(e,t)=>{let s=e[t];return typeof s=="string"?s:""},t0=e=>Array.isArray(e)?e.filter(t=>typeof t=="string"):[],Io=e=>e.status==="posted"&&e.postedAt||e.scheduledAt,ig=e=>({id:e.id,title:e.title,status:e.status,format:e.format,at:Io(e),profileIds:e.profileIds}),ag=(e,t,s=Date.now())=>[{name:"week",title:"The week",description:"The current week's posts and its open posting slots.",input:{},annotations:{readOnly:!0},execute:()=>{let n=$e(new Date(s).toISOString()),r=Date.parse(n.from),o=Date.parse(n.to),i=e.posts.filter(d=>{let u=Io(d),g=u===null?Number.NaN:Date.parse(u);return Number.isFinite(g)&&g>=r&&g<o}),a=i.map(d=>{let u=Date.parse(Io(d));return{date:Ke(u),time:Ls(u)}}),c=n.days.flatMap(d=>Ra(d.date,a,null).map(u=>({date:d.date,time:u})));return{start:n.start,end:n.end,days:n.days,posts:i.map(d=>{let u=Date.parse(Io(d));return{...ig(d),date:Ke(u),time:Ls(u)}}),slots:c}}},{name:"find_posts",title:"Find posts",description:"Search the person's posts by title, caption or tag.",input:{query:p.string({required:!0})},annotations:{readOnly:!0},execute:n=>{let r=os(Ao(n),"query").trim().toLowerCase();return{posts:e.posts.filter(i=>{let a=[i.title,i.body??"",...i.tags??[]].join(" ").toLowerCase();return r.length===0||a.includes(r)}).slice(0,e0).map(ig)}}},{name:"draft_post",title:"Draft a post",description:"Create a draft post with a caption, optional media and an optional scheduled time.",input:{caption:p.string({required:!0}),media:p.array({itemType:p.string()}),at:p.string()},annotations:{readOnly:!1,consequential:!1},execute:async n=>{let r=Ao(n),o=os(r,"caption"),i=os(r,"at").trim(),a=o.split(`
`).map(u=>u.trim()).find(Boolean)?.slice(0,80)||"Untitled post",c=e.newPost({title:a,body:o,assets:t0(r.media),status:"draft",...i.length>0?{scheduledAt:i}:{}}),d=await e.savePost(c);return{id:d.id,status:d.status,at:d.scheduledAt??null}}},{name:"schedule_post",title:"Schedule a post",description:"Schedule an existing post at a time.",input:{id:p.string({required:!0}),at:p.string({required:!0})},annotations:{readOnly:!1,consequential:!0},execute:async n=>{let r=Ao(n),o=os(r,"id").trim(),i=os(r,"at").trim(),a=e.posts.find(d=>d.id===o);if(a===void 0)throw new Error(`Posts has no post "${o}".`);let c=await e.savePost({...a,status:"scheduled",scheduledAt:i});return{id:c.id,status:c.status,at:c.scheduledAt??i}}},{name:"add_idea",title:"Add an idea",description:"Add an idea to the planning board, with an optional note.",input:{title:p.string({required:!0}),note:p.string()},annotations:{readOnly:!1,consequential:!1},execute:async n=>{let r=Ao(n),o=t.newIdea({title:os(r,"title").trim(),body:os(r,"note")}),i=await t.saveIdea(o);return{id:i.id,title:i.title,stage:i.stage}}}];var lg=ct({name:"tools",connected(){this.$own(og(ag(A,X)))}});var cg={"/":{name:"posts-home",title:"Posts",view:"posts-page"},"/social":{name:"posts",title:"Posts",view:"posts-page"},"/social/calendar":{name:"posts-calendar",title:"Calendar",view:"calendar-page"},"/social/accounts":{name:"posts-accounts",title:"Accounts",view:"accounts-page"},"/social/account/:id":{name:"posts-account",title:"Account",view:"account-page"},"/social/post/:id":{name:"posts-post",title:"Post",view:"post-page"},"/planning":{name:"posts-ideas",title:"Ideas",view:"ideas-page"},"/planning/idea/:id":{name:"posts-idea",title:"Idea",view:"idea-page"},"/planning/hooks":{name:"posts-hooks",title:"Ideas",view:"ideas-page"},"/planning/strategy":{name:"posts-strategy",title:"Strategy",view:"strategy-page"},"/planning/strategy/:id":{name:"posts-strategy-doc",title:"Strategy",view:"strategy-page"},"/series":{name:"posts-series",title:"Series",view:"series-page"},"/series/new":{name:"posts-series-new",title:"Series",view:"series-editor-page"},"/series/edit/:id":{name:"posts-series-editor",title:"Series",view:"series-editor-page"},"/series/:id":{name:"posts-series-detail",title:"Series",view:"series-page"},"/insights":{name:"posts-insights",title:"Results",view:"results-page"},"/insights/results":{name:"posts-results",title:"Results",view:"results-page"},"/insights/reviews":{name:"posts-reviews",title:"Reviews",view:"reviews-page"},"/insights/goals":{name:"posts-goals",title:"Goals",view:"goals-page"},"/insights/log":{name:"posts-log",title:"Log metrics",view:"log-page"}};var cl=class extends V.props({id:p.string({defaultValue:""})}){render(){return l`<div class="posts-page"><social-account-view .uri=${`social://account/${this.id}`}></social-account-view></div>`}};V.register("account-page",cl);var Ne=()=>{let e=Ys.value;if(e===null)return"";let t=new URLSearchParams(e.query).toString();return t===""?e.path:`${e.path}?${t}`};var s0=e=>e instanceof Error?e.message:String(e),dl=class extends V{instagramUrl="";instagramKey="";instagramMessage="";instagramBusy=!1;connected(){let t=Pe();this.instagramUrl=t.url,this.instagramKey=t.key}_setMessage(t){this.instagramMessage=t,this.$requestUpdate()}async _saveWorker(){Oi({url:this.instagramUrl,key:this.instagramKey}),await Ct().refresh(),this._setMessage("Saved. The worker's accounts are listed below.")}async _refresh(){await Ct().refresh(),this._setMessage("Refreshed.")}async _connect(){if(!this.instagramBusy){this.instagramBusy=!0,this._setMessage("Opening the Instagram login in a window\u2026");try{await A.connectInstagram(),this._setMessage("Connected. The account's profile is linked.")}catch(t){this._setMessage(s0(t))}finally{this.instagramBusy=!1,this.$requestUpdate()}}}_workerCard(){let t=!!(this.instagramUrl.trim()&&this.instagramKey.trim());return l`
      <section class="posts-worker" aria-label="Instagram worker">
        <div>
          <h2>Instagram worker</h2>
          <p>
            Posts publishes through your own Cloudflare worker, which holds the Meta app secret and the
            accounts' tokens. Paste the worker's address and the device key it printed when you deployed it.
          </p>
        </div>
        <label>
          <span>Worker URL</span>
          <lc-input type="url" fullWidth placeholder="https://my-instagram.example.workers.dev"
            .value=${this.instagramUrl}
            @input=${s=>{this.instagramUrl=s.detail.value}}></lc-input>
        </label>
        <label>
          <span>Device key</span>
          <lc-input type="password" fullWidth placeholder="the key the deploy script printed"
            .value=${this.instagramKey}
            @input=${s=>{this.instagramKey=s.detail.value}}></lc-input>
        </label>
        <p class="posts-worker-note">
          The key is kept in Posts' own app storage. carlOS's password store cannot be reached from an app
          yet, so it is not kept there; treat this app's storage like the rest of the phone's data.
        </p>
        <div class="posts-worker-actions">
          <lc-button size="sm" variant="primary" @click=${()=>{this._saveWorker()}}>Save</lc-button>
          <lc-button size="sm" ghost @click=${()=>{this._refresh()}}>Refresh accounts</lc-button>
          <lc-button size="sm" ?disabled=${!t||this.instagramBusy} @click=${()=>{this._connect()}}>
            ${this.instagramBusy?"Connecting\u2026":"Connect an account"}
          </lc-button>
        </div>
        ${this.instagramMessage?l`<p class="posts-worker-message">${this.instagramMessage}</p>`:""}
      </section>
    `}render(){return l`
      <div class="posts-page posts-accounts">
        ${this._workerCard()}
        <social-accounts-view .uri=${Ne()}></social-accounts-view>
      </div>
    `}};V.register("accounts-page",dl);var n0=()=>{let e=document.getElementById("posts-dialogs");return e===null&&(e=document.createElement("div"),e.id="posts-dialogs",document.body.append(e)),e},dg=()=>{let e=Zo.value,t=n0();if(e===null){t.replaceChildren();return}let s=e.kind==="confirm";t.innerHTML=`
    <lc-modal variant="sheet" size="sm">
      <h2 slot="header" class="posts-dialog-title">${s?"Confirm":"Enter a value"}</h2>
      <p class="posts-dialog-text"></p>
      ${s?"":'<input class="posts-dialog-input" type="text" />'}
      <div slot="footer" class="posts-dialog-actions">
        <lc-button class="posts-dialog-cancel">Cancel</lc-button>
        <lc-button class="posts-dialog-confirm" variant="${s&&e.danger?"danger":"primary"}">${s?e.confirmLabel:"OK"}</lc-button>
      </div>
    </lc-modal>`;let n=t.querySelector(".posts-dialog-text");n!==null&&(n.textContent=e.text);let r=t.querySelector(".posts-dialog-input");r!==null&&e.kind==="prompt"&&(r.value=e.value,r.placeholder=e.placeholder);let o=t.querySelector("lc-modal");o!==null&&(o.open=!0);let i=()=>{s?q.settle(!0):q.settle(r===null?e.value:r.value)},a=()=>q.settle(s?!1:null);t.querySelector(".posts-dialog-cancel")?.addEventListener("click",a),t.querySelector(".posts-dialog-confirm")?.addEventListener("click",i),t.querySelector("lc-modal")?.addEventListener("modal-close",a),r!==null&&r.addEventListener("keydown",c=>{c.key==="Enter"&&i()}),r?.focus()},ug=!1,pg=()=>{ug||(ug=!0,Zo.subscribe(dg),dg())};pg();var mg=[{path:"/social/calendar",name:"Calendar",icon:"calendar-days"},{path:"/social",name:"Posts",icon:"send",match:["/social/post"]},{path:"/planning",name:"Ideas",icon:"lightbulb",match:["/planning"]},{path:"/series",name:"Series",icon:"repeat",match:["/series"]},{path:"/insights/results",name:"Results",icon:"chart-line",match:["/insights"]},{path:"/social/accounts",name:"Accounts",icon:"at-sign"}],Fs=e=>typeof e?.name=="string"?e.name:"",hg=(e,t=[])=>{let s=Ys.value?.path??"";return s===e||e==="/social"&&s==="/"?!0:t.some(n=>s===n||s.startsWith(`${n}/`))},ul=class extends V{render(){let t=Ys.value,s=Fs(t).startsWith("posts-post")||Fs(t).startsWith("posts-idea")||Fs(t).startsWith("posts-series-editor")||Fs(t).startsWith("posts-series-new")||Fs(t).startsWith("posts-account")||Fs(t).startsWith("posts-strategy");return l`
      <main class="posts-app ${s?"editing":"browsing"}">
        <aside class="posts-nav" aria-label="Posts">
          <div class="posts-brand">Posts</div>
          <nav class="posts-places">
            ${mg.map(n=>l`
              <button class="posts-place ${hg(n.path,n.match)?"on":""}" @click=${()=>us(n.path)}>
                <lc-icon name=${n.icon} size="16"></lc-icon>
                <span>${n.name}</span>
              </button>`)}
          </nav>
        </aside>
        <header class="posts-bar">
          <button class="posts-title" aria-label="Posts" @click=${()=>us("/social")}>Posts</button>
          <span class="posts-spacer"></span>
          <button class="posts-link" @click=${()=>us("/social")}>Posts</button>
          <button class="posts-link" @click=${()=>us("/social/calendar")}>Calendar</button>
        </header>
        <section class="posts-body"><app-container></app-container></section>
        <nav class="posts-tabs" aria-label="Posts">
          ${mg.map(n=>l`
            <button class="posts-tab ${hg(n.path,n.match)?"on":""}" @click=${()=>us(n.path)}>
              <lc-icon name=${n.icon} size="18"></lc-icon>
              <span>${n.name}</span>
            </button>`)}
        </nav>
      </main>
    `}};V.register("app-root",ul);var pl=class extends V{render(){return l`<div class="posts-page"><social-calendar-view .uri=${Ne()}></social-calendar-view></div>`}};V.register("calendar-page",pl);var ml=class extends V{render(){return l`<div class="posts-page"><insights-goals-view .uri=${Ne()}></insights-goals-view></div>`}};V.register("goals-page",ml);var hl=class extends V.props({id:p.string({defaultValue:""})}){render(){return l`<div class="posts-page"><planning-idea-editor .id=${this.id}></planning-idea-editor></div>`}};V.register("idea-page",hl);var fl=class extends V{render(){return l`<div class="posts-page"><planning-ideas-view></planning-ideas-view></div>`}};V.register("ideas-page",fl);var cN=T({tag:"library-asset-picker-modal",props:{open:p.boolean({defaultValue:!1}),multi:p.boolean({defaultValue:!1}),_busy:!1},events:{pick:p.object({uri:p.string(),uris:p.array()}),close:p.object({})},updated({changedProps:e}){if(e.has("open")&&this.open)return this._choose()},async _choose(){if(!this._busy){this._busy=!0;try{let e=await Nm();if(e.length===0){this.$emit("close",{});return}this.$emit("pick",this.multi?{uris:e.map(t=>t.uri)}:{uri:e[0].uri})}finally{this._busy=!1}}},render(){return l`<lc-modal ?open=${this.open} variant="sheet" size="sm" @close=${()=>this.$emit("close",{})}>
      <h2 slot="header">Choose media</h2>
      <p>${this._busy?"Choosing from the library\u2026":"The library is not connected."}</p>
    </lc-modal>`}});var gl=class extends V{render(){return l`<div class="posts-page"><insights-journal-view .uri=${Ne()}></insights-journal-view></div>`}};V.register("log-page",gl);var bl=class extends V.props({id:p.string({defaultValue:""})}){render(){return l`<div class="posts-page"><social-post-editor-view .uri=${`social://post/${this.id}`}></social-post-editor-view></div>`}};V.register("post-page",bl);var yl=class extends V{render(){return l`<div class="posts-page"><social-posts-list-view .uri=${Ne()}></social-posts-list-view></div>`}};V.register("posts-page",yl);var wl=class extends V{render(){return l`<div class="posts-page"><insights-results-view .uri=${Ne()}></insights-results-view></div>`}};V.register("results-page",wl);var vl=class extends V{render(){return l`<div class="posts-page"><insights-reviews-view .uri=${Ne()}></insights-reviews-view></div>`}};V.register("reviews-page",vl);var xl=class extends V.props({id:p.string({defaultValue:""})}){render(){return l`<div class="posts-page"><series-editor .id=${this.id}></series-editor></div>`}};V.register("series-editor-page",xl);var $l=class extends V.props({id:p.string({defaultValue:""})}){render(){return l`<div class="posts-page"><series-list-view .id=${this.id}></series-list-view></div>`}};V.register("series-page",$l);var kl=class extends V.props({id:p.string({defaultValue:""})}){render(){return l`<div class="posts-page"><planning-strategy-view .id=${this.id}></planning-strategy-view></div>`}};V.register("strategy-page",kl);Ua.base="/apps/posts";var r0={app:Ua,models:[{name:"file",model:lo}],seeds:[],controllers:[{name:"insights",controller:le},{name:"planning",controller:X},{name:"series",controller:Z},{name:"social",controller:A},{name:"studio",controller:W},{name:"tools",controller:lg}],routes:cg,views:["account-page","accounts-page","app-root","calendar-page","dialogs","goals-page","idea-page","ideas-page","library-picker","log-page","post-page","posts-page","results-page","reviews-page","series-editor-page","series-page","strategy-page"]},fg=r0;var To=e=>typeof e=="string"||typeof e=="number"&&Number.isFinite(e)||e instanceof Date,gg={">":"lower",">=":"lower","<":"upper","<=":"upper"},Sl={true:1,false:0},o0={1:!0,0:!1,true:!0,false:!1},Rn=e=>Object.entries(e??{}).filter(([t])=>!t.startsWith("$")).map(([t,s])=>[t,s]),bg=(e,t)=>{if(!e||!t)return null;for(let[s,n]of Object.entries(t)){let r=lt(e,s);if(!r||r.index!==!0&&r.unique!==!0)continue;let o=r.$type==="array",i=g=>r.$type==="boolean"&&typeof g=="boolean"?Sl[String(g)]:g;if(typeof n!="object"||n===null){let g=i(n);if(!To(g))continue;return{field:s,range:IDBKeyRange.only(g),multiEntry:o}}let a=Object.entries(n).map(([g,h])=>[g,i(h)]),c=a.find(([g,h])=>(g==="has"||g==="=")&&To(h));if(c)return{field:s,range:IDBKeyRange.only(c[1]),multiEntry:o};let d,u;for(let[g,h]of a)!gg[g]||!To(h)||(gg[g]==="lower"?d={value:h,open:g===">"}:u={value:h,open:g==="<"});if(d&&u)return{field:s,range:IDBKeyRange.bound(d.value,u.value,d.open,u.open),multiEntry:o};if(d)return{field:s,range:IDBKeyRange.lowerBound(d.value,d.open),multiEntry:o};if(u)return{field:s,range:IDBKeyRange.upperBound(u.value,u.open),multiEntry:o}}return null},_l=e=>{let t=e?.$indexes;return!e||!Array.isArray(t)?[]:t.map(({fields:s=[],unique:n})=>({fields:typeof s=="string"?s.split(",").map(r=>r.trim()):s,unique:n})).filter(({fields:s})=>s.length>1&&s.every(n=>lt(e,n)!==void 0&&lt(e,n)?.$type!=="array")).map(({fields:s,unique:n})=>({name:s.join("+"),fields:s,unique:n===!0}))},i0=e=>Rn(e).filter(([,t])=>(t.index===!0||t.unique===!0)&&t.$type!=="array").map(([t,s])=>({name:t,fields:[t],unique:s.unique===!0})),a0=(e,t)=>e?.$type==="boolean"&&typeof t=="boolean"?Sl[String(t)]:t,l0=(e,t)=>{let s=t;if(typeof t=="object"&&t!==null){let r=Object.entries(t);if(r.length!==1||r[0]?.[0]!=="=")return;s=r[0][1]}let n=a0(e,s);return To(n)&&!(n instanceof Date)?n:void 0},c0=[],d0=(e,{where:t={},order:s,limit:n,groupBy:r})=>{let o=Ql(s),i=o[0]?.direction.toUpperCase();if(!e||!n||r||o.length===0||o.some(a=>a.direction.toUpperCase()!==i))return null;for(let{name:a,fields:c}of[..._l(e),...i0(e)]){let d=c.length-o.length;if(d<0||o.some((y,w)=>y.field!==c[d+w]))continue;let u=[];for(let y of c.slice(0,d)){let w=l0(lt(e,y),t[y]);w!==void 0&&u.push(w)}if(u.length<d)continue;let g=Object.keys(t).every(y=>c.indexOf(y)>=0&&c.indexOf(y)<d),h=d===0?null:IDBKeyRange.bound(u,[...u,c0]);return{name:a,fields:c,range:h,direction:i==="DESC"?"prev":"next",exact:g}}return null},Ye=e=>new Promise((t,s)=>{e.onsuccess=()=>t(e.result),e.onerror=()=>s(e.error)}),u0=(e,t,s,n)=>new Promise((r,o)=>{let i=[],a=null,c=e.openCursor(t.range,t.direction);c.onerror=()=>o(c.error),c.onsuccess=()=>{let d=c.result;if(d===null||i.length>=s&&a!==null&&indexedDB.cmp(d.key,a)!==0){r(t.direction==="prev"?i.reverse():i);return}let{value:u}=d;n(u)&&(i.push(u),a=d.key),d.continue()}}),gt=async(e,t,s,n)=>{let o=(await e.init()).transaction(e._storeName(t),s),i=n(o.objectStore(e._storeName(t)));return i.catch(()=>{}),await new Promise((a,c)=>{o.oncomplete=()=>a(void 0),o.onerror=()=>c(o.error),o.onabort=()=>c(o.error??new Error("Transaction aborted"))}),i},p0={type:"indexeddb",db:null,connectionPromise:null,async init(){return this.version!=="auto"&&(this.version=Number(this.version)||1),this.connectionPromise?this.connectionPromise:(this.connectionPromise=new Promise((e,t)=>{let s=this.version==="auto"?indexedDB.open(this.name):indexedDB.open(this.name,this.version);s.onerror=()=>{if(this.connectionPromise=null,s.error?.name==="VersionError"&&this.version!=="auto"){this.version="auto",this.init().then(n=>e(n),t);return}Wo.emit({type:"open_failed",error:s.error}),t(new Error(`Failed to open database: ${s.error}`))},s.onsuccess=()=>{let n=s.result,r=this._expectedStores().filter(o=>!n.objectStoreNames.contains(o));if(r.push(...this._missingIndexes(n)),r.length){let o=n.version+1;it.emit({type:"upgrading",name:this.name,version:o,missing:r}),n.close(),this.connectionPromise=null,this.version=o,this.init().then(i=>e(i),t);return}this.db=n,this.version=n.version,n.onversionchange=()=>{Ho.emit({type:"version_changed",name:this.name}),this.close()},it.emit({type:"connected",name:this.name,version:this.version}),e(n)},s.onupgradeneeded=()=>{let n=s.result,r=s.transaction;for(let[o,i]of Object.entries(this.models)){if(!this._modelBelongs(o,i))continue;let a=this._storeName(o);n.objectStoreNames.contains(a)?r&&this._updateObjectStore(r.objectStore(a),i):this._createObjectStore(n,a,i)}}}),this.connectionPromise)},_storeName(e){return this.storePrefix&&e.startsWith(this.storePrefix)?e.slice(this.storePrefix.length):e},_modelBelongs(e,t){if(!t||e.startsWith("$"))return!1;let s=t.$store;return this.storePrefix?e.startsWith(this.storePrefix):t.$extension?!1:t.$shadow===this.type?!0:this.appStore!==void 0?(s??"main")===this.appStore:this.isDefaultAdapter?!(s&&s!=="indexeddb"):s==="indexeddb"},_expectedStores(){let e=[];for(let[t,s]of Object.entries(this.models||{}))this._modelBelongs(t,s)&&e.push(this._storeName(t));return e},_missingIndexes(e){let t=[];for(let[s,n]of Object.entries(this.models||{})){let r=this._storeName(s);if(!this._modelBelongs(s,n)||!e.objectStoreNames.contains(r))continue;let o=Rn(n).filter(([,a])=>a.index===!0||a.unique===!0).map(([a])=>a);if(o.push(..._l(n).map(a=>a.name)),o.length===0)continue;let i=e.transaction(r,"readonly").objectStore(r).indexNames;t.push(...o.filter(a=>!i.contains(a)).map(a=>`${r}.${a}`))}return t},_createObjectStore(e,t,s){let n=lt(s,"id"),r=e.createObjectStore(t,{keyPath:"id",autoIncrement:!n||n.$type==="number"});this._updateObjectStore(r,s),it.emit({type:"store_created",store:t,fields:Object.keys(s).length})},_updateObjectStore(e,t){for(let[s,n]of Rn(t))n.index!==!0&&n.unique!==!0||e.indexNames.contains(s)||(e.createIndex(s,s,{unique:n.unique===!0,multiEntry:n.$type==="array"}),it.emit({type:"index_added",index:s,store:e.name}));for(let{name:s,fields:n,unique:r}of _l(t))e.indexNames.contains(s)||(e.createIndex(s,n,{unique:r}),it.emit({type:"index_added",index:s,store:e.name}))},encode(e,t){let s={...t};for(let[n,r]of Rn(this.models[e])){let o=s[n];o!=null&&(r.$type==="boolean"?s[n]=Sl[String(o)]??o:(r.$type==="date"||r.$type==="datetime")&&o instanceof Date&&(s[n]=o.getTime()))}return s},decode(e,t){let s={...ci(this.models[e],t)};for(let[n,r]of Rn(this.models[e])){let o=s[n];o!=null&&(r.$type==="boolean"?s[n]=o0[o]??o:(r.$type==="date"||r.$type==="datetime")&&typeof o=="number"&&(s[n]=new Date(o)))}return s},async get(e,t){let s=await gt(this,e,"readonly",n=>Ye(n.get(t)));return s?this.decode(e,s):null},async query(e,t={}){Bn(t);let s=d0(this.models[e],t);if(s!==null&&(s.exact||t.total===!1)){let{limit:i=0,offset:a=0,where:c,order:d,fields:u}=t,g=qn(c),h=await gt(this,e,"readonly",async y=>{let w=y.index(s.name);return await Ye(y.count())!==await Ye(w.count())?null:{total:t.total===!1?0:await Ye(s.range===null?w.count():w.count(s.range)),rows:await u0(w,s,a+i,_=>g(this.decode(e,_)))}});if(h!==null){let y=Yo(h.rows.map(w=>this.decode(e,w)),{order:d,limit:i,offset:a,fields:u});return{rows:y.items,total:t.total===!1?y.items.length:h.total}}}let n=bg(this.models[e],t.where),r=await gt(this,e,"readonly",async i=>{let a=await Ye(n?i.index(n.field).getAll(n.range):i.getAll());if(!n?.multiEntry||a.length<2)return a;let c=new Set;return a.filter(d=>!c.has(d.id)&&c.add(d.id))}),o=Yo(r.map(i=>this.decode(e,i)),t);return{rows:o.items,total:o.total}},async insert(e,t){let s=this.encode(e,t),n=await gt(this,e,"readwrite",r=>Ye(r.add(s)));return this.decode(e,{...s,id:s.id??n})},async insertMany(e,t){let s=t.map(r=>this.encode(e,r)),n=await gt(this,e,"readwrite",r=>Promise.all(s.map(o=>Ye(r.add(o)))));return s.map((r,o)=>this.decode(e,{...r,id:r.id??n[o]}))},async update(e,t){let s=this.encode(e,t);return await gt(this,e,"readwrite",n=>Ye(n.put(s))),this.decode(e,s)},async delete(e,t){await gt(this,e,"readwrite",s=>Ye(s.delete(t))),it.emit({type:"record_deleted",model:e,id:t})},async count(e,t){let s=bg(this.models[e],t),n=t&&Object.keys(t).length===1;return!t||Object.keys(t).length===0?gt(this,e,"readonly",r=>Ye(r.count())):s&&n&&!s.multiEntry?gt(this,e,"readonly",r=>Ye(r.index(s.field).count(s.range))):(await this.query(e,{where:t})).total},async truncate(e){await gt(this,e,"readwrite",t=>Ye(t.clear())),it.emit({type:"store_truncated",model:e})},async close(){this.db&&(this.db.close(),this.db=null,this.connectionPromise=null,it.emit({type:"connection_closed",name:this.name}))}},yg=p0;var m0=(e,t,s,n)=>{Yl("indexeddb")||Hl("indexeddb",yg);let r=Kl("indexeddb",{name:e,appStore:t,version:1,models:s,isDefaultAdapter:n});return r.init().then(()=>r)},Eo=class extends Xl{name="indexeddb";open(t,s,n,r,o){return m0(n.length>0?n:o?t.name:t.name+":"+s,s,r,o)}};async function Al(e,t,s,n,r){if(r.length===0)return n;let o=at(t,s);if(!o)return wt.emit({type:"model_not_found",model:s}),n;let i=[];for(let a of r){let c=Ko(o,a);if(!c){wt.emit({type:"relationship_not_found",model:s,relationship:a});continue}if(!c.relationship){wt.emit({type:"not_a_relationship",model:s,field:a});continue}try{i.push([a,await h0(e,t,s,n,a,c)])}catch(d){Qs.emit({type:"relationship_load_failed",model:s,relationship:a,error:d}),i.push([a,c.many?[]:null])}}return Ce([...Object.entries(n),...i])}async function wg(e,t,s,n,r){if(!r||r.length===0||!n||n.length===0)return n;let o=at(t,s);if(!o)return n;let i=[],a=[];for(let d of r){let u=Ko(o,d);u?.polymorphic&&u?.relationship==="belongs"?i.push(d):a.push(d)}let c=n.map(d=>Ce(Object.entries(d)));if(a.length>0){let d=[];for(let u of c)d.push(Al(e,t,s,u,a));c=await Promise.all(d)}for(let d of i){let u=`${d}Type`,g=[];for(let y=0;y<c.length;y++)g.push(null);let h=new Map;for(let y=0;y<c.length;y++){let w=c[y],v=w[u],_=Tt(w[d]);if(!v||!_||!at(t,v))continue;let m=h.get(v);m===void 0&&(m=new Map,h.set(v,m));let f=String(_),b=m.get(f);b===void 0?m.set(f,[y]):b.push(y)}await Promise.all([...h.entries()].map(async([y,w])=>{let v=await e.getAll(y,{where:{id:{in:[...w.keys()]}}});for(let _ of v)for(let m of w.get(String(_.id))??[])g[m]=_})),c=c.map((y,w)=>{let v=[d,g[w]];return Ce([...Object.entries(y),v])})}return c}async function h0(e,t,s,n,r,o){let{relationship:i,targetModel:a,many:c,polymorphic:d}=o;if(i==="belongs"&&d){let h=Tt(n[r]);if(!h)return null;let y=`${r}Type`,w=n[y];return w?at(t,w)?e.get(w,h):(wt.emit({type:"polymorphic_model_not_found",model:s,field:r,targetModel:w}),null):(wt.emit({type:"polymorphic_type_missing",model:s,field:r,typeField:y}),null)}let u=a;if(i==="belongs"){let h=Tt(n[r]);return h?e.get(u,h):null}if(i==="belongs_many"){let h=n[r];return!Array.isArray(h)||h.length===0?[]:e.getAll(u,{where:{id:{in:h.map(Tt)}}})}return i==="many"?e.getAll(u,{where:Go(s,n,o)}):i==="one"?(await e.getAll(u,{where:Go(s,n,o),limit:1}))[0]??null:(wt.emit({type:"unknown_relationship_type",relationship:o.relationship}),c?[]:null)}var Do=e=>e===void 0?{}:e,Oo=e=>e,vg=e=>({[sn]:async({model:t,id:s,opts:n})=>{let r=Do(n);return await e().get(t,s??r.where??null,r)},[nn]:async({model:t,opts:s})=>await e().query(t,Do(s)),[or]:async({model:t,opts:s})=>await e().count(t,Do(s)),[ir]:async({model:t,where:s})=>await e().exists(t,s),[ar]:async({model:t,fields:s,opts:n})=>await e().facets(t,s,Do(n)),[lr]:async({model:t,row:s,opts:n})=>await e().add(t,s,Oo(n)),[cr]:async({model:t,rows:s,opts:n})=>await e().addMany(t,s,Oo(n)),[rn]:async({model:t,id:s,patch:n,opts:r})=>await e().edit(t,s,n,Oo(r)),[dr]:async({model:t,id:s,opts:n})=>await e().remove(t,s,Oo(n)),[ur]:async({model:t,where:s})=>await e().removeAll(t,s)}),Il=e=>{let t=vg(()=>e);return(s,n,r={})=>{let{id:o,opts:i,where:a,fields:c,row:d,rows:u,patch:g}=r;return t[s]({model:n,id:o,opts:i,where:a,fields:c,row:d,rows:u,patch:g})}};var f0=e=>typeof e=="string"||typeof e=="number",xg=e=>Object.fromEntries(Object.entries(e)),Tl=(e,t,s,n)=>{if(typeof t!="function")throw new TypeError(`$hooks.${e} is not a function`);return t(s,n)},$g=(e,t)=>{let s=e instanceof Error?e:new Error(String(e));return Reflect.set(s,"index",t),s},kg=(e,t)=>Object.fromEntries(Object.entries(e).filter(([s])=>s!==t)),Mo=e=>e===void 0?{}:e,Co=e=>e===void 0?{}:e,g0=(...e)=>Ce(e.flatMap(t=>Object.entries(t)));function _g({models:e,databases:t={},defaultAdapter:s="indexeddb",changed:n=r=>Gs.emit(r)}){let r=n??(()=>{}),o=new Map,i=new Map,a=()=>{i.clear();for(let[b,x]of Object.entries(e)){if(b.startsWith("$"))continue;let E=x.$extension?`ext:${x.$extension}`:x.$store||s,L=at(t,E);L||console.warn(`[store] no "${E}" database for model "${b}"; using "${s}"`),o.set(b,L?E:s)}},c=b=>{let x=o.get(b),E=x?at(t,x):void 0;if(!E)throw new Error(`Model "${b}" is not mapped to any database. Registered models: ${[...o.keys()].join(", ")}`);return E},d=b=>{let x=g(b)?.$shadow;return x?at(t,x)??null:null},u=b=>{let x=i.get(b);if(x)return x;let E=g(b),L=c(b);for(let I of Gl(E))L=I(L,{model:b,schema:E,store:f,shadow:d(b),changed:r});return i.set(b,L),L},g=b=>at(e,b),h=(b,x)=>g(b)?.$hooks?.[x],y=(b,x,E)=>{r({model:b,action:x,row:E})},w=(b,x,E={})=>({model:b,store:f,operation:x,...E}),v=async(b,x,E,L)=>{let I=h(b,x);if(!I)return E;let z=await Tl(x,I,E,L);return z??E},_=async(b,x,E,L)=>{let I=h(b,x);I&&await Tl(x,I,E,L)},m=async(b,x,E)=>{let L=g(b),I=await v(b,"beforeAdd",xg(x),w(b,"add",{importing:!!E.importing})),z=u(b),G=z.nextId,H=qc(L,I,typeof G=="function"?()=>G.call(z,b,I):null);return di(L,b,Wc(e,b,H))},f={models:e,databases:t,defaultAdapter:s,adapterFor:u,baseAdapterFor:c,shadowFor:d,addDatabase(b,x){t[b]=x,a()},addModels(b){for(let x of Object.keys(b))x in e||(e[x]=b[x]);a()},supportsOperator(b,x){let E=u(b),L=E.supportsOperator;return typeof L=="function"?L.call(E,x):!1},async get(b,x,E){let L=E===void 0?{}:E,I=u(b),z=null,G=L.locale?{locale:L.locale}:{};if(f0(x))z=await I.get(b,x,G);else if(x&&typeof x=="object"){let ue={where:x,order:L.order,limit:1,total:!1};L.locale&&(ue.locale=L.locale);let{rows:oe}=await I.query(b,ue),ie=oe[0]??null;z=ie;let ae=g(b)?.$heavy??[];ie&&ae.some(O=>!(O in ie))&&(z=await I.get(b,ie.id,G)??ie)}if(!z)return null;let H=L.includes??[];return H.length&&(z=await Al(f,e,b,z,H)),L.fields?.length?Jl([z],[...L.fields,...H])[0]:z},async query(b,x){let E=Mo(x);Bn(E);let{includes:L}=E,I=kg(E,"includes"),{rows:z,total:G}=await u(b).query(b,I);return{rows:L?.length?await wg(f,e,b,z,L):z,total:G}},async getAll(b,x){let E=xg(Mo(x));return E.total=!1,(await f.query(b,E)).rows},async count(b,x){let E=Mo(x);return E.locale===void 0?u(b).count(b,E.where):u(b).count(b,E.where,{locale:E.locale})},async exists(b,x){let E=u(b),L=E.exists;return typeof L=="function"?L.call(E,b,x):await E.count(b,x)>0},async facets(b,x,E){let L=u(b),I=L.facets;return typeof I=="function"?I.call(L,b,x,Mo(E)):{}},async add(b,x,E){let L=Co(E),I=await m(b,x,L),z=await u(b).insert(b,I,L);return y(b,"add",z),await _(b,"afterAdd",z,w(b,"add",{importing:!!L.importing})),z},async addMany(b,x,E){let L=Co(E),I=u(b),z=[];for(let[oe,ie]of x.entries())try{z.push(await m(b,ie,L))}catch(ae){throw $g(ae,oe)}let G=[],H=I.insertMany;if(typeof H=="function")G=await H.call(I,b,z,L);else for(let[oe,ie]of z.entries())try{G.push(await I.insert(b,ie,L))}catch(ae){throw $g(ae,oe)}let ue=w(b,"add",{importing:!!L.importing});for(let oe of G)y(b,"add",oe);for(let oe of G)await _(b,"afterAdd",oe,ue);return G},async edit(b,x,E,L){let I=Co(L),z=g(b),G=u(b),H=w(b,"edit",{id:x}),ue=await v(b,"beforeEdit",g0(pr(z,Bc(z,E)),{id:x}),H),oe=await G.get(b,x);if(!oe)throw new Error(`Record ${x} not found in model "${b}"`);let ie=await di(z,b,Hc(e,b,oe,ue,x)),ae=kg(ue,"id"),O;I.importing!==void 0?O=I.direct!==void 0?{importing:I.importing,direct:I.direct,patch:ae}:{importing:I.importing,patch:ae}:O=I.direct!==void 0?{direct:I.direct,patch:ae}:{patch:ae};let C=await G.update(b,ie,O);return y(b,"edit",C),await _(b,"afterEdit",C,H),C},async remove(b,x,E){let L=Co(E),I=u(b),z=w(b,"remove",{id:x}),G=h(b,"beforeRemove"),H=G||h(b,"afterRemove")?await I.get(b,x):null;return G&&await Tl("beforeRemove",G,H,z)===!1?!1:(await I.delete(b,x,L),y(b,"remove",H??{id:x}),await _(b,"afterRemove",H,z),!0)},async removeAll(b,x){let E=await f.getAll(b,{where:x,fields:["id"]}),L=0;for(let I of E)await f.remove(b,I.id)&&(L+=1);return L},async truncate(b){let x=u(b),E=x.truncate;typeof E=="function"&&await E.call(x,b)},async runAfterAdd(b,x){await _(b,"afterAdd",x,w(b,"add"))},async exportData(){let b={};for(let x of o.keys())b[x]=(await c(x).query(x,{})).rows;return b},async importData(b){for(let[x,E]of Object.entries(b)){if(!o.has(x)){console.warn(`[store] import skips "${x}": no such model`);continue}Array.isArray(E)&&E.length&&await f.addMany(x,E,{importing:!0})}},async close(){for(let b of Object.values(t))await b.close()}};return a(),f}var Sg=async(e,t,s=!1)=>{let n=Zl(e),r={};for(let i of ec(e,t,s))r[i.store]=await i.type.open(e.app,i.store,i.at,n,i.store==="main");let o=_g({models:n,databases:r,defaultAdapter:"main"});return ii({request:Il(o)}),o};var Po=class{open(t,s,n){return Sg(t,s,n)}};var Ag=(e,t)=>{let s=[],n=0,r=0;for(let o=0;o<e.length;o++){let i=e[o];i==="["||i==="("?n++:i==="]"||i===")"?n--:i===t&&n===0&&(s.push(e.slice(r,o)),r=o+1)}return s.push(e.slice(r)),s},El=e=>{if(typeof e!="string"||!e)return null;let t=Ag(e,":"),s=[];for(let u of t){let g=s[s.length-1];g!==void 0&&g.includes("[")&&!b0(g)?s[s.length-1]=`${g}:${u}`:s.push(u)}let n=s.pop(),r=s;if(n===void 0||n==="")return null;let o=!1;n.startsWith("!")?(o=!0,n=n.slice(1)):n.endsWith("!")&&(o=!0,n=n.slice(0,-1));let i=!1;n.startsWith("-")&&n.length>1&&!n.startsWith("-[")&&(i=!0,n=n.slice(1));let a=n,c=null,d=Ag(n,"/");if(d.length>1){let u=d[d.length-1];(/^\d+(?:\.\d+)?$/.test(u)||/^\[.*\]$/.test(u))&&(c=u.startsWith("[")?u.slice(1,-1):u,a=d.slice(0,-1).join("/"))}return{raw:e,variants:r,important:o,negative:i,base:n,stem:a,modifier:c}},b0=e=>{let t=0;for(let s of e)s==="["?t++:s==="]"&&t--;return t<=0},Us=e=>{let t="",s=0;for(let n=0;n<e.length;n++){let r=e[n];e.slice(n,n+4).toLowerCase()==="url("&&s++,s>0&&r===")"&&s--,r==="\\"&&e[n+1]==="_"?(t+="_",n++):r==="_"&&s===0?t+=" ":t+=r}return y0(t)},y0=e=>/(?:calc|min|max|clamp)\(/i.test(e)?e.replace(/(?:calc|min|max|clamp)\([^()]*(?:\([^()]*\)[^()]*)*\)/gi,t=>t.replace(/(?<=[\d%)])\+(?=[\d.(])/g," + ").replace(/(?<=[\d%)])-(?=[\d.(])/g," - ").replace(/(?<=[\d%)])([*/])(?=[\d.(])/g," $1 ")):e,J=e=>{if(!e.startsWith("[")||!e.endsWith("]"))return null;let t=e.slice(1,-1);if(!t)return null;let s=/^([a-z-]+):(.+)$/.exec(t);return s&&!s[1].startsWith("--")&&w0.has(s[1])?{type:s[1],value:Us(s[2])}:{type:null,value:Us(t)}},w0=new Set(["length","color","size","number","angle","percentage","url","image","position","family-name","generic-name","line-width","absolute-size","relative-size","shadow"]);var Eg=/^(?:#[0-9a-f]{3,8}$|rgba?\(|hsla?\(|oklch\(|oklab\(|lab\(|lch\(|hwb\(|color-mix\(|color\(|var\()/i,v0=new Set(["transparent","currentColor","inherit"]),x0=e=>Eg.test(e)||v0.has(e),$0=e=>Eg.test(e),Vs=e=>/^-?(?:\d+(?:\.\d+)?|\.\d+)(?:px|rem|em|vh|vw|dvh|svh|lvh|dvw|svw|lvw|vmin|vmax|ch|ex|cm|mm|in|pt|pc|%)?$/.test(e)||/^calc\(|^min\(|^max\(|^clamp\(/.test(e)||e==="0",k0=e=>{if(!/^\d+(?:\.\d+)?$/.test(e))return null;let t=Number(e);return t===0?"0px":`${t*.25}rem`},_0=e=>{let t=/^(\d+)\/(\d+)$/.exec(e);if(!t)return null;let s=Number(t[1])/Number(t[2])*100;return`${Number(s.toFixed(6))}%`};function _t(e,t={},s={}){let{keywords:n={},fractions:r=!0,arbitraryTypes:o=["length","size","percentage"]}=s;if(n[e]!==void 0)return n[e];if(t[e]!==void 0)return t[e];let i=k0(e);if(i!==null)return i;if(r){let c=_0(e);if(c!==null)return c}let a=J(e);return a&&(a.type===null||o.includes(a.type))?a.type===null&&$0(a.value)&&!a.value.startsWith("var(")?null:a.value:null}var Ln=(e,t,s)=>{let n=t===void 0?{}:t;if(n[e]!==void 0)return n[e];let r=J(e);return r?s!==null?s(r.value,r.type):r.value:null},Ig=e=>{if(typeof e=="string")return e;let t=e.DEFAULT;return typeof t=="string"?t:null},Tg=(e,t)=>{if(e[t]!==void 0)return Ig(e[t]);let s=t.split("-");for(let n=s.length-1;n>0;n--){let r=s.slice(0,n).join("-"),o=s.slice(n).join("-"),i=e[r];if(i&&typeof i=="object"&&i[o]!==void 0)return Ig(i[o])}return null},Dl=(e,t)=>{if(t==null)return e;let s=/^\d+(?:\.\d+)?$/.test(t)?`${t}%`:t;return`color-mix(in srgb, ${e} ${s}, transparent)`},Ro=(e,t,s,n={})=>{let r=Tg(n,e),o=r!==null?r:Tg(s,e);if(o!==null)return Dl(o,t);let i=J(e);return i&&(i.type==="color"||i.type===null&&x0(i.value))?Dl(i.value,t):null},Bs=(e,t={})=>{let s=t.max===void 0?100:t.max;if(/^\d+(?:\.\d+)?$/.test(e)){let r=Number(e);if(r<=s*2)return String(r/100)}let n=J(e);return n&&(n.type===null||n.type==="number"||n.type==="percentage")?n.value:null};function Ge(e,t={}){let s=t.keywords===void 0?{}:t.keywords;if(s[e]!==void 0)return s[e];if(/^\d+$/.test(e))return e;let n=J(e);return n&&(n.type===null||n.type==="number")?n.value:null}var bt=e=>/^-?\d/.test(e)?e.startsWith("-")?e.slice(1):`-${e}`:`calc(${e} * -1)`,S0={block:"display:block","inline-block":"display:inline-block",inline:"display:inline",flex:"display:flex","inline-flex":"display:inline-flex",grid:"display:grid","inline-grid":"display:inline-grid",table:"display:table","inline-table":"display:inline-table","table-caption":"display:table-caption","table-cell":"display:table-cell","table-column":"display:table-column","table-column-group":"display:table-column-group","table-footer-group":"display:table-footer-group","table-header-group":"display:table-header-group","table-row-group":"display:table-row-group","table-row":"display:table-row","flow-root":"display:flow-root",contents:"display:contents","list-item":"display:list-item",hidden:"display:none",visible:"visibility:visible",invisible:"visibility:hidden",collapse:"visibility:collapse",static:"position:static",fixed:"position:fixed",absolute:"position:absolute",relative:"position:relative",sticky:"position:sticky",isolate:"isolation:isolate","isolation-auto":"isolation:auto","float-left":"float:left","float-right":"float:right","float-none":"float:none","float-start":"float:inline-start","float-end":"float:inline-end","clear-left":"clear:left","clear-right":"clear:right","clear-both":"clear:both","clear-none":"clear:none","box-border":"box-sizing:border-box","box-content":"box-sizing:content-box","sr-only":"position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0, 0, 0, 0);white-space:nowrap;border-width:0","not-sr-only":"position:static;width:auto;height:auto;padding:0;margin:0;overflow:visible;clip:auto;white-space:normal","flex-row":"flex-direction:row","flex-row-reverse":"flex-direction:row-reverse","flex-col":"flex-direction:column","flex-col-reverse":"flex-direction:column-reverse","flex-wrap":"flex-wrap:wrap","flex-wrap-reverse":"flex-wrap:wrap-reverse","flex-nowrap":"flex-wrap:nowrap","flex-1":"flex:1 1 0%","flex-auto":"flex:1 1 auto","flex-initial":"flex:0 1 auto","flex-none":"flex:none",grow:"flex-grow:1","grow-0":"flex-grow:0",shrink:"flex-shrink:1","shrink-0":"flex-shrink:0","flex-grow":"flex-grow:1","flex-grow-0":"flex-grow:0","flex-shrink":"flex-shrink:1","flex-shrink-0":"flex-shrink:0","grid-flow-row":"grid-auto-flow:row","grid-flow-col":"grid-auto-flow:column","grid-flow-dense":"grid-auto-flow:dense","grid-flow-row-dense":"grid-auto-flow:row dense","grid-flow-col-dense":"grid-auto-flow:column dense","auto-cols-auto":"grid-auto-columns:auto","auto-cols-min":"grid-auto-columns:min-content","auto-cols-max":"grid-auto-columns:max-content","auto-cols-fr":"grid-auto-columns:minmax(0, 1fr)","auto-rows-auto":"grid-auto-rows:auto","auto-rows-min":"grid-auto-rows:min-content","auto-rows-max":"grid-auto-rows:max-content","auto-rows-fr":"grid-auto-rows:minmax(0, 1fr)","justify-normal":"justify-content:normal","justify-start":"justify-content:flex-start","justify-end":"justify-content:flex-end","justify-center":"justify-content:center","justify-between":"justify-content:space-between","justify-around":"justify-content:space-around","justify-evenly":"justify-content:space-evenly","justify-stretch":"justify-content:stretch","justify-items-start":"justify-items:start","justify-items-end":"justify-items:end","justify-items-center":"justify-items:center","justify-items-stretch":"justify-items:stretch","justify-self-auto":"justify-self:auto","justify-self-start":"justify-self:start","justify-self-end":"justify-self:end","justify-self-center":"justify-self:center","justify-self-stretch":"justify-self:stretch","content-normal":"align-content:normal","content-center":"align-content:center","content-start":"align-content:flex-start","content-end":"align-content:flex-end","content-between":"align-content:space-between","content-around":"align-content:space-around","content-evenly":"align-content:space-evenly","content-baseline":"align-content:baseline","content-stretch":"align-content:stretch","items-start":"align-items:flex-start","items-end":"align-items:flex-end","items-center":"align-items:center","items-baseline":"align-items:baseline","items-stretch":"align-items:stretch","self-auto":"align-self:auto","self-start":"align-self:flex-start","self-end":"align-self:flex-end","self-center":"align-self:center","self-stretch":"align-self:stretch","self-baseline":"align-self:baseline","place-content-center":"place-content:center","place-content-start":"place-content:start","place-content-end":"place-content:end","place-content-between":"place-content:space-between","place-content-around":"place-content:space-around","place-content-evenly":"place-content:space-evenly","place-content-baseline":"place-content:baseline","place-content-stretch":"place-content:stretch","place-items-start":"place-items:start","place-items-end":"place-items:end","place-items-center":"place-items:center","place-items-baseline":"place-items:baseline","place-items-stretch":"place-items:stretch","place-self-auto":"place-self:auto","place-self-start":"place-self:start","place-self-end":"place-self:end","place-self-center":"place-self:center","place-self-stretch":"place-self:stretch","overflow-auto":"overflow:auto","overflow-hidden":"overflow:hidden","overflow-clip":"overflow:clip","overflow-visible":"overflow:visible","overflow-scroll":"overflow:scroll","overflow-x-auto":"overflow-x:auto","overflow-y-auto":"overflow-y:auto","overflow-x-hidden":"overflow-x:hidden","overflow-y-hidden":"overflow-y:hidden","overflow-x-clip":"overflow-x:clip","overflow-y-clip":"overflow-y:clip","overflow-x-visible":"overflow-x:visible","overflow-y-visible":"overflow-y:visible","overflow-x-scroll":"overflow-x:scroll","overflow-y-scroll":"overflow-y:scroll","overscroll-auto":"overscroll-behavior:auto","overscroll-contain":"overscroll-behavior:contain","overscroll-none":"overscroll-behavior:none","overscroll-x-auto":"overscroll-behavior-x:auto","overscroll-x-contain":"overscroll-behavior-x:contain","overscroll-x-none":"overscroll-behavior-x:none","overscroll-y-auto":"overscroll-behavior-y:auto","overscroll-y-contain":"overscroll-behavior-y:contain","overscroll-y-none":"overscroll-behavior-y:none","scroll-auto":"scroll-behavior:auto","scroll-smooth":"scroll-behavior:smooth",truncate:"overflow:hidden;text-overflow:ellipsis;white-space:nowrap","text-ellipsis":"text-overflow:ellipsis","text-clip":"text-overflow:clip","text-left":"text-align:left","text-center":"text-align:center","text-right":"text-align:right","text-justify":"text-align:justify","text-start":"text-align:start","text-end":"text-align:end","text-wrap":"text-wrap:wrap","text-nowrap":"text-wrap:nowrap","text-balance":"text-wrap:balance","text-pretty":"text-wrap:pretty",uppercase:"text-transform:uppercase",lowercase:"text-transform:lowercase",capitalize:"text-transform:capitalize","normal-case":"text-transform:none",italic:"font-style:italic","not-italic":"font-style:normal",underline:"text-decoration-line:underline",overline:"text-decoration-line:overline","line-through":"text-decoration-line:line-through","no-underline":"text-decoration-line:none","decoration-solid":"text-decoration-style:solid","decoration-double":"text-decoration-style:double","decoration-dotted":"text-decoration-style:dotted","decoration-dashed":"text-decoration-style:dashed","decoration-wavy":"text-decoration-style:wavy","underline-offset-auto":"text-underline-offset:auto",antialiased:"-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale","subpixel-antialiased":"-webkit-font-smoothing:auto;-moz-osx-font-smoothing:auto","normal-nums":"font-variant-numeric:normal",ordinal:"font-variant-numeric:ordinal","slashed-zero":"font-variant-numeric:slashed-zero","lining-nums":"font-variant-numeric:lining-nums","oldstyle-nums":"font-variant-numeric:oldstyle-nums","proportional-nums":"font-variant-numeric:proportional-nums","tabular-nums":"font-variant-numeric:tabular-nums","diagonal-fractions":"font-variant-numeric:diagonal-fractions","stacked-fractions":"font-variant-numeric:stacked-fractions","whitespace-normal":"white-space:normal","whitespace-nowrap":"white-space:nowrap","whitespace-pre":"white-space:pre","whitespace-pre-line":"white-space:pre-line","whitespace-pre-wrap":"white-space:pre-wrap","whitespace-break-spaces":"white-space:break-spaces","break-normal":"overflow-wrap:normal;word-break:normal","break-words":"overflow-wrap:break-word","break-all":"word-break:break-all","break-keep":"word-break:keep-all","break-inside-avoid":"break-inside:avoid","hyphens-none":"hyphens:none","hyphens-manual":"hyphens:manual","hyphens-auto":"hyphens:auto","align-baseline":"vertical-align:baseline","align-top":"vertical-align:top","align-middle":"vertical-align:middle","align-bottom":"vertical-align:bottom","align-text-top":"vertical-align:text-top","align-text-bottom":"vertical-align:text-bottom","align-sub":"vertical-align:sub","align-super":"vertical-align:super","list-none":"list-style-type:none","list-disc":"list-style-type:disc","list-decimal":"list-style-type:decimal","list-inside":"list-style-position:inside","list-outside":"list-style-position:outside","line-clamp-none":"overflow:visible;display:block;-webkit-box-orient:horizontal;-webkit-line-clamp:none","bg-fixed":"background-attachment:fixed","bg-local":"background-attachment:local","bg-scroll":"background-attachment:scroll","bg-auto":"background-size:auto","bg-cover":"background-size:cover","bg-contain":"background-size:contain","bg-center":"background-position:center","bg-top":"background-position:top","bg-bottom":"background-position:bottom","bg-left":"background-position:left","bg-right":"background-position:right","bg-left-top":"background-position:left top","bg-left-bottom":"background-position:left bottom","bg-right-top":"background-position:right top","bg-right-bottom":"background-position:right bottom","bg-repeat":"background-repeat:repeat","bg-no-repeat":"background-repeat:no-repeat","bg-repeat-x":"background-repeat:repeat-x","bg-repeat-y":"background-repeat:repeat-y","bg-repeat-round":"background-repeat:round","bg-repeat-space":"background-repeat:space","bg-clip-border":"background-clip:border-box","bg-clip-padding":"background-clip:padding-box","bg-clip-content":"background-clip:content-box","bg-clip-text":"background-clip:text","bg-origin-border":"background-origin:border-box","bg-origin-padding":"background-origin:padding-box","bg-origin-content":"background-origin:content-box","bg-none":"background-image:none","bg-gradient-to-t":"background-image:linear-gradient(to top, var(--tw-gradient-stops))","bg-gradient-to-tr":"background-image:linear-gradient(to top right, var(--tw-gradient-stops))","bg-gradient-to-r":"background-image:linear-gradient(to right, var(--tw-gradient-stops))","bg-gradient-to-br":"background-image:linear-gradient(to bottom right, var(--tw-gradient-stops))","bg-gradient-to-b":"background-image:linear-gradient(to bottom, var(--tw-gradient-stops))","bg-gradient-to-bl":"background-image:linear-gradient(to bottom left, var(--tw-gradient-stops))","bg-gradient-to-l":"background-image:linear-gradient(to left, var(--tw-gradient-stops))","bg-gradient-to-tl":"background-image:linear-gradient(to top left, var(--tw-gradient-stops))","bg-linear-to-t":"background-image:linear-gradient(to top, var(--tw-gradient-stops))","bg-linear-to-tr":"background-image:linear-gradient(to top right, var(--tw-gradient-stops))","bg-linear-to-r":"background-image:linear-gradient(to right, var(--tw-gradient-stops))","bg-linear-to-br":"background-image:linear-gradient(to bottom right, var(--tw-gradient-stops))","bg-linear-to-b":"background-image:linear-gradient(to bottom, var(--tw-gradient-stops))","bg-linear-to-bl":"background-image:linear-gradient(to bottom left, var(--tw-gradient-stops))","bg-linear-to-l":"background-image:linear-gradient(to left, var(--tw-gradient-stops))","bg-linear-to-tl":"background-image:linear-gradient(to top left, var(--tw-gradient-stops))","border-solid":"border-style:solid","border-dashed":"border-style:dashed","border-dotted":"border-style:dotted","border-double":"border-style:double","border-hidden":"border-style:hidden","border-none":"border-style:none","border-collapse":"border-collapse:collapse","border-separate":"border-collapse:separate","table-auto":"table-layout:auto","table-fixed":"table-layout:fixed","caption-top":"caption-side:top","caption-bottom":"caption-side:bottom","outline-none":"outline:2px solid transparent;outline-offset:2px",outline:"outline-style:solid","outline-dashed":"outline-style:dashed","outline-dotted":"outline-style:dotted","outline-double":"outline-style:double","object-contain":"object-fit:contain","object-cover":"object-fit:cover","object-fill":"object-fit:fill","object-none":"object-fit:none","object-scale-down":"object-fit:scale-down","object-bottom":"object-position:bottom","object-center":"object-position:center","object-left":"object-position:left","object-left-bottom":"object-position:left bottom","object-left-top":"object-position:left top","object-right":"object-position:right","object-right-bottom":"object-position:right bottom","object-right-top":"object-position:right top","object-top":"object-position:top","aspect-auto":"aspect-ratio:auto","aspect-square":"aspect-ratio:1 / 1","aspect-video":"aspect-ratio:16 / 9","transition-none":"transition-property:none",grayscale:"filter:grayscale(100%)","grayscale-0":"filter:grayscale(0)",invert:"filter:invert(100%)","invert-0":"filter:invert(0)",sepia:"filter:sepia(100%)","sepia-0":"filter:sepia(0)","filter-none":"filter:none","backdrop-grayscale":"backdrop-filter:grayscale(100%)","backdrop-invert":"backdrop-filter:invert(100%)","backdrop-filter-none":"backdrop-filter:none","transform-none":"transform:none;translate:none;rotate:none;scale:none","transform-gpu":"transform:translateZ(0)","origin-center":"transform-origin:center","origin-top":"transform-origin:top","origin-top-right":"transform-origin:top right","origin-right":"transform-origin:right","origin-bottom-right":"transform-origin:bottom right","origin-bottom":"transform-origin:bottom","origin-bottom-left":"transform-origin:bottom left","origin-left":"transform-origin:left","origin-top-left":"transform-origin:top left","select-none":"user-select:none","select-text":"user-select:text","select-all":"user-select:all","select-auto":"user-select:auto","pointer-events-none":"pointer-events:none","pointer-events-auto":"pointer-events:auto",resize:"resize:both","resize-none":"resize:none","resize-x":"resize:horizontal","resize-y":"resize:vertical","touch-auto":"touch-action:auto","touch-none":"touch-action:none","touch-pan-x":"touch-action:pan-x","touch-pan-y":"touch-action:pan-y","touch-manipulation":"touch-action:manipulation","will-change-auto":"will-change:auto","will-change-scroll":"will-change:scroll-position","will-change-contents":"will-change:contents","will-change-transform":"will-change:transform","appearance-none":"appearance:none","appearance-auto":"appearance:auto","content-none":"content:none","fill-none":"fill:none","stroke-none":"stroke:none"},A0=new Set(["auto","default","pointer","wait","text","move","help","not-allowed","none","context-menu","progress","cell","crosshair","vertical-text","alias","copy","no-drop","grab","grabbing","all-scroll","col-resize","row-resize","n-resize","e-resize","s-resize","w-resize","ne-resize","nw-resize","se-resize","sw-resize","ew-resize","ns-resize","nesw-resize","nwse-resize","zoom-in","zoom-out"]),Lo=e=>Array.isArray(e)?e.join(","):e,is=(e,t)=>{let s=Lo(t);return e.map(n=>`${n}:${s}`)},as=" > :not([hidden]) ~ :not([hidden])",I0={spin:["spin 1s linear infinite","@keyframes spin{to{transform:rotate(360deg)}}"],ping:["ping 1s cubic-bezier(0, 0, 0.2, 1) infinite","@keyframes ping{75%,100%{transform:scale(2);opacity:0}}"],pulse:["pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite","@keyframes pulse{50%{opacity:.5}}"],bounce:["bounce 1s infinite","@keyframes bounce{0%,100%{transform:translateY(-25%);animation-timing-function:cubic-bezier(0.8,0,1,1)}50%{transform:none;animation-timing-function:cubic-bezier(0,0,0.2,1)}}"]},T0={DEFAULT:"color, background-color, border-color, text-decoration-color, fill, stroke, opacity, box-shadow, transform, filter, backdrop-filter",all:"all",colors:"color, background-color, border-color, text-decoration-color, fill, stroke",opacity:"opacity",shadow:"box-shadow",transform:"transform, translate, rotate, scale"},Ol=class{constructor(t,s){this.prefix=t,this.fn=s,this.order=0}},k=(e,t)=>new Ol(e,t),Dg=e=>{let t=(m,f)=>b=>{if(b.negative&&!f.negative)return null;let x=_t(b.restBase,e.spacing,f);return x===null?null:is(m,b.negative?bt(x):x)},s=(m,f)=>b=>{if(b.negative)return null;let x=Ro(b.restStem,b.modifier,e.colors,f);return x===null?null:is(m,x)},n=(m,f,b,x)=>E=>{if(E.negative&&!b.negative)return null;let L=E.restBase===""?"DEFAULT":E.restBase,I=Ln(L,f,x);return I===null?null:E.negative?typeof I=="string"?is(m,bt(I)):null:is(m,I)},r=(m,f,b)=>[k(m,t([f],b)),k(`${m}x`,t([`${f}-left`,`${f}-right`],b)),k(`${m}y`,t([`${f}-top`,`${f}-bottom`],b)),k(`${m}t`,t([`${f}-top`],b)),k(`${m}r`,t([`${f}-right`],b)),k(`${m}b`,t([`${f}-bottom`],b)),k(`${m}l`,t([`${f}-left`],b))],o=m=>f=>{if(f.negative)return null;if(f.restBase==="")return is(m,"1px");if(/^\d+(?:\.\d+)?$/.test(f.restBase))return is(m,`${f.restBase}px`);let b=J(f.restBase);return b&&(b.type==="length"||b.type==="line-width"||b.type===null&&Vs(b.value))?is(m,b.value):null},i=(m,f,b)=>x=>{if(x.negative)return null;let E=b?Bs(x.restBase):Ge(x.restBase);return E===null?null:[`${m}:${f}(${E})`]},a=(m,f)=>b=>{let x=null;if(/^\d+(?:\.\d+)?$/.test(b.restBase))x=`${b.restBase}deg`;else{let E=J(b.restBase);E&&(E.type===null||E.type==="angle")&&(x=E.value)}return x===null?null:(b.negative&&(x=bt(x)),f?[`${m}:${f}(${x})`]:[`${m}:${x}`])},c=m=>{let f=e.fontSize[m.restStem];if(f!==void 0){let x=Array.isArray(f)?f[0]:f,E=Array.isArray(f)?f[1]??null:null,I=(m.modifier!==null?_t(m.modifier,e.spacing):null)??E;return I?[`font-size:${x}`,`line-height:${I}`]:[`font-size:${x}`]}let b=J(m.restBase);return b&&(b.type==="length"||b.type==="absolute-size"||b.type==="relative-size"||b.type===null&&Vs(b.value))?[`font-size:${b.value}`]:null},d=m=>f=>{if(f.negative)return null;let b=Ro(f.restStem,f.modifier,e.colors);return b===null?null:m==="from"?[`--tw-gradient-from:${b}`,"--tw-gradient-stops:var(--tw-gradient-from), var(--tw-gradient-to, transparent)"]:m==="via"?[`--tw-gradient-stops:var(--tw-gradient-from, transparent), ${b}, var(--tw-gradient-to, transparent)`]:[`--tw-gradient-to:${b}`]},u=[k("inset",t(["inset"],{negative:!0,keywords:{auto:"auto",full:"100%"}})),k("inset-x",t(["left","right"],{negative:!0,keywords:{auto:"auto",full:"100%"}})),k("inset-y",t(["top","bottom"],{negative:!0,keywords:{auto:"auto",full:"100%"}})),k("top",t(["top"],{negative:!0,keywords:{auto:"auto",full:"100%"}})),k("right",t(["right"],{negative:!0,keywords:{auto:"auto",full:"100%"}})),k("bottom",t(["bottom"],{negative:!0,keywords:{auto:"auto",full:"100%"}})),k("left",t(["left"],{negative:!0,keywords:{auto:"auto",full:"100%"}})),k("z",m=>{let f=Ge(m.restBase,{keywords:{auto:"auto",...e.zIndex}});return f===null?null:[`z-index:${m.negative?bt(f):f}`]}),k("order",m=>{let f=Ge(m.restBase,{keywords:{first:"-9999",last:"9999",none:"0"}});return f===null?null:[`order:${m.negative?bt(f):f}`]}),k("basis",t(["flex-basis"],{keywords:{auto:"auto",full:"100%"}})),k("flex",m=>{let f=J(m.restBase);return f?[`flex:${f.value}`]:null}),k("grow",m=>{let f=Ge(m.restBase);return f===null?null:[`flex-grow:${f}`]}),k("shrink",m=>{let f=Ge(m.restBase);return f===null?null:[`flex-shrink:${f}`]}),k("grid-cols",m=>{if(m.restBase==="none")return["grid-template-columns:none"];if(/^\d+$/.test(m.restBase))return[`grid-template-columns:repeat(${m.restBase}, minmax(0, 1fr))`];let f=J(m.restBase);return f?[`grid-template-columns:${f.value}`]:null}),k("grid-rows",m=>{if(m.restBase==="none")return["grid-template-rows:none"];if(/^\d+$/.test(m.restBase))return[`grid-template-rows:repeat(${m.restBase}, minmax(0, 1fr))`];let f=J(m.restBase);return f?[`grid-template-rows:${f.value}`]:null}),k("col-span",m=>m.restBase==="full"?["grid-column:1 / -1"]:/^\d+$/.test(m.restBase)?[`grid-column:span ${m.restBase} / span ${m.restBase}`]:null),k("col-start",m=>{let f=Ge(m.restBase,{keywords:{auto:"auto"}});return f===null?null:[`grid-column-start:${f}`]}),k("col-end",m=>{let f=Ge(m.restBase,{keywords:{auto:"auto"}});return f===null?null:[`grid-column-end:${f}`]}),k("col",m=>{if(m.restBase==="auto")return["grid-column:auto"];let f=J(m.restBase);return f?[`grid-column:${f.value}`]:null}),k("row-span",m=>m.restBase==="full"?["grid-row:1 / -1"]:/^\d+$/.test(m.restBase)?[`grid-row:span ${m.restBase} / span ${m.restBase}`]:null),k("row-start",m=>{let f=Ge(m.restBase,{keywords:{auto:"auto"}});return f===null?null:[`grid-row-start:${f}`]}),k("row-end",m=>{let f=Ge(m.restBase,{keywords:{auto:"auto"}});return f===null?null:[`grid-row-end:${f}`]}),k("row",m=>{if(m.restBase==="auto")return["grid-row:auto"];let f=J(m.restBase);return f?[`grid-row:${f.value}`]:null}),k("gap",t(["gap"],{})),k("gap-x",t(["column-gap"],{})),k("gap-y",t(["row-gap"],{})),k("space-x",m=>{let f=_t(m.restBase,e.spacing);return f===null?null:{decls:[`margin-left:${m.negative?bt(f):f}`],childSelector:as,keyframes:null}}),k("space-y",m=>{let f=_t(m.restBase,e.spacing);return f===null?null:{decls:[`margin-top:${m.negative?bt(f):f}`],childSelector:as,keyframes:null}}),k("divide-x",m=>m.restBase===""?{decls:["border-left-width:1px"],childSelector:as,keyframes:null}:/^\d+$/.test(m.restBase)?{decls:[`border-left-width:${m.restBase}px`],childSelector:as,keyframes:null}:null),k("divide-y",m=>m.restBase===""?{decls:["border-top-width:1px"],childSelector:as,keyframes:null}:/^\d+$/.test(m.restBase)?{decls:[`border-top-width:${m.restBase}px`],childSelector:as,keyframes:null}:null),k("divide",m=>{let f=Ro(m.restStem,m.modifier,e.colors,e.borderColor);return f===null?null:{decls:[`border-color:${f}`],childSelector:as,keyframes:null}}),k("columns",m=>{let f=Ge(m.restBase,{keywords:{auto:"auto"}});return f===null?null:[`columns:${f}`]})],g=[];for(let m of u)g.push(m);for(let m of r("p","padding",{}))g.push(m);for(let m of r("m","margin",{negative:!0,keywords:{auto:"auto"}}))g.push(m);let h=[k("w",t(["width"],{keywords:{auto:"auto",full:"100%",screen:"100vw",svw:"100svw",lvw:"100lvw",dvw:"100dvw",min:"min-content",max:"max-content",fit:"fit-content"}})),k("h",t(["height"],{keywords:{auto:"auto",full:"100%",screen:"100vh",svh:"100svh",lvh:"100lvh",dvh:"100dvh",min:"min-content",max:"max-content",fit:"fit-content"}})),k("size",t(["width","height"],{keywords:{auto:"auto",full:"100%",min:"min-content",max:"max-content",fit:"fit-content"}})),k("min-w",t(["min-width"],{keywords:{full:"100%",min:"min-content",max:"max-content",fit:"fit-content"}})),k("min-h",t(["min-height"],{keywords:{full:"100%",screen:"100vh",svh:"100svh",lvh:"100lvh",dvh:"100dvh",min:"min-content",max:"max-content",fit:"fit-content"}})),k("max-w",m=>{if(m.negative)return null;let f=/^screen-(.+)$/.exec(m.restBase);if(f&&e.screens[f[1]])return[`max-width:${e.screens[f[1]]}`];let b=e.maxWidth[m.restBase];if(b!==void 0)return[`max-width:${b}`];let x=_t(m.restBase,e.spacing,{keywords:{full:"100%",min:"min-content",max:"max-content",fit:"fit-content"}});return x===null?null:[`max-width:${x}`]}),k("max-h",t(["max-height"],{keywords:{none:"none",full:"100%",screen:"100vh",svh:"100svh",lvh:"100lvh",dvh:"100dvh",min:"min-content",max:"max-content",fit:"fit-content"}})),k("text",c),k("text",s(["color"],e.textColor)),k("font",n(["font-weight"],e.fontWeight,{},(m,f)=>f==="number"||f===null&&/^\d+$/.test(m)?m:null)),k("font",n(["font-family"],e.fontFamily,{},(m,f)=>f==="family-name"||f==="generic-name"||f===null?m:null)),k("leading",m=>{let f=e.lineHeight[m.restBase];if(f!==void 0)return[`line-height:${f}`];let b=_t(m.restBase,e.spacing,{fractions:!1});return b===null?null:[`line-height:${b}`]}),k("tracking",n(["letter-spacing"],e.letterSpacing,{negative:!0},null)),k("line-clamp",m=>{let f=Ge(m.restBase);return f===null?null:["overflow:hidden","display:-webkit-box","-webkit-box-orient:vertical",`-webkit-line-clamp:${f}`]}),k("indent",t(["text-indent"],{negative:!0})),k("decoration",s(["text-decoration-color"],{})),k("decoration",m=>{if(m.restBase==="auto")return["text-decoration-thickness:auto"];if(m.restBase==="from-font")return["text-decoration-thickness:from-font"];if(/^\d+$/.test(m.restBase))return[`text-decoration-thickness:${m.restBase}px`];let f=J(m.restBase);return f&&(f.type==="length"||f.type===null&&Vs(f.value))?[`text-decoration-thickness:${f.value}`]:null}),k("underline-offset",m=>{if(/^\d+$/.test(m.restBase))return[`text-underline-offset:${m.restBase}px`];let f=J(m.restBase);return f?[`text-underline-offset:${f.value}`]:null}),k("bg",s(["background-color"],e.backgroundColor)),k("bg",m=>{let f=J(m.restBase);return f?f.type==="url"||f.type==="image"||/^url\(/.test(f.value)?[`background-image:${f.value}`]:f.type==="length"||f.type==="size"?[`background-size:${f.value}`]:f.type==="position"?[`background-position:${f.value}`]:null:null}),k("from",d("from")),k("via",d("via")),k("to",d("to")),k("border",o(["border-width"])),k("border",s(["border-color"],e.borderColor)),k("border-x",o(["border-left-width","border-right-width"])),k("border-x",s(["border-left-color","border-right-color"],e.borderColor)),k("border-y",o(["border-top-width","border-bottom-width"])),k("border-y",s(["border-top-color","border-bottom-color"],e.borderColor)),k("border-t",o(["border-top-width"])),k("border-t",s(["border-top-color"],e.borderColor)),k("border-r",o(["border-right-width"])),k("border-r",s(["border-right-color"],e.borderColor)),k("border-b",o(["border-bottom-width"])),k("border-b",s(["border-bottom-color"],e.borderColor)),k("border-l",o(["border-left-width"])),k("border-l",s(["border-left-color"],e.borderColor)),k("border-spacing",t(["border-spacing"],{})),k("rounded",n(["border-radius"],e.borderRadius,{},null)),k("rounded-t",n(["border-top-left-radius","border-top-right-radius"],e.borderRadius,{},null)),k("rounded-r",n(["border-top-right-radius","border-bottom-right-radius"],e.borderRadius,{},null)),k("rounded-b",n(["border-bottom-right-radius","border-bottom-left-radius"],e.borderRadius,{},null)),k("rounded-l",n(["border-top-left-radius","border-bottom-left-radius"],e.borderRadius,{},null)),k("rounded-tl",n(["border-top-left-radius"],e.borderRadius,{},null)),k("rounded-tr",n(["border-top-right-radius"],e.borderRadius,{},null)),k("rounded-br",n(["border-bottom-right-radius"],e.borderRadius,{},null)),k("rounded-bl",n(["border-bottom-left-radius"],e.borderRadius,{},null)),k("outline",m=>{if(/^\d+$/.test(m.restBase))return[`outline-width:${m.restBase}px`];let f=J(m.restBase);return f&&(f.type==="length"||f.type===null&&Vs(f.value))?[`outline-width:${f.value}`]:null}),k("outline",s(["outline-color"],{})),k("outline-offset",m=>{let f=null;if(/^\d+$/.test(m.restBase))f=`${m.restBase}px`;else{let b=J(m.restBase);b&&(f=b.value)}return f===null?null:[`outline-offset:${m.negative?bt(f):f}`]}),k("shadow",n(["box-shadow"],e.boxShadow,{},(m,f)=>f===null||f==="shadow"?m:null)),k("ring",m=>{let f=null;return m.restBase===""?f="3px":/^\d+$/.test(m.restBase)&&(f=`${m.restBase}px`),f===null?null:[`box-shadow:0 0 0 ${f} var(--tw-ring-color, rgb(59 130 246 / 0.5))`]}),k("ring",s(["--tw-ring-color"],{})),k("opacity",m=>{let f=Bs(m.restBase);return f===null?null:[`opacity:${f}`]}),k("blur",m=>{let f=Ln(m.restBase===""?"DEFAULT":m.restBase,e.blur,null);return f===null?null:[`filter:blur(${Lo(f)})`]}),k("brightness",i("filter","brightness",!0)),k("contrast",i("filter","contrast",!0)),k("saturate",i("filter","saturate",!0)),k("hue-rotate",a("filter","hue-rotate")),k("drop-shadow",m=>{let f=Ln(m.restBase===""?"DEFAULT":m.restBase,e.dropShadow,null);return f===null?null:[`filter:drop-shadow(${Lo(f)})`]}),k("backdrop-blur",m=>{let f=Ln(m.restBase===""?"DEFAULT":m.restBase,e.blur,null);return f===null?null:[`backdrop-filter:blur(${Lo(f)})`]}),k("backdrop-brightness",i("backdrop-filter","brightness",!0)),k("backdrop-contrast",i("backdrop-filter","contrast",!0)),k("backdrop-saturate",i("backdrop-filter","saturate",!0)),k("backdrop-opacity",i("backdrop-filter","opacity",!0)),k("transition",m=>{let f=T0[m.restBase===""?"DEFAULT":m.restBase];if(f===void 0){let b=J(m.restBase);return b?[`transition-property:${b.value}`,`transition-timing-function:${e.transitionTimingFunction.DEFAULT}`,"transition-duration:150ms"]:null}return[`transition-property:${f}`,`transition-timing-function:${e.transitionTimingFunction.DEFAULT}`,"transition-duration:150ms"]}),k("duration",m=>{if(/^\d+$/.test(m.restBase))return[`transition-duration:${m.restBase}ms`];let f=J(m.restBase);return f?[`transition-duration:${f.value}`]:null}),k("delay",m=>{if(/^\d+$/.test(m.restBase))return[`transition-delay:${m.restBase}ms`];let f=J(m.restBase);return f?[`transition-delay:${f.value}`]:null}),k("ease",n(["transition-timing-function"],e.transitionTimingFunction,{},null)),k("animate",m=>{if(m.restBase==="none")return["animation:none"];let f=I0[m.restBase];if(f)return{decls:[`animation:${f[0]}`],childSelector:null,keyframes:f[1]};let b=J(m.restBase);return b?[`animation:${b.value}`]:null}),k("translate-x",m=>{let f=_t(m.restBase,e.spacing,{keywords:{full:"100%"}});return f===null?null:[`--tw-translate-x:${m.negative?bt(f):f}`,"translate:var(--tw-translate-x, 0) var(--tw-translate-y, 0)"]}),k("translate-y",m=>{let f=_t(m.restBase,e.spacing,{keywords:{full:"100%"}});return f===null?null:[`--tw-translate-y:${m.negative?bt(f):f}`,"translate:var(--tw-translate-x, 0) var(--tw-translate-y, 0)"]}),k("rotate",a("rotate",null)),k("scale",m=>{let f=Bs(m.restBase);return f===null?null:[`scale:${f}`]}),k("scale-x",m=>{let f=Bs(m.restBase);return f===null?null:[`scale:${f} 1`]}),k("scale-y",m=>{let f=Bs(m.restBase);return f===null?null:[`scale:1 ${f}`]}),k("skew-x",a("transform","skewX")),k("skew-y",a("transform","skewY")),k("cursor",m=>{if(A0.has(m.restBase))return[`cursor:${m.restBase}`];let f=J(m.restBase);return f?[`cursor:${f.value}`]:null}),k("will-change",m=>{let f=J(m.restBase);return f?[`will-change:${f.value}`]:null}),k("caret",s(["caret-color"],{})),k("accent",s(["accent-color"],{})),k("placeholder",s(["color"],{})),k("fill",s(["fill"],{})),k("stroke",s(["stroke"],{})),k("stroke",m=>{if(/^\d+$/.test(m.restBase))return[`stroke-width:${m.restBase}`];let f=J(m.restBase);return f&&(f.type==="length"||f.type==="number"||f.type===null&&Vs(f.value))?[`stroke-width:${f.value}`]:null}),k("aspect",m=>{let f=J(m.restBase);return f?[`aspect-ratio:${f.value}`]:null}),k("object",m=>{let f=J(m.restBase);return f?[`object-position:${f.value}`]:null}),k("content",m=>{let f=J(m.restBase);return f?[`content:${f.value}`]:null}),k("align",m=>{let f=J(m.restBase);return f?[`vertical-align:${f.value}`]:null}),k("list",m=>{let f=J(m.restBase);return f?[`list-style-type:${f.value}`]:null})];for(let m of h)g.push(m);let y=new Map,w=0;for(let[m,f]of Object.entries(S0))y.set(m,{decls:f.split(";"),childSelector:null,keyframes:null,order:w++});for(let m of g)m.order=w++;let v=m=>{let f=/^\[(--[\w-]+|[a-z-]+):(.+)\]$/.exec(m);return f?{decls:[`${f[1]}:${f[2].replace(/_/g," ")}`],childSelector:null,keyframes:null,order:w}:null};return{match:m=>{if(!m.negative&&!m.modifier){let f=y.get(m.base);if(f)return f}for(let f of g){let b=null;if(m.base===f.prefix?b="":m.base.startsWith(`${f.prefix}-`)&&(b=m.base.slice(f.prefix.length+1)),b===null)continue;let x=m.stem===f.prefix?"":m.stem.startsWith(`${f.prefix}-`)?m.stem.slice(f.prefix.length+1):b,E=f.fn({raw:m.raw,variants:m.variants,important:m.important,negative:m.negative,base:m.base,stem:m.stem,modifier:m.modifier,restBase:b,restStem:x});if(E!==null)return Array.isArray(E)?{decls:E,childSelector:null,keyframes:null,order:f.order}:{decls:E.decls,childSelector:E.childSelector,keyframes:E.keyframes,order:f.order}}return m.base.startsWith("[")?v(m.base):null}}};var Ml=e=>{let t="";for(let s=0;s<e.length;s++){let n=e[s];s===0&&/\d/.test(n)?t+=`\\3${n} `:/[a-zA-Z0-9_-]/.test(n)?t+=n:t+=`\\${n}`}return t},No={hover:":hover",focus:":focus","focus-within":":focus-within","focus-visible":":focus-visible",active:":active",visited:":visited",target:":target",first:":first-child",last:":last-child",only:":only-child",odd:":nth-child(odd)",even:":nth-child(even)","first-of-type":":first-of-type","last-of-type":":last-of-type","only-of-type":":only-of-type",empty:":empty",disabled:":disabled",enabled:":enabled",checked:":checked",indeterminate:":indeterminate",default:":default",required:":required",optional:":optional",valid:":valid",invalid:":invalid","in-range":":in-range","out-of-range":":out-of-range","placeholder-shown":":placeholder-shown",autofill:":autofill","read-only":":read-only",open:"[open]"},Og={before:"::before",after:"::after",placeholder:"::placeholder",file:"::file-selector-button",marker:"::marker",selection:"::selection","first-line":"::first-line","first-letter":"::first-letter",backdrop:"::backdrop"},Mg={print:["print",3e5],"motion-reduce":["(prefers-reduced-motion: reduce)",31e4],"motion-safe":["(prefers-reduced-motion: no-preference)",31e4],portrait:["(orientation: portrait)",32e4],landscape:["(orientation: landscape)",32e4],"contrast-more":["(prefers-contrast: more)",33e4],"contrast-less":["(prefers-contrast: less)",33e4]},Cg=e=>{let t=s=>parseInt(e[s]??"",10)||0;return(s,n)=>{let r=[],o="",i=[],a=0;for(let u of s){if(No[u]!==void 0){o+=No[u];continue}if(Og[u]!==void 0){o+=Og[u];continue}if(e[u]!==void 0){i.push(`(min-width: ${e[u]})`),a=Math.max(a,t(u));continue}if(u.startsWith("max-")&&e[u.slice(4)]!==void 0){let g=u.slice(4);i.push(`(max-width: ${parseInt(e[g]??"",10)-.02}px)`),a=Math.max(a,1e5+(1e5-t(g)));continue}if(Mg[u]!==void 0){let[g,h]=Mg[u];i.push(g),a=Math.max(a,h);continue}if(u==="dark"){r.push(":root.dark");continue}if(u==="ltr"||u==="rtl"){r.push(`[dir="${u}"]`);continue}if(u.startsWith("group-")){let g=No[u.slice(6)];if(g===void 0)return null;r.push(`.group${g}`);continue}if(u.startsWith("peer-")){let g=No[u.slice(5)];if(g===void 0)return null;r.push(`.peer${g} ~`);continue}if(u.startsWith("aria-")){let g=u.slice(5);g.startsWith("[")&&g.endsWith("]")?o+=`[aria-${Us(g.slice(1,-1))}]`:o+=`[aria-${g}="true"]`;continue}if(u.startsWith("data-")){let g=u.slice(5);g.startsWith("[")&&g.endsWith("]")?o+=`[data-${Us(g.slice(1,-1))}]`:o+=`[data-${g}]`;continue}if(u.startsWith("[")&&u.endsWith("]")){let g=Us(u.slice(1,-1));if(!g.includes("&"))return null;let h=`.${Ml(n)}${o}`,y=g.replaceAll("&",h);return{selector:r.length?`${r.join(" ")} ${y}`:y,medias:i,weight:a}}return null}let c=`.${Ml(n)}${o}`;return{selector:r.length?`${r.join(" ")} ${c}`:c,medias:i,weight:a}}};var jo=e=>{let t=new Map,s=new Set;for(let o of e){o.keyframes&&s.add(o.keyframes);let i=o.medias.join(" and "),a=t.get(i);a||t.set(i,a={weight:o.weight,rules:[]}),a.weight=Math.max(a.weight,o.weight),a.rules.push(o)}let n=Array.from(t.entries()).sort((o,i)=>o[0]===""?-1:i[0]===""?1:o[1].weight-i[1].weight||(o[0]<i[0]?-1:1)),r=[...Array.from(s).sort()];for(let[o,i]of n){i.rules.sort((c,d)=>c.order-d.order||(c.cls<d.cls?-1:c.cls>d.cls?1:0));let a=i.rules.map(c=>{let d=c.important?c.decls.map(u=>`${u} !important`).join(";"):c.decls.join(";");return`${c.selector}{${d}}`});o===""?r.push(...a):r.push(`@media ${o}{${a.join("")}}`)}return r.join(`
`)};var E0=/^(?:#|rgba?\(|hsla?\(|oklch\(|oklab\(|color-mix\(|var\()/i,zo=e=>typeof e=="string"&&E0.test(e.trim()),Cl=(e={})=>{let t={};for(let[s,n]of Object.entries(e?.color??{}))zo(n)&&(t[s]=`var(--color-${s})`);for(let[s,n]of Object.entries(e?.text??{}))s==="color"||t[s]||!zo(n)||(t[s]=`var(--text-${s})`);return t},D0=e=>{let t={};for(let[s,n]of Object.entries(e??{}))typeof n=="string"&&/^[\d.]+(?:rem|px|em)$/.test(n.trim())&&(t[s]=`var(--text-${s})`);return t},St=e=>({DEFAULT:`var(--color-${e})`,lighter:`var(--color-${e}-lighter)`,light:`var(--color-${e}-light)`,dark:`var(--color-${e}-dark)`,darker:`var(--color-${e}-darker)`}),Pg={default:"var(--text-color)",muted:"var(--text-muted)",inverted:"var(--color-inverse)",canvas:"var(--canvas-background)",surface:St("surface"),accent:St("accent"),inverse:St("inverse"),primary:St("primary"),secondary:St("secondary"),success:St("success"),danger:St("danger"),warning:St("warning"),info:St("info"),hover:"var(--color-hover)",focus:"var(--color-focus)",dim:"var(--border-color)",ide:{sidebar:"var(--ide-sidebar-background, var(--color-inverse))","sidebar-border":"var(--ide-sidebar-border, var(--color-surface))",content:"var(--ide-content-background, var(--color-inverse))"},"on-surface":"var(--color-on-surface)","on-accent":"var(--color-on-accent)","on-inverse":"var(--color-on-inverse)","on-primary":"var(--color-on-primary)","on-secondary":"var(--color-on-secondary)","on-success":"var(--color-on-success)","on-danger":"var(--color-on-danger)","on-warning":"var(--color-on-warning)","on-info":"var(--color-on-info)"},O0={inherit:"inherit",current:"currentColor",transparent:"transparent",black:"#000",white:"#fff"},ot={screens:{sm:"640px",md:"768px",lg:"1024px",xl:"1280px","2xl":"1536px"},colors:{...O0,...Pg},textColor:{DEFAULT:"var(--text-color)",bg:"var(--canvas-background)"},backgroundColor:{DEFAULT:"var(--canvas-background)",bg:"var(--canvas-background)"},borderColor:{DEFAULT:"var(--border-color)",bg:"var(--canvas-background)"},spacing:{px:"1px"},fontSize:{xs:["0.75rem","1rem"],sm:["0.875rem","1.25rem"],base:["1rem","1.5rem"],lg:["1.125rem","1.75rem"],xl:["1.25rem","1.75rem"],"2xl":["1.5rem","2rem"],"3xl":["1.875rem","2.25rem"],"4xl":["2.25rem","2.5rem"],"5xl":["3rem","1"],"6xl":["3.75rem","1"],"7xl":["4.5rem","1"],"8xl":["6rem","1"],"9xl":["8rem","1"]},fontWeight:{thin:"var(--font-thin, 100)",extralight:"var(--font-extralight, 200)",light:"var(--font-light, 300)",normal:"var(--font-normal, 400)",medium:"var(--font-medium, 500)",semibold:"var(--font-semibold, 600)",bold:"var(--font-bold, 700)",extrabold:"var(--font-extrabold, 800)",black:"var(--font-black, 900)"},fontFamily:{sans:'ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"',serif:'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',mono:'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace'},borderRadius:{none:"0px",xs:"0.125rem",sm:"0.25rem",DEFAULT:"0.25rem",md:"0.375rem",lg:"0.5rem",xl:"0.75rem","2xl":"1rem","3xl":"1.5rem","4xl":"2rem",full:"9999px"},boxShadow:{sm:"0 1px 2px 0 rgb(0 0 0 / 0.05)",DEFAULT:"0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)",md:"0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",lg:"0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)",xl:"0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)","2xl":"0 25px 50px -12px rgb(0 0 0 / 0.25)",inner:"inset 0 2px 4px 0 rgb(0 0 0 / 0.05)",none:"0 0 #0000"},dropShadow:{sm:"0 1px 1px rgb(0 0 0 / 0.05)",DEFAULT:"0 1px 2px rgb(0 0 0 / 0.1)",md:"0 4px 3px rgb(0 0 0 / 0.07)",lg:"0 10px 8px rgb(0 0 0 / 0.04)",xl:"0 20px 13px rgb(0 0 0 / 0.03)","2xl":"0 25px 25px rgb(0 0 0 / 0.15)",none:"0 0 #0000"},lineHeight:{none:"1",tight:"1.25",snug:"1.375",normal:"1.5",relaxed:"1.625",loose:"2"},letterSpacing:{tighter:"-0.05em",tight:"-0.025em",normal:"0em",wide:"0.025em",wider:"0.05em",widest:"0.1em"},blur:{none:"0",sm:"4px",DEFAULT:"8px",md:"12px",lg:"16px",xl:"24px","2xl":"40px","3xl":"64px"},zIndex:{auto:"auto"},maxWidth:{none:"none",xs:"20rem",sm:"24rem",md:"28rem",lg:"32rem",xl:"36rem","2xl":"42rem","3xl":"48rem","4xl":"56rem","5xl":"64rem","6xl":"72rem","7xl":"80rem",prose:"65ch"},transitionTimingFunction:{DEFAULT:"cubic-bezier(0.4, 0, 0.2, 1)",linear:"linear",in:"cubic-bezier(0.4, 0, 1, 1)",out:"cubic-bezier(0, 0, 0.2, 1)","in-out":"cubic-bezier(0.4, 0, 0.2, 1)"}},Nn=(e,t,s=()=>!0)=>{let n={};for(let[r,o]of Object.entries(e??{}))typeof o=="string"&&s(r,o)&&(n[r]=`var(--${t}-${r})`);return n},M0=e=>{let t={};for(let[s,n]of Object.entries(e))typeof n=="string"&&!s.startsWith("on-")&&!e[`on-${s}`]&&(t[`on-${s}`]=`var(--color-on-${s})`);return t},C0=e=>{let t={};for(let[s,n]of Object.entries(e??{}))typeof n=="string"?t[s]=n:typeof n=="number"&&(t[s]=String(n));return t},jn=(e={},t={})=>{let s=t.palette===void 0?null:t.palette,n=Cl(e),r=Cl({color:e?.color}),o=s!==null?{...s,...ot.colors}:{...ot.colors};for(let[i,a]of Object.entries({...n,...M0(r)})){let c=o[i];o[i]=c&&typeof c=="object"?{...c,DEFAULT:a}:a}return{...ot,screens:{...ot.screens,...C0(e?.screens)},colors:o,spacing:{...ot.spacing,...Nn(e?.spacing,"spacing")},borderRadius:{...ot.borderRadius,...Nn(e?.radius,"radius")},boxShadow:{...ot.boxShadow,...Nn(e?.shadow,"shadow")},lineHeight:{...ot.lineHeight,...Nn(e?.leading,"leading")},fontSize:{...ot.fontSize,...D0(e?.text)},fontFamily:{...ot.fontFamily,...Nn(e?.font,"font",(i,a)=>i!=="google"&&i!=="size"&&!/^\d/.test(a)&&!zo(a))}}};var Pl=`*,::before,::after{box-sizing:border-box;border-width:0;border-style:solid;border-color:var(--border-color,currentColor)}
::before,::after{--tw-content:''}`;var Rg=(e={})=>{let t=e.theme===void 0?jn():e.theme,s=e.safelist===void 0?[]:e.safelist,n=Dg(t),r=Cg(t.screens),o=new Map,i=d=>{if(o.has(d))return o.get(d)??null;let u=a(d);return o.set(d,u),u},a=d=>{let u=El(d);if(!u)return null;let g=n.match(u);if(!g)return null;let h=r(u.variants,d);return h?{cls:d,selector:g.childSelector!==null?h.selector+g.childSelector:h.selector,medias:h.medias,weight:h.weight,decls:g.decls,order:g.order,important:u.important,keyframes:g.keyframes===null?void 0:g.keyframes}:null};return{compile:i,generate:(d=[])=>{let u=[],g=[],h=[],y=new Set;for(let w of[...s,...d]){if(y.has(w))continue;y.add(w);let v=i(w);v?(u.push(w),h.push(v)):g.push(w)}return{css:jo(h),matched:u,unknown:g}},stringify:jo,theme:t}};var Lg=(e,t={})=>{let s=t.doc??globalThis.document,n=t.raf??(I=>requestAnimationFrame(I)),r=t.preflight??!0,o=new Set,i=[],a=null,c=!1,d=null,u=()=>a||(a=s.querySelector("style[data-tw-runtime]"),a||(a=s.createElement("style"),a.setAttribute("data-tw-runtime",""),s.head.appendChild(a)),a),g=()=>{c=!1;let I=e.stringify(i),z=r?`${Pl}
${I}`:I;u().textContent=z},h=()=>{c||(c=!0,n(g))},y=I=>{if(o.has(I))return;o.add(I);let z=e.compile(I);z?(i.push(z),h()):/[:[/]/.test(I)&&/[a-z]/i.test(I)&&!/^[a-z]+\/[a-z.+-]+$/.test(I)&&console.warn(`[tw] unknown class: ${I}`)},w=I=>{for(let z of I)y(z)},v=I=>{if(I.classList)for(let z of I.classList)y(z)},_=I=>{if(v(I),I.querySelectorAll)for(let z of I.querySelectorAll("[class]"))v(z)},m=I=>{for(let z of I)if(z.type==="attributes")v(z.target);else for(let G of z.addedNodes)G.nodeType===1&&_(G)},f={subtree:!0,childList:!0,attributes:!0,attributeFilter:["class"]},b=typeof WeakSet<"u"?new WeakSet:null,x=I=>{!I||b?.has(I)||(b?.add(I),_(I),d?.observe(I,f))};return{start:()=>{typeof MutationObserver<"u"&&(d=new MutationObserver(m)),x(s.documentElement),h()},stop:()=>{d?.disconnect(),d=null},addClasses:w,flush:g,seen:o,unknown:()=>[...o].filter(I=>!e.compile(I))}};var Fo=class{runtime=null;start(t){if(this.runtime!==null)return;let s=Rg({theme:jn(t)}),n=Lg(s);n.start(),this.runtime=n}stop(){let t=this.runtime;this.runtime=null,t?.stop()}};await tc(fg,{adapters:[new Eo],stores:new Po,utilities:new Fo});
