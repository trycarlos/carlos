import{A as Fo,B as k,a as Ao,b as de,c as Ne,d as pi,e as kr,f as _r,g as Sr,h as Tr,i as hi,j as gi,k as bi,l as Lo,m as Ro,n as dt,o as Xe,p as Je,q as Cr,r as se,s as pt,t as zo,u as Mr,v as Er,w as yi,x as Ir,y as vi,z as Ar}from"./chunk-BYS3GEH2.js";import{a as Fn,b as ve}from"./chunk-KI5VSJ5I.js";import{a as G}from"./chunk-LKNYJB77.js";import{j as xr,k as $r,l as wr}from"./chunk-6SBGB3EZ.js";import"./chunk-WNCMXQAI.js";import{$ as Qn,A as zn,Aa as ur,B as Xn,C as di,D as Fe,E as Ye,Sa as hr,Ta as gr,Va as ct,Wa as N,X as Jn,a as Sn,aa as Zn,b as Le,ba as er,c as Tn,ca as Ge,d as Te,e as Cn,ea as ir,f as Mn,fa as or,g as En,ga as Po,h as Re,ha as jo,i as Jt,ia as sr,j as Qt,k as Zt,l as ko,la as nr,m as _o,ma as rr,n as So,na as ar,o as To,oa as lr,p as In,q as ye,r as nt,ra as Oo,s as At,sa as cr,t as ei,ta as ui,u as Dn,ua as dr,va as pr,w as Ln,x as ti,xa as Pe,y as ii,z as Rn}from"./chunk-C6EDQ5UL.js";import{a as $n,d as l,j as A,m as a,o as _n,r as ie,s as T,t as re}from"./chunk-DGWJK2GJ.js";import{e as wo,h as An,j as Pn,o as Co,p as jn,q as On,t as Mo,u as Q}from"./chunk-APE4V3UI.js";import{a as oe,d as be,e as wn,f as kn}from"./chunk-TNOC6UAQ.js";import{a as tr,d as mr,e as fr,f as Ot,h as mi,i as fi,l as lt,n as br,p as Do,q as yr,r as vr}from"./chunk-P3B6XUJZ.js";import{Aa as Hn,Ba as Kn,Ca as ai,Da as Yn,Ea as li,Ga as ge,Ha as Ke,Ia as ci,Ja as jt,Ka as ae,Ma as Gn,P as Pt,Q as qn,U as Eo,a as rt,d as Nn,ea as ze,j as Vn,ja as si,s as oi,ua as ni,v as Bn,va as Un,wa as Wn,xa as ri,ya as Io,za as at}from"./chunk-SB7MMOQO.js";import"./chunk-LVRRAJ5F.js";import"./chunk-SQE76S5B.js";var No=class{values={};string(t){let i=this.values[t];return typeof i=="string"?i:void 0}flag(t){return this.values[t]===!0}list(t){let i=this.values[t];return Array.isArray(i)?i.filter(o=>typeof o=="string"):[]}},Vo=class{name;host;title;theme;scheme;locale;locales;localized;icons;url;base;prerender;prerenderRenderer;worker;transitions;utilities;focusOnNavigate;stores;root;layout;extensionsOff;profiles;argsSchema;args=new No;lifecycle=null;constructor(t){this.name=t.name,this.host=t.host,this.title=t.title,this.theme=t.theme,this.scheme=t.scheme??"system",this.locale=t.locale??"en";let i=t.locales??[];if(this.locales=i.length>0?[...i]:[this.locale],!this.locales.includes(this.locale))throw new Error(`The app's locale "${this.locale}" is not among its locales (${this.locales.join(", ")})`);this.localized=this.locales.length>1,this.icons=t.icons??"lucide",this.url=t.url===void 0?void 0:t.url.replace(/\/+$/,""),this.base=wo(t),this.prerender=t.prerender===!0||typeof t.prerender=="string",this.prerenderRenderer=t.prerender==="markup"||t.prerender==="browser"?t.prerender:void 0,this.worker=t.worker===!0,this.transitions=t.transitions===!0,this.utilities=t.utilities===!0,this.focusOnNavigate=t.focusOnNavigate!==!1;let o={};o.main={};let s=t.stores??{};for(let r of Object.keys(s))o[r]=s[r]??{};this.stores=o,this.root=t.root,this.layout=t.layout,this.extensionsOff=t.extensions?.off??[];let n=t.profiles??{};for(let r of Object.keys(n))if(!/^[a-z][a-z0-9-]*$/.test(r))throw new Error(`The profile name "${r}" is not lower-case letters, digits and dashes starting with a letter`);this.profiles=n,this.argsSchema=t.args??{}}restart(t){return this.lifecycle===null?Promise.reject(new Error("the app is not running")):this.lifecycle.restart(t)}quit(t){return this.lifecycle===null?Promise.reject(new Error("the app is not running")):this.lifecycle.quit(t)}},Pr=e=>new Vo(e);var gp=e=>({postMessage:(t,i)=>e.postMessage(t,i),on:(t,i)=>{let o=s=>i(t==="message"?{data:s}:{error:s});return e.on(t,o),()=>e.off?.(t,o)},start:()=>e.start?.()}),xi=e=>{if(typeof e!="object"&&typeof e!="function"||e===null)throw new TypeError("portOf expects something with postMessage");let t=e;if(typeof t.postMessage!="function")throw new TypeError("portOf expects something with postMessage");if(typeof t.addEventListener=="function")return t;if(typeof t.on=="function")return gp(t);throw new TypeError("portOf expects something with addEventListener or on")},Ve=(e,t,i)=>{if(typeof e.addEventListener=="function")return e.start?.(),e.addEventListener(t,i),()=>e.removeEventListener?.(t,i);if(typeof e.on=="function"){let o=e.on(t,i);return typeof o=="function"?o:()=>{}}throw new TypeError("port has no addEventListener or on")};var bp=e=>{if(!(e instanceof Error))return{name:"Error",message:String(e)};let t={name:e.name,message:e.message},o=JSON.parse(JSON.stringify(e)??"{}");if(typeof o=="object"&&o!==null&&!Array.isArray(o)){let s=o;for(let n of Object.keys(s))t[n]=s[n]}return t},yp=e=>{let t=new Error(e.message);t.name=e.name;for(let i of Object.keys(e))i!=="name"&&i!=="message"&&Reflect.set(t,i,e[i]);return t},$i=e=>e.data,wi=(e,t)=>({dispose:Ve(e,"message",o=>{let s=$i(o);if(typeof s!="object"||s===null)return;let n=s;if(n.kind!=="request"||typeof n.id!="string"||typeof n.name!="string")return;let r=n.id,c=n.name,d=n.payload,f=h=>e.postMessage(h),u=t[c];if(typeof u!="function"){f({kind:"response",id:r,ok:!1,error:{name:"Error",message:"unknown request"}});return}let g={progress:h=>e.postMessage({kind:"progress",id:r,value:h})};Promise.resolve().then(()=>u(d,g)).then(h=>f({kind:"response",id:r,ok:!0,value:h}),h=>f({kind:"response",id:r,ok:!1,error:bp(h)}))})}),Ce=(e,t={})=>{let i=t.timeoutMs??5e3,o=t.idPrefix??"",s=0,n=!1,r=new Map,c=C=>{let S=r.get(C);if(S)return r.delete(C),S.timer!==null&&clearTimeout(S.timer),S},d=Ve(e,"message",C=>{let S=$i(C);if(typeof S!="object"||S===null)return;let p=S;if(typeof p.id!="string")return;if(p.kind==="progress"){let M=r.get(p.id);M&&M.onProgress?.(p.value);return}if(p.kind!=="response")return;let m=c(p.id);m&&(p.ok?m.resolve(p.value):m.reject(yp(p.error??{name:"Error",message:"the request failed"})))}),f=()=>{if(n)return;n=!0;let C=[...r.values()];r.clear();for(let S of C)S.timer!==null&&clearTimeout(S.timer),S.reject(new Error(`rpc: closed with request "${S.name}" in flight`));d()},u=Ve(e,"error",f),g=Ve(e,"messageerror",f),h=(C,S,p={})=>{if(n)return Promise.reject(new Error(`rpc: request "${C}" sent after close`));let m=`${o}${s++}`,M=p.timeoutMs??i;return new Promise((L,O)=>{let $={name:C,resolve:L,reject:O,timer:null,onProgress:p.onProgress};M>0&&($.timer=setTimeout(()=>{let b=c(m);b&&b.reject(new Error(`rpc: request "${C}" timed out after ${M}ms`))},M)),r.set(m,$);try{e.postMessage({kind:"request",id:m,name:C,payload:S},p.transfer)}catch(b){let P=c(m);P&&P.reject(b instanceof Error?b:new Error(String(b)))}})},y=(C,S,p={})=>{e.postMessage({kind:"request",id:`${o}${s++}`,name:C,payload:S},p.transfer)},I=()=>{u(),g()};return{request:h,post:y,close:()=>{f(),I()}}},ut=(e,t)=>{let i=[],o=new Map,s=!1,n=0;for(let c of Object.keys(t)){let d=t[c];d!==void 0&&(o.set(c,d),i.push(d.on(f=>{s||e.postMessage({kind:"event",event:c,value:f})})))}let r=Ve(e,"message",c=>{let d=$i(c);if(typeof d!="object"||d===null)return;let f=d;if(f.kind!=="event"||typeof f.event!="string")return;let u=o.get(f.event);if(!u){n++;return}s=!0;try{u.emit(f.value)}finally{s=!1}});return{dispose:()=>{r();for(let c of i)c()},ignored:()=>n}},Qe=(e,t,i,o)=>{let s=o.owner,n=[],r=!0;s&&n.push(i.subscribe(d=>{if(r){r=!1;return}e.postMessage({kind:"mirror",signal:t,value:d})}));let c=Ve(e,"message",d=>{let f=$i(d);if(typeof f!="object"||f===null)return;let u=f;if(u.signal===t){if(s&&u.kind==="hello"){e.postMessage({kind:"mirror",signal:t,value:i.peek()});return}!s&&u.kind==="mirror"&&(i.value=u.value)}});return n.push(c),s||e.postMessage({kind:"hello",signal:t}),{dispose:()=>{for(let d of n)d()}}};var vp=Object.freeze(["app.paused","app.resumed","bluetooth.disconnected","bluetooth.value","calls.on","capture.state","computer.sessions","heart.rate","library.changed","library.transcribe","live.action","lock.pin","lock.wake","lock.sleep","home.pressed","media.transcode","messages.onSend","page.message","stores.event","assistant.acting","tasks.done","terminal.data","terminal.exit","window.fullscreen","workout.control","workout.sample","workout.state"]);var jr=new WeakMap,Or=null,ki=(e=3e3)=>new Promise(t=>{let i=Date.now(),o=()=>{let s=globalThis.carlos;if(s!==void 0){let n=jr.get(s);if(n!==void 0){Or=n,t(n.carlos);return}let r=Ce(s.port,{idPrefix:"app:"}),c={};for(let h of vp)c[h]=oe();ut(s.port,c);let d=null,u={present:!0,ready:r.request("app.info",[]).then(h=>(h!==null&&typeof h=="object"&&(d=h),h)),can:h=>d!==null&&Array.isArray(d.capabilities)&&d.capabilities.includes(h),request:(h,y,I)=>r.request(h,y===void 0?[]:y,I),on:(h,y)=>c[h]?.on(y)??(()=>{}),port:s.port},g={port:s.port,carlos:u};jr.set(s,g),Or=g,t(u)}else Date.now()-i>e?t(null):setTimeout(o,20)};o()});var _i=e=>{let t=parseInt(e.slice(1),16);return[t>>16&255,t>>8&255,t&255]},xp=e=>"#"+e.map(t=>Math.round(Math.min(255,Math.max(0,t))).toString(16).padStart(2,"0")).join(""),Si=e=>{if(typeof e!="string")return null;let t=e.trim().replace(/^#/,"").toLowerCase();return/^[0-9a-f]{6}$/.test(t)?"#"+t:/^[0-9a-f]{3}$/.test(t)?"#"+[...t].map(i=>i+i).join(""):null},ft=(e,t,i)=>{let[o,s]=[_i(e),_i(t)];return xp(o.map((n,r)=>n*i+s[r]*(1-i)))},ht=e=>{let t=n=>{let r=n/255;return r<=.03928?r/12.92:((r+.055)/1.055)**2.4},[i,o,s]=_i(e);return .2126*t(i)+.7152*t(o)+.0722*t(s)},mt=(e,t)=>{let[i,o]=[ht(e),ht(t)].sort((s,n)=>n-s);return(i+.05)/(o+.05)};var Bo=(e,t,i)=>{for(let o=.5;o<=1;o+=.02){let s=ft(e,t,o);if(mt(s,t)>=i)return s}return e},Dr=(e,t)=>{let[i,o,s]=_i(e);return`rgba(${i}, ${o}, ${s}, ${t})`},$p=Object.freeze({layer:"#2a2320",layerText:"#f3ead8",layerText2:"#b9ad9c",layerQuiet:"#3a322e",layerPrimary:"#f3ead8",onLayerPrimary:"#2a2320"}),wp=Object.freeze({layer:"#fbf7ef",layerText:"#2a2320",layerText2:"#6b5f57",layerQuiet:"#ece4d6",layerPrimary:"#2a2320",onLayerPrimary:"#fbf7ef"}),qo=(e,t="calm")=>{let i=e.roles??{},o=i.ground??e.ground??"";if(t==="bold"){let s=i.text??e.ink??"",n=ht(o)<.03?i.accent??e.accent??s:s;return{layer:n,layerText:o,layerText2:Bo(o,n,4.5),layerQuiet:ft(o,n,.1),layerPrimary:o,onLayerPrimary:n}}return e.scheme==="light"||ht(o)>.4?wp:$p},Lr=(e,t,i="calm")=>{let{ground:o,ink:s,accent:n,scheme:r}=e,c=u=>ft(s,o,u),d=mt(o,n)>=4.5?o:["#ffffff","#000000"].sort((u,g)=>mt(g,n)-mt(u,n))[0],f={ground:o,bar:c(.025),pane:c(.04),surface:c(.06),chrome:c(.09),raised:c(.11),field:ft("#000000",o,r==="dark"?.12:.05),hover:c(.14),scrim:Dr(ft("#000000",o,.7),.6),text:s,text2:Bo(s,o,4.5),text3:Bo(s,o,3),accent:n,onAccent:d,accentSoft:Dr(n,.2),accentText:mt(n,o)>=4.5?n:s,secure:t.secure,warning:t.warning,danger:t.danger,shadow1:t.shadow1,shadow2:t.shadow2,shadow3:t.shadow3,shadow4:t.shadow4,...e.roles??{}};return{...f,...qo({...e,roles:f},i)}};var Dt=Object.freeze({cobalt:{id:"cobalt",name:"Cobalt",scheme:"dark",ground:"#2457c5",ink:"#f3ead8",accent:"#f3ead8",roles:{ground:"#2457c5",bar:"#295bc5",pane:"#2c5dc6",surface:"#3060c6",chrome:"#3764c7",raised:"#3b67c7",field:"#204dad",hover:"#416cc8",scrim:"rgba(11, 26, 59, 0.6)",text:"#f3ead8",text2:"#dad8d6",text3:"#a4b2d1",accent:"#f3ead8",onAccent:"#2457c5",accentSoft:"rgba(243, 234, 216, 0.2)",accentText:"#f3ead8",secure:"#6fcf97",warning:"#f0a30a",danger:"#e5484d",shadow1:"0 -6px 18px rgba(0, 0, 0, 0.22)",shadow2:"0 22px 60px rgba(0, 0, 0, 0.5), 0 6px 18px rgba(0, 0, 0, 0.25)",shadow3:"0 16px 44px rgba(0, 0, 0, 0.55), 0 4px 12px rgba(0, 0, 0, 0.3)",shadow4:"0 30px 90px rgba(0, 0, 0, 0.6), 0 8px 24px rgba(0, 0, 0, 0.35)",layer:"#2a2320",layerText:"#f3ead8",layerText2:"#b9ad9c",layerQuiet:"#3a322e",layerPrimary:"#f3ead8",onLayerPrimary:"#2a2320"},apps:{cobalt:"#0050ef",emerald:"#008a00",crimson:"#a20025",orange:"#fa6800",magenta:"#d80073",teal:"#00aba9",violet:"#6a00ff",steel:"#4d5b70",amber:"#f0a30a",mauve:"#76608a",cyan:"#1ba1e2",lime:"#60a917",night:"#1e2433"}},palette:{id:"palette",name:"Palette",scheme:"light",ground:"#0abfbc",ink:"#29221f",accent:"#29221f",roles:{ground:"#0abfbc",bar:"#0bbbb8",pane:"#0bb9b6",surface:"#0cb6b3",chrome:"#0db1ae",raised:"#0daeab",field:"#0ab5b3",hover:"#0ea9a6",scrim:"rgba(3, 57, 56, 0.6)",text:"#29221f",text2:"#224542",text3:"#1c6461",accent:"#29221f",onAccent:"#0abfbc",accentSoft:"rgba(41, 34, 31, 0.2)",accentText:"#29221f",secure:"#1f9d55",warning:"#b86e00",danger:"#d1343b",shadow1:"0 -4px 14px rgba(20, 24, 40, 0.08)",shadow2:"0 22px 60px rgba(20, 24, 40, 0.22), 0 6px 18px rgba(20, 24, 40, 0.1)",shadow3:"0 16px 44px rgba(20, 24, 40, 0.24), 0 4px 12px rgba(20, 24, 40, 0.12)",shadow4:"0 30px 90px rgba(20, 24, 40, 0.3), 0 8px 24px rgba(20, 24, 40, 0.14)",layer:"#fbf7ef",layerText:"#2a2320",layerText2:"#6b5f57",layerQuiet:"#ece4d6",layerPrimary:"#2a2320",onLayerPrimary:"#fbf7ef"},apps:{cobalt:"#0abfbc",emerald:"#13747d",crimson:"#f26b78",orange:"#f26b78",magenta:"#13747d",teal:"#13747d",violet:"#29221f",steel:"#13747d",amber:"#f26b78",mauve:"#13747d",cyan:"#0abfbc",lime:"#13747d",night:"#1e2433"}},night:{id:"night",name:"Night",scheme:"dark",ground:"#0c0e15",ink:"#eef0f4",accent:"#2d7dff",roles:{ground:"#0c0e15",bar:"#121419",pane:"#16181f",surface:"#1b1e26",chrome:"#23272f",raised:"#262a35",field:"#101218",hover:"#2b2f39",scrim:"rgba(6, 7, 12, 0.6)",text:"#eef0f4",text2:"#9ca3af",text3:"#6b7280",accent:"#2d7dff",onAccent:"#ffffff",accentSoft:"rgba(45, 125, 255, 0.2)",accentText:"#8fb6ff",secure:"#6fcf97",warning:"#f0a30a",danger:"#e5484d",shadow1:"0 -6px 18px rgba(0, 0, 0, 0.22)",shadow2:"0 22px 60px rgba(0, 0, 0, 0.5), 0 6px 18px rgba(0, 0, 0, 0.25)",shadow3:"0 16px 44px rgba(0, 0, 0, 0.55), 0 4px 12px rgba(0, 0, 0, 0.3)",shadow4:"0 30px 90px rgba(0, 0, 0, 0.6), 0 8px 24px rgba(0, 0, 0, 0.35)",layer:"#2a2320",layerText:"#f3ead8",layerText2:"#b9ad9c",layerQuiet:"#3a322e",layerPrimary:"#f3ead8",onLayerPrimary:"#2a2320"},apps:{cobalt:"#0050ef",emerald:"#008a00",crimson:"#a20025",orange:"#fa6800",magenta:"#d80073",teal:"#00aba9",violet:"#6a00ff",steel:"#4d5b70",amber:"#f0a30a",mauve:"#76608a",cyan:"#1ba1e2",lime:"#60a917",night:"#1e2433"}},day:{id:"day",name:"Day",scheme:"light",ground:"#e6e8ee",ink:"#15171c",accent:"#1f6bf0",roles:{ground:"#e6e8ee",bar:"#f4f5f8",pane:"#eef0f4",surface:"#ffffff",chrome:"#eceef2",raised:"#f5f6f9",field:"#e4e7ec",hover:"#e1e4ea",scrim:"rgba(20, 22, 30, 0.35)",text:"#15171c",text2:"#4b5563",text3:"#8a919c",accent:"#1f6bf0",onAccent:"#ffffff",accentSoft:"rgba(31, 107, 240, 0.14)",accentText:"#1a5ad0",secure:"#1f9d55",warning:"#b86e00",danger:"#d1343b",shadow1:"0 -4px 14px rgba(20, 24, 40, 0.08)",shadow2:"0 22px 60px rgba(20, 24, 40, 0.22), 0 6px 18px rgba(20, 24, 40, 0.1)",shadow3:"0 16px 44px rgba(20, 24, 40, 0.24), 0 4px 12px rgba(20, 24, 40, 0.12)",shadow4:"0 30px 90px rgba(20, 24, 40, 0.3), 0 8px 24px rgba(20, 24, 40, 0.14)",layer:"#fbf7ef",layerText:"#2a2320",layerText2:"#6b5f57",layerQuiet:"#ece4d6",layerPrimary:"#2a2320",onLayerPrimary:"#fbf7ef"},apps:{cobalt:"#0050ef",emerald:"#008a00",crimson:"#a20025",orange:"#fa6800",magenta:"#d80073",teal:"#00aba9",violet:"#6a00ff",steel:"#4d5b70",amber:"#f0a30a",mauve:"#76608a",cyan:"#1ba1e2",lime:"#60a917",night:"#1e2433"}},forest:{id:"forest",name:"Forest",scheme:"dark",ground:"#1f5c45",ink:"#f3ead8",accent:"#f3ead8",roles:{ground:"#1f5c45",bar:"#246049",pane:"#27624b",surface:"#2c654e",chrome:"#326952",raised:"#366c55",field:"#1b513d",hover:"#3d705a",scrim:"rgba(9, 28, 21, 0.6)",text:"#f3ead8",text2:"#c0c8b5",text3:"#91a994",accent:"#f3ead8",onAccent:"#1f5c45",accentSoft:"rgba(243, 234, 216, 0.2)",accentText:"#f3ead8",secure:"#6fcf97",warning:"#f0a30a",danger:"#e5484d",shadow1:"0 -6px 18px rgba(0, 0, 0, 0.22)",shadow2:"0 22px 60px rgba(0, 0, 0, 0.5), 0 6px 18px rgba(0, 0, 0, 0.25)",shadow3:"0 16px 44px rgba(0, 0, 0, 0.55), 0 4px 12px rgba(0, 0, 0, 0.3)",shadow4:"0 30px 90px rgba(0, 0, 0, 0.6), 0 8px 24px rgba(0, 0, 0, 0.35)",layer:"#2a2320",layerText:"#f3ead8",layerText2:"#b9ad9c",layerQuiet:"#3a322e",layerPrimary:"#f3ead8",onLayerPrimary:"#2a2320"},apps:{cobalt:"#0050ef",emerald:"#008a00",crimson:"#a20025",orange:"#fa6800",magenta:"#d80073",teal:"#00aba9",violet:"#6a00ff",steel:"#4d5b70",amber:"#f0a30a",mauve:"#76608a",cyan:"#1ba1e2",lime:"#60a917",night:"#1e2433"}},crimson:{id:"crimson",name:"Crimson",scheme:"dark",ground:"#9e1b32",ink:"#f3ead8",accent:"#f3ead8",roles:{ground:"#9e1b32",bar:"#a02036",pane:"#a12339",surface:"#a3273c",chrome:"#a62e41",raised:"#a73244",field:"#8b182c",hover:"#aa3849",scrim:"rgba(47, 8, 15, 0.6)",text:"#f3ead8",text2:"#e0bcb3",text3:"#cf9392",accent:"#f3ead8",onAccent:"#9e1b32",accentSoft:"rgba(243, 234, 216, 0.2)",accentText:"#f3ead8",secure:"#6fcf97",warning:"#f0a30a",danger:"#e5484d",shadow1:"0 -6px 18px rgba(0, 0, 0, 0.22)",shadow2:"0 22px 60px rgba(0, 0, 0, 0.5), 0 6px 18px rgba(0, 0, 0, 0.25)",shadow3:"0 16px 44px rgba(0, 0, 0, 0.55), 0 4px 12px rgba(0, 0, 0, 0.3)",shadow4:"0 30px 90px rgba(0, 0, 0, 0.6), 0 8px 24px rgba(0, 0, 0, 0.35)",layer:"#2a2320",layerText:"#f3ead8",layerText2:"#b9ad9c",layerQuiet:"#3a322e",layerPrimary:"#f3ead8",onLayerPrimary:"#2a2320"},apps:{cobalt:"#0050ef",emerald:"#008a00",crimson:"#a20025",orange:"#fa6800",magenta:"#d80073",teal:"#00aba9",violet:"#6a00ff",steel:"#4d5b70",amber:"#f0a30a",mauve:"#76608a",cyan:"#1ba1e2",lime:"#60a917",night:"#1e2433"}},graphite:{id:"graphite",name:"Graphite",scheme:"dark",ground:"#3a3f47",ink:"#f3ead8",accent:"#f3ead8",roles:{ground:"#3a3f47",bar:"#3f434b",pane:"#41464d",surface:"#454950",chrome:"#4b4e54",raised:"#4e5257",field:"#33373e",hover:"#54575b",scrim:"rgba(17, 19, 21, 0.6)",text:"#f3ead8",text2:"#ada9a1",text3:"#979590",accent:"#f3ead8",onAccent:"#3a3f47",accentSoft:"rgba(243, 234, 216, 0.2)",accentText:"#f3ead8",secure:"#6fcf97",warning:"#f0a30a",danger:"#e5484d",shadow1:"0 -6px 18px rgba(0, 0, 0, 0.22)",shadow2:"0 22px 60px rgba(0, 0, 0, 0.5), 0 6px 18px rgba(0, 0, 0, 0.25)",shadow3:"0 16px 44px rgba(0, 0, 0, 0.55), 0 4px 12px rgba(0, 0, 0, 0.3)",shadow4:"0 30px 90px rgba(0, 0, 0, 0.6), 0 8px 24px rgba(0, 0, 0, 0.35)",layer:"#2a2320",layerText:"#f3ead8",layerText2:"#b9ad9c",layerQuiet:"#3a322e",layerPrimary:"#f3ead8",onLayerPrimary:"#2a2320"},apps:{cobalt:"#0050ef",emerald:"#008a00",crimson:"#a20025",orange:"#fa6800",magenta:"#d80073",teal:"#00aba9",violet:"#6a00ff",steel:"#4d5b70",amber:"#f0a30a",mauve:"#76608a",cyan:"#1ba1e2",lime:"#60a917",night:"#1e2433"}},plum:{id:"plum",name:"Plum",scheme:"dark",ground:"#5b2a6e",ink:"#f3ead8",accent:"#f3ead8",roles:{ground:"#5b2a6e",bar:"#5f2f71",pane:"#613272",surface:"#643674",chrome:"#693b78",raised:"#6c3f7a",field:"#502561",hover:"#70457d",scrim:"rgba(27, 13, 33, 0.6)",text:"#f3ead8",text2:"#bca5b2",text3:"#a78aa3",accent:"#f3ead8",onAccent:"#5b2a6e",accentSoft:"rgba(243, 234, 216, 0.2)",accentText:"#f3ead8",secure:"#6fcf97",warning:"#f0a30a",danger:"#e5484d",shadow1:"0 -6px 18px rgba(0, 0, 0, 0.22)",shadow2:"0 22px 60px rgba(0, 0, 0, 0.5), 0 6px 18px rgba(0, 0, 0, 0.25)",shadow3:"0 16px 44px rgba(0, 0, 0, 0.55), 0 4px 12px rgba(0, 0, 0, 0.3)",shadow4:"0 30px 90px rgba(0, 0, 0, 0.6), 0 8px 24px rgba(0, 0, 0, 0.35)",layer:"#2a2320",layerText:"#f3ead8",layerText2:"#b9ad9c",layerQuiet:"#3a322e",layerPrimary:"#f3ead8",onLayerPrimary:"#2a2320"},apps:{cobalt:"#0050ef",emerald:"#008a00",crimson:"#a20025",orange:"#fa6800",magenta:"#d80073",teal:"#00aba9",violet:"#6a00ff",steel:"#4d5b70",amber:"#f0a30a",mauve:"#76608a",cyan:"#1ba1e2",lime:"#60a917",night:"#1e2433"}}}),Rr="cobalt";var zr=Object.freeze({browser:"cobalt",files:"amber",music:"magenta",settings:"steel",terminal:"#0b0e14",notes:"violet",gallery:"emerald",calendar:"crimson",mail:"mauve",messages:"teal",store:"cyan",camera:"orange",tasks:"crimson"});var kp=(e,t="calm")=>{let i=Dt[e.scheme==="dark"?"night":"day"].roles;return Lr(e,{secure:i.secure,warning:i.warning,danger:i.danger,shadow1:i.shadow1,shadow2:i.shadow2,shadow3:i.shadow3,shadow4:i.shadow4},t)},Ti=(e,t={})=>{let i=(typeof e=="string"?Dt[e]:void 0)??Dt[Rr],o=t.layers==="bold"?"bold":"calm",s=Si(t.ground),n=Si(t.ink),r=Si(t.accent);if(s===null&&n===null&&r===null)return{...i,roles:{...i.roles,...qo(i,o)}};let c={scheme:s===null?i.scheme:ht(s)>.35?"light":"dark",ground:s??i.ground,ink:n??i.ink,accent:r??n??i.accent};return{...i,...c,roles:kp(c,o)}};var Ci=e=>{let t=e.roles,i=s=>t[s]??"",o=Object.fromEntries(Object.entries(zr).map(([s,n])=>["app-"+s,e.apps[n]??n]));return{name:"carlos-"+e.id,canvas:{background:i("ground"),backdrop:i("scrim")},text:{color:i("text"),secondary:i("text2"),muted:i("text3"),accent:i("accentText")},color:{primary:i("accent"),"on-primary":i("onAccent"),"primary-soft":i("accentSoft"),bar:i("bar"),pane:i("pane"),surface:i("surface"),chrome:i("chrome"),raised:i("raised"),field:i("field"),hover:i("hover"),layer:i("layer"),"layer-text":i("layerText"),"layer-text-secondary":i("layerText2"),"layer-quiet":i("layerQuiet"),"layer-primary":i("layerPrimary"),"on-layer-primary":i("onLayerPrimary"),success:i("secure"),warning:i("warning"),danger:i("danger"),...e.apps,...o},border:{color:i("hover"),width:"1px"},shadow:{1:i("shadow1"),2:i("shadow2"),3:i("shadow3"),4:i("shadow4"),field:"none",box:i("shadow3")},spacing:{1:"4px",2:"8px",3:"12px",4:"16px",5:"24px",6:"32px",7:"48px",8:"64px"},radius:{field:"0",selector:"0",box:"0"},lc:{switch:{width:"44px",height:"22px",padding:"4px","thumb-size":"14px","border-radius":"0","thumb-border-radius":"0","thumb-shadow":"none","track-background":i("hover"),"checked-track-background":i("accent"),"thumb-background":i("text2"),"thumb-checked-background":"#ffffff"},segmented:{"track-background":i("field"),"border-radius":"0",gap:"0","track-padding":"0","option-padding":"0 12px","option-min-height":"32px","font-size":"13px","line-height":"1.3","font-weight":"400","selected-font-weight":"600",color:i("text2"),"hover-color":i("text"),"hover-background":i("hover"),"selected-background":i("accent"),"selected-color":i("onAccent")},input:{width:"100%",height:"44px","padding-x":"14px","padding-y":"0",background:i("field"),color:i("text"),"border-width":"0","border-radius":"0","font-size":"14px","font-weight":"400","line-height":"1.45","placeholder-color":i("text3"),shadow:"none","focus-shadow":"none","focus-background":i("field"),transition:"none"},search:{background:i("field"),color:i("text"),"border-width":"0","border-radius":"0","icon-color":i("text3"),placeholder:i("text3"),shadow:"none"},button:{"md-height":"32px","md-padding-x":"14px","md-font-size":"13px","line-height":"1.3","font-weight":"400","primary-font-weight":"600","border-radius":"0","border-width":"0",shadow:"none",background:i("hover"),color:i("text"),"default-hover-background":i("chrome"),"primary-background":i("accent"),"primary-border-color":i("accent"),"primary-color":i("onAccent"),"primary-hover-background":"var(--color-primary-light)","primary-hover-border-color":"var(--color-primary-light)","disabled-opacity":"0.4"},slider:{height:"32px","track-h":"4px","thumb-size":"0","thumb-border-width":"0","thumb-shadow":"none","border-radius":"0","thumb-border-radius":"0","fill-color":i("text"),"track-background":i("hover")},"empty-state":{gap:"0",padding:"16px",color:i("text2"),align:"stretch","text-align":"start","desc-size":"13px","desc-opacity":"1","desc-max-width":"none","desc-line-height":"1.3"},"list-row":{gap:"14px",padding:"0 16px",background:"transparent",color:i("text"),"border-width":"0","border-radius":"0","label-size":"14px","label-font-weight":"400","hint-size":"12px","hint-font-weight":"400","hint-color":i("text2"),"meta-size":"12px","meta-font-weight":"400","meta-color":i("text3"),"hover-background":i("hover")},"setting-row":{gap:"24px","min-height":"52px",padding:"14px 20px",background:i("raised"),"border-width":"0","text-gap":"2px","label-color":i("text"),"description-color":i("text2"),"control-gap":"12px"}}}};var Hh=new Map(Object.entries(Dt.night.apps).map(([e,t])=>[t.toLowerCase(),e]));var _p=["app.info","system.battery","system.network","notify","lock.info","lock.lines","lock.glance","lock.unlock","lock.opened","lock.shown","lock.music","lock.music.toggle","lock.music.next","lock.music.previous","lock.workout","lock.workout.control","lock.live","lock.live.action","home.info","home.lines","home.apps","home.music","home.music.toggle","home.music.next","home.music.previous","home.workout","home.workout.control","home.live","home.live.action","home.live.open","home.open","home.arrange","home.search","home.shown","window.setTitle","window.fullscreen","window.keepAwake","games.save","games.load","games.progress","games.progressRead","tile.set","system.vibrate","workout.start","workout.update","workout.pause","workout.resume","workout.lap","workout.end","workout.samples","workout.announce","workout.state","activity.today","activity.days","heart.pick","heart.connect","heart.disconnect","heart.devices","live.set","files.read","files.write","files.stat","media.play","media.queue","media.toggle","media.next","media.previous","media.seek","media.shuffle","media.repeat","music.scan","music.covers","media.pick","media.transcode","library.list","library.search","library.get","library.thumbs","library.update","library.scan","library.transcript","library.transcribe","library.transcribeState","tasks.contribute","tasks.contributed","page.open","page.send","page.close"],Sp=["lock.lines","lock.music","lock.workout","lock.live","lock.glance","lock.theme"],Tp=["home.info","home.lines","home.apps","home.music","home.workout","home.live"],Cp={"lock.music.toggle":"lock.music","lock.music.next":"lock.music","lock.music.previous":"lock.music","home.music.toggle":"home.music","home.music.next":"home.music","home.music.previous":"home.music","lock.workout.control":"lock.workout","home.workout.control":"home.workout","lock.live.action":"lock.live","home.live.action":"home.live"},Fr=()=>{let e=typeof globalThis.innerWidth=="number"?globalThis.innerWidth:0,t=typeof globalThis.innerHeight=="number"?globalThis.innerHeight:0,i=typeof globalThis.matchMedia=="function"?globalThis.matchMedia("(pointer: coarse)").matches:!1,o=e<600?"phone":"desktop",s=e<600?"compact":e<1200?"medium":"expanded";return{mode:o,size:s,width:e,height:t,input:{touch:i,keyboard:!i,pointer:!i}}},Mp={id:"cobalt",name:"Cobalt",ground:"#2457c5",ink:"#f3ead8",inkDim:"#e3dcd4",accent:"#f3ead8",font:"Selawik, sans-serif",fontUrl:""},Ep=Ti("night"),Ip={person:{name:"Jane Doe",picture:null},today:{done:3,total:7,next:{title:"Book the flat",time:"16:00",project:{name:"Lisbon trip",color:"#c8553d"}}},projects:[{name:"carlOS",color:"#5b4ee8",open:4,next:"Tasks: the app and Today"},{name:"Lisbon trip",color:"#c8553d",open:5,next:"Book the flat"}],hub:{total:4,apps:[]},weather:{temp:28,icon:"sun",place:"Rio de Janeiro"},wallpaper:"/.carlos/wallpapers/dunes-mist.jpg"},Ap=[{kind:"messages",label:"Messages",text:"Ana, Jo\xE3o",detail:"3 new"},{kind:"next",label:"Next",text:"Book the flat",detail:"14:00"},{kind:"weather",label:"Weather",text:"27\xB0 clear",detail:"Rio"},{kind:"playing",label:"Playing",text:"\xC1guas de Mar\xE7o",detail:"Elis & Tom"}],Pp={pinned:[{id:"browser",name:"Browser",live:"",mark:{image:"",glyph:"/.carlos/icons/os-app-browser.svg",text:"",color:"#0050ef",ink:!1}},{id:"files",name:"Files",live:"",mark:{image:"",glyph:"/.carlos/icons/os-app-files.svg",text:"",color:"#f0a30a",ink:!1}},{id:"notes",name:"Notes",live:"",mark:{image:"",glyph:"/.carlos/icons/os-app-notes.svg",text:"",color:"#6a00ff",ink:!1}}],others:[{id:"camera",name:"Camera",live:"",mark:{image:"",glyph:"/.carlos/icons/os-app-camera.svg",text:"",color:"#fa6800",ink:!1}},{id:"messages",name:"Messages",live:"6 new",mark:{image:"",glyph:"/.carlos/icons/os-app-messages.svg",text:"",color:"#00aba9",ink:!1}}],dock:[{id:"phone",name:"Phone",live:"1 missed",mark:{image:"",glyph:"/.carlos/icons/os-phone.svg",text:"",color:"#60a917",ink:!1}},{id:"browser",name:"Browser",live:"",mark:{image:"",glyph:"/.carlos/icons/os-globe.svg",text:"",color:"#0050ef",ink:!1}}]},jp={present:!0,level:76,charging:"no"},Op=e=>{let t=e,i=new Set;return{get value(){return t},set value(o){if(!Object.is(t,o)){t=o;for(let s of[...i])s(t)}},peek:()=>t,subscribe:o=>(i.add(o),o(t),()=>i.delete(o))}},Dp=e=>e.startsWith("lock")?"lockscreen":e.startsWith("home")?"home":"light",Nr=({id:e,name:t,kind:i=Dp(e),answers:o={}})=>{let s=globalThis;if(s.carlos!==void 0||globalThis.top!==globalThis.self)return null;let r=typeof s.__carlosDev=="object"&&s.__carlosDev!==null?s.__carlosDev:{},c="carlos:game:"+e+":save",d="carlos:game:"+e+":progress",f=new Map,u=_=>{try{let z=globalThis.localStorage?.getItem(_);if(z!==void 0)return z}catch{}return f.get(_)??null},g=(_,z)=>{try{if(globalThis.localStorage!==void 0){globalThis.localStorage.setItem(_,z);return}}catch{}f.set(_,z)},h={id:e,name:t,version:"dev",capabilities:[],window:typeof r.window=="string"?r.window:"dev-window",resumed:r.resumed===!0},y={...Mp},I={layout:"lines",marks:"square"},C={top:44,bottom:62},S={name:"Alan"},p={messages:"names",task:"title",weather:!0,music:!0,live:!0},m=Ap.map(_=>({..._})),M=JSON.parse(JSON.stringify(Ip)),L=JSON.parse(JSON.stringify(Pp)),O={...jp},$={online:!0,wifi:!0,cell:!0},b={title:"\xC1guas de Mar\xE7o",artist:"Elis & Tom",playing:!0,position:84,duration:245,at:Date.now()},P=b,B=_=>b.playing?b.position+(_-b.at)/1e3:b.position,x=()=>P===null?null:{...b},E=()=>({theme:{...y},options:{...I},insets:{...C},person:{...S},now:Date.now()}),D={app:"fitness",appName:"Fitness",kind:"run",state:"recording",title:"Run \xB7 5.24 km",figures:[{label:"Time",value:"28:41"},{label:"Pace",value:"5:28 /km"},{label:"Heart",value:"152 bpm"},{label:"Zone",value:"zone 3"}]},F=()=>({...D,figures:D.figures.map(_=>({..._}))}),U=(_,z)=>{let K=Array.isArray(_)?_:[_];return String(K[z])},W=_=>(_==="pause"?D.state="paused":_==="resume"&&(D.state="recording"),F()),H=[{app:"fitness",appName:"Fitness",label:"Moved",text:"6,240 steps \xB7 40 push-ups",action:{id:"count",label:"+20"}}],q=40,v=()=>H.map(_=>_.action===null?{..._}:{..._,action:{..._.action}}),j=(_,z)=>{let K=H[0];return K!==void 0&&K.action!==null&&_==="fitness"&&z==="count"&&(q+=20,K.text="6,240 steps \xB7 "+String(q)+" push-ups"),v()},R=[],J=[{hash:"0123456789abcdef01234567",kind:"image",mime:"image/png",name:"dunes.png",title:"Dunes",tags:["desert"],width:1024,height:768,added:17e11,notes:"",hasTranscript:!1,url:"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="},{hash:"89abcdef0123456789abcdef",kind:"audio",mime:"audio/mpeg",name:"field-recording.mp3",title:"Field recording",tags:["sound"],duration:84e3,added:169999e7,notes:"",hasTranscript:!0,url:"data:audio/mpeg;base64,"}],te=_=>({..._,tags:[..._.tags]}),ne=_=>({...te(_),paths:[_.name],missing:!1}),De=[],he=_=>{let z=Array.isArray(_)?_[0]:_;return typeof z=="object"&&z!==null&&!Array.isArray(z)?z:{}},Ie=new Map,Ct=_=>{if(typeof _!="string")throw new Error("nothing to write");let z=atob(_),K=new Uint8Array(z.length);for(let Z=0;Z<z.length;Z+=1)K[Z]=z.charCodeAt(Z);return K},dp=_=>{let z="";for(let K of _)z+=String.fromCharCode(K);return btoa(z)};Ie.set("Videos/Projects/demo/project.json",new TextEncoder().encode(JSON.stringify({format:"studio/0.1",title:"Demo project",tracks:[]},null,2)+`
`)),Ie.set("Videos/Projects/demo/notes.md",new TextEncoder().encode(`# Demo project
`));let pp={"app.info":()=>({...h}),"system.battery":()=>({...O}),"system.network":()=>({...$}),notify:()=>null,"lock.info":()=>({theme:{...y},privacy:{...p},options:{},pinRequired:!1,now:Date.now()}),"lock.lines":()=>m,"lock.glance":()=>M,"lock.unlock":()=>"open","lock.opened":()=>null,"lock.shown":()=>null,"lock.music":()=>x(),"lock.music.toggle":()=>{let _=Date.now();return Object.assign(b,{position:B(_),at:_,playing:!b.playing}),x()},"lock.music.next":()=>x(),"lock.music.previous":()=>x(),"lock.workout":()=>F(),"lock.workout.control":_=>W(U(_,0)),"lock.live":()=>v(),"lock.live.action":_=>j(U(_,0),U(_,1)),"home.info":()=>E(),"home.lines":()=>m,"home.apps":()=>L,"home.music":()=>x(),"home.music.toggle":()=>{let _=Date.now();return Object.assign(b,{position:B(_),at:_,playing:!b.playing}),x()},"home.music.next":()=>x(),"home.music.previous":()=>x(),"home.workout":()=>F(),"home.workout.control":_=>W(U(_,0)),"home.live":()=>v(),"home.live.action":_=>j(U(_,0),U(_,1)),"home.live.open":()=>null,"home.open":()=>null,"home.search":()=>null,"home.shown":()=>null,"window.setTitle":_=>(typeof document<"u"&&(document.title=String(_)),null),"window.fullscreen":()=>!0,"window.keepAwake":()=>!0,"games.save":_=>(g(c,JSON.stringify(_)),!0),"games.load":()=>{let _=u(c);if(_===null)return null;try{return{data:JSON.parse(_),intact:!0}}catch{return null}},"games.progress":_=>(g(d,JSON.stringify(_)),!0),"games.progressRead":()=>{let _=u(d);if(_===null)return null;try{return{progress:JSON.parse(_),intact:!0}}catch{return null}},"tile.set":()=>!0,"system.vibrate":_=>{let z={tap:10,drop:30,win:80},K=globalThis.navigator;return typeof K?.vibrate=="function"&&K.vibrate(z[String(_)]??10),!0},"workout.start":()=>({id:"dev-workout-1"}),"workout.update":()=>!0,"workout.pause":()=>!0,"workout.resume":()=>!0,"workout.lap":()=>!0,"workout.end":()=>!0,"workout.samples":()=>[],"workout.announce":()=>!0,"workout.state":()=>null,"activity.today":()=>({available:!0,steps:6240,activeMinutes:32,byHour:[0,0,0,0,0,0,40,210,780,420,160,380,620,540,310,260,430,690,750,410,150,90,0,0]}),"activity.days":()=>[],"heart.pick":()=>({device:{id:"C8:1F:2A:3B:4C:5D",name:"Polar H10"}}),"heart.connect":()=>({ok:!0,reason:""}),"heart.disconnect":()=>!0,"heart.devices":()=>[],"live.set":()=>!0,"files.read":_=>{let z=he(_),K=String(z.path??""),Z=Ie.get(K);if(Z===void 0)throw new Error("no such file");return z.as==="bytes"?{data:dp(Z)}:{text:new TextDecoder().decode(Z)}},"files.write":_=>{let z=he(_),K=String(z.path??""),Z=typeof z.text=="string"?new TextEncoder().encode(z.text):Ct(z.data);return Ie.set(K,Z),!0},"files.stat":_=>{let z=String(he(_).path??""),K=Ie.get(z);return K===void 0?z.length===0||z.endsWith("/Projects")||z.endsWith("/demo")?{kind:"folder",size:0,mtime:Date.now()}:null:{kind:"file",size:K.length,mtime:Date.now()}},"media.pick":()=>({items:J.slice(0,2).map(te)}),"media.transcode":_=>{let z=he(_),K=String(z.path??""),Z=typeof z.to=="string"?z.to:K.replace(/\.[^./]+$/,"")+"-aac.mp4";return setTimeout(()=>st["media.transcode"].emit({input:K,output:Z,pct:100,state:"done"}),0),{path:Z}},"library.list":()=>({items:J.map(te),total:J.length}),"library.search":_=>{let z=String(he(_).query??"").toLowerCase();return J.filter(K=>K.title.toLowerCase().includes(z)||K.name.toLowerCase().includes(z)).map(te)},"library.get":_=>{let z=he(_),K=typeof z.path=="string"?z.path.split("/").pop()??"":"",Z=K.length>0?J.find(Ae=>Ae.name===K):J.find(Ae=>Ae.hash===String(z.hash??""));return Z===void 0?null:ne(Z)},"library.thumbs":()=>({thumbs:[]}),"library.update":_=>{let z=he(_),K=J.find(Z=>Z.hash===String(z.hash??""));if(K===void 0)throw new Error("no such asset");return typeof z.title=="string"&&(K.title=z.title),Array.isArray(z.tags)&&(K.tags=z.tags.map(String)),typeof z.notes=="string"&&(K.notes=z.notes),ne(K)},"library.scan":()=>({added:0,removed:0,changed:0}),"library.transcript":_=>{let z=String(he(_).hash??""),K=J.find(Z=>Z.hash===z);return K!==void 0&&K.hasTranscript?{text:"A field recording."}:null},"library.transcribe":_=>{let z=String(he(_).hash??"");if(J.find(hp=>hp.hash===z)===void 0)throw new Error("no such asset");let Z="dev-transcribe-"+String(De.length+1),Ae={id:Z,hash:z,state:"done",pct:100};return De.push(Ae),setTimeout(()=>st["library.transcribe"].emit({...Ae}),0),{id:Z}},"library.transcribeState":()=>({available:!0,engine:"parakeet",model:"ggml-parakeet-tdt-0.6b-v3-q4_0.bin",jobs:De.map(_=>({..._}))}),"tasks.contribute":_=>{let z=he(_).tasks;return R=Array.isArray(z)?z.filter(K=>typeof K=="object"&&K!==null).map(K=>({...K})):[],!0},"tasks.contributed":()=>({tasks:R.map(_=>({..._}))})},bn=i==="home"?Tp:i==="lockscreen"?Sp:["system.battery","system.theme","system.window","media.now","media.status","music.reading"],Mt={},up={"lock.theme":y,"lock.lines":m,"lock.music":x(),"lock.workout":F(),"lock.live":v(),"lock.glance":M,"home.info":E(),"home.lines":m,"home.apps":L,"home.music":x(),"home.workout":F(),"home.live":v(),"system.battery":O,"system.theme":Ep,"system.window":Fr(),"media.now":null,"media.status":{state:"idle",trackId:"",problem:""},"music.reading":null};for(let _ of bn){let z=o[_];Mt[_]=Op(z===void 0?up[_]:z())}let yn={};for(let _ of _p){let z=o[_]??pp[_];yn[_]=(...K)=>{console.info("carlos (dev):",_);let Z=z===void 0?null:z(...K),Ae=Mt[Cp[_]??_];return Ae!==void 0&&(Ae.value=Z),Z}}let st={"lock.pin":oe(),"lock.wake":oe(),"lock.sleep":oe(),"home.pressed":oe(),"app.paused":oe(),"app.resumed":oe(),"library.changed":oe(),"library.transcribe":oe(),"media.transcode":oe(),"tasks.done":oe(),"assistant.acting":oe(),"window.fullscreen":oe()},vn=new MessageChannel,Et=vn.port1,Xt=vn.port2,It=[wi(Et,yn)];for(let _ of bn){let z=Mt[_];z!==void 0&&It.push(Qe(Et,_,z,{owner:!0}))}if(typeof globalThis.addEventListener=="function"){let _=()=>{let z=Mt["system.window"];z!==void 0&&(z.value=Fr())};globalThis.addEventListener("resize",_),It.push({dispose:()=>globalThis.removeEventListener("resize",_)})}if(typeof document<"u"&&typeof document.addEventListener=="function"){let _=()=>st[document.visibilityState==="hidden"?"app.paused":"app.resumed"].emit(null);document.addEventListener("visibilitychange",_),It.push({dispose:()=>document.removeEventListener("visibilitychange",_)})}It.push(ut(Et,st));let $o=Ce(Xt,{idPrefix:"dev:"}),mp=$o.request("app.info",[]);s.carlos={present:!0,ready:mp,can:()=>!0,request:(_,z)=>$o.request(_,z===void 0?[]:z),on:(_,z)=>st[_]?.on(z)??(()=>{}),port:Xt};let xn=(_,z)=>{let K=Mt[_];K!==void 0?K.value=z:st[_]?.emit(z),_==="lock.theme"&&Object.assign(y,z)},fp=()=>{for(let _ of It)try{_.dispose()}catch{}$o.close(),typeof Et.close=="function"&&Et.close(),typeof Xt.close=="function"&&Xt.close(),Reflect.get(globalThis,"carlos")===s.carlos&&Reflect.deleteProperty(globalThis,"carlos")};return Reflect.set(globalThis,"__dev",{emit:xn}),{emit:xn,close:fp}};var Lp=Object.freeze([{id:"selawik",name:"Selawik",family:"Selawik",faces:[{file:"selawkl.ttf",weight:"300"},{file:"selawksl.ttf",weight:"350"},{file:"selawk.ttf",weight:"400"},{file:"selawksb.ttf",weight:"600"},{file:"selawkb.ttf",weight:"700"}]},{id:"geist",name:"Geist",family:"Geist",faces:[{file:"geist.ttf",weight:"100 900"}]},{id:"sora",name:"Sora",family:"Sora",faces:[{file:"sora.ttf",weight:"100 900"}]},{id:"bricolage",name:"Bricolage Grotesque",family:"Bricolage Grotesque",faces:[{file:"bricolagegrotesque.ttf",weight:"200 800"}]},{id:"outfit",name:"Outfit",family:"Outfit",faces:[{file:"outfit.ttf",weight:"100 900"}]},{id:"ubuntu-sans",name:"Ubuntu Sans",family:"Ubuntu Sans",faces:[{file:"ubuntusans.ttf",weight:"100 800"}]}]),Rp=Object.freeze([{id:"cascadia-code",name:"Cascadia Code",family:"Cascadia Code",faces:[{file:"cascadiacode.woff2",weight:"200 700"}]},{id:"annotation-mono",name:"Annotation Mono",family:"Annotation Mono",faces:[{file:"annotationmono.ttf",weight:"100 1000"}]},{id:"dm-mono",name:"DM Mono",family:"DM Mono",faces:[{file:"dmmono-regular.ttf",weight:"400"},{file:"dmmono-medium.ttf",weight:"500"}]},{id:"syne-mono",name:"Syne Mono",family:"Syne Mono",faces:[{file:"synemono.ttf",weight:"400"}]},{id:"ubuntu-sans-mono",name:"Ubuntu Sans Mono",family:"Ubuntu Sans Mono",faces:[{file:"ubuntusansmono.ttf",weight:"400 700"}]}]),zp='"Segoe UI", "Noto Sans", "DejaVu Sans", sans-serif',Fp='"DejaVu Sans Mono", "Noto Sans Mono", monospace',Vr=e=>'"'+e+'", '+zp,Br=e=>'"'+e+'", '+Fp,Qh=Object.freeze(Object.fromEntries([...Lp,...Rp].map(e=>[e.id,Object.freeze({family:e.family,faces:Object.freeze(e.faces.map(t=>Object.freeze({...t})))})])));var qr=e=>{if(typeof e!="object"||e===null)return!1;let t=e;return(t.scheme==="dark"||t.scheme==="light")&&typeof t.roles=="object"&&t.roles!==null},Np=e=>Ci(e),Vp=e=>{if(typeof e!="object"||e===null)return!1;let t=e,i=o=>{if(typeof o!="object"||o===null)return!1;let s=o;return typeof s.family=="string"&&Array.isArray(s.faces)&&s.faces.every(n=>typeof n=="object"&&n!==null&&typeof Reflect.get(n,"file")=="string"&&typeof Reflect.get(n,"weight")=="string")};return i(t.text)&&i(t.mono)},Bp=e=>{let t=o=>o.endsWith(".woff2")?"woff2":o.endsWith(".otf")?"opentype":"truetype",i=o=>o.faces.map(s=>["@font-face {",`  font-family: "${o.family}";`,"  font-style: normal;",`  font-weight: ${s.weight};`,"  font-display: block;",`  src: url("/.carlos/fonts/${s.file}") format("${t(s.file)}");`,"}"].join(`
`)).join(`
`);return i(e.text)+`
`+i(e.mono)},qp=(e,t=globalThis.document)=>{if(!qr(e)||!Vp(e.fonts)||t===void 0)return;let i=e.fonts,o=t.documentElement;o!==void 0&&(o.style.setProperty("--font-family-base",Vr(i.text.family)),o.style.setProperty("--font-mono",Br(i.mono.family)));let s=t.head;if(s==null)return;let n=t.getElementById("carlos-fonts");n===null&&(n=t.createElement("style"),n.id="carlos-fonts",s.appendChild(n)),n.textContent=Bp(i)},Ur=e=>{let t=be(null),i=()=>{let f=t.value;if(!qr(f))return;Tn(Np(f)),Cn(f.scheme);let u=globalThis.document?.documentElement;u!==void 0&&(u.dataset.scheme=f.scheme,u.dataset.colors=f.id),qp(f)},o=kn(i),s=()=>{},n=globalThis.document,r=globalThis.MutationObserver;if(n!==void 0&&typeof r=="function"){let f=!1,u=null,g=null;s=()=>{f=!0,u?.disconnect(),u=null,g!==null&&(n.removeEventListener?.("DOMContentLoaded",g),g=null)};let h=()=>{if(f)return;let y=n.body;y!=null&&(u=new r(I=>{f||!I.some(S=>Array.from(S.addedNodes??[]).some(p=>typeof p=="object"&&p!==null&&p.nodeType===1))||(i(),s())}),u.observe(y,{childList:!0}))};n.body!==null&&n.body!==void 0?h():typeof n.addEventListener=="function"&&(g=()=>{g=null,h()},n.addEventListener("DOMContentLoaded",g,{once:!0}))}let c=!1;n!==void 0&&n.readyState!=="complete"&&(c=!0,globalThis.addEventListener("load",i,{once:!0}));let d=Qe(e.port,"system.theme",t,{owner:!1});return()=>{o.dispose(),s(),c&&globalThis.removeEventListener("load",i),d.dispose()}};var Uo=e=>e.replace(/\/+$/,""),Wr={png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",webp:"image/webp",avif:"image/avif",gif:"image/gif",svg:"image/svg+xml",mp4:"video/mp4",webm:"video/webm",mov:"video/quicktime",m4v:"video/x-m4v",mkv:"video/x-matroska",wav:"audio/wav",mp3:"audio/mpeg",aac:"audio/aac",ogg:"audio/ogg",flac:"audio/flac",m4a:"audio/mp4",opus:"audio/opus"},Hr=e=>["png","jpg","jpeg","webp","avif","gif","svg"].includes(e)?"image":["mp4","webm","mov","m4v","mkv"].includes(e)?"video":["wav","mp3","aac","ogg","flac","m4a","opus"].includes(e)?"audio":"other",Lt=class{entries=new Map;async read(t){let i=this.entries.get(t);return i===void 0?null:typeof i=="string"?i:await i.text()}async readBlob(t){let i=this.entries.get(t);return i===void 0?null:typeof i=="string"?new Blob([i]):i}async write(t,i){this.entries.set(t,i)}async delete(t){let i=`${Uo(t)}/`;for(let o of[...this.entries.keys()])(o===t||o.startsWith(i))&&this.entries.delete(o)}async list(t){let i=Uo(t),o=i===""?"":`${i}/`,s=new Set;for(let r of this.entries.keys()){if(!r.startsWith(o))continue;let c=r.slice(o.length),d=c.indexOf("/");s.add(d<0?c:c.slice(0,d))}let n=[];for(let r of[...s].sort()){let c=`${i}/${r}`,d=this.entries.get(c);n.push({path:c,name:r,kind:d===void 0?"dir":"file",size:typeof d=="string"?d.length:d?.size??0,modified:0})}return n}async exists(t){if(this.entries.has(t))return!0;let i=`${Uo(t)}/`;for(let o of this.entries.keys())if(o.startsWith(i))return!0;return!1}};var Kr=e=>/\.([a-z0-9]+)$/i.exec(e)?.[1]?.toLowerCase()??"bin",Up=async e=>{let t=await crypto.subtle.digest("SHA-256",e);return[...new Uint8Array(t)].map(i=>i.toString(16).padStart(2,"0")).join("").slice(0,24)},Mi=class{constructor(t,i){this.files=t,this.root=i}prefix(t){return`${this.root}/media/_library/${t}`}async importToLibrary(t){let i=Kr(t.name??""),o=await Up(await t.arrayBuffer()),s=`${this.prefix(o)}.${i}`;return await this.files.exists(s)||await this.files.write(s,t),await this.files.write(`${this.prefix(o)}.md`,JSON.stringify({type:"asset",hash:o,ext:i,kind:Hr(i),mimeType:t.type||Wr[i]||"application/octet-stream",size:t.size,name:t.name??""},null,2)),`file:///media/_library/${o}.${i}`}libraryHashFromUri(t){let i=/^file:\/\/\/media\/_library\/([a-f0-9]+)\.[a-z0-9]+$/i.exec(t);return i?i[1]:null}newHashSource(t){return this.libraryHashFromUri(t)??t}async mediaItems(){let t=await this.files.list(`${this.root}/media/_library`),i=[];for(let o of t){if(o.kind!=="file"||/\.(md|json)$/i.test(o.name))continue;let[s]=o.name.split("."),n=Kr(o.name);i.push({uri:`file:///media/_library/${o.name}`,hash:s,name:o.name,title:o.name,kind:Hr(n),ext:n,size:o.size,mimeType:Wr[n]||"application/octet-stream"})}return i}async readTranscript(t){let i=this.newHashSource(t),o=await this.files.read(`${this.prefix(i)}.transcript.json`);if(o===null)return null;try{return JSON.parse(o)}catch{return null}}async removeFromLibrary(t){let i=this.newHashSource(t);if(i==="")return 0;let o=`${i}.`,s=await this.files.list(`${this.root}/media/_library`).catch(()=>[]),n=0;for(let r of s)r.name.startsWith(o)&&(await this.files.delete(r.path),n+=1);return n}importerFor(t){return null}async runImporter(){return null}};var Ei=12e4,Ze=8*1024*1024,Wp=()=>[...crypto.getRandomValues(new Uint8Array(8))].map(e=>e.toString(16).padStart(2,"0")).join(""),xe=e=>typeof e=="object"&&e!==null&&!Array.isArray(e)?e:{},pe=e=>typeof e=="string"?e:"",Rt=e=>/\.([a-z0-9]+)$/i.exec(e)?.[1]?.toLowerCase()??"bin",Yr=e=>{let t="";for(let i of e)t+=String.fromCharCode(i);return btoa(t)},Gr=e=>{let t=atob(e),i=new Uint8Array(t.length);for(let o=0;o<t.length;o+=1)i[o]=t.charCodeAt(o);return i},Xr=async e=>{try{let i=xe(await e.ready).served;return typeof i=="number"?i:0}catch{return 0}},Wo=(e,t)=>{try{return e.can(t)}catch{return!1}},Jr=e=>({async read(t){try{let i=xe(await e.request("files.read",[{path:t,as:"text"}]));return typeof i.text=="string"?i.text:null}catch{return null}},async readBlob(t){try{let i=xe(await e.request("files.stat",[{path:t}])),o=typeof i.size=="number"?i.size:0;if(o>Ze){let c=[];for(let d=0;d<o;d+=Ze){let f=xe(await e.request("files.read",[{path:t,as:"bytes",range:{offset:d,length:Ze}}],{timeoutMs:Ei}));c.push(Gr(pe(f.data)).buffer)}return new Blob(c,{type:nt(Rt(t))})}let s=xe(await e.request("files.read",[{path:t,as:"bytes"}],{timeoutMs:Ei})),n=pe(s.data);if(n==="")return null;let r=Gr(n);return new Blob([r.buffer],{type:nt(Rt(t))})}catch{return null}},async write(t,i){if(typeof i=="string")await e.request("files.write",[{path:t,text:i}]);else if(i.size<=Ze)await e.request("files.write",[{path:t,data:Yr(new Uint8Array(await i.arrayBuffer()))}],{timeoutMs:Ei});else{let o=Wp(),s=Math.ceil(i.size/Ze);for(let n=0;n<s;n+=1){let r=i.slice(n*Ze,(n+1)*Ze),c=Yr(new Uint8Array(await r.arrayBuffer()));await e.request("files.write",[{path:t,data:c,part:{id:o,index:n,last:n===s-1}}],{timeoutMs:Ei})}}},async delete(t){await e.request("files.remove",[t])},async list(t){let i;try{i=xe(await e.request("files.list",[t]))}catch(s){if(s instanceof Error&&s.message.includes("no such folder"))return[];throw s}return(Array.isArray(i.entries)?i.entries:[]).map(s=>{let n=xe(s),r=pe(n.name),c=n.kind==="folder";return{path:`${t.replace(/\/+$/,"")}/${r}`,name:r,kind:c?"dir":"file",size:typeof n.size=="number"?n.size:0,modified:typeof n.modified=="number"?n.modified:0}})},async exists(t){try{return await e.request("files.stat",[{path:t}])!==null}catch{return!1}}});var Hp=["project.json","timeline.json","assets/photo.jpg"],Kp=/\.(png|jpe?g|webp|gif|avif)$/i,Yp=async e=>{let t=await fetch(e);if(!t.ok)throw new Error(`The seed file ${e} answered ${String(t.status)}`);return await t.text()},Gp=async e=>{let t=await fetch(e);if(!t.ok)throw new Error(`The seed file ${e} answered ${String(t.status)}`);return await t.blob()},Xp=async e=>{let t=[new URL(`./seed/${e}/`,import.meta.url)];typeof location<"u"&&t.push(new URL(`/seed/${e}/`,location.href)),t.push(new URL(`../../public/seed/${e}/`,import.meta.url));for(let i of t)try{if((await fetch(new URL("project.json",i),{method:"HEAD"})).ok)return i}catch{}return t[0]},Qr=async(e,t,i="demo")=>{let o=await Xp(i);for(let s of Hp){let n=new URL(s,o).href;await e.write(`${t}/Projects/${i}/${s}`,Kp.test(s)?await Gp(n):await Yp(n))}};var Be="Pictures",Ii="Projects",Jp=6,Me=null,Ho=null,Zr=(e,t,i)=>{let o=new Mi(i,Be),s=new Map,n=u=>{let g=s.get(u);if(g!==void 0)return g;let h=o.libraryHashFromUri(u);if(h!==null)return h;let y=/\/library\/([a-f0-9]+)\b/i.exec(u)??/\/media\/_library\/([a-f0-9]+)\b/i.exec(u);return y?y[1]:null},r=async()=>{if(e===null||!t)return[];try{let u=xe(await e.request("library.list",[{limit:200}]));return(Array.isArray(u.items)?u.items:[]).map(h=>{let y=xe(h),I=pe(y.hash),C=pe(y.url),S=pe(y.name)||pe(y.title)||I,p=Rt(S);return s.set(C,I),{uri:C,hash:I,name:S,title:pe(y.title)||S,kind:pe(y.kind)||At(p),ext:p,size:typeof y.size=="number"?y.size:0,mimeType:pe(y.mime)||nt(p),...typeof y.width=="number"?{width:y.width}:{},...typeof y.height=="number"?{height:y.height}:{},...typeof y.duration=="number"?{duration:y.duration}:{}}})}catch{return[]}},c=async u=>{let g=pe(u.url),h=pe(u.name)||pe(u.title)||"asset";if(g==="")return null;try{let I=await(await fetch(g)).blob(),C=Rt(h),S=new File([I],h.includes(".")?h:`${h}.${C}`,{type:I.type||nt(C)});return{uri:await o.importToLibrary(S),kind:At(C),ext:C,name:h}}catch{return null}};return{library:{importToLibrary:u=>o.importToLibrary(u),removeFromLibrary:u=>o.removeFromLibrary(u),async mediaItems(){let[u,g]=await Promise.all([r(),o.mediaItems()]);return[...u,...g]},libraryHashFromUri:n,async readTranscript(u){let g=n(u)??u;if(e!==null&&t&&Wo(e,"library:all"))try{let h=await e.request("library.transcript",[{hash:g}]);if(h!==null&&typeof h=="object")return h}catch{}return await o.readTranscript(u)},importerFor:()=>null,runImporter:async()=>null},pick:async()=>{if(e===null||!t)return[];try{let u=xe(await e.request("media.pick",[{kinds:["image"]}])),g=Array.isArray(u.items)?u.items:[],h=[];for(let y of g){let I=await c(xe(y));I!==null&&h.push(I)}return h}catch{return[]}}}},Qp=async()=>{let e=new Lt;Ho=e;let t=Zr(null,!1,e);Co({files:e,root:Be,media:Ii,config:{title:"Image",folders:[Be]},library:t.library});try{await Qr(e,Be)}catch(n){console.warn("image: the demo project could not be loaded",n)}let i=await ki();if(i===null||await Xr(i)<Jp||!Wo(i,"files:pictures"))return;let o=Jr(i);Ho=o;let s=Zr(i,!0,o);Co({files:o,root:Be,media:Ii,config:{title:"Image",folders:[Be]},library:s.library}),Me!==null&&(Me.pick=s.pick)},Ko=()=>(Me!==null||(Me={ready:Promise.resolve(),pick:null},Me.ready=Qp()),Me.ready),ea=async()=>(await Ko(),Me?.pick===null||Me===null?[]:await Me.pick());var ta=()=>Ho;var ia=typeof window>"u"?null:Nr({id:"image",name:"Image"});ia!==null&&Reflect.set(window,"__dev",ia);typeof window<"u"&&await Ko();if(typeof window<"u"){let e=await ki();e!==null&&Ur(e)}var Yo=Pr({name:"image",host:"web",base:"/",scheme:"dark",root:"app-root",locale:"en",utilities:!0,worker:!0,theme:Ci(Ti("night"))});var Zp=e=>{let t=Object.entries(e);if(!t.some(([,o])=>o.sync))return e;let i=Object.fromEntries(t.map(([o,s])=>[o,s.sync?{...s,attribute:!1}:s]));return!i.dataPending&&t.some(([,o])=>o.sync&&o.query)&&(i.dataPending=l.boolean({defaultValue:!1})),i},oa={name:"syncProps",props:Zp,test:({component:e})=>Object.values(e.properties||{}).some(t=>t.sync),events:{connected:({instance:e,component:t})=>{let i=e;e.$own(Object.entries(t.properties||{}).filter(([,o])=>o.sync).map(([o,s])=>Mn({store:e.$state,key:o,prop:s,host:i}).unbind))}}};ie.use(oa);var eu=e=>typeof e=="function"&&e.prototype instanceof ie,V=(e,t)=>{if(eu(t)){ie.register(e,t);return}ie.define(t)};var sa=T({tag:"carlos-sheet",style:!0,props:{open:!1,title:"",caption:"",grip:!1,closable:!1,closeLabel:"Close"},events:{close:l.object({})},connected(){let e=null,t=s=>{!(s.target instanceof Element)||s.target.closest("[part~=carlos-sheet-grip]")===null||(e={id:s.pointerId,y:s.clientY})},i=s=>{if(e===null||s.pointerId!==e.id)return;let n=s.clientY-e.y;e=null,n>24&&this._close()},o=s=>{s.key!=="Escape"||!this.open||(s.preventDefault(),this._close())};this.addEventListener("pointerdown",t),window.addEventListener("pointerup",i),window.addEventListener("pointercancel",i),document.addEventListener("keydown",o),this.$own(()=>{this.removeEventListener("pointerdown",t),window.removeEventListener("pointerup",i),window.removeEventListener("pointercancel",i),document.removeEventListener("keydown",o)})},_close(){this.open&&(this.open=!1,this.$emit("close",{}))},render(){return this.open?a`
      <div part="carlos-sheet-overlay">
        <div part="carlos-sheet-scrim" @click=${()=>this._close()}></div>
        <div class="on-layer" part="carlos-sheet-panel">
          ${this.grip===!0?a`<div part="carlos-sheet-grip"></div>`:A}
          ${this.closable===!0?a`<button type="button" part="carlos-sheet-close" aria-label=${this.closeLabel} @click=${()=>this._close()}><lc-icon name="os-x"></lc-icon></button>`:A}
          ${this.title?a`<div part="carlos-sheet-title">${this.title.split(/(?=”)/).map(e=>e)}</div>`:A}
          ${this.caption?a`<div part="carlos-sheet-caption">${this.caption}</div>`:A}
          <slot part="carlos-sheet-body"></slot>
          <slot name="actions" part="carlos-sheet-actions"></slot>
        </div>
      </div>
    `:A}});var na=T({tag:"lc-badge",props:{variant:"default",size:"md",outline:l.boolean(),soft:l.boolean(),dot:l.boolean(),corner:l.boolean(),place:l.string({defaultValue:"",enum:["","top-right","bottom-right","bottom-left","top-left"]}),primary:l.boolean(),secondary:l.boolean(),success:l.boolean(),danger:l.boolean(),warning:l.boolean(),info:l.boolean()},style:!0});var ra=T({tag:"lc-container",style:!0,props:{padding:l.string({defaultValue:"md",enum:["none","sm","md","lg"]}),overflow:l.string({enum:["visible","hidden","auto","scroll"]}),variant:l.string({enum:["default","filled","outlined","elevated"]})}});var Ai=({handle:e,enabled:t,capture:i=!0,touchFallback:o=!1,mouse:s=!0,multiple:n=!1}={})=>re({props:{_drag:l.object({reactive:!1,defaultValue:null}),_dragRaf:l.number({reactive:!1,defaultValue:0})},connected(){let r=this,c=$=>{if(!e)return!0;let b=$.composedPath(),P=b.indexOf(this);for(let B of P===-1?b:b.slice(0,P+1))if(B instanceof Element&&B.matches(e))return!0;return!1},d=new Map,f=new Set,u=()=>{let $=d.values().next();this._drag=$.done?null:$.value,$.done?this.removeAttribute("dragging"):this.setAttribute("dragging","")},g=$=>{if(!f.delete($))return;let b=d.get($);if(!b)return;let P={dx:b.dx,dy:b.dy,x:b.x,y:b.y,pointerId:$,time:b.time};r.onDragMove?.(P)},h=()=>{this._dragRaf=0;for(let $ of f){let b=d.get($);if(!b)continue;let P={dx:b.dx,dy:b.dy,x:b.x,y:b.y,pointerId:$,time:b.time};r.onDragMove?.(P)}f.clear()},y=($,b,P,B)=>{let x={pointerId:$,startX:b,startY:P,x:b,y:P,dx:0,dy:0,time:B.timeStamp};d.set($,x),u();let E={x:b,y:P,event:B,pointerId:$,time:B.timeStamp};r.onDragStart?.(E)},I=($,b,P,B)=>{let x=d.get($);x&&(x.x=b,x.y=P,x.dx=b-x.startX,x.dy=P-x.startY,x.time=B,f.add($),!this._dragRaf&&(this._dragRaf=requestAnimationFrame(h)))},C=($,b,P,B,x)=>{let E=d.get($);if(!E)return;g($),d.delete($),f.size===0&&this._dragRaf&&(cancelAnimationFrame(this._dragRaf),this._dragRaf=0);let D=P??E.x,F=B??E.y,U=x??E.time;u();let W={dx:D-E.startX,dy:F-E.startY,x:D,y:F,cancelled:b,pointerId:$,time:U};r.onDragEnd?.(W)},S=null,p=()=>{S?.(),S=null},m=($,b,P)=>{let B=d.get($);return!!(B&&r.dragYields?.({dx:b-B.startX,dy:P-B.startY}))},M=($=>{let b=$;if(d.has(b.pointerId)){if(m(b.pointerId,b.clientX,b.clientY)){C(b.pointerId,!0),d.size===0&&p();return}I(b.pointerId,b.clientX,b.clientY,b.timeStamp)}}),L=($=>{let b=$;d.has(b.pointerId)&&(i&&this.hasPointerCapture(b.pointerId)&&this.releasePointerCapture(b.pointerId),C(b.pointerId,$.type==="pointercancel",b.clientX,b.clientY,b.timeStamp),d.size===0&&p())}),O=($=>{let b=$;!n&&d.size>0||d.has(b.pointerId)||t&&!this[t]||o&&b.pointerType==="touch"||b.pointerType==="mouse"&&(!s||b.button!==0)||c($)&&($.preventDefault(),i?this.setPointerCapture(b.pointerId):S||(document.addEventListener("pointermove",M),document.addEventListener("pointerup",L),document.addEventListener("pointercancel",L),S=()=>{document.removeEventListener("pointermove",M),document.removeEventListener("pointerup",L),document.removeEventListener("pointercancel",L)}),y(b.pointerId,b.clientX,b.clientY,$))});if(this.addEventListener("pointerdown",O),this.$own(()=>this.removeEventListener("pointerdown",O)),i&&(this.addEventListener("pointermove",M),this.addEventListener("pointerup",L),this.addEventListener("pointercancel",L),this.$own(()=>{this.removeEventListener("pointermove",M),this.removeEventListener("pointerup",L),this.removeEventListener("pointercancel",L)})),o){let b=(x=>{let E=x;d.size||E.touches.length!==1||t&&!this[t]||c(x)&&y(-1,E.touches[0].clientX,E.touches[0].clientY,x)}),P=(x=>{let E=x;if(!d.has(-1))return;let{clientX:D,clientY:F}=E.touches[0];if(m(-1,D,F)){C(-1,!0);return}E.preventDefault(),I(-1,D,F,x.timeStamp)}),B=(x=>{let E=x;if(!d.has(-1))return;let D=E.changedTouches[0];D&&I(-1,D.clientX,D.clientY,x.timeStamp),C(-1,x.type==="touchcancel")});this.addEventListener("touchstart",b,{passive:!0}),this.addEventListener("touchmove",P,{passive:!1}),this.addEventListener("touchend",B),this.addEventListener("touchcancel",B),this.$own(()=>{this.removeEventListener("touchstart",b),this.removeEventListener("touchmove",P),this.removeEventListener("touchend",B),this.removeEventListener("touchcancel",B)})}this.$own(()=>{p(),this._dragRaf&&cancelAnimationFrame(this._dragRaf),this._dragRaf=0,d.clear(),f.clear(),this._drag=null})}});var aa=T({mixins:[Ai({enabled:"resizable"})],tag:"lc-divider",style:!0,props:{label:l.string(),vertical:l.boolean(),resizable:!1,key:l.string(),minPrev:0,minNext:0,maxPrev:0,maxNext:0,prevSize:l.number({sync:"local",scope:"key"}),nextSize:l.number({sync:"local",scope:"key"}),_prevElem:l.object({reactive:!1,defaultValue:null}),_nextElem:l.object({reactive:!1,defaultValue:null}),_start:l.object({reactive:!1,defaultValue:null})},firstUpdated(){this._restoreSizes()},_clamp(e,t,i){let o=Math.max(e,t||0);return i?Math.min(o,i):o},_restoreSizes(){if(!this.key)return;let e=this.previousElementSibling,t=this.nextElementSibling;e&&this.prevSize&&(e.style.flexBasis=`${this._clamp(this.prevSize,this.minPrev,this.maxPrev)}px`),t&&this.nextSize&&(t.style.flexBasis=`${this._clamp(this.nextSize,this.minNext,this.maxNext)}px`)},onDragStart(){let e=this.previousElementSibling,t=this.nextElementSibling;this._prevElem=e,this._nextElem=t,this._start={prevW:e?e.offsetWidth:0,nextW:t?t.offsetWidth:0,prevH:e?e.offsetHeight:0,nextH:t?t.offsetHeight:0}},onDragMove({dx:e,dy:t}){let i=this._start;if(!i||!this._prevElem||!this._nextElem)return;let o=this.vertical?e:t,s=(this.vertical?i.prevW:i.prevH)+(this.vertical?i.nextW:i.nextH),n=this._clamp((this.vertical?i.prevW:i.prevH)+o,this.minPrev,this.maxPrev),r=s-n;(r<(this.minNext||0)||this.maxNext&&r>this.maxNext)&&(r=this._clamp(r,this.minNext,this.maxNext),n=s-r),!(n<=0||r<=0)&&(this._prevElem.style.flexBasis=`${n}px`,this._nextElem.style.flexBasis=`${r}px`)},onDragEnd(){if(this.key){let e=this.vertical?"offsetWidth":"offsetHeight";this._prevElem&&(this.prevSize=this._prevElem[e]),this._nextElem&&(this.nextSize=this._nextElem[e])}this._start=null,this._prevElem=null,this._nextElem=null},render(){return this.label?a`<span>${this.label}</span>`:null}});var la=T({tag:"lc-draggable",style:!0,props:{"dragged-id":l.string(),handle:"",target:l.string(),onDragged:l.function(),_lastDownTarget:l.object({reactive:!1,defaultValue:null})},connected(){this.setAttribute("draggable","true");let e=(i=>this.handleDragStart(i)),t=(i=>this.handleDragEnd(i));if(this.addEventListener("dragstart",e),this.addEventListener("dragend",t),this.$own(()=>{this.removeEventListener("dragstart",e),this.removeEventListener("dragend",t)}),this.handle){let i=(o=>{this._lastDownTarget=o.target});this.addEventListener("mousedown",i,!0),this.$own(()=>this.removeEventListener("mousedown",i,!0))}},handleDragStart(e){if(this.handle){let t=this.querySelector(this.handle);if(!t||!this._lastDownTarget||!t.contains(this._lastDownTarget))return void e.preventDefault()}e.stopPropagation(),this.classList.add("dragging"),e.dataTransfer.setData("text/plain",this["dragged-id"]||""),e.dataTransfer.effectAllowed="move"},handleDragEnd(e){this.classList.remove("dragging"),this._lastDownTarget=null}});var ca=T({tag:"lc-droparea",style:!0,props:{_dropIndex:l.number({reactive:!1,defaultValue:-1}),onDropped:l.function(),"droparea-id":l.string(),orderable:!1,direction:"vertical"},connected(){this._dropIndex=-1;let e=this.handleDragOver.bind(this),t=this.handleDrop.bind(this),i=this.handleDragEnter.bind(this),o=this.handleDragLeave.bind(this);this.addEventListener("dragover",e),this.addEventListener("drop",t),this.addEventListener("dragenter",i),this.addEventListener("dragleave",o),this.$own(()=>{this.removeEventListener("dragover",e),this.removeEventListener("drop",t),this.removeEventListener("dragenter",i),this.removeEventListener("dragleave",o)})},handleDragOver(e){e.preventDefault(),e.dataTransfer.dropEffect="move",this.classList.add("over"),this.orderable&&!e._handledByOrderable?(e._handledByOrderable=!0,this._updateDropIndex(this.direction==="horizontal"?e.clientX:e.clientY)):this.orderable&&this._hideIndicator()},handleDrop(e){e.preventDefault(),e.stopPropagation(),this.classList.remove("over"),this._hideIndicator();let t=e.dataTransfer.getData("text/plain"),i=this["droparea-id"],o={draggedId:t,targetId:i,event:e,droparea:this,...this.orderable?{index:this._dropIndex}:{}};this.onDropped&&this.onDropped(o),this._dropIndex=-1},handleDragEnter(e){e.preventDefault(),this.classList.add("over")},handleDragLeave(e){e.relatedTarget&&this.contains(e.relatedTarget)||(this.classList.remove("over"),this._hideIndicator())},_getOrderableChildren(){return[...this.children].filter(e=>e.tagName!=="STYLE"&&!e.classList.contains("drop-indicator-line"))},_updateDropIndex(e){let t=this._getOrderableChildren(),i=this.direction==="horizontal",o=t.length;for(let c=0;c<t.length;c++){let d=t[c].getBoundingClientRect();if(i){let f=d.left+d.width/2;if(e<f){o=c;break}}else{let f=d.top+d.height/2;if(e<f){o=c;break}}}this._dropIndex=o;let s=this.getBoundingClientRect(),n;if(t.length===0)n=4;else if(o<t.length){let c=t[o].getBoundingClientRect();n=i?c.left-s.left:c.top-s.top}else{let d=t[t.length-1].getBoundingClientRect();n=i?d.right-s.left:d.bottom-s.top}let r=i?"--drop-indicator-x":"--drop-indicator-y";this.style.setProperty(r,`${n}px`),this.setAttribute("data-dropping","")},_hideIndicator(){this.removeAttribute("data-dropping"),this.style.removeProperty("--drop-indicator-y"),this.style.removeProperty("--drop-indicator-x")}});var da=T({tag:"lc-flex",style:!0,props:{direction:l.string({defaultValue:"row",enum:["row","column","row-reverse","column-reverse"]}),gap:l.string({enum:["none","xs","sm","md","lg","xl","2xl","3xl"]}),align:l.string({defaultValue:"stretch",enum:["start","center","end","stretch","baseline"]}),justify:l.string({defaultValue:"start",enum:["start","center","end","space-between","space-around","space-evenly"]}),wrap:l.string({defaultValue:"nowrap",enum:["wrap","nowrap","wrap-reverse"]})}});var Go=/^[a-z][a-z0-9-]*$/,tu=/stroke-width="[\d.]+"/g;var iu=({body:e,width:t,height:i},{solid:o=!1,bold:s=!1}={})=>{let n=e.replaceAll("currentColor","#000"),r=o?n.replaceAll('fill="none"','fill="#000"'):n,c=s?r.replace(tu,'stroke-width="2.5"'):r;return`data:image/svg+xml,${`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${t} ${i}">${c}</svg>`.replace(/\s+/g," ").replaceAll('"',"'").replaceAll("%","%25").replaceAll("#","%23").replaceAll("<","%3C").replaceAll(">","%3E")}`},ou=({body:e})=>e.includes('fill="none"'),su=({body:e})=>/stroke-width="[\d.]+"/.test(e),pa=(e,t,{solid:i=!1,bold:o=!1}={})=>{if(!Go.test(e)||i&&!ou(t)||o&&!su(t))return"";let s=`:where(.lc-icon,lc-icon)[name="${e}"]${i?"[solid]":""}${o?"[bold]":""}`,n=iu(t,{solid:i,bold:o});return i||o?`${s}{--lc-icon-mask:url("${n}")}`:`${s}{--lc-icon-mask:url("${n}");--lc-icon-paint:currentColor}`};var ua=e=>/^\d+$/.test(String(e))?`:where(.lc-icon,lc-icon)[size="${e}"]{--lc-icon-size:${e}px}`:"";var Xo=e=>typeof e=="string"&&Go.test(e),ma=new Map,Qo=new Set,fa=new Set,zt=null,Pi="",ha=e=>`@layer light-components {
${e}
}`,ga=()=>{let e=globalThis.document;return zt||!e||typeof CSSStyleSheet>"u"||(zt=new CSSStyleSheet,e.adoptedStyleSheets=[...e.adoptedStyleSheets,zt]),zt};var nu=e=>{if(fa.has(e))return;let t=ga();t&&(fa.add(e),Pi+=`${ua(e)}
`,t.replaceSync(ha(Pi)))},ru=e=>{let t=ma.get(e);return t||ma.set(e,t=rt.load?rt.load(e):Promise.resolve(null)),t},Jo=new Set,au=(e,t)=>{let i=globalThis.document;if(Jo.has(t)||!i||typeof getComputedStyle!="function"||typeof requestAnimationFrame!="function")return;let o=()=>requestAnimationFrame(()=>{!e.isConnected||e.name!==t||Jo.has(t)||rt.load||getComputedStyle(e).getPropertyValue("--lc-icon-mask").trim()===""&&(Jo.add(t),console.warn(`lc-icon "${t}" has no mask: no stylesheet on the page draws it and no icon loader is configured. In an app, write the name as a literal or list it in a module-level \`icons: [...]\` so the generation adds it.`))});i.readyState==="complete"?o():globalThis.addEventListener("load",o,{once:!0})},ba=(e,t)=>t?`${e}[${t}]`:e,ya=(e,t)=>["",...e?["solid"]:[],...t?["bold"]:[]],lu=async(e,t,i)=>{let o=await ru(e),s=ga();if(!o||!s)return;let n="";for(let r of ya(t,i)){let c=ba(e,r);if(Qo.has(c))continue;Qo.add(c);let d=pa(e,o,{solid:r==="solid",bold:r==="bold"});d&&(n+=`${d}
`)}n&&(Pi+=n,s.replaceSync(ha(Pi)))},va=T({tag:"lc-icon",style:!0,props:{name:l.string(),solid:l.boolean(),bold:l.boolean(),size:l.string(),color:l.string({enum:["primary","secondary","success","danger","warning","info","inverse"]})},getIcon(e,t=!1,i=!1){if(Xo(e)&&!rt.load&&au(this,e),!(!Xo(e)||!rt.load||ya(t,i).every(o=>Qo.has(ba(e,o)))))return _n(lu(e,t,i),"icon").then(()=>{this.isConnected&&this.$requestUpdate()},o=>console.error(`Error drawing icon: ${e}`,o))},willUpdate({changedProps:e}){if(this.applyNumericSize(),e.has("name")||e.has("solid")||e.has("bold"))return this.getIcon(this.name,this.solid,this.bold)},connected(){return this.applyNumericSize(),this.getIcon(this.name,this.solid,this.bold)},applyNumericSize(){this.size&&/^\d+$/.test(this.size)&&nu(this.size)},render(){return this.name&&!Xo(this.name)?this.name:null}});var xa=T({tag:"carlos-command-bar",style:!0,props:{items:l.array({defaultValue:[]}),notice:l.string({defaultValue:""}),variant:l.string({defaultValue:"bar",enum:["bar","band"]})},events:{command:l.object({id:l.string()})},_pick(e){e.disabled!==!0&&this.$emit("command",{id:e.id})},render(){let e=this.items.filter(i=>i.hidden!==!0),t=this.notice;return a`
      <div part="carlos-command-bar-bar" class=${t.length>0?"with-notice":""} role="toolbar">
        ${t.length>0?a`<div part="carlos-command-bar-notice">${t}</div>`:A}
        ${e.map(i=>a`
          <button
            type="button"
            part="carlos-command-bar-item"
            class=${i.primary===!0?"primary":i.active===!0?"active":""}
            aria-label=${i.long}
            aria-pressed=${i.active===!0?"true":A}
            ?disabled=${i.disabled===!0}
            @click=${()=>this._pick(i)}
          >
            <span part="carlos-command-bar-ring"><lc-icon name=${i.icon}></lc-icon></span>
            <span part="carlos-command-bar-label" class="short">${i.short}</span>
            <span part="carlos-command-bar-label" class="long">${i.long}</span>
          </button>
        `)}
      </div>
    `}});var $a=T({tag:"lc-card",extends:"lc-container",style:!0,props:{padding:l.string({defaultValue:"sm",enum:["none","xs","sm","md","lg"]}),borderWidth:l.string({defaultValue:"1",enum:["none","0","1","2","3"]}),borderStyle:l.string({defaultValue:"solid",enum:["solid","dashed","dotted"]}),shadow:l.string({defaultValue:"none",enum:["none","sm","md","lg"]}),hover:!1,gap:l.string({defaultValue:"md",enum:["none","xs","sm","md","lg","xl"]}),href:"",icon:l.string(),heading:l.string(),ariaLabel:l.string()},_click(e){if(!this.href)return;let t=e.composedPath(),i=this.querySelector(":scope > a[part~=lc-card-link]"),o=i?t.indexOf(i):-1;if(t.slice(0,o===-1?t.length:o).some(n=>n instanceof Element&&n.matches("button, a[href], lc-button, input, select, textarea, label, [role=button]")))return void e.preventDefault();Le.click(e)},render(){let e=a`
      ${this.heading||this.icon?a`<div part="lc-card-header lc-card-header-row">
              ${this.icon?a`<span part="lc-card-icon"><lc-icon name=${this.icon} size="14"></lc-icon></span>`:A}
              ${this.heading?a`<span part="lc-card-heading">${this.heading}</span>`:A}
              <span part="lc-card-header-spacer"></span>
              <div part="lc-card-actions"><slot name="actions"></slot></div>
            </div>`:a`<slot name="header" part="lc-card-header"></slot>`}
      <slot part="lc-card-body"><slot></slot></slot>

      <slot part="lc-card-footer" name="footer"></slot>
    `;return this.href?a`<a part="lc-card-link" href=${Le.href(this.href)} aria-label=${this.ariaLabel||A} @click=${t=>this._click(t)}>${e}</a>`:e}});var cu=/^#?([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i,ue=e=>{let t=String(e??"").trim().match(cu);if(!t)return{hex:"",alpha:null};let i=t[1].toLowerCase();i.length<=4&&(i=[...i].map(s=>s+s).join(""));let o=i.length===8?Math.round(parseInt(i.slice(6),16)/255*1e3)/1e3:null;return{hex:`#${i.slice(0,6)}`,alpha:o}},gt=(e,t,i)=>{let{hex:o}=ue(e);if(!o)return"";if(!i||t===null||t>=1)return o;let s=Math.max(0,Math.min(1,t));return`${o}${Math.round(s*255).toString(16).padStart(2,"0")}`},wa=(e,t)=>{let i=ue(e),o=ue(t);return i.hex!==""&&i.hex===o.hex&&(i.alpha??1)===(o.alpha??1)};var ka=T({mixins:[ve],tag:"lc-color-picker",style:!0,props:{value:"",alpha:!1,swatches:l.array({defaultValue:[]}),allowClear:!1,_draft:""},_commit(e,t){e!==this.value&&(this.value=e,this.$emit(t,{value:e}))},_locked(){return this.disabled||this.readonly},_onPicker(e){if(e.stopPropagation(),this._locked())return;let{alpha:t}=ue(this.value);this._commit(gt(e.target.value,t,this.alpha),e.type==="input"?"input":"change")},_onHexInput(e){if(e.stopPropagation(),this._locked())return;this._draft=e.target.value;let t=ue(this._draft);if(!t.hex)return;let{alpha:i}=ue(this.value);this._commit(gt(t.hex,t.alpha??i,this.alpha),"input")},_onHexDone(e){if(e instanceof KeyboardEvent&&e.key!=="Enter")return;e.stopPropagation();let t=ue(this._draft);if(t.hex){let{alpha:i}=ue(this.value);this._commit(gt(t.hex,t.alpha??i,this.alpha),"change")}this._draft=""},_onAlpha(e){if(e.stopPropagation(),this._locked())return;let{hex:t}=ue(this.value),i=Number(e.target.value);this._commit(gt(t||"#000000",i/100,!0),e.type==="input"?"input":"change")},_pickSwatch(e){if(this._locked())return;let t=ue(e);this._commit(gt(t.hex,t.alpha,this.alpha),"change")},_clear(){this._locked()||this._commit("","change")},render(){let{hex:e,alpha:t}=ue(this.value),i=Math.round((t??1)*100),o=this._draft||this.value,s=this._locked();return a`
      <div class="lc-color-picker-row">
        <span class="lc-color-picker-swatch" style="--lc-color-picker-value: ${e||"transparent"}; --lc-color-picker-opacity: ${t??1}">
          <input
            type="color"
            class="lc-color-picker-native"
            .value=${e||"#000000"}
            ?disabled=${s}
            aria-label=${G("lc-color-picker","pick")}
            @input=${this._onPicker}
            @change=${this._onPicker}
          />
        </span>
        <input
          type="text"
          class="lc-color-picker-hex"
          id=${this.getInputId()}
          name=${this.name||A}
          .value=${o}
          placeholder=${this.placeholder||"#000000"}
          ?disabled=${this.disabled}
          ?readonly=${this.readonly}
          ?required=${this.required}
          spellcheck="false"
          autocomplete="off"
          @input=${this._onHexInput}
          @blur=${this._onHexDone}
          @keydown=${this._onHexDone}
        />
        ${this.alpha?a`
            <input
              type="range"
              class="lc-color-picker-alpha"
              min="0"
              max="100"
              step="1"
              .value=${String(i)}
              ?disabled=${s}
              aria-label=${G("lc-color-picker","opacity")}
              @input=${this._onAlpha}
              @change=${this._onAlpha}
            />
            <span class="lc-color-picker-percent">${i}%</span>
          `:A}
        ${this.allowClear&&this.value?a`<button type="button" class="lc-color-picker-clear" aria-label=${G("lc-color-picker","clear")} ?disabled=${s} @click=${this._clear}><lc-icon name="x" size="12"></lc-icon></button>`:A}
      </div>
      ${this.swatches.length?a`
          <div class="lc-color-picker-swatches" role="listbox" aria-label=${G("lc-color-picker","swatches")}>
            ${this.swatches.map(n=>a`
              <button
                type="button"
                role="option"
                class="lc-color-picker-chip"
                aria-selected=${wa(n,this.value)?"true":"false"}
                aria-label=${n}
                style="--lc-color-picker-value: ${ue(n).hex||"transparent"}; --lc-color-picker-opacity: ${ue(n).alpha??1}"
                ?disabled=${s}
                @click=${()=>this._pickSwatch(n)}
              ></button>
            `)}
          </div>
        `:A}
    `}});var ji=({events:e="click",capture:t=!0,defer:i=!0}={})=>re({connected(){let o=Array.isArray(e)?e:[e],s=r=>{r.composedPath().includes(this)||this.onClickOutside?.(r)},n=()=>{if(!(typeof document>"u"))for(let r of o)document.addEventListener(r,s,{capture:t}),this.$own(()=>document.removeEventListener(r,s,{capture:t}))};if(i){let r=setTimeout(n,0);this.$own(()=>clearTimeout(r))}else n()}});var du=0,_a=!1,pu=e=>{if(e.key!=="Escape")return;let t=me.stack.value.at(-1);t?.dismissible&&(e.preventDefault(),e.stopPropagation(),t.dismiss?.())},Sa=()=>{document.body.style.overflow=me.stack.value.some(e=>e.lockScroll)?"hidden":""},me={stack:be([]),open(e,{dismiss:t,dismissible:i=!0,lockScroll:o=!1,restoreFocus:s=!0}={}){_a||(document.addEventListener("keydown",pu,!0),_a=!0);let n=document.activeElement,r=s&&n instanceof HTMLElement?n:null,c=`ov${du+=1}`;return me.stack.value=[...me.stack.value,{id:c,host:e,dismiss:t,dismissible:i,lockScroll:o,opener:r}],Sa(),c},close(e){let t=me.stack.value.find(i=>i.id===e);t&&(me.stack.value=me.stack.value.filter(i=>i.id!==e),Sa(),t.opener?.isConnected&&t.opener.focus())},isTop(e){return!!e&&me.stack.value.at(-1)?.id===e},closeTop(){me.close(me.stack.value.at(-1)?.id??null)}};var Oi=({prop:e="open",lockScroll:t=!1,restoreFocus:i=!0,dismissible:o}={})=>re({props:{_overlayId:l.string({attribute:!1,defaultValue:null})},updated({changedProps:s}){if(!s.has(e))return;let n=this;this[e]&&!this._overlayId?this._overlayId=me.open(this,{lockScroll:t,restoreFocus:i,dismissible:o??typeof n.onEscape=="function",dismiss:()=>n.onEscape?.()}):!this[e]&&this._overlayId&&(me.close(this._overlayId),this._overlayId=null)},disconnected(){this._overlayId&&(me.close(this._overlayId),this._overlayId=null)}});var uu=["top","bottom","left","right"],Di=(e,t="center")=>{let[i,o]=String(e??"").split("-"),s=uu.includes(i)?i:"bottom";return{side:s,align:o==="left"||o==="top"||o==="start"?"start":o==="right"||o==="bottom"||o==="end"?"end":s==="left"||s==="right"?"center":t}},Ta=(e,t,i,o)=>{let s=e+t>i?i-t-o:e;return s<o?o:s},Li=({trigger:e,floating:t,side:i,align:o,offset:s=0,viewport:n,gutter:r=8})=>{let c=(u,g,h)=>o==="center"?u+g/2-h/2:o==="end"?u+g-h:u,d=0,f=0;return i==="top"||i==="bottom"?(d=i==="bottom"?e.bottom+s:e.top-t.height-s,f=c(e.left,e.width,t.width)):(f=i==="right"?e.right+s:e.left-t.width-s,d=c(e.top,e.height,t.height)),{left:Ta(f,t.width,n.width,r),top:Ta(d,t.height,n.height,r)}};var Ri=re({mixins:[ji(),Oi()],props:{position:"bottom-left",open:!1,offset:4,_triggerElement:l.object({reactive:!1,defaultValue:null}),_reposition:l.object({reactive:!1,defaultValue:null})},connected(){this.open||(this.style.display="none"),this.$own(()=>this._stopPositionTracking())},_updatePosition(){let e=this._triggerElement;if(!e)return;let{side:t,align:i}=Di(this.position,"start"),{top:o,left:s}=Li({trigger:e.getBoundingClientRect(),floating:this.getBoundingClientRect(),side:t,align:i,offset:this.offset,viewport:{width:Te.width,height:Te.height}});this.style.top=`${o}px`,this.style.left=`${s}px`},_open(e){this.open||(this._triggerElement=e,this.open=!0,this.style.display="",this.setAttribute("data-open",""),this._startPositionTracking(),this.dispatchEvent(new CustomEvent("popover-open",{bubbles:!0})))},_close(){this.open&&(this.open=!1,this.style.display="none",this.removeAttribute("data-open"),this._stopPositionTracking(),this._triggerElement=null,this.dispatchEvent(new CustomEvent("popover-close",{bubbles:!0})))},close(){this._close()},toggle(e){this.open?this._close():this._open(e)},_startPositionTracking(){if(this._reposition)return;let e=()=>this._updatePosition(),t=Te.subscribe(()=>this._updatePosition());this._updatePosition(),globalThis.addEventListener("scroll",e,!0),this._reposition=()=>{globalThis.removeEventListener("scroll",e,!0),t()}},_stopPositionTracking(){this._reposition?.(),this._reposition=null},onEscape(){this._close()},onClickOutside(e){this.open&&(this._triggerElement&&e.composedPath().includes(this._triggerElement)||this._close())}});var bt=(e,t,i,{wrap:o=!1,orientation:s="vertical",homeEnd:n=!1}={})=>{if(i<=0)return null;if(n&&e==="Home")return t===0?null:0;if(n&&e==="End")return t===i-1?null:i-1;let r=s!=="horizontal",c=s!=="vertical",d=r&&e==="ArrowDown"||c&&e==="ArrowRight";if(!d&&!(r&&e==="ArrowUp"||c&&e==="ArrowLeft"))return null;if(t<0)return d?0:o?i-1:0;let u=d?1:-1,g=o?(t+u+i)%i:Math.min(i-1,Math.max(0,t+u));return g===t?null:g};var Ca=T({mixins:[Ri],style:!0,tag:"lc-dropdown",props:{autoClose:!0,items:l.array(),content:l.object({attribute:!1,defaultValue:null,hasChanged:()=>!1}),_slotContent:l.object({reactive:!1,defaultValue:null})},connected(){this.setAttribute("role","menu"),this._slotContent||(this._slotContent=[...this.childNodes]);let e=(s=>this._handleMenuClick(s)),t=(s=>this._handleKeydown(s)),i=()=>document.addEventListener("keydown",t,!0),o=()=>document.removeEventListener("keydown",t,!0);this.addEventListener("click",e),this.addEventListener("popover-open",i),this.addEventListener("popover-close",o),this.$own(()=>{this.removeEventListener("click",e),this.removeEventListener("popover-open",i),this.removeEventListener("popover-close",o),typeof document<"u"&&document.removeEventListener("keydown",t,!0)})},_rows(){return[...this.querySelectorAll("button.lc-dropdown-item:not([disabled]), [role=menuitem]:not([disabled])")]},_handleKeydown(e){if(!this.open||e.key!=="ArrowDown"&&e.key!=="ArrowUp")return;let t=this._rows();if(!t.length)return;e.preventDefault();let i=document.activeElement,o=i instanceof HTMLElement?t.indexOf(i):-1,s=bt(e.key,o,t.length,{wrap:!0});s!==null&&t[s].focus()},_handleMenuClick(e){if(!this.autoClose||this.items?.length)return;let i=e.target.closest("a, button");i&&!i.closest("[popovertarget]")&&this._close()},_pickItem(e,t){t.stopPropagation(),!e.disabled&&(e.onClick?.(t),this.autoClose&&!e.keepOpen&&this._close())},render(){if(this.content)return a`${this.content()}`;if(!this.items?.length)return a`${this._slotContent}`;let e=this.items.some(t=>t.checked!==void 0);return a`
      ${this.items.map(t=>t.divider?a`<hr />`:t.header!=null?a`<div class="dropdown-header">${t.header}</div>`:a`
          <button type="button"
            class="lc-dropdown-item ${t.danger?"is-danger":""}"
            role="menuitem"
            ?disabled=${t.disabled}
            @click=${i=>this._pickItem(t,i)}
          >
            ${e?a`<span class="lc-dropdown-check">${t.checked?a`<lc-icon name="check" size="12"></lc-icon>`:""}</span>`:""}
            ${t.icon?a`<lc-icon name=${t.icon} size="13"></lc-icon>`:""}
            <span class="lc-dropdown-label">${t.label}</span>
          </button>
        `)}
    `}});var Ma={sm:22,md:30,lg:40},Ea=T({tag:"lc-empty-state",style:!0,props:{icon:"",title:"",description:"",size:l.string({defaultValue:"md",enum:["sm","md","lg"]})},render(){return a`
      <div part="lc-empty-state-root" class="empty-state empty-state-${this.size}">
        ${this.icon?a`<div part="lc-empty-state-icon" class="empty-state-icon"><lc-icon name=${this.icon} size=${Ma[this.size]||Ma.md}></lc-icon></div>`:A}
        ${this.title?a`<div part="lc-empty-state-title" class="empty-state-title">${this.title}</div>`:A}
        ${this.description?a`<div part="lc-empty-state-description" class="empty-state-description">${this.description}</div>`:A}
        <div part="lc-empty-state-actions" class="empty-state-actions"><slot></slot></div>
      </div>
    `}});var Ia=T({tag:"lc-join",props:{orientation:l.string({defaultValue:"horizontal",enum:["horizontal","vertical"]})},style:!0});var Aa=T({tag:"lc-label",props:{for:l.string(),text:l.string(),required:!1,inline:!1},style:!0,render(){return a`
      <label class="label" for=${this.for||""}>${this.text}${this.required?a`<span class="label-required">*</span>`:""}</label>
    `}});var zi=e=>String(e).replace(/\[(\d+)\]/g,".$1").split(".").filter(t=>t!=="").map(t=>/^\d+$/.test(t)?Number(t):t),Zo=(e,t)=>{let i=e;for(let o of zi(t)){if(i==null||typeof i!="object")return;i=i[o]}return i},Pa=(e,t,i)=>{let o=zi(t);if(!o.length)return e;let s=e;for(let n=0;n<o.length-1;n++){let r=o[n],c=s[r];(c==null||typeof c!="object")&&(s[r]=typeof o[n+1]=="number"?[]:{}),s=s[r]}return s[o[o.length-1]]=i,e};var Ni=e=>zi(e).join("."),yt=new Map,ja={text:["lc-input"],number:["lc-input"],date:["lc-input"],"datetime-local":["lc-input"],time:["lc-input"],password:["lc-input"],tel:["lc-input"],email:["lc-input"],url:["lc-input"],color:["lc-color-picker"],"week-hours":["lc-week-hours"],textarea:["lc-textarea"],json:["lc-textarea"],select:["lc-select"],"multi-select":["lc-select"],checkbox:["lc-checkbox"],switch:["lc-checkbox"],file:["lc-file-upload"],files:["lc-file-upload"],object:["lc-accordion"],array:["lc-button"]},ee=(e,t)=>{yt.set(e,t)},Oa=e=>yt.get(e);var Da=e=>{let t=new Set,i=o=>{let s=o.cmsType||o.type,n=ja[s]??(yt.has(s)?[]:ja.text);for(let r of n)t.add(r);if(o.type==="object")for(let r of o.fields||[])i(r);if(o.type==="array"){o.itemField&&i(o.itemField);for(let r of o.itemFields||[])i(r)}};for(let o of e)i(o);return t},Fi=(e,t,i=()=>{},o=a)=>(yt.get(e.cmsType||e.type)||yt.get("text"))(e,t,i,o),$e=e=>{let t=e.detail;if(t&&typeof t=="object"){if("checked"in t)return t.checked;if("value"in t)return t.value}let i=e.target;return i?.type==="checkbox"?!!i.checked:i?.value},ts=e=>Array.isArray(e)?e.map(t=>({value:typeof t=="object"?t.value:t,label:typeof t=="object"?t.label:t,...typeof t=="object"&&typeof t.leading=="string"?{leading:t.leading}:{}})):[],mu=(e,t="")=>((i,o,s,n)=>n`
    <lc-input
      @input=${r=>s($e(r))}
      @change=${r=>s($e(r))}
      type=${e}
      name=${i.name}
      label=${i.label}
      value=${o??""}
      ?required=${i.required}
      ?disabled=${i.disabled}
      ?readonly=${i.readonly}
      placeholder=${i.placeholder||t}
      prefix=${i.prefix||""}
      inputmode=${i.inputmode||A}
      autocomplete=${i.autocomplete||A}
      autocapitalize=${i.autocapitalize||A}
      .min=${i.min??null}
      .max=${i.max??null}
      .step=${i.step??(e==="number"?"any":null)}
    ></lc-input>
  `);for(let[e,t]of[["text",""],["number",""],["date",""],["datetime-local",""],["time",""],["password",""],["tel",""],["email","email@example.com"],["url","https://"]])ee(e,mu(e,t));ee("color",(e,t,i,o)=>o`
  <lc-color-picker
    @input=${s=>i($e(s))}
    @change=${s=>i($e(s))}
    name=${e.name}
    value=${typeof t=="string"?t:""}
    ?required=${e.required}
    ?disabled=${e.disabled}
    ?readonly=${e.readonly}
    ?alpha=${!!e.alpha}
    ?allow-clear=${!e.required}
    .swatches=${ts(e.options).map(s=>String(s.value))}
  ></lc-color-picker>
`);ee("week-hours",(e,t,i,o)=>o`
  <lc-week-hours
    @change=${s=>i($e(s))}
    name=${e.name}
    label=${e.label}
    ?disabled=${e.disabled}
    .value=${Array.isArray(t)?t:[]}
  ></lc-week-hours>
`);ee("textarea",(e,t,i,o)=>o`
  <lc-textarea
    @input=${s=>i($e(s))}
    @change=${s=>i($e(s))}
    name=${e.name}
    label=${e.label}
    value=${t||""}
    ?required=${e.required}
    ?disabled=${e.disabled}
    ?readonly=${e.readonly}
    placeholder=${e.placeholder||""}
    rows=${e.rows||3}
  ></lc-textarea>
`);ee("select",(e,t,i,o)=>o`
  <lc-select
    @change=${s=>i($e(s))}
    name=${e.name}
    label=${e.label}
    ?searchable=${!!e.searchable}
    ?required=${e.required}
    ?disabled=${e.disabled}
    value=${t||""}
    placeholder=${e.placeholder||G("lc-select","placeholder")}
    .options=${ts(e.options)}
  ></lc-select>
`);ee("multi-select",(e,t,i,o)=>o`
  <lc-select
    @change=${s=>i($e(s))}
    name=${e.name}
    label=${e.label}
    multiple
    searchable
    .max=${Number(e.max)||0}
    placeholder=${e.placeholder||""}
    ?required=${e.required}
    ?disabled=${e.disabled}
    .value=${Array.isArray(t)?t:[]}
    .options=${ts(e.options)}
  ></lc-select>
`);var La=((e,t,i,o)=>o`
  <lc-checkbox
    @change=${s=>i($e(s))}
    name=${e.name}
    ?checked=${t===!0}
    ?disabled=${e.disabled}
    label=${e.checkboxLabel??`Enable ${e.label}`}
  ></lc-checkbox>
`);ee("checkbox",La);ee("switch",La);ee("file",(e,t,i,o)=>o`
  <lc-file-upload
    @change=${s=>i(s.detail?.value)}
    name=${e.name}
    accept=${e.accept||""}
    ?required=${e.required}
    ?disabled=${e.disabled}
    .maxSize=${e.maxSize??null}
    .value=${t??null}
  ></lc-file-upload>
`);ee("files",(e,t,i,o)=>o`
  <lc-file-upload
    @change=${s=>i(s.detail?.value)}
    name=${e.name}
    accept=${e.accept||""}
    multiple
    ?required=${e.required}
    ?disabled=${e.disabled}
    .maxSize=${e.maxSize??null}
    .value=${Array.isArray(t)?t:t==null?[]:[t]}
  ></lc-file-upload>
`);ee("json",(e,t,i,o)=>o`
  <lc-textarea
    @input=${s=>i($e(s))}
    @change=${s=>i($e(s))}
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
`);var es=(e,t,i,o,s)=>{let n=e.errors??{},r=n[Ni(t.name)],c={...t,errors:n};return r?s`
    <div class="form-field has-error">
      ${Fi(c,i,o,s)}
      <span class="form-error" role="alert">${r}</span>
    </div>
  `:Fi(c,i,o,s)};ee("object",(e,t,i,o)=>{let s=(e.fields||[]).map(n=>es(e,{...n,name:`${e.name}.${n.name}`},Zo(t,n.name),r=>i({...t&&typeof t=="object"?t:{},[n.name]:r}),o));return e.collapsible?o`
      <lc-accordion variant="bordered" class="lc-form-group-accordion">
        <div slot="title">${e.label||e.name}</div>
        <div class="lc-form-group-body">${s}</div>
      </lc-accordion>
    `:o`
    <fieldset class="lc-form-group">
      ${e.label?o`<legend>${e.label}</legend>`:""}
      ${s}
    </fieldset>
  `});ee("array",(e,t,i,o)=>{let s=Array.isArray(t)?t:[],n=e.itemFields||[],r=!n.length&&e.itemField?e.itemField:null,c=()=>r?r.defaultValue??null:Object.fromEntries(n.map(h=>[h.name,h.defaultValue??null])),d=(h,y)=>i(s.map((I,C)=>C===h?y:I)),f=(h,y)=>{let I=h+y;if(I<0||I>=s.length)return;let C=[...s];[C[h],C[I]]=[C[I],C[h]],i(C)},u=e.max!=null&&s.length>=Number(e.max),g=e.emptyLabel??G("lc-field","nothingYet");return o`
    <fieldset class="lc-form-list">
      ${e.label?o`<legend>${e.label}</legend>`:""}
      ${s.length===0&&g?o`<p class="lc-form-list-empty">${g}</p>`:""}
      ${s.map((h,y)=>o`
        <div class="lc-form-list-item">
          <div class="lc-form-list-fields">
            ${r?es(e,{...r,name:`${e.name}[${y}]`,label:r.label||""},h,I=>i(s.map((C,S)=>S===y?I:C)),o):n.map(I=>es(e,{...I,name:`${e.name}[${y}].${I.name}`},Zo(h,I.name),C=>d(y,{...h&&typeof h=="object"?h:{},[I.name]:C}),o))}
          </div>
          <div class="lc-form-list-actions">
            <lc-button size="xs" ghost icon="chevron-up" ?disabled=${y===0}
              @click=${()=>f(y,-1)}></lc-button>
            <lc-button size="xs" ghost icon="chevron-down" ?disabled=${y===s.length-1}
              @click=${()=>f(y,1)}></lc-button>
            <lc-button size="xs" ghost icon="x"
              @click=${()=>i(s.filter((I,C)=>C!==y))}></lc-button>
          </div>
        </div>
      `)}
      <div class="lc-form-list-add">
        <lc-button size="sm" ?disabled=${u||e.disabled}
          @click=${()=>i([...s,c()])}>${e.addLabel||`Add ${e.label||e.name}`}</lc-button>
        ${(e.actions||[]).map(h=>o`
          <lc-button size="sm" ghost icon=${h.icon||A} title=${h.title||h.label}
            ?disabled=${e.disabled}
            @click=${()=>h.onClick?.(s)}>${h.label}</lc-button>
        `)}
      </div>
    </fieldset>
  `});var fu=new Set(yt.keys()),Ra=e=>fu.has(e.cmsType||e.type);var Fa=null,Na=e=>{Fa=e},za=new Map,Va=e=>{let t=Fa,i=globalThis.customElements;if(t===null||i===void 0)return null;let o=e.filter(s=>i.get(s)===void 0);return o.length===0?null:Promise.all(o.map(s=>{let n=za.get(s);if(n!==void 0)return n;let r=t(s);return za.set(s,r),r})).then(()=>{})};var is="lc-form",Ba="lc-input, lc-select, lc-textarea, lc-checkbox, lc-switch, lc-file-upload",Ft=(e,t,i)=>{t.includes(".")||t.includes("[")?Pa(e,t,i):e[t]=i},Vi=e=>String(e).padStart(2,"0"),hu=/^\d{4}-\d{2}-\d{2}$/,gu=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/,qa=(e,t=!1)=>{if(typeof e=="string"){if(hu.test(e))return t?`${e}T00:00`:e;if(gu.test(e)&&!/[Zz]|[+-]\d{2}:?\d{2}$/.test(e))return t?e.slice(0,16):e.slice(0,10)}let i=new Date(e);if(Number.isNaN(i.getTime()))return e;let o=`${i.getFullYear()}-${Vi(i.getMonth()+1)}-${Vi(i.getDate())}`;return t?`${o}T${Vi(i.getHours())}:${Vi(i.getMinutes())}`:o},Ua=T({tag:"lc-form",style:!0,props:{fields:l.array({defaultValue:[]}),data:l.object({defaultValue:{}}),loading:!1,typeHandlers:l.object({attribute:!1,defaultValue:{}}),errors:l.object({defaultValue:{}}),layout:l.string({defaultValue:"grid",enum:["grid","stacked"]}),_options:l.object({attribute:!1,defaultValue:()=>({})}),_loads:l.object({reactive:!1,defaultValue:()=>new Map}),_refusing:l.boolean({reactive:!1,defaultValue:!1}),_pendingControls:l.boolean({reactive:!1,defaultValue:!1}),_controlLoad:l.number({reactive:!1,defaultValue:0})},events:{"field-change":l.object({name:l.string(),value:l.any(),values:l.object()}),"form-invalid":l.object({errors:l.object()}),"form-submit":l.object()},connected(){for(let i of this.fields||[])i.loadOptions&&this.loadFieldOptions(i);let e=i=>this._onControlEdit(i),t=i=>this._onControlInvalid(i);this.addEventListener("input",e,!0),this.addEventListener("change",e,!0),this.addEventListener("invalid",t,!0),this.$own(()=>{this.removeEventListener("input",e,!0),this.removeEventListener("change",e,!0),this.removeEventListener("invalid",t,!0)}),this._syncControls()},updated({changedProps:e}={changedProps:new Map}){e.has("fields")&&this._syncControls()},async _syncControls(){let e=++this._controlLoad,t=Va([...Da(this.fields||[])]);if(t===null){this._pendingControls&&(this._pendingControls=!1,this.$requestUpdate());return}this._pendingControls||(this._pendingControls=!0,this.$requestUpdate()),await t.catch(()=>{}),this._controlLoad===e&&(this._pendingControls=!1,this.$requestUpdate())},_onControlInvalid(e){let t=e.target,i=t?.getAttribute?.("name")||t?.name;if(!i)return;let o=this.getFieldConfig(i);o.name&&(this.errors={...this.errors,[i]:t.validationMessage||G(is,"required",{label:o.label||i})},!this._refusing&&(this._refusing=!0,queueMicrotask(()=>{this._refusing=!1,this.$emit("form-invalid",{errors:this.errors})})))},setErrors(e){this.errors=e?{...e}:{}},clearErrors(){this.errors={}},validate(){let e=this.collectFormData(),t={};for(let i of this.visibleFields()){if(!i.required)continue;let o=e[i.name];(o==null||o===""||Array.isArray(o)&&o.length===0)&&(t[i.name]=G(is,"required",{label:i.label||i.name}))}return t},submit(){let e=this.querySelector("form");return e?(e.requestSubmit(),Object.keys(this.errors).length===0):!1},getFormControls(){return this.querySelectorAll(`${Ba}, input, select, textarea`)},getFieldConfig(e){return this.fields.find(t=>t.name===e)||{}},isFieldVisible(e,t){let{visibleIf:i}=e;if(!i)return!0;let o=t??this.data;return typeof i=="function"?!!i(o):!!o[i]},visibleFields(){return(this.fields||[]).filter(e=>this.isFieldVisible(e))},_fieldChanged(e,t){this.data={...this.data,[e.name]:t},this.$emit("field-change",{name:e.name,value:t,values:this.data}),this._reloadDependents(e.name)},_reloadDependents(e){for(let t of this.fields||[]){let i=t.dependsOn;!i||!(Array.isArray(i)?i:[i]).includes(e)||(this.data[t.name]!==void 0&&this.data[t.name]!==""&&(this.data={...this.data,[t.name]:Array.isArray(this.data[t.name])?[]:""}),this.loadFieldOptions(t))}},async loadFieldOptions(e){if(!e.loadOptions)return;let t=(this._loads.get(e.name)??0)+1;this._loads.set(e.name,t);let i=this._options[e.name]?.options??[];this._options={...this._options,[e.name]:{loading:!0,options:i,error:""}};try{let o=await e.loadOptions(this.data);if(this._loads.get(e.name)!==t)return;this._options={...this._options,[e.name]:{loading:!1,options:o||[],error:""}}}catch(o){if(this._loads.get(e.name)!==t)return;this._options={...this._options,[e.name]:{loading:!1,options:[],error:o instanceof Error?o.message:G(is,"loadFailed")}}}},_withOptions(e,t){if(!e.loadOptions)return e;let i=this._options[e.name],o=i?.options??[],s=Array.isArray(t)?t:t===""||t==null?[]:[t],n=new Set(o.map(c=>typeof c=="object"?c.value:c)),r=s.filter(c=>!n.has(c)).map(c=>({value:c,label:String(c)}));return{...e,options:[...o,...r],disabled:e.disabled||!!i?.loading,...i?.error?{help:i.error}:{}}},collectFormData(){let e=this.getFormControls(),t={},i=new Set(this.visibleFields().map(o=>o.name));for(let o of this.fields||[])i.has(o.name)&&(o.cmsType||o.type==="object"||o.type==="array"||this.typeHandlers[o.type]?.render)&&this.data[o.name]!==void 0&&(t[o.name]=this.data[o.name]);return e.forEach(o=>{let s=o.closest(Ba);if(s&&s!==o)return;let n=o.getAttribute("name")||o.name;if(!n||!i.has(n))return;let r=o.tagName.toLowerCase(),c=this.getFieldConfig(n);if(r==="lc-checkbox"||r==="lc-switch"||o.type==="checkbox"){Ft(t,n,o.checked===!0);return}if(o.type==="number"||o.getAttribute("type")==="number"){let u=o.value;Ft(t,n,u!==""&&u!==null&&u!==void 0?parseFloat(String(u)):null);return}if(r==="lc-file-upload"){Ft(t,n,o.value??(c.type==="files"?[]:null));return}if(o.multiple||o.hasAttribute("multiple")||c.type==="multi-select"){let u=o.value;Ft(t,n,Array.isArray(u)?u:u&&u!==""?[u]:[]);return}let f=o.value;Ft(t,n,f===""||f===void 0?null:f)}),t},serialize(e){let t={...e};for(let i of this.fields||[]){let o=t[i.name];if(o!=null&&!(i.type==="file"||i.type==="files")){if(this.typeHandlers[i.type]){t[i.name]=this.typeHandlers[i.type].serialize?.(o,i)??o;continue}switch(i.type){case"json":if(typeof o=="string")try{t[i.name]=JSON.parse(o)}catch{}break;case"textarea":if(i.name.includes("json")||typeof i.defaultValue=="object")try{t[i.name]=JSON.parse(o)}catch{}break;case"number":typeof o=="string"&&(t[i.name]=o===""?null:parseFloat(o)||0);break;case"switch":case"checkbox":typeof o=="string"&&(t[i.name]=o==="true"||o==="1");break}}}return t},deserialize(e){let t={...e};for(let i of this.fields||[]){let o=t[i.name];if(o!==void 0){if(this.typeHandlers[i.type]){t[i.name]=this.typeHandlers[i.type].deserialize?.(o,i)??o;continue}switch(i.type){case"json":typeof o!="string"&&(t[i.name]=JSON.stringify(o,null,2));break;case"textarea":(Array.isArray(o)||typeof o=="object"&&o!==null)&&(t[i.name]=JSON.stringify(o,null,2));break;case"date":o&&(t[i.name]=qa(o));break;case"datetime-local":o&&(t[i.name]=qa(o,!0));break}}}return t},_onControlEdit(e){let t=e.target,i=t?.getAttribute?.("name")||t?.name;!i||!this.getFieldConfig(i).name||queueMicrotask(()=>this._announceEdit(i))},_announceEdit(e){if(!this.isConnected)return;let t=this.collectFormData()[e];t!==this.data[e]&&this._fieldChanged(this.getFieldConfig(e),t)},_handleSubmit(e){e.preventDefault(),e.stopPropagation();let t=this.validate();if(Object.keys(t).length){this.setErrors(t),this.$emit("form-invalid",{errors:t});return}this.errors={};let i=this.collectFormData(),o=this.serialize(i);this.$emit("form-submit",o)},renderField(e,t){let i=this.typeHandlers[e.type]?.render;if(i)return i(e,t,n=>this._fieldChanged(e,n));let s=e.type==="object"||e.type==="array"||!!(e.cmsType&&Oa(e.cmsType))?n=>this._fieldChanged(e,n):()=>queueMicrotask(()=>this._announceEdit(e.name));return Fi(e,t,s,a)},render(){let e=this.deserialize(this.data||{}),t=Object.fromEntries(Object.entries(this.errors).map(([i,o])=>[Ni(i),String(o)]));return a`
      <form @submit=${this._handleSubmit}>
        ${this._pendingControls?"":this.visibleFields().map(i=>{let o=e[i.name],s={...this._withOptions(i,o),errors:t},n=t[Ni(s.name)],r=s.help||s.description;return a`
            <div class="form-field ${s.class||""} ${n?"has-error":""}">
              ${s.label&&!Ra(s)?a`<lc-label text=${s.label} ?required=${s.required}></lc-label>`:""}
              ${this.renderField(s,o)}
              ${r?a`<small class="form-hint">${r}</small>`:""}
              ${n?a`<span class="form-error" role="alert">${n}</span>`:""}
            </div>
          `})}
        <slot></slot>
      </form>
    `}});var Wa=T({mixins:[ve],tag:"lc-input",props:{type:l.string({defaultValue:"text",enum:["text","email","tel","url","search","password","number","date","datetime-local","time","month","week","color"]}),inputmode:l.string(),min:l.any({defaultValue:null}),max:l.any({defaultValue:null}),step:l.any({defaultValue:null}),prefix:"",ariaLabel:l.string()},style:!0,handleInput(e){e.stopPropagation(),this.value=e.target.value,this.$emit("input",{value:this.value})},handleChange(e){e.stopPropagation(),this.value=e.target.value,this.$emit("change",{value:this.value})},render(){let e=this.getInputId(),t=a`<input
        id=${e}
        name=${this.name||this.id||A}
        class="input"
        type=${this.type}
        aria-label=${this.label?A:this.ariaLabel||A}
        inputmode=${this.inputmode||A}
        autocomplete=${this.autocomplete||A}
        autocapitalize=${this.autocapitalize||A}
        .value=${this.value??""}
        placeholder=${this.placeholder}
        min=${this.min??A}
        max=${this.max??A}
        step=${this.step??A}
        ?disabled=${this.disabled}
        ?readonly=${this.readonly}
        ?required=${this.required}
        @input=${this.handleInput.bind(this)}
        @change=${this.handleChange.bind(this)}
      />`;return a`
      ${this.label?a`<lc-label for=${e} text=${this.label} ?required=${this.required}></lc-label>`:""}
      ${this.prefix?a`<span class="input-affixed" style=${`--lc-input-prefix-chars:${[...this.prefix].length}`}><span class="input-prefix" aria-hidden="true">${this.prefix}</span>${t}</span>`:t}
    `}});var Ha=T({tag:"lc-media-card",style:!0,props:{src:l.string(),alt:l.string(),aspect:"4/5",scrim:!0,closable:!1,_hasBody:l.boolean({attribute:!1})},events:{close:l.object({})},_onBodyChange(e){let t=e.target;this._hasBody=[...t.childNodes].some(i=>i.nodeType===Node.ELEMENT_NODE||(i.textContent??"").trim()!=="")},_close(e){e.stopPropagation(),this.$emit("close",{})},render(){return a`
      <div part="lc-media-card-media" class="media" style="aspect-ratio:${this.aspect}">
        ${this.src?a`<img part="lc-media-card-image" src=${this.src} alt=${this.alt||""} loading="lazy" />`:A}
        ${this.scrim?a`<div part="lc-media-card-scrim" class="scrim"></div>`:A}
        <div part="lc-media-card-top" class="top"><slot name="top"></slot></div>
        ${this.closable?a`<button
              type="button"
              part="lc-media-card-close"
              class="close"
              aria-label=${G("lc-media-card","close",{label:this.alt})}
              @click=${this._close}
            ><lc-icon name="x" size="xs"></lc-icon></button>`:A}
        <div part="lc-media-card-bottom" class="bottom"><slot name="bottom"></slot></div>
      </div>
      <div part="lc-media-card-body" class="body" ?hidden=${!this._hasBody}><slot @slotchange=${e=>this._onBodyChange(e)}></slot></div>
    `}});var Ka=T({mixins:[Oi({dismissible:!1,restoreFocus:!1})],tag:"lc-modal",props:{open:!1,closeOnEscape:!0,closeOnBackdropClick:!0,size:l.string({defaultValue:"md",enum:["sm","md","lg","xl"]}),variant:l.string({defaultValue:"default",enum:["default","media","sheet"]}),caption:"",dialog:l.object({reactive:!1,defaultValue:null})},style:!0,firstUpdated(){let e=this.querySelector("dialog");if(this.dialog=e,!!e){e.addEventListener("close",()=>{e.open||!this.open||(this.open=!1,this.$emit("modal-close",{returnValue:e.returnValue}))}),e.addEventListener("cancel",t=>{this.closeOnEscape?this.$emit("modal-cancel"):t.preventDefault()}),e.addEventListener("click",t=>{if(this.closeOnBackdropClick&&t.target===e){let i=e.getBoundingClientRect();i.top<=t.clientY&&t.clientY<=i.top+i.height&&i.left<=t.clientX&&t.clientX<=i.left+i.width||this.close()}});for(let t of this.querySelectorAll("[data-close]"))t.addEventListener("click",()=>this.close())}},updated({changedProps:e}){e.has("open")&&this.dialog&&(this.open&&!this.dialog.open?this.showModal():!this.open&&this.dialog.open&&this.dialog.close())},showModal(){this.dialog&&!this.dialog.open&&(this.dialog.showModal(),this.open=!0,this.$emit("modal-open"))},show(){this.dialog&&!this.dialog.open&&(this.dialog.show(),this.open=!0,this.$emit("modal-open"))},close(e){this.dialog?.open&&(this.dialog.close(e),this.open=!1,this.$emit("modal-close",{returnValue:this.dialog.returnValue}))},render(){return a`
      <slot name="trigger" @click=${this.showModal.bind(this)}></slot>
      <dialog part="lc-modal-dialog">
        <div part="lc-modal-header" class="modal-header">
          <slot name="header"></slot>
          <button type="button"
            part="lc-modal-close-button"
            class="modal-close-button"
            @click=${()=>this.close()}
            aria-label=${G("lc-modal","close")}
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
        ${this.caption?a`<div part="lc-modal-caption">${this.caption}</div>`:""}
      </dialog>
    `}});var bu=350,yu=45,Ya=T({mixins:[ve],tag:"lc-number-input",props:{_holdTimer:l.object({reactive:!1,defaultValue:null}),value:l.number({defaultValue:null}),min:l.number({defaultValue:null}),max:l.number({defaultValue:null}),step:1,showButtons:!0,stepper:!1,unit:"",display:"",editing:!1},style:!0,handleInput(e){e.stopPropagation();let t=e.target.value;this.value=t===""?null:parseFloat(t),this.$emit("input",{value:this.value})},handleChange(e){e.stopPropagation();let t=e.target.value;this.value=t===""?null:parseFloat(t),this.$emit("change",{value:this.value})},nudge(e){if(this.disabled||this.readonly)return;let t=(this.value||0)+e;this.min!==null&&(t=Math.max(this.min,t)),this.max!==null&&(t=Math.min(this.max,t)),t=Number(t.toFixed(10)),t!==this.value&&(this.value=t,this.$emit("change",{value:this.value}))},increment(){this.nudge(this.step)},decrement(){this.nudge(-this.step)},_holdStart(e){if(this.disabled||this.readonly)return;let t=0,i=()=>{t+=1;let o=t<8?1:t<16?4:10;this.nudge(e*this.step*o),this._holdTimer=setTimeout(i,Math.max(yu,200-t*12))};this._holdTimer=setTimeout(i,bu)},_holdStop(){this._holdTimer&&clearTimeout(this._holdTimer),this._holdTimer=null},disconnected(){this._holdStop()},_startEdit(){this.disabled||this.readonly||this.display||(this.editing=!0)},_commitEdit(e){this.editing=!1;let t=parseFloat(e);if(Number.isNaN(t))return;let i=t;this.min!==null&&(i=Math.max(this.min,i)),this.max!==null&&(i=Math.min(this.max,i)),i=Number(i.toFixed(10)),i!==this.value&&(this.value=i,this.$emit("change",{value:this.value}))},updated({changedProps:e}){if(e.has("editing")&&this.editing){let t=this.querySelector(".stepper-edit");t&&(t.focus(),t.select?.())}},_renderStepper(){let e=this.value??0,t=this.min!==null&&e<=this.min,i=this.max!==null&&e>=this.max;return a`
      <div class="stepper-row">
        ${this.label?a`<span class="stepper-label">${this.label}</span>`:""}
        <div class="stepper-controls">
          <button
            type="button"
            class="stepper-button"
            aria-label=${G("lc-number-input","lower",{label:this.label})}
            ?disabled=${this.disabled||this.readonly||t}
            @click=${this.decrement}
            @pointerdown=${()=>this._holdStart(-1)}
            @pointerup=${()=>this._holdStop()}
            @pointerleave=${()=>this._holdStop()}
            @pointercancel=${()=>this._holdStop()}
          >
            <lc-icon name="minus" size="18"></lc-icon>
          </button>
          <span class="stepper-value" role="status">
            ${this.editing?a`<input
                  class="stepper-edit"
                  type="number"
                  inputmode="decimal"
                  style="width:5ch;font:inherit;color:inherit;text-align:center;background:transparent;border:none;outline:none;padding:0"
                  .value=${this.value==null?"":String(this.value)}
                  step=${this.step}
                  min=${this.min===null?A:this.min}
                  max=${this.max===null?A:this.max}
                  @keydown=${o=>{o.key==="Enter"&&o.target.blur()}}
                  @change=${o=>this._commitEdit(o.target.value)}
                  @blur=${o=>this._commitEdit(o.target.value)}
                />`:this.display?this.display:a`<button
                    type="button"
                    class="stepper-read"
                    style="font:inherit;color:inherit;background:transparent;border:none;padding:0;cursor:text"
                    aria-label=${G("lc-number-input","edit",{label:this.label})}
                    ?disabled=${this.disabled||this.readonly}
                    @click=${()=>this._startEdit()}
                  >${this.value}${this.unit?a`<span class="stepper-unit">${this.unit}</span>`:""}</button>`}
          </span>
          <button
            type="button"
            class="stepper-button"
            aria-label=${G("lc-number-input","raise",{label:this.label})}
            ?disabled=${this.disabled||this.readonly||i}
            @click=${this.increment}
            @pointerdown=${()=>this._holdStart(1)}
            @pointerup=${()=>this._holdStop()}
            @pointerleave=${()=>this._holdStop()}
            @pointercancel=${()=>this._holdStop()}
          >
            <lc-icon name="plus" size="18"></lc-icon>
          </button>
        </div>
      </div>
    `},render(){let e=this.name?a`<input type="hidden" name=${this.name} .value=${this.value==null?"":String(this.value)} />`:A;return this.stepper?a`${this._renderStepper()}${e}`:a`
      <div class="number-input-wrapper">
        <input
          type="number"
          class="number-input"
          .value=${this.value==null?"":String(this.value)}
          placeholder=${this.placeholder}
          step=${this.step}
          min=${this.min===null?A:this.min}
          max=${this.max===null?A:this.max}
          ?disabled=${this.disabled}
          ?readonly=${this.readonly}
          ?required=${this.required}
          @input=${this.handleInput.bind(this)}
          @change=${this.handleChange.bind(this)}
        />
        ${this.showButtons?a`
              <div class="number-input-buttons">
                <button
                  type="button"
                  class="number-input-button increment"
                  ?disabled=${this.disabled||this.readonly}
                  @click=${this.increment}
                  tabindex="-1"
                >
                  <lc-icon name="chevron-up"></lc-icon>
                </button>
                <button
                  type="button"
                  class="number-input-button decrement"
                  ?disabled=${this.disabled||this.readonly}
                  @click=${this.decrement}
                  tabindex="-1"
                >
                  <lc-icon name="chevron-down"></lc-icon>
                </button>
              </div>
            `:""}
        ${e}
      </div>
    `}});var Ga=T({mixins:[Ri],tag:"lc-popover",style:!0,props:{arrow:!0}});var Xa=T({tag:"lc-progress-bar",props:{value:0,max:100,variant:l.string({defaultValue:"default",enum:["default","success","danger","warning","info"]}),size:l.string({defaultValue:"md",enum:["sm","md","lg"]}),showLabel:!1,striped:!1,animated:!1},style:!0,getPercentage(){return Math.min(100,Math.max(0,this.value/this.max*100))},render(){let e=this.getPercentage();return a`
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
            ${this.showLabel?a`<span part="lc-progress-bar-label" class="progress-label"
                  >${Math.round(e)}%</span
                >`:""}
          </div>
        </div>
      </div>
    `}});var Ja=T({tag:"lc-segmented",props:{options:l.array({defaultValue:[]}),value:"",values:l.array({defaultValue:[]}),multiple:!1,disabled:!1,size:l.string({defaultValue:"md",enum:["sm","md","lg"]}),block:!1,scrollable:!1,name:"",label:""},style:!0,events:{change:l.object({value:l.string(),values:l.array()})},_options(){return this.options.map(e=>typeof e=="object"?e:{value:e,label:e})},_isOn(e){return this.multiple?(this.values||[]).includes(e):e===this.value},_pick(e){if(!this.disabled){if(this.multiple)return this._toggle(e);e!==this.value&&(this.value=e,this.$emit("change",{value:e}))}},_toggle(e){let t=new Set(this.values||[]);t.has(e)?t.delete(e):t.add(e);let i=this._options().map(s=>s.value),o=[...i.filter(s=>t.has(s)),...[...t].filter(s=>!i.includes(s))];this.values=o,this.$emit("change",{value:e,values:o})},render(){let e=this._options(),t=this.multiple;return a`
      <div class="segmented-track" role=${t?"group":"radiogroup"} aria-label=${this.label||A} aria-disabled=${this.disabled?"true":"false"}>
        ${e.map(i=>{let o=this._isOn(i.value);return a`
          <button
            type="button"
            role=${t?A:"radio"}
            aria-checked=${t?A:o?"true":"false"}
            aria-pressed=${t?o?"true":"false":A}
            class="segmented-option${o?" is-selected":""}"
            ?disabled=${this.disabled}
            @click=${()=>this._pick(i.value)}
            aria-label=${i.icon?String(i.label??i.value):A}
            title=${i.icon?String(i.label??i.value):A}
          >${i.icon?a`<lc-icon name=${i.icon} size="14"></lc-icon>`:i.label??i.value}${i.count?a`<span class="segmented-count">${i.count}</span>`:A}</button>`})}
      </div>`}});var Qa=T({tag:"lc-sidebar-section",style:!0,props:{label:"",count:l.number({defaultValue:null}),collapsed:!1,fill:!1,static:l.boolean(),icon:"",size:l.string({defaultValue:"sm",enum:["sm","md"]})},events:{toggle:l.object({collapsed:l.boolean()})},render(){let e=this.size==="md"?"16":"11",t=a`
      ${this.icon?a`<lc-icon name=${this.icon} size=${e}></lc-icon>`:""}
      <span part="lc-sidebar-section-label">${this.label}</span>
      ${this.count!=null?a`<lc-badge size="xs">${this.count}</lc-badge>`:""}
    `;return a`
      <div part="lc-sidebar-section-header">
        ${this.static?a`<div part="lc-sidebar-section-heading">${t}</div>`:a`<button type="button" part="lc-sidebar-section-toggle"
                @click=${()=>this.$emit("toggle",{collapsed:!this.collapsed})}>
                <lc-icon name=${this.collapsed?"chevron-right":"chevron-down"} size=${this.size==="md"?"14":"10"} part="lc-sidebar-section-chevron"></lc-icon>
                ${t}
              </button>`}
        <div part="lc-sidebar-section-actions" @click=${i=>i.stopPropagation()}>
          <slot name="actions"></slot>
        </div>
      </div>
      <div part="lc-sidebar-section-body" ?hidden=${this.collapsed&&!this.static}>
        <slot></slot>
      </div>
    `}});var Za=T({mixins:[ve],tag:"lc-slider",props:{_dragging:l.boolean({reactive:!1,defaultValue:!1}),value:50,min:0,max:100,step:1,variant:l.string({defaultValue:"primary",enum:["primary","secondary","success","warning","error"]}),nofill:!1,steppers:!1},style:!0,willUpdate(){let e=Math.min(this.max,Math.max(this.min,this.value));e!==this.value&&(this.value=e)},firstUpdated(){this._syncInput(!0),this._syncFill()},updated(){this._syncInput(!1),this._syncFill()},_syncFill(){let e=this.max>this.min?(this.value-this.min)/(this.max-this.min)*100:0;this.style.setProperty("--lc-slider-fill",`${e}%`)},_syncInput(e){if(this._dragging&&!e)return;let t=this.querySelector("input.slider"),i=this.value.toString();t&&t.value!==i&&(t.value=i)},_endDrag(){this._dragging=!1,this._syncInput(!0)},_commit(e,t){e.stopPropagation(),this.value=parseFloat(e.target.value),this.$emit(t,{value:this.value})},_nudge(e){let t=(String(this.step).split(".")[1]??"").length,i=this.value+e*this.step,o=Math.min(this.max,Math.max(this.min,Number(i.toFixed(t))));o!==this.value&&(this.value=o,this.$emit("input",{value:this.value}),this.$emit("change",{value:this.value}))},_stepper(e,t,i){let o=e<0?this.value<=this.min:this.value>=this.max;return a`
      <button
        type="button"
        class="slider-step"
        aria-label=${t}
        ?disabled=${this.disabled||o}
        @click=${()=>this._nudge(e)}
      >${i}</button>`},render(){let e=a`
      <input
        type="range"
        class="slider${this.nofill?" slider-nofill":""}"
        id=${this.getInputId()}
        min=${this.min}
        max=${this.max}
        step=${this.step}
        ?disabled=${this.disabled}
        ?required=${this.required}
        name=${this.name}
        aria-label=${this.label||this.name||G("lc-slider","label")}
        @pointerdown=${()=>this._dragging=!0}
        @pointerup=${()=>this._endDrag()}
        @pointercancel=${()=>this._endDrag()}
        @blur=${()=>this._endDrag()}
        @input=${t=>this._commit(t,"input")}
        @change=${t=>this._commit(t,"change")}
      />`;return this.steppers?a`
      <div class="slider-row">
        ${this._stepper(-1,"Decrease","\u2212")}
        ${e}
        ${this._stepper(1,"Increase","+")}
      </div>`:e}});var el=T({mixins:[Ai({handle:"[part~=lc-split-pane-divider]",enabled:"resizable"})],tag:"lc-split-pane",props:{direction:"horizontal",initialSize:"50%",minSize:l.string(),maxSize:l.string(),minSecondary:"50px",primarySize:l.string({sync:"local",scope:"storageKey"}),dividerSize:2,storageKey:l.string(),resizable:!1,_primaryPanel:l.object({reactive:!1,defaultValue:null}),_secondaryPanel:l.object({reactive:!1,defaultValue:null}),_start:l.object({reactive:!1,defaultValue:null})},extends:"lc-flex",style:!0,connected(){this.primarySize||(this.primarySize=this.initialSize)},firstUpdated(){let e=this;this._primaryPanel=e.querySelector('[part="lc-split-pane-primary"]'),this._secondaryPanel=e.querySelector('[part="lc-split-pane-secondary"]')},_parseSize(e){if(!e)return null;let t=String(e).match(/^([\d.]+)(px|%)?$/);return t?{value:parseFloat(t[1]),unit:t[2]||"%"}:null},_toPixels(e,t){let i=this._parseSize(e);return i?i.unit==="px"?i.value:i.value/100*t:null},onDragStart(){let e=this.getBoundingClientRect(),t=this.direction==="horizontal"?e.width:e.height;this._start={containerSize:t,primaryPx:this._toPixels(this.primarySize,t)??0}},onDragMove({dx:e,dy:t}){let i=this._start;if(!i)return;let o=this.direction==="horizontal"?e:t,s=i.primaryPx+o,n=this._toPixels(this.minSize,i.containerSize),r=this._toPixels(this.maxSize,i.containerSize);n!==null&&(s=Math.max(n,s)),r!==null&&(s=Math.min(r,s)),s=Math.min(s,i.containerSize-(this._toPixels(this.minSecondary,i.containerSize)??50)),this._primaryPanel&&this._secondaryPanel&&(this._primaryPanel.style.flexBasis=`${s}px`,this._secondaryPanel.style.flexBasis=`${i.containerSize-s}px`),this.primarySize=`${s}px`},onDragEnd(){this._start=null},render(){let e=this._parseSize(this.primarySize),t=e?`flex-basis: ${e.value}${e.unit}`:"flex-basis: 50%";return a`<slot name="primary" part="lc-split-pane-primary" style="${t}"></slot>
      <div part="lc-split-pane-divider" style="--divider-size: ${this.dividerSize}px"></div>
      <slot part="lc-split-pane-secondary" name="secondary"></slot>`}});var tl=["aria-label","aria-labelledby","aria-describedby"],il=T({tag:"lc-switch",props:{checked:!1,disabled:!1,name:"",value:"on",label:"",size:l.string({defaultValue:"md",enum:["xs","sm","md","lg","xl"]}),variant:l.string({defaultValue:"primary",enum:["primary","secondary","success","warning","error"]}),_ariaWatch:l.object({reactive:!1,attribute:!1,defaultValue:null})},style:!0,connected(){let e=new MutationObserver(()=>this._forwardAria());e.observe(this,{attributes:!0,attributeFilter:tl}),this._ariaWatch=e,this.$own(()=>e.disconnect())},updated(){this._forwardAria()},_forwardAria(){let e=this.querySelector("input.switch-native");if(e instanceof HTMLElement)for(let t of tl){let i=this.getAttribute(t);i===null?e.removeAttribute(t):e.setAttribute(t,i)}},handleChange(e){e.stopPropagation(),this.checked=e.target.checked,this.$emit("change",{checked:this.checked}),this.$emit("input",{checked:this.checked})},render(){return a`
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
        ${this.label?a`<span class="switch-label">${this.label}</span>`:""}
      </label>
    `}});var vu="lc-tabs",ol=T({tag:"lc-tabs",props:{_tabsBaseId:l.string({reactive:!1,defaultValue:""}),_raf:l.number({reactive:!1,defaultValue:0}),_suppressClick:l.boolean({attribute:!1,defaultValue:!1,reactive:!1}),activeTab:0,tabs:l.array({attribute:!1,defaultValue:[],itemType:{id:l.string(),label:l.string(),icon:l.string(),badge:l.string(),closable:l.boolean(),disabled:l.boolean()}}),variant:l.string({defaultValue:"default",enum:["default","pills","underline"]}),vertical:l.boolean(),responsive:l.boolean(),reorderable:!1,fullWidth:!1},events:{"tab-change":l.number(),"tab-close":l.object(),"tab-reorder":l.object()},style:!0,connected(){this.$own(()=>{this._raf&&cancelAnimationFrame(this._raf),this._raf=0})},updated({changedProps:e}){e.has("activeTab")&&this.updateActivePanels(),e.has("tabs")&&(this._listenTabSlot(),this.updateActivePanels(),this.equalizeTabWidths())},firstUpdated(){this.querySelector("slot[name=panel]")?.addEventListener("slotchange",()=>{this.updateActivePanels()}),this._listenTabSlot(),this.updateActivePanels(),this.equalizeTabWidths(),this.addEventListener("keydown",t=>{if(!(t instanceof KeyboardEvent))return;let i=this._tabEls();if(!i.length)return;let s=t.composedPath()[0].matches?.("input, textarea, select, [contenteditable]"),n=t.composedPath(),r=i.find(f=>n.includes(f));if(s||!r)return;let c=i.indexOf(r);if((t.key==="Delete"||t.key==="Backspace")&&this._isClosable(r)){t.preventDefault(),this._emitClose(c);return}if(this.reorderable&&t.altKey&&["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(t.key)){let f=this._reorderStep(t.key);if(f===0)return;let u=c+f;if(u<0||u>=i.length)return;t.preventDefault(),this._emitReorder(c,u);return}if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"].includes(t.key))return;t.preventDefault();let d=bt(t.key,this.activeTab,i.length,{wrap:!0,homeEnd:!0,orientation:this.vertical?"vertical":"horizontal"});d!==null&&(this.activeTab=d,this.updateActivePanels(),i[d].focus(),this.$emit("tab-change",d))})},_listenTabSlot(){let e=this.querySelector("slot[name=tab]");!e||e.dataset.lcTabsWired||(e.dataset.lcTabsWired="1",e.addEventListener("slotchange",()=>{this.updateActivePanels(),this.equalizeTabWidths()}))},_tabEls(){if(this.tabs.length)return[...this.querySelectorAll("[data-lc-tab]")];let t=this.querySelector("slot[name=tab]");return t?[...t.children]:[]},_tabFromNode(e){if(!(e instanceof Element))return null;let t=e.closest("[part~=lc-tabs-item]");if(t)return t.querySelector("[data-lc-tab]");let i=e.closest("[data-lc-tab], [slot=tab]");return i instanceof HTMLElement?i:null},_indexFromPath(e,t){for(let i of e){let o=this._tabFromNode(i);if(o&&t.includes(o))return t.indexOf(o)}return-1},_isClosable(e){return e.hasAttribute("closable")},_tabId(e,t){return e.hasAttribute("data-lc-tab")?this.tabs[t]?.id??null:e.dataset.lcId||null},_emitClose(e){let t=this._tabEls()[e];t&&this.$emit("tab-close",{index:e,id:this._tabId(t,e)})},_emitReorder(e,t){let i=this._tabEls();!i[e]||!i[t]||this.$emit("tab-reorder",{from:e,to:t,fromId:this._tabId(i[e],e),toId:this._tabId(i[t],t)})},_reorderStep(e){return this.vertical?e==="ArrowUp"?-1:e==="ArrowDown"?1:0:e==="ArrowLeft"?-1:e==="ArrowRight"?1:0},equalizeTabWidths(){let e=this._tabEls();e.length&&(e.forEach(t=>{t.style.minWidth=""}),!this.fullWidth&&(this._raf&&cancelAnimationFrame(this._raf),this._raf=requestAnimationFrame(()=>{this._raf=0;let t=0;e.forEach(i=>{let o=i.getBoundingClientRect().width;o>t&&(t=o)}),!(t<=0)&&e.forEach(i=>{i.style.minWidth=`${t}px`})})))},updateActivePanels(){let e=this.querySelector("slot[name=panel]");if(!e)return;let t=[...e.children],i=this._tabEls();this._tabsBaseId||(this._tabsBaseId=this.id||Fn("lc-tabs-"));let o=this._tabsBaseId;i.forEach((s,n)=>{let r=`${o}-tab-${n}`,c=`${o}-panel-${n}`;if(!s.hasAttribute("data-lc-tab")&&!s.dataset.lcId){let d=s.getAttribute("value")??s.getAttribute("data-id");d&&(s.dataset.lcId=d)}s.setAttribute("role","tab"),s.setAttribute("id",r),s.setAttribute("aria-selected",n===this.activeTab?"true":"false"),s.setAttribute("tabindex",n===this.activeTab?"0":"-1"),t[n]&&s.setAttribute("aria-controls",c),n===this.activeTab?s.setAttribute("active",""):s.removeAttribute("active")}),t.forEach((s,n)=>{let r=`${o}-panel-${n}`,c=`${o}-tab-${n}`;s.setAttribute("role","tabpanel"),s.setAttribute("id",r),i[n]&&s.setAttribute("aria-labelledby",c),t.length>1&&(n===this.activeTab?s.removeAttribute("hide"):s.setAttribute("hide",""))})},selectTab(e){let t=this._tabEls(),i=this._indexFromPath(e.composedPath(),t);if(i===-1)return;if(this._suppressClick){this._suppressClick=!1;return}let o=t[i];o.hasAttribute("disabled")||o.disabled||i!==this.activeTab&&(this.activeTab=i,this.updateActivePanels(),this.$emit("tab-change",i))},_onTabListClick(e){let t=e.composedPath().find(i=>i instanceof Element&&i.matches?.("[part~=lc-tabs-close]"));if(t){e.preventDefault(),e.stopPropagation();let i=this._tabEls(),o=t instanceof Element?this._tabFromNode(t):null,s=o?i.indexOf(o):-1;s!==-1&&this._emitClose(s);return}this.selectTab(e)},_onAuxClick(e){if(e.button!==1)return;let t=this._tabEls(),i=this._indexFromPath(e.composedPath(),t);i===-1||!this._isClosable(t[i])||(e.preventDefault(),this._emitClose(i))},_onPointerDown(e){if(!this.reorderable||e.button!==0)return;let t=e.composedPath();if(t.some(h=>h instanceof Element&&h.matches?.("[part~=lc-tabs-close]")))return;let i=this._tabEls(),o=this._indexFromPath(t,i);if(o===-1)return;let s=i[o],n=s.closest("[part~=lc-tabs-item]")??s,r=e.clientX,c=e.clientY,d=null,f=!1,u=h=>{let y=h.clientX-r,I=h.clientY-c;if(!f&&Math.hypot(y,I)<6)return;f||(f=!0,n.setAttribute("dragging","")),n.style.transform=this.vertical?`translateY(${I}px)`:`translateX(${y}px)`;let C=document.elementFromPoint(h.clientX,h.clientY),S=this._tabFromNode(C),p=S&&i.includes(S)?S:null;d&&d!==p&&d.removeAttribute("drag-over"),p&&p!==s&&p.setAttribute("drag-over",""),d=p===s?null:p},g=()=>{if(window.removeEventListener("pointermove",u),window.removeEventListener("pointerup",g),window.removeEventListener("pointercancel",g),n.removeAttribute("dragging"),n.style.transform="",d?.removeAttribute("drag-over"),!f||(this._suppressClick=!0,setTimeout(()=>{this._suppressClick=!1},0),!d||d===s))return;let h=i.indexOf(d);h!==-1&&h!==o&&this._emitReorder(o,h)};window.addEventListener("pointermove",u),window.addEventListener("pointerup",g),window.addEventListener("pointercancel",g)},_renderDataTab(e){return a`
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
          aria-disabled=${e.disabled?"true":A}
        >
          ${e.icon?a`<lc-icon name=${e.icon} size="sm"></lc-icon>`:A}
          <span class="label">${e.label}</span>
          ${e.badge?a`<span part="lc-tabs-badge" class="badge">${e.badge}</span>`:A}
        </div>
        ${e.closable?a`
            <button
              type="button"
              tabindex="-1"
              part="lc-tabs-close"
              class="close"
              aria-label=${G(vu,"close",{label:e.label})}
            >
              <lc-icon name="x" size="xs"></lc-icon>
            </button>
          `:A}
      </div>
    `},render(){return a`
        <div
          part="lc-tabs-tab-list"
          role="tablist"
          aria-orientation=${this.vertical?"vertical":"horizontal"}
          @click=${this._onTabListClick}
          @auxclick=${this._onAuxClick}
          @pointerdown=${this._onPointerDown}
        >
          ${this.tabs.length?this.tabs.map(e=>this._renderDataTab(e)):a`<slot name="tab" part="lc-tabs-tab"></slot>`}
        </div>
        <slot name="panel" part="lc-tabs-panel"></slot>

    `}});var sl=T({tag:"lc-tag",props:{variant:l.string({defaultValue:"default",enum:["default","primary","secondary","success","warning","error","info"]}),size:l.string({defaultValue:"md",enum:["xs","sm","md","lg"]}),count:l.number({defaultValue:null}),outlined:!1,rounded:!0,closable:!1,clickable:!1,selected:!1,disabled:!1},style:!0,handleClose(e){e.stopPropagation(),this.disabled||this.$emit("close")},handleClick(e){this.disabled||!this.clickable||(e.stopPropagation(),this.$emit("click",e))},render(){return a`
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
        ${this.count!=null?a`<span part="lc-tag-count" class="tag-count">${this.count}</span>`:""}
        ${this.closable?a`
              <button type="button"
                part="lc-tag-close"
                class="tag-close"
                @click=${this.handleClose}
                ?disabled=${this.disabled}
                aria-label=${G("lc-tag","remove")}
              >
                <lc-icon name="x" size="xs"></lc-icon>
              </button>
            `:""}
      </span>
    `}});var nl=T({mixins:[ve,ji()],tag:"lc-select",style:!0,props:{options:l.array({defaultValue:[]}),multiple:l.boolean(),searchable:l.boolean(),max:0,open:l.boolean({attribute:!1}),search:l.string({attribute:!1,defaultValue:""}),highlightIndex:l.number({attribute:!1,defaultValue:-1})},reportValidity(){let e=this.querySelector("select");if(!e)return!0;let t=e.reportValidity()!==!1;return e?.classList.toggle("input-error",!t),t},get selected(){return Array.isArray(this.value)?this.value:this.value===""||this.value==null?[]:[String(this.value)]},isSelected(e){return this.multiple?this.selected.includes(String(e)):e===this.value},_commit(e){this.value=e,this.$emit("input",{value:this.value}),this.$emit("change",{value:this.value})},updated({changedProps:e}){!e.has("open")||!this.open||this.querySelector(".select-dropdown")?.scrollIntoView?.({block:"nearest"})},_openList(){this.open=!0,this.search=""},_closeList(){this.open=!1,this.search="",this.highlightIndex=-1},onClickOutside(){this.open&&this._closeList()},get selectId(){return this.getInputId()},_getLabel(e){let t=e?.label??e;return t==null?"":String(t)},_getValue(e){return e?.value??e},_getLeading(e){let t=e&&typeof e=="object"?e.leading:"";return typeof t=="string"?t:""},_optionOf(e){return this.options.find(t=>String(this._getValue(t))===e)},_getSelectedLabel(){if(this.multiple)return this.selected.map(i=>{let o=this._optionOf(i);return o?this._getLabel(o):i}).join(", ");if(!this.value)return"";let e=this.options.find(i=>this._getValue(i)===this.value);if(!e)return this.value;let t=this._getLeading(e);return t?`${t} ${this._getLabel(e)}`:this._getLabel(e)},_getFilteredOptions(){if(!this.search)return this.options;let e=this.search.trim().toLowerCase();if(!e)return this.options;let t=[],i=[];for(let o of this.options){let s=this._getLabel(o).toLowerCase();s.startsWith(e)||s.split(/[\s(/-]+/).some(n=>n.startsWith(e))?t.push(o):s.includes(e)&&i.push(o)}return[...t,...i]},_full(){return this.multiple&&this.max>0&&this.selected.length>=this.max},_remove(e){this._commit(this.selected.filter(t=>t!==e))},_onSearchInput(e){e.stopPropagation(),this.search=e.target.value,this.highlightIndex=0,this.open||(this.open=!0),!this.search&&!this.value&&this._closeList()},_onSearchFocus(){this._openList()},_onSearchKeydown(e){let t=this._getFilteredOptions();if(e.key==="Backspace"&&this.multiple&&!this.search&&this.selected.length){e.preventDefault(),this._remove(this.selected[this.selected.length-1]);return}if(e.key==="ArrowDown"||e.key==="ArrowUp"){if(e.preventDefault(),!this.open){this._openList();return}let i=bt(e.key,this.highlightIndex,t.length);i!==null&&(this.highlightIndex=i)}else e.key==="Enter"&&this.open&&this.highlightIndex>=0&&t[this.highlightIndex]?(e.preventDefault(),this._selectOption(t[this.highlightIndex])):e.key==="Escape"&&this._closeList()},_selectOption(e){let t=String(this._getValue(e));if(this.multiple){let i=this.selected;if(!i.includes(t)&&this._full())return;this._commit(i.includes(t)?i.filter(o=>o!==t):[...i,t]),this._closeList();return}this._closeList(),this._commit(this._getValue(e))},_readNative(e){let t=e.target;return this.multiple?[...t.selectedOptions].map(i=>i.value):t.value},_onInput(e){e.stopPropagation();let t=this._readNative(e);this.value=t,this.$emit("input",{value:this.value})},_onChange(e){e.stopPropagation();let t=this._readNative(e);this.value=t,this.$emit("change",{value:this.value})},_toggleDropdown(e){if(e.preventDefault(),e.stopPropagation(),this.open)this._closeList();else{this._openList();let t=this.querySelector(".select-search-input");t&&t.focus()}},_hiddenValues(){return this.name?(this.multiple?this.selected:[this.value??""]).map(t=>a`<input type="hidden" name=${this.name} .value=${String(t)} />`):A},renderTags(){let{disabled:e,required:t,placeholder:i,label:o}=this,s=this.selectId,n=this.selected,r=this._full(),c=this._getFilteredOptions();return a`
      ${o?a`<div class="select-label-row"><lc-label for=${s} text=${o} ?required=${t}></lc-label>${this.max>0?a`<span class="select-count">${G("lc-select","count",{count:n.length,max:this.max})}</span>`:""}</div>`:""}
      <div class="select-wrapper select-tags" @mousedown=${d=>{d.target===d.currentTarget&&(d.preventDefault(),this.querySelector(".select-tags-input")?.focus())}}>
        ${n.map(d=>{let f=this._optionOf(d),u=this._getLeading(f);return a`<lc-tag closable size="sm" class="select-tag" data-value=${d} ?disabled=${e}
            @close=${g=>{g.stopPropagation(),this._remove(d)}}>${u?a`<span slot="icon" class="select-leading">${u}</span>`:""}${f?this._getLabel(f):d}</lc-tag>`})}
        ${r?"":a`<input
          type="text"
          id=${s}
          .value=${this.search}
          ?disabled=${e}
          placeholder=${i||G("lc-select","add")}
          autocomplete="off"
          @focus=${this._onSearchFocus}
          @input=${this._onSearchInput}
          @change=${d=>d.stopPropagation()}
          @keydown=${this._onSearchKeydown}
          class="select-search-input select-tags-input"
        />`}
        ${this.open&&!r?a`
          <div class="select-dropdown" role="listbox">
            ${c.length===0?a`<div class="select-option select-no-results">${G("lc-select","noResults")}</div>`:c.map((d,f)=>{let u=this._getLeading(d);return a`<div
                  role="option"
                  data-value=${String(this._getValue(d))}
                  aria-selected=${this.isSelected(this._getValue(d))?"true":"false"}
                  class="select-option ${f===this.highlightIndex?"highlighted":""} ${this.isSelected(this._getValue(d))?"selected":""}"
                  @mousedown=${g=>{g.preventDefault(),this._selectOption(d)}}
                  @mouseenter=${()=>{this.highlightIndex=f}}
                >${u?a`<span class="select-leading">${u}</span>`:""}<span class="select-option-label">${this._getLabel(d)}</span>${this.isSelected(this._getValue(d))?a`<lc-icon name="check" size="14" class="select-check"></lc-icon>`:""}</div>`})}
          </div>`:A}
      </div>
      ${this._hiddenValues()}
    `},renderSearchable(){let{disabled:e,required:t,placeholder:i,label:o}=this,s=this.selectId,n=this._getFilteredOptions(),r=this.open?this.search:this._getSelectedLabel();return a`
      ${o?a`<lc-label for=${s} text=${o} ?required=${t}></lc-label>`:""}
      <div class="select-wrapper">
        <input
          type="text"
          id=${s}
          .value=${r}
          ?disabled=${e}
          placeholder=${i||G("lc-select","search")}
          autocomplete="off"
          @focus=${this._onSearchFocus}
          @input=${this._onSearchInput}
          @change=${c=>c.stopPropagation()}
          @keydown=${this._onSearchKeydown}
          class="select-search-input"
        />
        <lc-icon name="chevron-down" class="select-arrow select-arrow-toggle"
          @mousedown=${this._toggleDropdown}></lc-icon>
        ${this.open?a`
          <div class="select-dropdown">
            ${n.length===0?a`<div class="select-option select-no-results">${G("lc-select","noResults")}</div>`:n.map((c,d)=>a`
                <div
                  class="select-option ${d===this.highlightIndex?"highlighted":""} ${this.isSelected(this._getValue(c))?"selected":""}"
                  @mousedown=${f=>{f.preventDefault(),this._selectOption(c)}}
                  @mouseenter=${()=>{this.highlightIndex=d}}
                >
                  ${this._getLeading(c)?a`<span class="select-leading">${this._getLeading(c)}</span>`:""}${this._getLabel(c)}
                </div>
              `)}
          </div>
        `:A}
      </div>
      ${this._hiddenValues()}
    `},render(){if(this.searchable&&this.multiple)return this.renderTags();if(this.searchable)return this.renderSearchable();let{value:e,disabled:t,required:i,placeholder:o,name:s,label:n,options:r}=this,c=this.selectId;return a`
        ${n?a`<lc-label for=${c} text=${n} ?required=${i}></lc-label>`:""}
        <div class="select-wrapper">
          <select
            id=${c}
            name=${s||A}
            value=${this.multiple?"":e||""}
            ?multiple=${this.multiple}
            ?disabled=${t}
            ?required=${i}
            @input=${this._onInput.bind(this)}
            @change=${this._onChange.bind(this)}
          >
            ${o&&!this.multiple&&!e&&!r.some(d=>String(this._getValue(d))==="")?a`<option value="" disabled selected hidden>
                  ${o}
                </option>`:""}
            ${r.map(d=>a`
                <option
                  value=${d.value??d}
                  ?selected=${this.isSelected(d.value??d)}
                >
                  ${d.label??d}
                </option>
              `)}
          </select>
          <lc-icon name="chevron-down" class="select-arrow"></lc-icon>
        </div>
    `}});var rl=T({mixins:[ve],tag:"lc-textarea",props:{rows:4,cols:50,maxlength:l.number({defaultValue:null}),minlength:l.number({defaultValue:null}),resize:l.string({defaultValue:"vertical",enum:["none","both","horizontal","vertical"]})},style:!0,handleInput(e){e.stopPropagation(),this.value=e.target.value,this.$emit("input",{value:this.value})},handleChange(e){e.stopPropagation(),this.value=e.target.value,this.$emit("change",{value:this.value})},render(){let e=this.getInputId();return a`
      ${this.label?a`<lc-label for=${e} text=${this.label} ?required=${this.required}></lc-label>`:""}
      <textarea
        id=${e}
        class="textarea"
        name=${this.name}
        .value=${this.value??""}
        placeholder=${this.placeholder}
        rows=${this.rows}
        maxlength=${this.maxlength??A}
        minlength=${this.minlength??A}
        autocomplete=${this.autocomplete||A}
        autocapitalize=${this.autocapitalize||A}
        ?disabled=${this.disabled}
        ?readonly=${this.readonly}
        ?required=${this.required}
        @input=${this.handleInput.bind(this)}
        @change=${this.handleChange.bind(this)}
      ></textarea>
    `}});var xu=["1/1","9/16","16/9","4/5","auto"],al=T({tag:"lc-tile",style:!0,props:{src:"",alt:"",icon:"",label:"",meta:"",badge:"",aspect:l.string({defaultValue:"1/1",enum:xu}),size:l.string({defaultValue:"md",enum:["sm","md","lg","fill"]}),selected:!1,disabled:!1,loading:!1,interactive:!1,closable:!1},events:{select:l.object({}),close:l.object({})},connected(){this._reflectInteractive()},firstUpdated(){this.addEventListener("click",e=>this._activate(e)),this.addEventListener("keydown",e=>this._activate(e))},updated({changedProps:e}){(e.has("interactive")||e.has("disabled"))&&this._reflectInteractive()},_reflectInteractive(){this.interactive&&!this.disabled?(this.setAttribute("role","button"),this.setAttribute("tabindex","0")):(this.removeAttribute("role"),this.removeAttribute("tabindex"))},_activate(e){if(!this.interactive||this.disabled)return;let t=e.target instanceof Element?e.target.closest("button, a, input, textarea, select"):null;if(!(t&&this.contains(t))){if(e instanceof KeyboardEvent){if(e.key!=="Enter"&&e.key!==" ")return;e.preventDefault()}this.$emit("select",{})}},_close(e){e.stopPropagation(),this.$emit("close",{})},render(){let e=this.loading?a`<span part="lc-tile-shimmer" class="shimmer"></span>`:this.src?a`<img part="lc-tile-image" src=${this.src} alt=${this.alt} loading="lazy" />`:this.icon?a`<lc-icon part="lc-tile-icon" class="icon" name=${this.icon} size="lg"></lc-icon>`:A;return a`
      <div part="lc-tile-media" class="media" style="--lc-tile-aspect: ${this.aspect==="auto"?"auto":this.aspect.replace("/"," / ")}">
        <slot name="media">${e}</slot>
        <slot name="badge">${this.badge&&!this.loading?a`<span part="lc-tile-badge" class="badge">${this.badge}</span>`:A}</slot>
        <div part="lc-tile-actions" class="actions">
          ${this.closable?a`<button
                type="button"
                part="lc-tile-close"
                class="close"
                aria-label=${G("lc-tile","close",{label:this.label||this.alt})}
                @click=${this._close}
              ><lc-icon name="x" size="xs"></lc-icon></button>`:A}
          <slot name="actions"></slot>
        </div>
      </div>
      <slot name="footer">
        ${this.label||this.meta?a`<div part="lc-tile-footer" class="footer">${this.label?a`<span part="lc-tile-label" class="label">${this.label}</span>`:A}${this.meta?a`<span part="lc-tile-meta" class="meta">${this.meta}</span>`:A}</div>`:A}
      </slot>
    `}});var ll=T({tag:"lc-toolbar",style:!0,props:{size:l.string({defaultValue:"sm",enum:["xs","sm","md"]}),variant:l.string({defaultValue:"default",enum:["default","floating","ghost"]}),align:l.string({defaultValue:"start",enum:["start","center","end","between"]}),vertical:!1,wrap:!1,scrollable:!1},connected(){this.setAttribute("role","toolbar"),this.setAttribute("aria-orientation",this.vertical?"vertical":"horizontal")},updated({changedProps:e}){e.has("vertical")&&this.setAttribute("aria-orientation",this.vertical?"vertical":"horizontal")}});var $u=6,cl=T({tag:"lc-tooltip",style:!0,props:{_parent:l.object({reactive:!1,defaultValue:null}),_showTimer:l.object({reactive:!1,defaultValue:null}),position:l.string({defaultValue:"top",enum:["top","bottom","left","right"]}),variant:l.string({defaultValue:"default",enum:["default","primary","secondary","success","warning","danger","info"]}),size:l.string({defaultValue:"md",enum:["sm","md","lg"]}),delay:100},positionAt(e){let{side:t,align:i}=Di(this.position),{top:o,left:s}=Li({trigger:e,floating:this.getBoundingClientRect(),side:t,align:i,offset:$u,viewport:{width:Te.width,height:Te.height}});this.style.top=`${o}px`,this.style.left=`${s}px`},show(){this._showTimer&&clearTimeout(this._showTimer),this._showTimer=setTimeout(()=>{if(this._parent){try{this.showPopover()}catch{}this.positionAt(this._parent.getBoundingClientRect())}},this.delay)},hide(){this._showTimer&&clearTimeout(this._showTimer),this._showTimer=null;try{this.hidePopover()}catch{}},connected(){this.setAttribute("popover","manual");let e=this.parentElement;if(!e)return;this._parent=e;let t=()=>this.show(),i=()=>this.hide();for(let o of["mouseenter","focusin"])e.addEventListener(o,t);for(let o of["mouseleave","focusout"])e.addEventListener(o,i);this.$own(()=>{this._showTimer&&clearTimeout(this._showTimer),this._showTimer=null;for(let o of["mouseenter","focusin"])e.removeEventListener(o,t);for(let o of["mouseleave","focusout"])e.removeEventListener(o,i);this._parent=null})}});var dl=(e,t,i=!1)=>t?i||t==="/"?e===t:e===t||e.startsWith(`${t}/`):!1;var pl=T({tag:"lc-link",style:!0,props:{content:l.object(),external:l.boolean(),skipRoute:l.boolean(),hideLabel:l.boolean(),disabled:l.boolean(),name:l.string(),alt:l.string(),label:l.string(),type:l.string(),href:l.string(),rel:l.string(),related:l.string(),ref:l.string(),icon:l.string(),iconSize:"md",tooltip:l.string(),tooltipPosition:l.string({defaultValue:"top",enum:["top","bottom","left","right"]}),active:l.boolean(),activeMatch:l.string(),exact:l.boolean(),confirmation:l.string(),popovertarget:l.string(),popovertargetaction:l.string(),tabindex:l.string(),ariaLabel:l.string(),ariaPressed:l.string()},_isActive(){return dl(Le.path(),this.activeMatch||this.href,this.exact)},connected(){this.addEventListener("click",this._forwardHostClick),this.$own(()=>this.removeEventListener("click",this._forwardHostClick));let e=!0;this.$own(Sn.subscribe(()=>{if(e){e=!1;return}(this.activeMatch||this.exact)&&(this.active=this._isActive()),this.$requestUpdate()})),!(!this.activeMatch&&!this.exact)&&(this.active=this._isActive(),this.$own(Le.subscribe(()=>{this.active=this._isActive()})))},_forwardHostClick(e){if(e.target!==this)return;let t=this.querySelector(":scope > [part~=lc-link-anchor]");t&&t.dispatchEvent(new MouseEvent("click",{bubbles:!1,cancelable:!0,detail:1}))},_handlePopoverTarget(e){if(!this.popovertarget)return!1;let t=document.getElementById(this.popovertarget);if(!t||typeof t.toggle!="function")return!1;e.preventDefault(),e.stopPropagation();let i=this,o=this.popovertargetaction||"toggle";return o==="toggle"?t.toggle(i):o==="show"?t._open(i):o==="hide"&&t._close(),!0},_defaultOnClick(e){if(this.disabled){e.preventDefault(),e.stopImmediatePropagation();return}if(!this._handlePopoverTarget(e)){if(this.confirmation&&!globalThis.confirm(this.confirmation)){e.preventDefault(),e.stopPropagation();return}this.href&&!this.skipRoute&&Le.click(e,{external:this.external})}},_getHref(){if(!this.href)return this.href;let e=this.href;if(this.external||(e=Le.href(e)),this.ref){let t=e.includes("?")?"&":"?";e=`${e}${t}ref=${encodeURIComponent(this.ref)}`}return e},firstUpdated(){let e=this.querySelector(":scope > [part~=lc-link-anchor]");e&&e.addEventListener("click",this._defaultOnClick)},render(){let e=a`
      ${this.icon?a`<lc-icon name=${this.icon} size=${this.iconSize} part="lc-link-icon"></lc-icon>`:null}
      <slot></slot>
      ${this.hideLabel?null:this.label}
      ${this.tooltip?a`<lc-tooltip position=${this.tooltipPosition}>${this.tooltip}</lc-tooltip>`:null}
    `,t=!this.href,i=this.tabindex!=null?"-1":A,o=this.ariaLabel||this.alt||this.label||A;if(t)return a`
        <button
          part="lc-link-anchor"
          name=${this.name||this.label||this.alt}
          aria-label=${o}
          aria-pressed=${this.ariaPressed||A}
          aria-current=${this.active?"true":A}
          aria-disabled=${this.disabled?"true":"false"}
          ?disabled=${this.disabled}
          type=${this.type==="submit"||this.type==="reset"?this.type:"button"}
          tabindex=${i}
        >
          ${e}
        </button>
      `;let s=this._getHref();return a`
      <a
        part="lc-link-anchor"
        href=${this.disabled?A:s||"#"}
        target=${this.external?"_blank":A}
        rel=${this.rel||(this.external?"noopener":A)}
        related=${this.related}
        name=${this.name||this.label||this.alt}
        alt=${this.alt||this.label||this.name}
        aria-label=${o}
        aria-pressed=${this.ariaPressed||A}
        aria-current=${this.active?"page":A}
        aria-disabled=${this.disabled?"true":"false"}
        ?disabled=${this.disabled}
        tabindex=${i}
      >
        ${e}
      </a>
    `}});var ul=T({tag:"lc-button",props:{variant:l.string(),primary:l.boolean(),secondary:l.boolean(),danger:l.boolean(),success:l.boolean(),ghost:l.boolean(),outline:l.boolean(),border:l.boolean(),flat:l.boolean(),size:l.string({defaultValue:"md",enum:["xs","sm","md","lg","xl"]}),wFull:!1,iconOnly:!1,selected:!1,glass:!1},extends:"lc-link",style:!0});var ml=T({tag:"lc-editable",props:{isEditing:!1,value:l.string(),editingValue:l.string(),onSave:l.function(),size:l.string({defaultValue:"lg",enum:["sm","md","lg"]})},_textClass(){return this.size==="sm"?"text-sm font-medium":this.size==="md"?"text-base font-semibold":"text-xl font-semibold"},connected(){this.editingValue=this.value},startEditing(){this.isEditing=!0},updated({changedProps:e}){e.has("isEditing")&&this.isEditing&&this.querySelector("input")?.focus()},cancelEditing(){this.editingValue=this.value,this.isEditing=!1},async save(){this.onSave&&typeof this.onSave=="function"&&await this.onSave(this.editingValue),this.value=this.editingValue,this.isEditing=!1},render(){return this.isEditing?a`
                <lc-join>
                    <lc-input
                        class=${this._textClass()}
                        .value=${this.editingValue}
                        @input=${e=>this.editingValue=e.detail.value}
                        @keydown=${e=>e.key==="Enter"&&this.save()}
                        @blur=${()=>this.cancelEditing()}
                    ></lc-input>
                    <lc-button
                        icon="check"
                        class="is-success"
                        @click=${e=>{e.stopPropagation(),this.save()}}
                    ></lc-button>
                    <lc-button
                        icon="x"
                        class="is-danger"
                        @click=${e=>{e.stopPropagation(),this.cancelEditing()}}
                    ></lc-button>
                </lc-join>
            `:a`
                <span
                    class="cursor-text ${this._textClass()} p-1 -m-1 rounded hover:bg-hover cursor-pointer"
                    @click=${this.startEditing.bind(this)}
                >
                    ${this.value}
                </span>
            `}});var os=e=>e.querySelector(":scope > [part~=lc-tree-item-item-content]"),wu=e=>{for(let t=e.parentElement;t&&t.tagName==="LC-TREE-ITEM";t=t.parentElement)if(!t.hasAttribute("expanded"))return!1;return!0},fl=T({tag:"lc-tree",style:!0,_items(){return[...this.querySelectorAll("lc-tree-item")].filter(wu)},_keydown(e){let t=this._items(),i=t.findIndex(n=>n===e.target);if(i===-1)return;let o=t[i],s=null;if(e.key==="ArrowDown")s=t[i+1]??null;else if(e.key==="ArrowUp")s=t[i-1]??null;else if(e.key==="Home")s=t[0];else if(e.key==="End")s=t[t.length-1];else if(e.key==="ArrowRight")o._hasChildren()&&!o.expanded?os(o)?.click():s=t[i+1]??null;else if(e.key==="ArrowLeft")o._hasChildren()&&o.expanded?os(o)?.click():s=o.parentElement?.closest("lc-tree-item");else if(e.key==="Enter"||e.key===" ")os(o)?.click();else return;e.preventDefault(),s&&(o.setAttribute("tabindex","-1"),s.setAttribute("tabindex","0"),s.focus())},connected(){this.setAttribute("role","tree");let e=(t=>this._keydown(t));this.addEventListener("keydown",e),this.$own(()=>this.removeEventListener("keydown",e))},firstUpdated(){let e=this._items()[0];e&&!this.querySelector('lc-tree-item[tabindex="0"]')&&e.setAttribute("tabindex","0")}});var ku=e=>/[^\x00-\x7F]/.test(e),hl=T({tag:"lc-tree-item",props:{label:"",icon:"",expanded:l.boolean(),active:!1,modified:!1},events:{toggle:l.object(),select:l.object()},icons:["folder","folder-open"],style:!0,_hasChildren(){let e=this.querySelector(":scope > [part~=lc-tree-item-children] > slot");return[...e?e.children:this.children].some(t=>t.tagName==="LC-TREE-ITEM")},_activate(e){e.target.closest("[slot=actions]")||(this._hasChildren()?(this.expanded=!this.expanded,this.$emit("toggle",{expanded:this.expanded})):this.$emit("select",{label:this.label}))},_reflect(){this.setAttribute("role","treeitem"),this._hasChildren()?this.setAttribute("aria-expanded",String(!!this.expanded)):this.removeAttribute("aria-expanded"),this.setAttribute("aria-selected",String(!!this.active)),this.hasAttribute("tabindex")||this.setAttribute("tabindex","-1")},firstUpdated(){this._reflect()},updated(){this._reflect()},render(){let e=this.icon||(this.expanded?"folder-open":"folder");return a`
      <div part="lc-tree-item-item-content" class="item-content" @click=${this._activate}>
        ${e?ku(e)?a`<span class="glyph">${e}</span>`:a`<lc-icon name="${e}"></lc-icon>`:""}
        <span class="label">${this.label}</span>
        ${this.modified?a`<span class="modified"></span>`:""}
        <span class="actions"><slot name="actions"></slot></span>
      </div>
      <div part="lc-tree-item-children" class="children">
        <slot></slot>
      </div>
    `}});var Bi=(e,t=2)=>String(e).padStart(t,"0"),qi=(e,t)=>{let i=Math.floor(e/36e5),o=Math.floor(e%36e5/6e4),s=Math.floor(e%6e4/1e3);return`${Bi(i)}:${Bi(o)}:${Bi(s)}${t}${Bi(Math.floor(e%1e3),3)}`},bl=e=>(e.words||[]).map(t=>t.text).join(" "),yl=(e,t=0)=>(e||[]).map((i,o)=>`${o+1}
${qi(t+i.start,",")} --> ${qi(t+i.end,",")}
${bl(i)}`).join(`

`)+`
`,vl=(e,t=0)=>`WEBVTT

`+(e||[]).map(i=>`${qi(t+i.start,".")} --> ${qi(t+i.end,".")}
${bl(i)}`).join(`

`)+`
`,_u=/(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})\s*-->\s*(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})/,gl=(e,t,i,o)=>Number(e)*36e5+Number(t)*6e4+Number(i)*1e3+Number(String(o).padEnd(3,"0")),xl=e=>{let t=[],i=String(e||"").replace(/\r\n/g,`
`).split(/\n{2,}/);for(let o of i){let s=o.split(`
`).map(c=>c.trim()).filter(Boolean);if(!s.length)continue;/^\d+$/.test(s[0])&&s.shift();let n=s[0]&&_u.exec(s[0]);if(!n)continue;let r=s.slice(1).join(" ").replace(/<[^>]+>/g,"").trim();r&&t.push({startMs:gl(n[1],n[2],n[3],n[4]),endMs:gl(n[5],n[6],n[7],n[8]),text:r})}return t.sort((o,s)=>o.startMs-s.startMs)};var Su=["#ffd60a","#7bf1a8","#7ab7ff","#ff725e"],Tu=[{label:"S",value:.9},{label:"M",value:1.15},{label:"L",value:1.35}],ss=e=>{let t=Math.floor(e/6e4),i=Math.floor(e%6e4/1e3),o=Math.floor(e%1e3/100);return`${t}:${String(i).padStart(2,"0")}.${o}`},$l=e=>(e.words||[]).map(t=>t.text).join(" "),wl=T({tag:"studio-captions-panel",style:!0,props:{clip:l.object(),slug:"",playheadMs:l.number({defaultValue:0,sync:"studioDoc"}),expandedIdx:-1,selWordIdx:-1,editingIdx:-1,draftText:"",_lastScrolledIdx:l.number({reactive:!1,defaultValue:-1})},updated({changedProps:e}){if(!e.has("playheadMs"))return;let t=this._activeIdx();t>=0&&t!==this._lastScrolledIdx&&(this._lastScrolledIdx=t,this.querySelector(`[data-page-idx="${t}"]`)?.scrollIntoView({block:"nearest"}))},_pages(){return this.clip?.pages||[]},_localT(){return this.playheadMs-(this.clip?.start||0)},_activeIdx(){let e=this._localT();return this._pages().findIndex(t=>e>=t.start&&e<t.end)},_patchPages(e){let t=this.clip;t?.id&&k.setCaptionPages(t.id,e)},_patchPage(e,t){let i=this._pages().map((o,s)=>s===e?{...o,...t}:o);this._patchPages(i)},_patchWord(e,t,i){let o=this._pages()[e];if(!o)return;let s=o.words.map((c,d)=>{if(d!==t)return c;let f={...c,...i};return i.emph===null&&delete f.emph,f}),n=Math.min(...s.map(c=>c.start)),r=Math.max(...s.map(c=>c.end));this._patchPage(e,{words:s,start:Math.min(o.start,n),end:Math.max(o.end,r)})},_seekTo(e){k.scrub((this.clip?.start||0)+e)},_commitText(e){let t=this._pages()[e],i=this.draftText.trim().split(/\s+/).filter(Boolean);if(this.editingIdx=-1,!t||!i.length)return;let o=i.length===t.words.length?t.words.map((s,n)=>({...s,text:i[n]})):Ao(i,t.start,t.end);this._patchPage(e,{words:o})},_splitPage(e,t){let i=this._pages()[e];if(!i||t<=0||t>=i.words.length)return;let o=i.words.slice(0,t),s=i.words.slice(t),n=s[0].start,r=[...this._pages()];r.splice(e,1,{...i,words:o,end:n},{...i,words:s,start:n}),this._patchPages(r),this.selWordIdx=-1},_splitAtPlayhead(e){let t=this._pages()[e],i=this._localT();if(!t)return;let o=t.words.findIndex(s=>s.start>=i);this._splitPage(e,o)},_mergeWithNext(e){let t=this._pages(),i=t[e],o=t[e+1];if(!i||!o)return;let s={...i,words:[...i.words,...o.words],end:o.end},n=[...t];n.splice(e,2,s),this._patchPages(n)},_deletePage(e){this._patchPages(this._pages().filter((t,i)=>i!==e)),this.expandedIdx=-1},_addPageAtPlayhead(){let e=Math.max(0,this._localT()),t={start:e,end:e+1200,words:[{text:"word",start:e,end:e+800}]};this._patchPages([...this._pages(),t])},_exportSrt(){let e=this.clip;k.downloadBlob(new Blob([yl(this._pages(),e?.start||0)],{type:"text/plain"}),`${this.slug||"captions"}.srt`)},_exportVtt(){let e=this.clip;k.downloadBlob(new Blob([vl(this._pages(),e?.start||0)],{type:"text/vtt"}),`${this.slug||"captions"}.vtt`)},_importSrt(){let e=document.createElement("input");e.type="file",e.accept=".srt,.vtt,text/plain",e.onchange=async()=>{let t=e.files?.[0];if(!t)return;let i=this.clip,o=xl(await t.text()),s=i?.start||0,n=o.map(r=>({start:r.startMs-s,end:r.endMs-s,text:r.text})).filter(r=>r.end>0).map(r=>{let c=Math.max(0,r.start);return{start:c,end:r.end,words:Ao(r.text.split(/\s+/).filter(Boolean),c,r.end)}});if(!n.length)return void Q.notify({title:"Import failed",body:"No cues found in that file.",kind:"warning"});this._patchPages(n),Q.notify({title:"Captions imported",body:`${n.length} pages loaded from ${t.name}.`,kind:"info"})},e.click()},_renderWordEditor(e,t,i){let o=(s,n)=>this._patchWord(e,i,{[s]:Math.max(0,(t[s]||0)+n)});return a`
      <div class="cp-word-editor">
        <div class="cp-we-row">
          <span class="cp-we-label">Start</span>
          <button class="cp-we-btn" @click=${()=>o("start",-100)}>−.1</button>
          <span class="cp-we-time">${ss(t.start)}</span>
          <button class="cp-we-btn" @click=${()=>o("start",100)}>+.1</button>
          <button class="cp-we-btn" title="Set start to playhead"
            @click=${()=>this._patchWord(e,i,{start:Math.max(0,this._localT())})}>
            <lc-icon name="locate-fixed" size="10"></lc-icon>
          </button>
          <span class="cp-we-label">End</span>
          <button class="cp-we-btn" @click=${()=>o("end",-100)}>−.1</button>
          <span class="cp-we-time">${ss(t.end)}</span>
          <button class="cp-we-btn" @click=${()=>o("end",100)}>+.1</button>
        </div>
        <div class="cp-we-row">
          <span class="cp-we-label">Emphasis</span>
          ${Su.map(s=>a`
            <button class="cp-emph-swatch ${t.emph?.color===s?"is-on":""}" style="background:${s}"
              @click=${()=>this._patchWord(e,i,{emph:{...t.emph||{},color:s}})}></button>
          `)}
          ${Tu.map(s=>a`
            <button class="cp-we-btn ${t.emph?.scale===s.value?"is-on":""}"
              @click=${()=>this._patchWord(e,i,{emph:{...t.emph||{},scale:s.value}})}>${s.label}</button>
          `)}
          ${t.emph?a`
            <button class="cp-we-btn" title="Clear emphasis" @click=${()=>this._patchWord(e,i,{emph:null})}>
              <lc-icon name="x" size="10"></lc-icon>
            </button>
          `:""}
        </div>
      </div>
    `},_renderExpanded(e,t){let i=this._localT(),o=this.selWordIdx;return a`
      <div class="cp-expanded">
        <div class="cp-words">
          ${e.words.map((s,n)=>a`
            <button class="cp-word ${i>=s.start&&i<s.end?"is-live":""} ${o===n?"is-sel":""} ${s.emph?"has-emph":""}"
              style=${s.emph?.color?`border-bottom-color:${s.emph.color}`:""}
              @click=${()=>{this.selWordIdx=o===n?-1:n}}>${s.text}</button>
          `)}
        </div>
        ${o>=0&&e.words[o]?this._renderWordEditor(t,e.words[o],o):""}
        <div class="cp-page-actions">
          ${o>0?a`
            <button class="cp-action" @click=${()=>this._splitPage(t,o)}>
              <lc-icon name="split" size="11"></lc-icon> Split before word
            </button>
          `:""}
          <button class="cp-action" @click=${()=>this._splitAtPlayhead(t)}>
            <lc-icon name="split" size="11"></lc-icon> Split at playhead
          </button>
          ${t<this._pages().length-1?a`
            <button class="cp-action" @click=${()=>this._mergeWithNext(t)}>
              <lc-icon name="merge" size="11"></lc-icon> Merge next
            </button>
          `:""}
          <button class="cp-action cp-action-danger" @click=${()=>this._deletePage(t)}>
            <lc-icon name="trash-2" size="11"></lc-icon> Delete
          </button>
        </div>
      </div>
    `},render(){let e=this.clip;if(!e)return a``;let t=this._pages(),i=this._activeIdx();return a`
      <div class="cp-root">
        <div class="cp-toolbar">
          <button class="cp-action" @click=${()=>this._addPageAtPlayhead()} title="Add a caption page at the playhead">
            <lc-icon name="plus" size="11"></lc-icon> Add
          </button>
          ${e.source?.hash?a`
            <button class="cp-action" @click=${()=>k.regenerateCaptions(this.clip)} title="Rebuild all pages from the source transcript">
              <lc-icon name="refresh-cw" size="11"></lc-icon> Regenerate
            </button>
          `:""}
          <span class="cp-spacer"></span>
          <button class="cp-action" @click=${()=>this._importSrt()} title="Import SRT">
            <lc-icon name="upload" size="11"></lc-icon> SRT
          </button>
          <button class="cp-action" @click=${()=>this._exportSrt()} title="Export SRT">
            <lc-icon name="download" size="11"></lc-icon> SRT
          </button>
          <button class="cp-action" @click=${()=>this._exportVtt()} title="Export VTT">
            <lc-icon name="download" size="11"></lc-icon> VTT
          </button>
        </div>
        ${t.length?"":a`
          <div class="cp-empty">No caption pages yet. Generate from a transcript, import an SRT, or add a page at the playhead.</div>
        `}
        <div class="cp-list">
          ${t.map((o,s)=>a`
            <div class="cp-row ${s===i?"is-active":""}" data-page-idx=${s}>
              <button class="cp-time" title="Jump here" @click=${()=>this._seekTo(o.start)}>${ss(e.start+o.start)}</button>
              ${this.editingIdx===s?a`
                <input class="cp-text-input" .value=${this.draftText}
                  @input=${n=>this.draftText=n.target.value}
                  @keydown=${n=>{n.key==="Enter"&&this._commitText(s),n.key==="Escape"&&(this.editingIdx=-1)}}
                  @blur=${()=>this._commitText(s)} />
              `:a`
                <button class="cp-text" title="Click to edit"
                  @click=${()=>{this.editingIdx=s,this.draftText=$l(o),this.expandedIdx=s,setTimeout(()=>this.querySelector(".cp-text-input")?.focus(),30)}}>
                  ${$l(o)}
                </button>
              `}
              <button class="cp-chev" title=${this.expandedIdx===s?"Collapse":"Words & timing"}
                @click=${()=>{this.expandedIdx=this.expandedIdx===s?-1:s,this.selWordIdx=-1}}>
                <lc-icon name=${this.expandedIdx===s?"chevron-up":"chevron-down"} size="12"></lc-icon>
              </button>
            </div>
            ${this.expandedIdx===s?this._renderExpanded(o,s):""}
          `)}
        </div>
      </div>
    `}});var Cu=e=>{try{return`${e.layers?.length||0}:${JSON.stringify(e.layers).length}:${e.meta?.background||""}`}catch{return Math.random().toString(36)}},kl=T({tag:"studio-carousel-filmstrip",style:!0,props:{pages:[],activePage:0,slug:"",thumbs:l.object({defaultValue:{}}),dragFrom:-1,dragOver:-1},connected(){this._refreshThumbs()},updated(){return this._refreshThumbs()},async _refreshThumbs(){let e=this.pages||[],t=de(),i=!1,o={...this.thumbs};for(let s=0;s<e.length;s++){let n=`${s}:${Cu(e[s])}`;if(o[`p${s}`]?.key!==n)try{let r=await lt(e[s],{format:"png",quality:.7,fs:t,slug:this.slug});r&&(o[`p${s}`]={key:n,url:URL.createObjectURL(r)},i=!0)}catch{}}for(let s of Object.keys(o))Number(s.slice(1))>=e.length&&(delete o[s],i=!0);i&&(this.thumbs=o)},_emit(e,t){this.$emit(e,t)},_onDragStart(e,t){this.dragFrom=t,e.dataTransfer.effectAllowed="move";try{e.dataTransfer.setData("text/plain",String(t))}catch{}},_onDragOver(e,t){e.preventDefault(),this.dragOver!==t&&(this.dragOver=t)},_onDrop(e,t){e.preventDefault();let i=this.dragFrom;this.dragFrom=-1,this.dragOver=-1,!(i<0||i===t)&&this._emit("move",{from:i,to:t})},_onDragEnd(){this.dragFrom=-1,this.dragOver=-1},render(){let e=this.pages||[];return a`
      <div class="cf-root">
        <div class="cf-strip">
          ${e.map((t,i)=>{let o=this.thumbs[`p${i}`],s=i===this.activePage;return a`
              <div class="cf-slide ${s?"is-active":""} ${this.dragOver===i?"is-dragover":""}"
                draggable="true"
                @click=${()=>this._emit("select",{idx:i})}
                @dragstart=${n=>this._onDragStart(n,i)}
                @dragover=${n=>this._onDragOver(n,i)}
                @drop=${n=>this._onDrop(n,i)}
                @dragend=${()=>this._onDragEnd()}>
                <div class="cf-thumb" style=${o?.url?`background-image:url(${o.url})`:""}></div>
                <span class="cf-index">${i===0?"Cover":i+1}</span>
                <div class="cf-slide-actions">
                  <button class="cf-mini" title="Design" @click=${n=>{n.stopPropagation(),this._emit("design",{idx:i})}}>
                    <lc-icon name="palette" size="11"></lc-icon>
                  </button>
                  <button class="cf-mini" title="Duplicate" @click=${n=>{n.stopPropagation(),this._emit("duplicate",{idx:i})}}>
                    <lc-icon name="copy" size="11"></lc-icon>
                  </button>
                  ${e.length>1?a`
                    <button class="cf-mini cf-danger" title="Remove" @click=${n=>{n.stopPropagation(),this._emit("remove",{idx:i})}}>
                      <lc-icon name="trash-2" size="11"></lc-icon>
                    </button>
                  `:""}
                </div>
              </div>
            `})}
          <button class="cf-add" title="Add slide" @click=${()=>this._emit("add",{})}>
            <lc-icon name="plus" size="18"></lc-icon>
            <span>Slide</span>
          </button>
        </div>
        <div class="cf-count">${e.length} slide${e.length===1?"":"s"}</div>
      </div>
    `}});var ns=e=>e.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/_/g," ").replace(/\b\w/g,t=>t.toUpperCase());var fe=e=>e.id||e.key||"",Nt=e=>e.defaultValue!==void 0?e.defaultValue:e.default,rs=(e=[])=>{let t={};for(let i of e){let o=fe(i);o&&(t[o]=Nt(i))}return t},Eu=e=>e.media?"media-uri":e.type==="longtext"?"textarea":e.type==="list"?"array":e.type==="boolean"?"checkbox":e.type||"text",Iu=e=>e.map(t=>typeof t=="string"?t:{value:t.value,label:t.label??t.value}),_l=(e,t)=>{let i=fe(e),o={name:i,label:e.label||ns(i),type:Eu(e),required:!!e.required};if(e.placeholder&&(o.placeholder=e.placeholder),e.help&&(o.help=e.help),e.options&&(o.options=Iu(e.options)),Nt(e)!==void 0&&(o.defaultValue=Nt(e)),e.min!==void 0&&(o.min=e.min),e.step!==void 0&&(o.step=e.step),e.media&&(o.accept=e.media),e.type!=="list")return e.max!==void 0&&(o.max=e.max),o;o.itemFields=(e.itemSchema??[]).filter(r=>fe(r)).map(r=>_l(r,t)),o.addLabel=t.addLabel??"Add",o.emptyLabel=t.emptyLabel??"No items yet. Click Add to begin.";let s=e.dataImporter,n=t.onImportClick;return s!==void 0&&s.length>0&&n!==void 0&&(o.actions=[{label:"Import",icon:"import",title:`Import data from ${s}`,onClick:()=>n(s)}]),o},Ui=(e=[],t={})=>e.filter(i=>fe(i)).map(i=>_l(i,t));ee("media-uri",(e,t,i,o)=>o`
  <library-uri-field
    name=${e.name}
    .value=${t??""}
    accept=${e.accept||""}
    placeholder=${e.placeholder||""}
    @change=${s=>i(s.detail?.value)}
  ></library-uri-field>
`);var Vt=e=>rs(e),le=(e,t,i,o={})=>a`
  <lc-form
    layout="stacked"
    .fields=${Ui(e,o)}
    .data=${t||{}}
    @field-change=${s=>i(s.detail.name,s.detail.value)}
  ></lc-form>
`;var Sl=e=>/^\d{1,2}$/.test(String(e.text||"").trim()),Tl=e=>{let t=e.box;return typeof t?.h=="number"?t.h:0},Cl=(e,t)=>{let i=e?.layers??[],o=null;for(let f of i)f.type==="text"&&!Sl(f)&&(!o||(f.fontSize||0)>(o.fontSize||0))&&(o=f);let s=i.filter(f=>(f.type==="image"||f.type==="gif")&&f.src),r=i.find(f=>f.type==="shape"&&f.shape==="rect"&&Tl(f)>0&&Tl(f)<.013&&f.color&&f.color!=="#000000")?.color||"#FABD2F";if(t==="cta")return{text:o?.text||"Follow for more \u{1F30D}",accent:r,photoUri:s[0]?.src||""};let c={title:o?.text||"",accent:r,photoUri:s[0]?.src||"",photos:s.map(f=>f.src)};if(t!=="item")return c;let d=i.find(f=>f.type==="text"&&Sl(f));return{...c,n:d?Number(d.text):1,detail:""}};var qe=e=>!!e&&typeof e=="object"&&!Array.isArray(e),as=e=>qe(e)&&typeof e.over=="string";var ds=e=>di(e)?.path.split("||").map(t=>t.trim())??[],ls=e=>qe(e)?Object.values(e).flatMap(t=>Fe(t)):[],cs=e=>qe(e)?Object.values(e).flatMap(t=>ds(typeof t=="string"?t:qe(t)&&typeof t.path=="string"?t.path:"")):[],Ml=e=>Array.isArray(e)?e.flatMap(t=>qe(t)?[...Ye(t.if),...ls(t.set)]:[]):[],Pu=e=>Array.isArray(e)?e.flatMap(t=>qe(t)?[...typeof t.match=="string"?ds(t.match):[],...Ye(t.if),...ls(t.style),...ls(t.set)]:[]):[],ju=e=>[...cs(e.bind),...Ml(e.when),...e.type==="text"?[...Fe(e.text),...(e.spans??[]).flatMap(t=>Fe(t.text)),...Pu(e.highlight)]:[]];var El=e=>{let t=new Set,i=(o,s)=>{for(let n of o.split("||")){let r=n.trim().split(".")[0];!r||r.startsWith("$")||t.add(s?.get(r)??r)}};for(let o of Object.values(e.outputs??{}))for(let s of o.pages??[]){if(Ye(s.showIf).forEach(r=>i(r)),qe(s.repeat)&&typeof s.repeat.over=="string"&&i(s.repeat.over),cs(s.meta?.bind).forEach(r=>i(r)),Ml(s.meta?.when).forEach(r=>i(r)),qe(s.template)&&!(s.layers??[]).length){let r=s.template;Fe(r.id).forEach(c=>i(c)),typeof r.inputs=="string"?ds(r.inputs).forEach(c=>i(c)):cs(r.inputs).forEach(c=>i(c))}let n=new Map((s.layers??[]).map(r=>[r.id,r]));for(let r of s.layers??[]){let c=as(r.repeat)?r:r.parentId?n.get(r.parentId):null,d=c&&as(c.repeat)?c.repeat:null,f=d?new Map([[d.as||"item",d.over.split("||")[0].trim().split(".")[0]]]):void 0;as(r.repeat)&&r.repeat.over.split("||").forEach(u=>i(u)),Ye(r.showIf).forEach(u=>i(u,f)),ju(r).forEach(u=>i(u,f))}}return t};var Wi=({build:e,delay:t=200})=>re({props:{previews:l.object({attribute:!1,defaultValue:{}}),previewsPending:!1,_previewTimer:l.number({reactive:!1,defaultValue:0}),_previewKey:l.string({reactive:!1,defaultValue:""}),_previewSeq:l.number({reactive:!1,defaultValue:0})},disconnected(){clearTimeout(this._previewTimer),this._previewSeq+=1,this.revokePreviews()},schedulePreviews(){clearTimeout(this._previewTimer),this._previewTimer=window.setTimeout(()=>this.drawPreviews(),t)},async drawPreviews(){let i=await this[e]();if(!i||i.key===this._previewKey)return;let o=++this._previewSeq;this._previewKey=i.key,this.previewsPending=!0;let s={};for(let n of i.items)try{let r=await lt(n.scene,n.options);r&&(s[n.id]=URL.createObjectURL(r))}catch{}if(o!==this._previewSeq){for(let n of Object.values(s))URL.revokeObjectURL(n);return}this.revokePreviews(),this.previews=s,this.previewsPending=!1},revokePreviews(){for(let i of Object.values(this.previews||{}))try{URL.revokeObjectURL(i)}catch{}this.previews={}},resetPreviews(){this._previewKey="",this._previewSeq+=1,this.revokePreviews()}});var ps=e=>e.variables.filter(t=>t.type==="list"&&t.itemSchema?.length===1&&t.itemSchema[0].key==="uri").map(t=>String(t.key)),Ou=(e,t)=>{let i={...e};for(let o of t)i[o]=(Array.isArray(e[o])?e[o]:[]).map(s=>typeof s=="string"?{uri:s}:s);return i},Il=(e,t)=>{let i={...e};for(let o of t)i[o]=(Array.isArray(e[o])?e[o]:[]).map(s=>s&&typeof s=="object"?s.uri:s).filter(Boolean);return i},Al=T({tag:"studio-design-swap-modal",style:!0,mixins:[Wi({build:"_previewJob"})],props:{open:!1,slug:"",page:l.object({defaultValue:null}),pageIdx:0,values:l.object({defaultValue:{}}),selectedId:"",kindId:"",entries:l.array({defaultValue:[]}),_docsSeq:l.number({reactive:!1,defaultValue:0}),_docs:l.object({reactive:!1,defaultValue:null}),_loadSeq:l.number({reactive:!1,defaultValue:0})},events:{apply:l.object({idx:l.number(),templateId:l.string(),inputs:l.object()}),close:l.any()},willUpdate({changedProps:e}){if(e.has?.("open")&&this.open&&this.page)return this._load()},_pageKind(){let e=N.projectTemplateKind({templateId:this.page?.template?.id??null});return e?.id.startsWith("slide-")?e.id:this.pageIdx===0?"slide-cover":"slide-item"},async _load(){let e=++this._loadSeq,t=this.page,i=this._pageKind(),o=N.templateKind(i),s=await N.templateEntries({kind:i}),n=await Promise.all(s.map(async d=>[d.id,await N.loadTemplate(d.id).catch(()=>null)]));if(e!==this._loadSeq||!o)return;this._docs=new Map(n.filter(([,d])=>d)),this.kindId=i,this.entries=s;let r=t.template?.id;this.selectedId=r&&this._docs.has(r)?r:s[0]?.id||"";let c=i.slice(6);this.values=Ou({...Cl(t,c),...t.template?.inputs||{}},ps(o)),this._docsSeq+=1,this.resetPreviews(),queueMicrotask(()=>this.schedulePreviews())},_kind(){return this.kindId?N.templateKind(this.kindId):null},_fields(){let e=this._kind(),t=this._docs?.get(this.selectedId);if(!e||!t)return[];let i=El(t);for(let o of e.computed??[])if(i.has(String(o.key))&&Array.isArray(o.from))for(let s of o.from)i.add(String(s));return e.variables.filter(o=>i.has(String(o.key)))},_onChange(e,t){this.values={...this.values,[e]:t},this.schedulePreviews()},_previewJob(){let e=this._kind();if(!this.open||!e||!this._docs)return null;let t=Il(this.values,ps(e)),i=or(e,t),o=[];for(let s of this.entries){let n=this._docs.get(s.id),r=n?Jn(n,i,{kind:e,outputs:["slide"]}).outputs.slide?.pages[0]:null;r&&o.push({id:s.id,scene:r,options:{format:"jpg",quality:.7,scale:.22,fs:de(),slug:this.slug}})}return{key:JSON.stringify([this.kindId,this._docsSeq,t]),items:o}},_close(){this.open=!1,this.$emit("close")},_apply(){let e=this._kind();!this.selectedId||!e||(this.$emit("apply",{idx:this.pageIdx,templateId:this.selectedId,inputs:Il(this.values,ps(e))}),this._close())},async _edit(){let e=await N.customizeTemplate(this.selectedId);this._close(),e.outputs[0]&&await ye(e.outputs[0].uri)},async _reset(){let e=this.entries.find(t=>t.id===this.selectedId);!e?.edited||!e.builtin||await Q.confirm(`Reset "${e.name}"?

Your changes to the design go; undo brings them back.`)&&(await N.resetTemplate(e.id),await this._load())},render(){if(!this.open||!this.page)return a``;let e=this.entries.find(t=>t.id===this.selectedId)??null;return a`
      <lc-modal size="xl" ?open=${this.open} @modal-close=${()=>this._close()}>
        <div slot="header" class="flex items-center gap-2 text-sm font-semibold">
          <lc-icon name="palette" size="16"></lc-icon>
          Slide design · ${this.pageIdx===0?"Cover":`Slide ${this.pageIdx+1}`}
          ${this.previewsPending?a`<span class="ds-rendering">rendering…</span>`:""}
        </div>
        <div class="ds-grid">
          <div class="cr-thumb-grid">
            ${this.entries.map(t=>a`
              <button class="cr-thumb-card ${t.id===this.selectedId?"is-selected":""}" data-design=${t.id}
                @click=${()=>{this.selectedId=t.id}}>
                <div class="cr-thumb">
                  ${this.previews[t.id]?a`<img src=${this.previews[t.id]} alt=${t.name} />`:a`<div class="ds-thumb-empty"><lc-icon name="image" size="18"></lc-icon></div>`}
                </div>
                <span class="cr-thumb-name">${t.name}${t.edited?a` <lc-tag size="xs">Edited</lc-tag>`:""}</span>
              </button>
            `)}
          </div>
          <div class="ds-form">
            ${e?.description?a`<div class="ds-desc">${e.description}</div>`:""}
            ${le(this._fields(),this.values,(t,i)=>this._onChange(t,i))}
          </div>
        </div>
        <div slot="footer" class="flex items-center justify-end gap-2">
          <lc-button size="sm" variant="ghost" icon="pencil" ?disabled=${!e} data-design-edit @click=${()=>this._edit()}>Edit design</lc-button>
          ${e?.edited&&e.builtin?a`<lc-button size="sm" variant="ghost" icon="rotate-ccw" data-design-reset @click=${()=>this._reset()}>Reset</lc-button>`:""}
          <div class="flex-1"></div>
          <lc-button size="sm" variant="ghost" @click=${()=>this._close()}>Cancel</lc-button>
          <lc-button size="sm" variant="primary" data-design-apply @click=${()=>this._apply()}>
            <lc-icon name="check" size="13"></lc-icon> Apply design
          </lc-button>
        </div>
      </lc-modal>
    `}});var Hi=e=>re({connected(){let t=i=>this[e](i);window.addEventListener("keydown",t),this.$own(()=>window.removeEventListener("keydown",t))}});var Pl=e=>{let t=new Map;for(let i of Hn)t.set(i.id,{label:i.label,items:[]});for(let i of ri()){if(i.appliesTo!=="any"&&e&&!i.appliesTo.includes(e))continue;let o=t.get(i.category);o&&o.items.push(i)}return[...t.values()].filter(i=>i.items.length>0)},jl=T({tag:"studio-filter-strip",mixins:[Hi("_onKey")],style:!0,props:{filters:l.array({defaultValue:[]}),clipType:"",mode:"add",focused:!1},events:{"filter-add":l.object({id:l.string()}),"filter-replace":l.object({id:l.string()})},_onKey(e){if(this.mode!=="cycle"||!this.focused)return;let t=e.target;if(t&&(t.tagName==="INPUT"||t.tagName==="TEXTAREA"||t.isContentEditable)||e.key!=="ArrowLeft"&&e.key!=="ArrowRight")return;e.preventDefault();let i=this._allFilterIds();if(!i.length)return;let o=this._activeFilterId(),s=o?i.indexOf(o):-1,n=e.key==="ArrowRight"?(s+1)%i.length:(s-1+i.length)%i.length;this._pick(i[n])},_allFilterIds(){return Pl(this.clipType).flatMap(e=>e.items.map(t=>t.id))},_activeFilterId(){return this.filters.length&&this.filters[this.filters.length-1]?.id||null},_pick(e){this.mode==="cycle"?this.$emit("filter-replace",{id:e}):this.$emit("filter-add",{id:e})},render(){let e=Pl(this.clipType),t=this.mode==="cycle"?this._activeFilterId():null;return a`
      <div class="fs-root" @mouseenter=${()=>this.focused=!0} @mouseleave=${()=>this.focused=!1}>
        <div class="fs-modes">
          <button class="fs-mode ${this.mode==="add"?"is-active":""}"
            title="Click a filter to add it to the stack"
            @click=${()=>this.mode="add"}>
            <lc-icon name="plus" size="10"></lc-icon> Add
          </button>
          <button class="fs-mode ${this.mode==="cycle"?"is-active":""}"
            title="Click a filter to replace the last in stack. Arrow keys cycle."
            @click=${()=>this.mode="cycle"}>
            <lc-icon name="repeat" size="10"></lc-icon> Cycle
          </button>
          ${this.mode==="cycle"?a`
            <span class="fs-hint">← → to cycle</span>
          `:""}
        </div>
        ${e.map(i=>a`
          <div class="fs-group">
            <div class="fs-cat-label">${i.label}</div>
            <div class="fs-chips">
              ${i.items.map(o=>a`
                <button class="fs-chip ${t===o.id?"is-active":""}"
                  title=${o.name}
                  @click=${()=>this._pick(o.id)}>
                  <lc-icon name=${o.icon||"circle"} size="11"></lc-icon>
                  <span>${o.name}</span>
                </button>
              `)}
            </div>
          </div>
        `)}
      </div>
    `}});var us=(e,t,i)=>{let o=t??e.default,s=`${Number(o).toFixed(e.step>=1?0:2)}${e.suffix||""}`;return a`
    <label class="filter-param">
      <span class="filter-param-label">${e.label} <span class="filter-param-value">${s}</span></span>
      <input type="range" class="filter-param-slider"
        min=${e.min} max=${e.max} step=${e.step}
        .value=${String(o)}
        @input=${n=>i(Number(n.target.value))} />
    </label>
  `},Bt=({icon:e,name:t,unknown:i,onRemove:o,body:s})=>i?a`
    <div class="anim-item anim-unknown">
      ${i}
      <button class="anim-remove" @click=${o}><lc-icon name="x" size="11"></lc-icon></button>
    </div>
  `:a`
    <div class="anim-item">
      <div class="anim-item-header">
        <lc-icon name=${e||"circle"} size="12" class="text-primary"></lc-icon>
        <span class="anim-name">${t}</span>
        <button class="anim-remove" title="Remove" @click=${o}>
          <lc-icon name="x" size="11"></lc-icon>
        </button>
      </div>
      ${s??A}
    </div>
  `,Ol=T({tag:"studio-filter-stack",style:!0,props:{filters:l.array({defaultValue:[]}),clipType:"any",emptyText:"No filters yet. Add a color tweak, look preset, or effect below."},events:{"filters-change":l.object({filters:l.array()})},_emitChange(e){this.$emit("filters-change",{filters:e})},_add(e){this._emitChange([...this.filters||[],{id:e,params:at(e)}])},_replaceLast(e){let t=[...this.filters||[]],i={id:e,params:at(e)};t.length===0?t.push(i):t[t.length-1]=i,this._emitChange(t)},_remove(e){let t=[...this.filters||[]];t.splice(e,1),this._emitChange(t)},_patchParams(e,t){this._emitChange((this.filters||[]).map((i,o)=>o===e?{...i,params:{...i.params||{},...t}}:i))},render(){let e=this.filters||[];return a`
      <div class="anim-section">
        ${e.length===0?a`<div class="anim-empty">${this.emptyText}</div>`:a`
            <div class="anim-list">
              ${e.map((t,i)=>{let o=Io(t.id);return Bt({icon:o?.icon,name:o?.name,unknown:o?"":`Unknown filter: ${t.id}`,onRemove:()=>this._remove(i),body:o?a`
                    <div class="anim-item-fields anim-item-fields-col">
                      ${(o.params||[]).map(s=>us(s,t.params?.[s.key],n=>this._patchParams(i,{[s.key]:n})))}
                    </div>
                  `:null})})}
            </div>
          `}
        <studio-filter-strip
          .filters=${e}
          .clipType=${this.clipType}
          @filter-add=${t=>this._add(t.detail.id)}
          @filter-replace=${t=>this._replaceLast(t.detail.id)}>
        </studio-filter-strip>
      </div>
    `}});var Du=[{id:"all",label:"All"},{id:"sans-serif",label:"Sans"},{id:"serif",label:"Serif"},{id:"display",label:"Display"},{id:"handwriting",label:"Script"},{id:"monospace",label:"Mono"}],Dl=T({tag:"studio-font-picker",style:!0,props:{value:"",open:!1,fonts:[],brandFonts:[],category:"all",search:""},events:{pick:l.object({family:l.string(),value:l.string()})},async connected(){this.fonts=await mr(),this.value&&Ot(this.value),this._loadBrand(),this.$own(Pe(cr,()=>this._loadBrand()))},async _loadBrand(){let e=await N.getBrandKit();this.brandFonts=mi(e).fonts.filter(t=>t.family);for(let t of this.brandFonts)Ot(t.family,t.weights)},_filtered(){let e=this.fonts;if(this.category!=="all"&&(e=e.filter(t=>t.category===this.category)),this.search){let t=this.search.toLowerCase();e=e.filter(i=>i.family.toLowerCase().includes(t))}return e},_pick(e,t){Ot(e),this.value=e,this.open=!1,this.$emit("pick",{family:e,value:t?`token:font.${t}|${e}`:e})},_onItemHover(e){Ot(e)},render(){return a`
      <div class="fp-wrap">
        <button class="fp-trigger" @click=${()=>this.open=!this.open}>
          <span class="fp-value" style="font-family:'${this.value||"system-ui"}', system-ui, sans-serif;">
            ${this.value||"Pick a font"}
          </span>
          <lc-icon name=${this.open?"chevron-up":"chevron-down"} size="12"></lc-icon>
        </button>
        ${this.open?a`
          <div class="fp-pop">
            <input type="text" class="fp-search" placeholder="Search fonts…"
              .value=${this.search}
              @input=${e=>this.search=e.target.value} />
            <div class="fp-chips">
              ${Du.map(e=>a`
                <button class="fp-chip ${this.category===e.id?"is-active":""}"
                  @click=${()=>this.category=e.id}>${e.label}</button>
              `)}
            </div>
            <div class="fp-list">
              ${this.brandFonts.length&&!this.search?a`
                <div class="fp-group-label">Brand / Theme</div>
                ${this.brandFonts.map(e=>a`
                  <button class="fp-item ${this.value===e.family?"is-active":""}"
                    @mouseenter=${()=>this._onItemHover(e.family)}
                    @click=${()=>this._pick(e.family,e.role)}>
                    <span class="fp-sample" style="font-family:'${e.family}', system-ui, sans-serif;">${e.family}</span>
                    <span class="fp-cat">${e.role||"brand"}</span>
                  </button>
                `)}
                <div class="fp-group-label">All fonts</div>
              `:""}
              ${this._filtered().map(e=>a`
                <button class="fp-item ${this.value===e.family?"is-active":""}"
                  @mouseenter=${()=>this._onItemHover(e.family)}
                  @click=${()=>this._pick(e.family)}>
                  <span class="fp-sample" style="font-family:'${e.family}', system-ui, sans-serif;">${e.family}</span>
                  <span class="fp-cat">${e.category}</span>
                </button>
              `)}
              ${this._filtered().length===0?a`<div class="fp-empty">No fonts match.</div>`:""}
            </div>
          </div>
        `:""}
      </div>
    `}});var ms=[{id:"png",mime:"image/png",ext:"png",label:"PNG",supportsAlpha:!0,supportsQuality:!1},{id:"jpg",mime:"image/jpeg",ext:"jpg",label:"JPG",supportsAlpha:!1,supportsQuality:!0},{id:"webp",mime:"image/webp",ext:"webp",label:"WebP",supportsAlpha:!0,supportsQuality:!0}],Ll=T({tag:"studio-image-export-modal",style:!0,props:{open:!1,meta:l.object(),format:"png",quality:.92,transparent:!1,scale:1},events:{close:l.any(),export:l.object({props:{format:l.string(),quality:l.number(),transparent:l.boolean(),scale:l.number()}})},_formatDef(){return ms.find(e=>e.id===this.format)||ms[0]},_close(){this.open=!1,this.$emit("close")},_submit(){let e=this._formatDef();this.$emit("export",{format:e.id,quality:e.supportsQuality?this.quality:1,transparent:e.supportsAlpha&&this.transparent,scale:this.scale||1}),this.open=!1},render(){if(!this.open)return a``;let e=this._formatDef(),t=this.meta?.width||0,i=this.meta?.height||0;return a`
      <lc-modal size="sm" ?open=${this.open}
        @modal-close=${()=>this._close()}>
        <div slot="header" class="flex items-center gap-2 text-sm font-semibold">
          <lc-icon name="image-down" size="16"></lc-icon> Export image
        </div>

        <div class="iexp-body">
          <div class="iexp-row">
            <div class="iexp-label">Format</div>
            <div class="iexp-format-row">
              ${ms.map(o=>a`
                <button class="iexp-format ${this.format===o.id?"is-active":""}"
                  @click=${()=>this.format=o.id}>${o.label}</button>
              `)}
            </div>
          </div>

          <div class="iexp-row">
            <div class="iexp-label">Size</div>
            <div class="iexp-format-row">
              ${[.5,1,2].map(o=>a`
                <button class="iexp-format ${this.scale===o?"is-active":""}"
                  @click=${()=>this.scale=o}>${o}×</button>
              `)}
            </div>
          </div>

          ${e.supportsQuality?a`
            <div class="iexp-row">
              <div class="iexp-label">Quality · ${Math.round(this.quality*100)}%</div>
              <input type="range" class="iexp-slider"
                min="0.5" max="1" step="0.01"
                .value=${String(this.quality)}
                @input=${o=>this.quality=Number(o.target.value)} />
            </div>
          `:""}

          ${e.supportsAlpha?a`
            <label class="iexp-toggle">
              <input type="checkbox" .checked=${this.transparent}
                @change=${o=>this.transparent=o.target.checked} />
              Transparent background
            </label>
          `:""}

          <div class="iexp-info">
            <lc-icon name="image" size="11"></lc-icon> ${Math.round(Number(t)*(this.scale||1))}×${Math.round(Number(i)*(this.scale||1))} · ${e.label}
          </div>
        </div>

        <div slot="footer" class="flex items-center justify-end gap-2">
          <lc-button ghost size="sm" @click=${()=>this._close()}>Cancel</lc-button>
          <lc-button primary size="sm" @click=${()=>this._submit()}>
            <lc-icon name="download" size="13"></lc-icon> Export
          </lc-button>
        </div>
      </lc-modal>
    `}});var Lu=oe(),Rl=be([]),kw=wn(()=>Re.value),Ki=be(0),Ru=oe(),Fl=be([]),Nl=oe(),fs=(e,t)=>{let i=e.peek();return e.subscribe(o=>{o!==i&&(i=o,t(o))})};var zl=!1;Pn.subscribe(e=>{zl||e===null||(zl=!0,Ru.emit({newMode:null}))});fs(An.changed,()=>{Rl.value=Rl.peek().slice(),Lu.emit({})});fs(jn,()=>{Ki.value=Ki.peek()+1});fs(On,()=>{Ki.value=Ki.peek()+1});var Yi=(e,t,{loading:i,empty:o,error:s,ensure:n=!0}={})=>()=>{n&&Promise.resolve(e.ensure()).catch(()=>{});let r=e.value.value;if(r!=null)return o&&Array.isArray(r)&&r.length===0?o():t(r);let c=e.error.value;return c?s?s(c):a`<lc-flex justify="center" class="py-16"><lc-text size="sm" class="text-muted">${G("lc-async","failed")}</lc-text></lc-flex>`:(e.pending.value,i?i():a`<lc-flex justify="center" class="py-16"><lc-spinner></lc-spinner></lc-flex>`)};var zu=320,hs=new Map,gs=()=>({meta:{width:480,height:480,fps:30,duration:1e3,background:"#15152a"},layers:[{id:"bg",type:"color-bg",start:0,duration:1e3,gradient:{from:"#34346a",to:"#0e0e1c",angle:135}},{id:"green",type:"shape",shape:"rect",start:0,duration:1e3,x:.8,y:.8,width:200,height:200,color:"#22c55e",cornerRadius:16},{id:"circ",type:"shape",shape:"ellipse",start:0,duration:1e3,x:.34,y:.4,width:210,height:210,color:"#ff6b35"},{id:"rect",type:"shape",shape:"rect",start:0,duration:1e3,x:.62,y:.56,width:180,height:180,color:"#3b82f6",cornerRadius:28},{id:"txt",type:"text",start:0,duration:1e3,text:"Aa",x:.5,y:.48,fontFamily:"Anton",fontWeight:400,fontSize:150,color:"#ffffff",align:"center"}]}),bs=async(e,t)=>{try{let i=await lt(e,{format:"webp",quality:.82,scale:zu/e.meta.width,t});return i?URL.createObjectURL(i):""}catch{return""}},ys=async(e,t)=>{if(hs.has(e))return hs.get(e);let i=await t();return hs.set(e,i),i},Vl=e=>ys(`fx:${e}`,()=>{let t=gs();return t.effects=[{id:e,params:Yn(e)}],bs(t,0)}),Bl=e=>ys(`flt:${e}`,()=>{let t=gs();return t.filters=[{id:e,params:at(e)}],bs(t,0)}),ql=e=>ys(`an:${e}`,()=>{let t=gs(),i=Wn(e)||{},o=i.duration||400,s=t.layers.find(n=>n.id==="txt");return s&&(s.animations=[{presetId:e,range:"in",params:i}]),bs(t,Math.round(o*.45))});var Fu=["youtube.com","youtu.be","instagram.com","tiktok.com","x.com","twitter.com","vimeo.com","facebook.com","fb.watch","reddit.com"],Nu=e=>{if(!/^https?:\/\//i.test(String(e||"")))return!1;try{let t=new URL(String(e)).hostname.toLowerCase();return Fu.some(i=>t===i||t.endsWith(`.${i}`))}catch{return!1}},vt=e=>/^https?:\/\//i.test(String(e||"").trim()),Ul=e=>{let t=String(e||"").trim();return t?vt(t)?{kind:Nu(t)?"social-url":"url",url:t}:{kind:"query",text:t}:{kind:"empty"}};var Gi=e=>{let t=Array.isArray(e)?e:[e];return re({props:{_thumbObserver:l.object({reactive:!1,defaultValue:null})},connected(){this.$own(()=>{this._thumbObserver?.disconnect(),this._thumbObserver=null})},updated(){queueMicrotask(()=>this._observeThumbs())},_observeThumbs(){if(this.isConnected){this._thumbObserver?.disconnect(),this._thumbObserver=new IntersectionObserver(i=>{for(let o of i){if(!o.isIntersecting)continue;let s=o.target,n=t.find(r=>s.matches(r.selector));n&&this[n.load](s.dataset[n.key]||"")}},{rootMargin:t[0]?.rootMargin||"200px"});for(let i of t)for(let o of this.querySelectorAll(i.selector))this._thumbObserver.observe(o)}}})},Wl=e=>re({connected(){let t=new IntersectionObserver(i=>{i.some(o=>o.isIntersecting)&&this[e]()},{rootMargin:"100px"});t.observe(this),this.$own(()=>t.disconnect())}});var Vu={"project.json":"clapperboard"},Bu={json:"braces",md:"file-text"},qu=e=>{let t=e.split(".").pop()?.toLowerCase()||"";return Vu[e]||Bu[t]||ei(At(t))},vs=Vn,Hl=e=>e.replace(vs,"").replace(/\/+$/,""),qt=e=>ye(oi(Hl(e))),Uu=e=>{if(e.endsWith("/project.json"))return qt(e.replace(/project\.json$/,""))},Wu=e=>e.replace(/\/+$/,"").split("/").pop()||"",xs=(e,t)=>{let i=t.tree[e];if(!i)return"";let o=Wu(e),s=!!t.expanded[e];if(i.type==="file")return a`
      <lc-tree-item label=${o} icon=${qu(o)}
        @click=${d=>{d.stopPropagation(),Uu(e)}}>
      </lc-tree-item>
    `;let n=i.project,r=n&&n.name||o,c=n?n.kind==="image"?"image":"clapperboard":s?"folder-open":"folder";return a`
    <lc-tree-item label=${r} icon=${c} ?expanded=${s}
      @click=${d=>{d.stopPropagation(),t.on.toggle(e)}}>
      ${n?a`
        <button slot="actions" class="lp-mini-btn" title="Open project"
          @click=${d=>{d.stopPropagation(),qt(e)}}>
          <lc-icon name="arrow-up-right" size="11"></lc-icon>
        </button>
      `:""}
      ${s?(i.children||[]).map(d=>xs(d,t)):""}
    </lc-tree-item>
  `},Hu=(e,t)=>{let i=t.tree[e],o=i?.project;if(!o)return"";let s=o.kind==="image"?"image":o.kind==="carousel"?"layers":"clapperboard";return a`
    <div class="cs-project-row">
      <button class="cs-project-main" @click=${()=>qt(e)}>
        <lc-icon name=${s} size="13" class="cs-project-icon"></lc-icon>
        <span class="cs-project-label">${o.name||Hl(e)}</span>
      </button>
      <button class="cs-project-kebab" title="Project actions" @click=${n=>t.on.showProjectMenu(n,e)}>
        <lc-icon name="ellipsis-vertical" size="12"></lc-icon>
      </button>
    </div>
    ${t.expanded[e]?a`
      <div class="cs-project-files">
        <lc-tree>${(i.children||[]).map(n=>xs(n,t))}</lc-tree>
      </div>
    `:""}
  `},Ku=e=>{let i=(e.tree[vs]?.children||[]).filter(n=>!n.replace(vs,"").split("/")[0].startsWith("_"));if(!i.length)return a`
    <div class="px-3 py-5 text-center">
      <lc-icon name="clapperboard" size="32" class="text-primary opacity-35"></lc-icon>
      <div class="mt-2 text-xs font-semibold">No projects yet</div>
    </div>
  `;let o=i.filter(n=>e.tree[n]?.project),s=i.filter(n=>!e.tree[n]?.project);return a`
    <div class="px-1 py-1">
      ${o.map(n=>Hu(n,e))}
      ${s.length?a`<lc-tree>${s.map(n=>xs(n,e))}</lc-tree>`:""}
    </div>
  `},Kl=e=>a`
  <lc-sidebar-section label="Media" .count=${e.projectCount} ?collapsed=${e.collapsed}
    @toggle=${t=>e.on.toggleCollapsed(t.detail.collapsed)}>
    <lc-button slot="actions" size="xs" ghost @click=${t=>e.on.showNewProjectMenu(t)}>
      <lc-icon name="plus" size="11"></lc-icon> New
    </lc-button>
    ${Yi(e.projects,()=>Ku(e),{loading:()=>a`<div class="p-3 text-xs text-muted">Loading…</div>`})}
  </lc-sidebar-section>
`;var $s=null,Yu=()=>{if($s?.isConnected)return $s;let e=document.createElement("lc-context-menu");return document.body.appendChild(e),$s=e,e},ke=(e,{items:t,target:i,point:o,anchor:s,position:n="bottom-left"})=>{let r=o??(e?{x:e.clientX,y:e.clientY}:{x:0,y:0}),c=Yu(),d=s??(e?.currentTarget instanceof Element?e.currentTarget:null);d?c.openFor(d,{items:t,target:i,position:n}):c.openAt(r.x,r.y,{items:t,target:i})};var Yl={renders:"render",needs:"project"},Gu=e=>Yl[e]?{source:Yl[e]}:{kind:e},Xu=async e=>{if(!e)return{items:[],thumbs:{}};let t=await ar();return{items:t,thumbs:await zn(t)}},Ju=e=>({id:`asset:${e.uri}`,kind:"asset",label:e.name||e.title||"Asset",icon:ei(e.kind),category:e.kind||"other",meta:e.source==="render"?"Render":e.kind||"",asset:{uri:e.uri,kind:String(e.kind||""),ext:String(e.ext||"")}}),Gl=T({tag:"studio-insert-browser",style:!0,mixins:[Gi({selector:"[data-insert]",key:"insert",load:"_ensureThumb"})],props:{mode:l.string({defaultValue:"insert",sync:"local"}),insertTab:l.string({defaultValue:"media",sync:"studioDoc"}),insertCategory:l.string({defaultValue:"all",sync:"studioDoc"}),recentInserts:l.array({defaultValue:[],sync:"studioDoc"}),project:l.object({defaultValue:null,sync:"studioDoc",key:"activeProject"}),selectedClip:l.object({defaultValue:null,sync:"studioDoc"}),query:"",importing:!1,library:l.array({defaultValue:[]}),thumbs:l.object({defaultValue:{}}),itemThumbs:l.object({defaultValue:{}}),tree:l.object({defaultValue:{}}),expanded:l.object({defaultValue:{}}),projectCount:0,_media:l.object({reactive:!1,defaultValue:null}),_projects:l.object({reactive:!1,defaultValue:null})},async connected(){this._media=Oo(()=>Xu(de()),{name:"studio:insert-media",invalidateOn:Nl}),this._projects=Oo(()=>{let e=de();return e?Bn({fs:e}):{tree:{},projectCount:0}},{name:"studio:insert-projects"}),this.$own([this._media.subscribe(e=>{this.library=e?.items??[],this.thumbs=e?.thumbs??{}}),Fl.subscribe(()=>this._media.invalidate()),Pe(ui,()=>{this._media.invalidate(),this._projects.invalidate()}),Pe(pr,()=>this._media.invalidate()),ur.on(()=>this._media.invalidate()),this._projects.subscribe(e=>{this.tree=e?.tree??{},this.projectCount=e?.projectCount??0}),this._media.dispose,this._projects.dispose]),await Promise.all([this._media.ensure(),this._projects.ensure()])},_kind(){return this.project?.kind||"video"},_category(){return Sr(this.insertTab,this.insertCategory,this._kind())},_assetItems(){let e=this._category(),t=this.insertTab==="audio"?"audio":e;return Rn(this.library,Gu(t)).filter(i=>!i.disabled&&i.uri&&(this.insertTab!=="media"||i.kind!=="audio")).map(Ju)},_selectionItems(){let e=this._category();return e==="filters"?ri().map(t=>({id:`filter:${t.id}`,kind:"filter",refId:t.id,label:t.name,icon:t.icon||"palette",category:e})):e==="effects"?ai.map(t=>({id:`effect:${t.id}`,kind:"effect",refId:t.id,label:t.label,icon:t.icon||"wand-2",category:e})):e==="animations"?ni(this.selectedClip?.type||"text").map(t=>({id:`preset:${t.id}`,kind:"preset",refId:t.id,label:t.label,icon:t.icon||"sparkles",category:e})):[]},_items(){let e=this.insertTab,t=this._category(),i=Tr(e,{kind:this._kind(),snippets:er()});return e==="media"||e==="audio"?gi([...hi(i,t==="all"?"all":"capture"),...this._assetItems()],this.query):e==="effects"?gi([...hi(i,t),...this._selectionItems()],this.query):gi(hi(i,t),this.query)},async _ensureThumb(e){if(!e||this.itemThumbs[e]!==void 0)return;let[t,i]=[e.slice(0,e.indexOf(":")),e.slice(e.indexOf(":")+1)],o="";try{if(t==="snippet"){let s=Ge(i);s&&s.build&&(o=await N.snippetPreview(s,Vt(s.inputs||[])))}else if(t==="filter")o=await Bl(i);else if(t==="effect")o=await Vl(i);else if(t==="preset")o=await ql(i);else return}catch{o=""}this.itemThumbs={...this.itemThumbs,[e]:o}},async _onSearchKey(e){if(e.key!=="Enter"||!vt(this.query)||this.importing)return;let t=Ul(this.query);if(!(t.kind!=="url"&&t.kind!=="social-url")){this.importing=!0;try{let i=await N.importFromUrl(t.url,{audioOnly:this.insertTab==="audio"});Q.notify({title:"Added to the library",body:i.name,kind:"success"}),this.query=""}catch(i){Q.notify({title:"Import failed",body:i instanceof Error?i.message:String(i),kind:"error"})}this.importing=!1}},_onDragStart(e,t){t.kind!=="asset"||!t.asset||!e.dataTransfer||Ln(e.dataTransfer,t.asset)},_onContextMenu(e,t){let i=[{label:"Insert",icon:"plus",action:()=>k.insertItem(t)}];if(t.kind==="asset"&&t.asset&&i.push({label:"Remove from library",icon:"trash-2",action:()=>{rr(t.asset.uri)}}),t.kind==="snippet"&&t.userDefined&&t.snippetId){let o=t.snippetId;i.push({label:"Delete snippet",icon:"trash-2",action:()=>Zn(o)})}e.preventDefault(),ke(null,{items:i,point:{x:e.clientX,y:e.clientY}})},_renderTile(e){let t=e.kind==="asset"&&e.asset?this.thumbs[String(e.asset.uri)]:this.itemThumbs[e.id];return a`
      <lc-tile size="sm" aspect="16/9" interactive data-insert=${e.id} title=${e.description||e.label}
        src=${t||""} icon=${t?"":e.icon} label=${e.label} meta=${e.meta||""} badge=${e.configurable?"Options":""}
        draggable=${e.kind==="asset"?"true":"false"}
        @dragstart=${i=>this._onDragStart(i,e)}
        @select=${()=>k.insertItem(e)}
        @contextmenu=${i=>this._onContextMenu(i,e)}></lc-tile>
    `},_renderInsert(){let e=k,t=this._kind(),i=this._category(),o=vt(this.query)?[]:this._items(),s=this.recentInserts.map(r=>o.find(c=>c.id===r)).filter(r=>!!r).slice(0,4),n=this.insertTab==="effects"&&i!=="transition"&&!this.selectedClip;return a`
      <div class="ib-head">
        <lc-input size="sm" fullWidth icon=${this.importing?"loader":vt(this.query)?"link":"search"} placeholder="Search or paste a URL" .value=${this.query}
          ?disabled=${this.importing}
          @input=${r=>{this.query=String(r.detail.value||"")}}
          @keydown=${r=>this._onSearchKey(r)}></lc-input>
        <div class="ib-tabs" role="tablist">
          ${kr.map(r=>a`
            <button class="ib-tab ${this.insertTab===r.id?"is-active":""}" role="tab" data-insert-tab=${r.id}
              aria-selected=${this.insertTab===r.id?"true":"false"} @click=${()=>e.openInsertBrowser(r.id)}>
              <lc-icon name=${r.icon} size="15"></lc-icon>
              <span>${r.label}</span>
            </button>
          `)}
        </div>
        <div class="ib-chips">
          ${_r(this.insertTab,t).map(r=>a`
            <lc-tag size="sm" clickable ?selected=${i===r.id} @click=${()=>{e.insertCategory=r.id}}>${r.label}</lc-tag>
          `)}
        </div>
      </div>
      <div class="ib-body">
        ${n?a`<div class="ib-hint">Select a clip to apply these to it.</div>`:""}
        ${s.length&&!this.query?a`
          <section>
            <div class="ib-section-title">Recent</div>
            <div class="ib-grid">${s.map(r=>this._renderTile(r))}</div>
          </section>
        `:""}
        <section>
          ${s.length&&!this.query?a`<div class="ib-section-title">All</div>`:""}
          ${this.insertTab==="media"||this.insertTab==="audio"?Yi(this._media,()=>this._renderGrid(o),{loading:()=>a`<div class="ib-hint">Loading…</div>`}):this._renderGrid(o)}
        </section>
      </div>
    `},_renderGrid(e){return e.length?a`<div class="ib-grid">${e.map(t=>this._renderTile(t))}</div>`:vt(this.query)?a`<div class="ib-empty">Press Enter to import this link into the library.</div>`:this.query?a`<div class="ib-empty">Nothing matches "${this.query}".</div>`:this.insertTab==="media"||this.insertTab==="audio"?a`<div class="ib-empty">
          <lc-icon name="cloud-upload" size="22" class="opacity-50"></lc-icon>
          <div class="mt-1.5 font-semibold">No assets yet</div>
        </div>`:a`<div class="ib-empty">Nothing here for this project.</div>`},_renderProjects(){return Kl({tree:this.tree,expanded:this.expanded,projectCount:this.projectCount,collapsed:!1,projects:this._projects,on:{toggleCollapsed:()=>{},showNewProjectMenu:()=>ye("templates://browse"),toggle:e=>{this.expanded={...this.expanded,[e]:!this.expanded[e]}},showProjectMenu:(e,t)=>{e.stopPropagation(),ke(e,{items:[{label:"Open",icon:"arrow-up-right",action:()=>qt(t)}],anchor:e.currentTarget,position:"bottom-right"})}}})},render(){return a`
      <div class="ib-root">
        <div class="ib-mode">
          <lc-segmented size="sm" block .options=${[{value:"insert",label:"Insert"},{value:"projects",label:"Projects"}]} value=${this.mode}
            @change=${e=>{this.mode=e.detail.value}}></lc-segmented>
        </div>
        ${this.mode==="projects"?a`<div class="ib-body">${this._renderProjects()}</div>`:this._renderInsert()}
      </div>
    `}});var Xl=({event:e,stripCol:t,rowsEl:i,msPerPx:o=bi})=>{if(!t||!i||!e)return null;let s=t.getBoundingClientRect(),n=i.getBoundingClientRect(),r=Math.max(0,e.clientX-s.left),c=Math.max(0,e.clientY-n.top),d=Math.max(0,yi(r*o)),f=Math.max(0,Math.floor(c/Je));return{ms:d,displayIdx:f}},Xi=(e,t)=>{let i=new Set;if(!e)return i;if(i.add(e),(t||[]).find(s=>s.id===e)?.type==="group")for(let s of t)s.parentId===e&&i.add(s.id);return i},Ut=({rows:e,displayIdx:t,allLayers:i,sourceSet:o})=>{let s=(i||[]).filter(r=>!o.has(r.id)),n=null;for(let r=t;r<(e||[]).length;r++){let c=e[r];if(c.depth===0&&!o.has(c.layer.id)){n=c.layer;break}}return n?s.findIndex(r=>r.id===n.id)+1:0},Jl=({rows:e,displayIdx:t,allLayers:i})=>Ut({rows:e,displayIdx:t,allLayers:i,sourceSet:new Set});var Qu={"color-bg":"square",image:"image",video:"film",text:"type",audio:"audio-lines",shape:"shapes",group:"folder"},Ql=(e,t)=>a`
  <input type="text" class="lp-rename" data-rename=${e.id}
    .value=${e.name||""}
    @click=${i=>i.stopPropagation()}
    @blur=${i=>t.commitRename(e,i.target.value)}
    @keydown=${i=>{i.key==="Enter"?i.target.blur():i.key==="Escape"&&(t.cancelRename(),i.target.blur())}} />
`,Zu=(e,t)=>{let{selectedClipIds:i,renamingId:o,timeline:s,dragPrefix:n,on:r}=t,c=i?.includes(e.id),d=!!e.hidden,f=(s?.layers||[]).filter(y=>y.parentId===e.id).length,u=e.name||"Group",g=o===e.id,h=!!e.locked;return a`
    <lc-draggable dragged-id="${n}${e.id}" handle=".cr-row-grip">
      <div class="lp-row lp-group-row ${c?"is-selected":""} ${d?"is-off":""} ${h?"is-locked":""}"
        title="${u} · ${f} child${f===1?"":"ren"}"
        @click=${y=>r.rowClick(y,e)}>
        <div class="cr-row-grip" role="button" aria-label="Drag to reorder">
          <lc-icon name="grip-vertical" size="14"></lc-icon>
        </div>
        <button class="cr-row-eye ${d?"is-off":""}"
          title=${d?"Show group":"Hide group"}
          @click=${y=>r.toggleVisibility(y,e)}>
          <lc-icon name=${d?"eye-off":"eye"} size="13"></lc-icon>
        </button>
        <button class="cr-row-lock ${h?"is-on":""}" data-lock
          title=${h?"Unlock group":"Lock group"}
          @click=${y=>r.toggleLock(y,e)}>
          <lc-icon name=${h?"lock":"lock-open"} size="12"></lc-icon>
        </button>
        <button class="cr-row-caret"
          title=${e.collapsed?"Expand":"Collapse"}
          @click=${y=>{y.stopPropagation(),r.toggleGroupCollapse(e)}}>
          <lc-icon name=${e.collapsed?"chevron-right":"chevron-down"} size="11"></lc-icon>
        </button>
        <lc-icon name="folder" size="12" class="lp-type cr-group-icon"></lc-icon>
        ${g?Ql(e,r):a`
          <span class="lp-name"
            @dblclick=${y=>{y.stopPropagation(),r.startRename(e)}}>${u}</span>
        `}
        <span class="lp-group-count">${f}</span>
        <button class="cr-row-kebab"
          title="More"
          @click=${y=>r.openMenu(y,e)}>
          <lc-icon name="ellipsis-vertical" size="12"></lc-icon>
        </button>
      </div>
    </lc-draggable>
  `},em=(e,t,i)=>{let{selectedClipIds:o,renamingId:s,dragPrefix:n,on:r}=i,c=o?.includes(e.id),d=e.hidden,f=Qu[e.type]||"circle",u=ae[e.type],g=ze(e),h=ge(i.timeline.layers||[],e),y=`${u?.label||e.type}${d?" \xB7 hidden":""}${h?" \xB7 locked":""}`,I=s===e.id;return a`
    <lc-draggable dragged-id="${n}${e.id}" handle=".cr-row-grip">
      <div class="lp-row ${t?"lp-child-row":""} ${c?"is-selected":""} ${d?"is-off":""} ${h?"is-locked":""}"
        title=${y}
        style=${t?`padding-left:${t*16}px;`:""}
        @click=${C=>r.rowClick(C,e)}>
        <div class="cr-row-grip" role="button" aria-label="Drag to reorder">
          <lc-icon name="grip-vertical" size="14"></lc-icon>
        </div>
        <button class="cr-row-eye ${d?"is-off":""}"
          title=${d?"Show":"Hide"}
          @click=${C=>r.toggleVisibility(C,e)}>
          <lc-icon name=${d?"eye-off":"eye"} size="13"></lc-icon>
        </button>
        <button class="cr-row-lock ${h?"is-on":""}" data-lock
          title=${h?"Unlock":"Lock"}
          @click=${C=>r.toggleLock(C,e)}>
          <lc-icon name=${h?"lock":"lock-open"} size="12"></lc-icon>
        </button>
        <lc-icon name=${f} size="12" class="lp-type"></lc-icon>
        ${I?Ql(e,r):a`
          <span class="lp-name"
            @dblclick=${C=>{C.stopPropagation(),r.startRename(e)}}>${g}</span>
        `}
        <button class="cr-row-kebab"
          title="More"
          @click=${C=>r.openMenu(C,e)}>
          <lc-icon name="ellipsis-vertical" size="12"></lc-icon>
        </button>
      </div>
    </lc-draggable>
  `},Zl=(e,t)=>e.isGroup?Zu(e.layer,t):em(e.layer,e.depth,t);var tm=new Map;var Ji=(e,t)=>{let i=tm.get(e);if(i!==void 0)return i.run(t)};var ws=(e,t)=>{k.selectClip(e.id,"set"),setTimeout(()=>Ji(t),0)},im=(e,{onRename:t}={})=>{let i=k;if(e.type==="group")return[{label:"Rename group",icon:"pencil",group:"1",action:()=>t?.(e)},{label:e.locked?"Unlock group":"Lock group",icon:e.locked?"lock-open":"lock",group:"1",action:()=>i.toggleLock(e.id)},{label:"Save as snippet\u2026",icon:"bookmark-plus",group:"1",action:()=>i.saveGroupAsSnippet(e.id)},{label:"Ungroup",icon:"ungroup",group:"1",action:()=>i.ungroup(e.id)},{label:"Delete group + children",icon:"trash-2",group:"9",action:()=>i.deleteGroupCascade(e.id)}];let o=[{label:"Rename",icon:"pencil",group:"1",action:()=>t?.(e)},{label:"Duplicate",icon:"copy",group:"1",action:()=>i.duplicateLayer(e.id)},{label:e.locked?"Unlock":"Lock",icon:e.locked?"lock-open":"lock",group:"1",action:()=>i.toggleLock(e.id)},{label:"Split at playhead",icon:"scissors",group:"1",action:()=>i.splitLayers([e.id])}];return e.parentId&&o.push({label:"Remove from group",icon:"folder-minus",group:"2",action:()=>i.removeFromGroup(e.id)}),o.push({label:"Bring to front",icon:"chevrons-up",group:"3",action:()=>i.layerFront(e.id)},{label:"Bring forward",icon:"chevron-up",group:"3",action:()=>i.layerUp(e.id)},{label:"Send backward",icon:"chevron-down",group:"3",action:()=>i.layerDown(e.id)},{label:"Send to back",icon:"chevrons-down",group:"3",action:()=>i.layerBack(e.id)}),e.type==="image"&&o.push({label:"Replace image",icon:"image",group:"4",action:()=>ws(e,"studio.image.replace")},{label:"Remove background",icon:"scissors",group:"4",action:()=>ws(e,"studio.image.removeBg")},{label:"Remove object",icon:"eraser",group:"4",action:()=>ws(e,"studio.image.erase")}),o.push({label:"Delete",icon:"trash-2",group:"9",action:()=>i.deleteClip(e.id)}),o},et=(e,t,i)=>{ke(null,{items:im(e,i),target:e,point:t})};var ks="studio-layer:",ec=T({tag:"studio-layer-panel",style:!0,props:{timeline:l.object(),selectedClipIds:l.array({defaultValue:[]}),renamingId:""},_displayRows(){return li(this.timeline?.layers||[])},_toggleGroupCollapse(e){k.updateClip(e.id,{collapsed:!e.collapsed})},_toggleVisibility(e,t){e.stopPropagation(),e.preventDefault(),k.updateClip(t.id,{hidden:!t.hidden})},_toggleLock(e,t){e.stopPropagation(),e.preventDefault(),k.toggleLock(t.id)},_onRowClick(e,t){if(this.renamingId===t.id)return;let i=e.shiftKey||e.metaKey||e.ctrlKey?"toggle":"set";k.selectClip(t.id,i)},_openRowMenu(e,t){e.stopPropagation(),k.selectClip(t.id,"set");let i=e.currentTarget.getBoundingClientRect();et(t,{x:i.left,y:i.bottom+4},{onRename:o=>this._startRename(o)})},_startRename(e){this.renamingId=e.id,setTimeout(()=>{let t=this.querySelector(`input[data-rename="${e.id}"]`);t?.focus(),t?.select()},0)},_commitRename(e,t){this.renamingId="";let i=(t||"").trim();i!==(e.name||"")&&k.updateClip(e.id,{name:i||null})},_rowCtx(){return{timeline:this.timeline,selectedClipIds:this.selectedClipIds,renamingId:this.renamingId,dragPrefix:ks,on:{rowClick:(e,t)=>this._onRowClick(e,t),toggleVisibility:(e,t)=>this._toggleVisibility(e,t),toggleLock:(e,t)=>this._toggleLock(e,t),openMenu:(e,t)=>this._openRowMenu(e,t),startRename:e=>this._startRename(e),commitRename:(e,t)=>this._commitRename(e,t),cancelRename:()=>{this.renamingId=""},toggleGroupCollapse:e=>this._toggleGroupCollapse(e)}}},_onLayerDrop(e){let t=k;if(!e?.draggedId?.startsWith?.(ks))return;let i=e.draggedId.slice(ks.length),o=this.timeline?.layers||[];if(!o.find(r=>r.id===i))return;let s=Xi(i,o),n=Ut({rows:this._displayRows(),displayIdx:e.index??0,allLayers:o,sourceSet:s});s.size>1?t.moveLayers([...s],n):t.moveLayer(i,n)},render(){if(!this.timeline)return a``;let e=this._displayRows(),t=this._rowCtx();return a`
      <div class="lp-root">
        <div class="lp-header">
          <lc-icon name="layers" size="13" class="text-primary"></lc-icon>
          <strong class="lp-title">Layers</strong>
          <span class="lp-count">${e.length}</span>
        </div>
        ${e.length===0?a`
          <div class="lp-empty">No layers yet.</div>
        `:a`
          <lc-droparea class="lp-list" orderable direction="vertical"
            .onDropped=${i=>this._onLayerDrop(i)}>
            ${e.map(i=>Zl(i,t))}
          </lc-droparea>
        `}
      </div>
    `}});var om=e=>typeof e=="string"&&e.startsWith("token:color."),sm=e=>typeof e=="string"&&e.startsWith("token:font."),nm=e=>String(e).replace(/^token:color\./,"").split("|")[0],rm=e=>String(e).replace(/^token:font\./,"").split("|")[0],_s=e=>e.brandKit??null,am=[300,400,500,600,700,800],lm=(e,t,i)=>{let o=e.brandColors||[];return o.length?i`
    <div class="brand-swatches">
      ${o.map(s=>i`
        <button class="brand-swatch" title=${`${s.name||s.value}${s.role?` (${s.role}, brand-linked)`:""}`}
          style="background:${s.value}"
          @click=${()=>t(s.role?`token:color.${s.role}|${s.value}`:s.value)}></button>
      `)}
    </div>
  `:""},tc=(e,t,i)=>i`
  <span class="field-input flex items-center gap-1.5 text-xs">
    <lc-icon name="palette" size="12" class="text-primary"></lc-icon> Brand · ${e}
    <button class="ml-auto opacity-60 hover:opacity-100" title="Unlink from brand" @click=${t}>
      <lc-icon name="x" size="11"></lc-icon>
    </button>
  </span>
`;ee("clip-color",(e,t,i,o)=>{let s=om(t),n=s?fi(t,_s(e))||"#000000":t||"#000000";return o`
    <div class="flex gap-1.5 items-center">
      <input type="color" class="color-swatch" .value=${n} @input=${r=>i(r.target.value)} />
      ${s?tc(nm(t),()=>i(n),o):o`<input type="text" class="field-input flex-1 font-mono" .value=${t??""}
            @input=${r=>i(r.target.value)} />`}
    </div>
    ${lm(e,i,o)}
  `});ee("clip-gradient",(e,t,i,o)=>{let s=t||{};return o`
    <div class="flex gap-1.5 items-center">
      <input type="color" class="color-swatch" .value=${s.from||"#000000"}
        @input=${n=>i({...s,from:n.target.value})} />
      <span class="text-muted">→</span>
      <input type="color" class="color-swatch" .value=${s.to||"#000000"}
        @input=${n=>i({...s,to:n.target.value})} />
      <input type="number" placeholder="angle" class="field-input w-16 flex-none" .value=${String(s.angle??180)}
        @input=${n=>i({...s,angle:Number(n.target.value)})} />
    </div>
  `});ee("clip-pan",(e,t,i,o)=>{let s=t||{scale:1,x:0,y:0};return o`
    <div class="grid grid-cols-3 gap-1.5">
      <input type="number" step="0.01" placeholder="scale" class="field-input" .value=${String(s.scale??1)}
        @input=${n=>i({...s,scale:Number(n.target.value)})} />
      <input type="number" step="5" placeholder="x" class="field-input" .value=${String(s.x??0)}
        @input=${n=>i({...s,x:Number(n.target.value)})} />
      <input type="number" step="5" placeholder="y" class="field-input" .value=${String(s.y??0)}
        @input=${n=>i({...s,y:Number(n.target.value)})} />
    </div>
  `});ee("clip-font",(e,t,i,o)=>{let s=sm(t),n=s?fi(t,_s(e))||"":t||"";return o`
    ${s?o`<div class="mb-1">${tc(rm(t),()=>i(n),o)}</div>`:""}
    <studio-font-picker .value=${n}
      @pick=${r=>i(r.detail.value??r.detail.family)}></studio-font-picker>
  `});ee("clip-weight",(e,t,i,o)=>{let s=fi(e.fontFamily,_s(e)),n=(s?fr(s)?.variants:null)||am,r=Number(t)||400;return o`
    <div class="weight-row">
      ${n.map(c=>o`
        <button class="weight-chip ${r===c?"is-active":""}"
          @click=${()=>i(c)}>${c}</button>
      `)}
    </div>
  `});ee("clip-icon",(e,t,i,o)=>o`
  <div class="flex gap-1.5 items-center">
    <input type="text" class="field-input flex-1 font-mono" placeholder="e.g. star, heart, zap"
      .value=${t??""} @input=${s=>i(s.target.value)} />
  </div>
`);ee("clip-markup",(e,t,i,o)=>{let s=e.spans,n=Array.isArray(s)&&s.length>0&&!vi(s),r=!n&&vi(s)?Ar(s):t??"";return o`
    <textarea rows="3" class="field-input field-textarea" .value=${r} ?disabled=${n}
      @input=${c=>i(c.target.value)}></textarea>
    ${n?o`<span class="text-xs text-muted">Styled text: edit via the slide's design form.</span>`:""}
    ${!n&&vi(s)?o`<span class="text-xs text-muted">==word== renders in the accent color.</span>`:""}
  `});ee("clip-file",(e,t,i,o)=>{let s=typeof t=="string"?t:"",{thumbUrl:n,onUpload:r,onReplace:c,onRemoveBg:d,onErase:f}=e,u=(e.accept||"image/*").includes("image");return o`
    <div class="flex gap-2 items-start">
      <div class="file-thumb" style=${n?`background-image:url(${n});`:""}>
        ${n?"":o`<lc-icon name="image" size="16" class="text-muted"></lc-icon>`}
      </div>
      <div class="flex-1 flex flex-col gap-1">
        <input type="text" class="field-input font-mono" placeholder="assets/your-image.png" .value=${s}
          @input=${g=>i(g.target.value)} />
        <div class="flex gap-1">
          <label class="file-upload-label">
            Upload
            <input type="file" accept=${e.accept||"image/*"}
              @change=${g=>{let h=g.target.files?.[0];h&&r(h),g.target.value=""}} />
          </label>
          ${s?o`<button class="file-clear-button" @click=${()=>i("")}>Clear</button>`:""}
          ${s&&u?o`
            ${c?o`<button class="file-clear-button" @click=${c}><lc-icon name="image" size="11"></lc-icon> Replace</button>`:""}
            ${d?o`<button class="file-clear-button" @click=${()=>d(s)}><lc-icon name="scissors" size="11"></lc-icon> Remove BG</button>`:""}
            ${f?o`<button class="file-clear-button" @click=${()=>f(s)}><lc-icon name="eraser" size="11"></lc-icon> Erase</button>`:""}
          `:""}
        </div>
      </div>
    </div>
  `});var ic=new Set(["box.x","box.y","rotation","opacity"]),cm=new Set(["color","gradient","pan","font","weight","icon"]),dm=(e,t)=>{let i={name:e.key,label:e.label,type:"text"};return e.help&&(i.help=e.help),e.options&&(i.options=e.options),e.min!=null&&(i.min=e.min),e.max!=null&&(i.max=e.max),e.step!=null&&(i.step=e.step),e.type==="longtext"?e.key==="text"&&t?.type==="text"?{...i,cmsType:"clip-markup"}:{...i,type:"textarea",rows:3}:e.type==="boolean"?{...i,type:"checkbox",checkboxLabel:e.label}:e.type==="file"?{...i,cmsType:"clip-file",accept:e.accept||"image/*"}:cm.has(e.type)?{...i,cmsType:`clip-${e.type}`}:e.type==="select"||e.type==="number"?{...i,type:e.type}:i},Qi=(e,t)=>e.filter(i=>!ic.has(i.key)).map(i=>dm(i,t)),Zi=(e,t)=>e?.type==="number"?t===""||t==null?null:Number(t):e?.type==="checkbox"?!!t:t,oc=(e,t)=>{if(!e.length)return[];let[i,...o]=e.map(s=>t(s));return i.filter(s=>!ic.has(s.key)&&s.type!=="file"&&o.every(n=>n.some(r=>r.key===s.key&&r.type===s.type)))},sc=(e,t)=>{let i={};for(let o of t){let s=e.map(n=>n[o.key]);s.every(n=>n===s[0])&&(i[o.key]=s[0])}return i};var pm=[{value:"normal",label:"Normal"},{value:"multiply",label:"Multiply"},{value:"screen",label:"Screen"},{value:"overlay",label:"Overlay"},{value:"darken",label:"Darken"},{value:"lighten",label:"Lighten"},{value:"color-dodge",label:"Color dodge"},{value:"color-burn",label:"Color burn"},{value:"hard-light",label:"Hard light"},{value:"soft-light",label:"Soft light"},{value:"difference",label:"Difference"},{value:"exclusion",label:"Exclusion"},{value:"hue",label:"Hue"},{value:"saturation",label:"Saturation"},{value:"color",label:"Color"},{value:"luminosity",label:"Luminosity"}],um=[{value:"alpha",label:"Alpha (transparency)"},{value:"luma",label:"Luma (brightness)"}],nc=({clip:e,on:t})=>{let i=k;return!e.type||e.type==="audio"||e.type==="color-bg"?"":a`
      <studio-filter-stack
        .filters=${e.filters||[]}
        .clipType=${e.type}
        @filters-change=${o=>i.updateClip(e.id,{filters:o.detail.filters})}>
      </studio-filter-stack>
      <button class="text-xs px-2 py-1 rounded border border-primary text-primary self-start flex items-center gap-1 hover:bg-default-hover"
        @click=${()=>t.openGallery("filters")}>
        <lc-icon name="grid-2x2" size="11"></lc-icon> Browse filters…
      </button>
    `},rc=({clip:e,layers:t,on:i})=>{let o=k;if(e.type==="audio"||e.type==="color-bg")return"";let s=e.effects||[],n=e.blend||"normal",r=e.mask||null,c=(t||[]).filter(d=>d.id&&d.id!==e.id&&d.type!=="group"&&d.type!=="audio");return a`
      <div class="anim-section flex flex-col gap-3">
        <label class="filter-param">
          <span class="filter-param-label">Blend mode</span>
          <select class="field-input" @change=${d=>o.updateClip(e.id,{blend:d.target.value})}>
            ${pm.map(d=>a`<option value=${d.value} ?selected=${d.value===n}>${d.label}</option>`)}
          </select>
        </label>

        <div class="flex flex-col gap-1">
          <span class="filter-param-label">Mask (track matte)</span>
          <select class="field-input" @change=${d=>{let f=d.target.value;o.updateClip(e.id,{mask:f?{type:r?.type||"alpha",source:f,invert:r?.invert||!1}:null})}}>
            <option value="" ?selected=${!r?.source}>None</option>
            ${c.map(d=>a`<option value=${d.id} ?selected=${r?.source===d.id}>${d.name||d.type} (${d.id})</option>`)}
          </select>
          ${r?.source?a`
            <div class="flex gap-2 items-center">
              <select class="field-input flex-1" @change=${d=>o.updateClip(e.id,{mask:{...r,type:d.target.value}})}>
                ${um.map(d=>a`<option value=${d.value} ?selected=${(r.type||"alpha")===d.value}>${d.label}</option>`)}
              </select>
              <label class="flex gap-1 items-center text-xs text-muted">
                <input type="checkbox" ?checked=${!!r.invert} @change=${d=>o.updateClip(e.id,{mask:{...r,invert:d.target.checked}})} /> Invert
              </label>
            </div>`:A}
        </div>

        <div class="flex flex-col gap-1">
          <span class="filter-param-label">GPU effects</span>
          ${s.length===0?a`<div class="anim-empty">No effects. Add a color grade, chroma key, or look below.</div>`:a`<div class="anim-list">
              ${s.map((d,f)=>{let u=Kn(d.id);return Bt({icon:u?.icon||"sparkles",name:u?.label,unknown:u?"":`Unknown effect: ${d.id}`,onRemove:()=>o.removeFromClipList(e.id,"effects",f),body:u?a`
                    <div class="anim-item-fields anim-item-fields-col">
                      ${(u.params||[]).map(g=>us(g,d.params?.[g.key],h=>o.patchClipListParams(e.id,"effects",f,{[g.key]:h})))}
                    </div>
                  `:null})})}
            </div>`}
          <div class="flex flex-wrap gap-1 mt-1">
            <button class="text-xs px-2 py-1 rounded border border-primary text-primary flex items-center gap-1 hover:bg-default-hover"
              @click=${()=>i.openGallery("effects")}>
              <lc-icon name="grid-2x2" size="11"></lc-icon> Browse…
            </button>
            ${ai.map(d=>a`
              <button class="text-xs px-2 py-1 rounded border border-default flex items-center gap-1 hover:bg-default-hover"
                title=${d.label} @click=${()=>o.addEffect(e.id,d.id)}>
                <lc-icon name=${d.icon||"sparkles"} size="11"></lc-icon> ${d.label}
              </button>`)}
          </div>
        </div>
      </div>
    `};var mm=[{value:"in",label:"Intro (in)"},{value:"out",label:"Outro (out)"},{value:"ambient",label:"Ambient (full)"}],fm=["linear","easeIn","easeOut","easeInOut","easeOutBack","easeInOutBack","easeOutBounce","easeOutElastic"],ac=({clip:e})=>{let t=k;if(e.type==="audio"||e.type==="color-bg")return"";let i=e.keyframes||[],o=new Set(i.map(n=>n.prop)),s=Fo.filter(n=>!o.has(n.value)&&(n.value!=="textReveal"||e.type==="text"));return a`
      <div class="anim-section flex flex-col gap-3">
        ${i.length===0?a`<div class="anim-empty">No keyframes. Add a property track below to animate it over time (t in ms from clip start).</div>`:A}
        ${i.map((n,r)=>{let c=Fo.find(d=>d.value===n.prop);return a`
            <div class="anim-item flex flex-col gap-1">
              <div class="anim-item-header">
                <lc-icon name="spline" size="12" class="text-primary"></lc-icon>
                <span class="anim-name">${c?.label||n.prop}</span>
                <button class="anim-remove" title="Remove track" @click=${()=>t.removeKeyframeChannel(e.id,r)}><lc-icon name="x" size="11"></lc-icon></button>
              </div>
              <div class="flex flex-col gap-1">
                ${n.channel.map((d,f)=>a`
                  <div class="flex gap-1 items-center text-xs">
                    <input type="number" class="field-input" style="width:4.5rem" .value=${String(d.t??0)} step="50" title="Time (ms)"
                      @change=${u=>t.patchKeyframe(e.id,r,f,{t:Number(u.target.value)})} />
                    <input type="number" class="field-input" style="width:4.5rem" .value=${String(d.value??0)} step=${c?.step||.05} title="Value"
                      @change=${u=>t.patchKeyframe(e.id,r,f,{value:Number(u.target.value)})} />
                    <select class="field-input flex-1" title="Easing into next key" @change=${u=>t.patchKeyframe(e.id,r,f,{easing:u.target.value})}>
                      ${fm.map(u=>a`<option value=${u} ?selected=${(d.easing||"linear")===u}>${u}</option>`)}
                    </select>
                    <button class="anim-remove" title="Remove key" @click=${()=>t.removeKeyframe(e.id,r,f)}><lc-icon name="x" size="10"></lc-icon></button>
                  </div>`)}
                <button class="text-xs px-2 py-1 rounded border border-default self-start flex items-center gap-1 hover:bg-default-hover" @click=${()=>t.addKeyframe(e.id,r)}>
                  <lc-icon name="plus" size="11"></lc-icon> Add key
                </button>
              </div>
            </div>`})}
        ${s.length?a`
          <div class="flex flex-col gap-1">
            <span class="filter-param-label">Animate a property</span>
            <div class="flex flex-wrap gap-1">
              ${s.map(n=>a`
                <button class="text-xs px-2 py-1 rounded border border-default flex items-center gap-1 hover:bg-default-hover" @click=${()=>t.addKeyframeChannel(e.id,n.value)}>
                  <lc-icon name="plus" size="11"></lc-icon> ${n.label}
                </button>`)}
            </div>
          </div>`:A}
      </div>
    `},lc=({clip:e,addAnimOpen:t,on:i})=>{let o=k;if(e.type==="audio")return"";let s=e.animations||[];return a`
      <div class="anim-section">

        ${s.length===0?a`<div class="anim-empty">No animations yet. Add one below to make this clip move.</div>`:a`
            <div class="anim-list">
              ${s.map((n,r)=>{let c=Un(n.presetId),d=n.params?.duration??c?.defaultParams.duration??400;return Bt({icon:c?.icon,name:c?.label,unknown:c?"":`Unknown preset: ${n.presetId}`,onRemove:()=>o.removeFromClipList(e.id,"animations",r),body:c?a`
                    <div class="anim-item-fields">
                      <select class="anim-input" .value=${n.range||"in"}
                        @change=${f=>o.patchClipListItem(e.id,"animations",r,{range:f.target.value})}>
                        ${mm.map(f=>a`<option value=${f.value}>${f.label}</option>`)}
                      </select>
                      <input type="number" class="anim-input" min="0" step="50" placeholder="ms" .value=${String(d)}
                        @input=${f=>o.patchClipListParams(e.id,"animations",r,{duration:Number(f.target.value)})} />
                    </div>
                  `:null})})}
            </div>
          `}

        <div class="anim-add-wrap flex items-center gap-1">
          <button class="anim-add-trigger" @click=${()=>i.toggleAddAnimation()}>
            <lc-icon name="plus" size="11"></lc-icon> Add animation
          </button>
          <button class="anim-add-trigger" @click=${()=>i.openGallery("presets")}>
            <lc-icon name="grid-2x2" size="11"></lc-icon> Browse…
          </button>
          ${t?a`
            <div class="anim-add-menu">
              ${["in","out","ambient"].map(n=>{let r=ni(e.type,n);return r.length?a`
                  <div class="anim-cat-label">${n}</div>
                  ${r.map(c=>a`
                    <button class="anim-cat-item" @click=${()=>{o.addAnimation(e.id,c.id,n),i.toggleAddAnimation()}}>
                      <lc-icon name=${c.icon||"circle"} size="11" class="text-primary"></lc-icon> ${c.label}
                    </button>
                  `)}
                `:""})}
            </div>
          `:""}
        </div>
      </div>
    `};var Ss=new Set(["text","image","video","shape","gif","lottie","scene","captions"]),hm=new Set(["shape","gif","lottie","scene"]),gm=[{axis:"x",value:0,icon:"align-start-vertical",title:"Align left"},{axis:"x",value:.5,icon:"align-center-vertical",title:"Align center horizontally"},{axis:"x",value:1,icon:"align-end-vertical",title:"Align right"},{axis:"y",value:0,icon:"align-start-horizontal",title:"Align top"},{axis:"y",value:.5,icon:"align-center-horizontal",title:"Align middle vertically"},{axis:"y",value:1,icon:"align-end-horizontal",title:"Align bottom"}],cc=({clip:e})=>{let t=k;if(!Ss.has(e.type))return"";let i=e.box||{},o=i.x??.5,s=i.y??.5,n=e.rotation||0,r=e.opacity!=null?e.opacity:1,c=hm.has(e.type);return a`
      <div class="layout-section">

        <div class="layout-subgroup">
          <div class="layout-sublabel">Alignment</div>
          <div class="align-row">
            ${gm.map(d=>a`
              <button class="align-button" title=${d.title}
                @click=${()=>t.setClipField(e.id,`box.${d.axis}`,d.value)}>
                <lc-icon name=${d.icon} size="13"></lc-icon>
              </button>
            `)}
          </div>
        </div>

        <div class="layout-subgroup">
          <div class="layout-sublabel">Position</div>
          <div class="grid grid-cols-2 gap-1.5">
            <label class="xy-input">
              <span>X</span>
              <input type="number" step="0.01" class="field-input" .value=${String(o)}
                @input=${d=>t.setClipField(e.id,"box.x",d.target.value===""?null:Number(d.target.value))} />
            </label>
            <label class="xy-input">
              <span>Y</span>
              <input type="number" step="0.01" class="field-input" .value=${String(s)}
                @input=${d=>t.setClipField(e.id,"box.y",d.target.value===""?null:Number(d.target.value))} />
            </label>
          </div>
        </div>

        ${c?a`
          <div class="layout-subgroup">
            <div class="layout-sublabel">Dimensions (0–1)</div>
            <div class="grid grid-cols-2 gap-1.5">
              <label class="xy-input">
                <span>W</span>
                <input type="number" min="0.01" max="1" step="0.01" class="field-input" .value=${String(i.w??"")}
                  @input=${d=>t.setClipField(e.id,"box.w",d.target.value===""?null:Number(d.target.value))} />
              </label>
              <label class="xy-input">
                <span>H</span>
                <input type="number" min="0.01" max="1" step="0.01" class="field-input" .value=${String(i.h??"")}
                  @input=${d=>t.setClipField(e.id,"box.h",d.target.value===""?null:Number(d.target.value))} />
              </label>
            </div>
          </div>
        `:""}

        <div class="layout-subgroup">
          <div class="layout-sublabel">Rotation</div>
          <div class="rot-row">
            <input type="number" step="1" class="field-input flex-1" .value=${String(n)}
              @input=${d=>t.setClipField(e.id,"rotation",d.target.value===""?0:Number(d.target.value))} />
            <button class="icon-btn" title="Reset rotation" @click=${()=>t.setClipField(e.id,"rotation",0)}>
              <lc-icon name="rotate-ccw" size="12"></lc-icon>
            </button>
          </div>
        </div>

        <div class="layout-subgroup">
          <div class="layout-sublabel">Opacity · ${Math.round(r*100)}%</div>
          <input type="range" min="0" max="1" step="0.01" class="opacity-slider"
            .value=${String(r)}
            @input=${d=>t.setClipField(e.id,"opacity",Number(d.target.value))} />
        </div>
      </div>
    `};var bm=()=>k.takePendingTextFocus(),ym=e=>mi(e).colors.filter(t=>t.value),vm={effects:"effects",filters:"filters",presets:"animations"},dc=e=>lr.items.value.find(t=>t.id===e)??null,xm=e=>({uri:e,hash:"",ext:"",size:0,mimeType:"",kind:"image",companions:{},tags:[],derivedFrom:[]}),pc=T({tag:"studio-props-editor",style:!0,props:{clip:l.object(),fields:l.array({defaultValue:[]}),slug:"",thumbs:l.object({defaultValue:{}}),addAnimOpen:!1,section:"fields",brandKit:l.object({defaultValue:null,sync:"studioDoc"}),layers:[]},connected(){this._maybeFocusText()},updated(){this._maybeFocusText()},_maybeFocusText(){if(this.clip?.type!=="text")return;let e=bm();e&&e===this.clip.id&&this._focusTextField()},_focusTextField(e=0){let t=this.querySelector("textarea.field-textarea");if(t){t.focus(),t.select?.();return}e<8&&requestAnimationFrame(()=>this._focusTextField(e+1))},async willUpdate({changedProps:e}){if(this.section!=="fields"||!e.has("clip")&&!e.has("slug")||!this.clip||!this.slug)return;let t=(this.fields||[]).filter(s=>s.type==="file");if(t.length===0)return;let i={...this.thumbs},o=!1;for(let s of t){let n=this.clip[s.key],r=`${s.key}:${n}`;if(!n||i[r])continue;let c=await Dn(Pt(this.slug,n));c&&(i[r]=c,o=!0)}o&&(this.thumbs=i)},async _onUpload(e,t){if(!t||!this.slug)return;let i=await nr(t);k.updateClip(this.clip.id,{[e]:i})},async _runGenerate(e,t,i){if(!i||!this.slug)return;let o=await e.run(xm(Pt(this.slug,i)));typeof o=="string"&&o&&k.updateClip(this.clip.id,{[t]:o})},_formFields(){let e=this.clip,t=s=>Re.value.includes(s),i=dc("bg-removal"),o=dc("inpaint");return Qi(this.fields||[],e).map(s=>s.cmsType==="clip-file"?{...s,thumbUrl:this.thumbs[`${s.name}:${this.clip?.[s.name]}`],onUpload:n=>this._onUpload(s.name,n),...t("library")?{onReplace:()=>Ji("studio.image.replace")}:{},...i?{onRemoveBg:n=>this._runGenerate(i,s.name,n)}:{},...o?{onErase:n=>this._runGenerate(o,s.name,n)}:{}}:s.cmsType==="clip-markup"?{...s,spans:e?.type==="text"?e.spans:null}:s.cmsType?.startsWith("clip-")?{...s,brandKit:this.brandKit,brandColors:ym(this.brandKit),fontFamily:this.clip?.fontFamily}:s)},render(){if(!this.clip)return a`<p class="text-xs text-muted">No clip selected.</p>`;let e={clip:this.clip,layers:this.layers||[],addAnimOpen:this.addAnimOpen,on:{openGallery:i=>k.openInsertBrowser("effects",vm[i]||"effects"),toggleAddAnimation:()=>{this.addAnimOpen=!this.addAnimOpen}}};if(this.section==="layout")return a`<div class="props-root flex flex-col gap-2.5">${cc(e)}</div>`;if(this.section==="style")return a`<div class="props-root flex flex-col gap-2.5">${nc(e)}${rc(e)}</div>`;if(this.section==="motion")return a`<div class="props-root flex flex-col gap-2.5">${lc(e)}${ac(e)}</div>`;let t=this._formFields();return a`
      <div class="props-root flex flex-col gap-2.5">
        <lc-form layout="stacked" .fields=${t} .data=${this.clip}
          @field-change=${i=>k.setClipField(this.clip.id,i.detail.name,Zi(t.find(o=>o.name===i.detail.name),i.detail.value))}>
        </lc-form>
      </div>
    `}});var uc=T({tag:"studio-save-snippet-modal",props:{open:!1,groupId:"",timeline:l.object(),slug:"",name:"",description:"",saving:!1,error:""},events:{saved:l.object({id:l.string()}),close:l.any()},willUpdate({changedProps:e}){if(e.has?.("open")&&this.open){let t=(this.timeline?.layers||[]).find(i=>i.id===this.groupId);this.name=t?.name||"Untitled snippet",this.description="",this.error=""}},async _save(){let e=(this.name||"").trim();if(!e){this.error="Name is required.";return}if(!this.groupId||!this.timeline){this.error="No group selected.";return}this.saving=!0,this.error="";try{let t=await Qn({timeline:this.timeline,groupId:this.groupId,name:e,description:this.description,slug:this.slug});if(!t?.id)throw new Error("Failed to save snippet.");Q.notify({title:"Snippet saved",body:`"${e}" added to your snippets.`,kind:"success"}),this.$emit("saved",{id:t.id}),this._close()}catch(t){this.error=t instanceof Error?t.message:String(t)}this.saving=!1},_close(){this.open=!1,this.groupId="",this.$emit("close")},render(){return this.open?a`
      <lc-modal size="sm" ?open=${this.open} @modal-close=${()=>this._close()}>
        <div slot="header" class="flex items-center gap-2 text-sm font-semibold">
          <lc-icon name="bookmark-plus" size="16"></lc-icon> Save as snippet
        </div>
        <div class="flex flex-col gap-3">
          <div class="flex flex-col gap-1">
            <label class="text-xs font-medium text-muted">Name</label>
            <lc-input type="text" size="sm" fullWidth placeholder="My snippet"
              .value=${this.name}
              @input=${e=>this.name=e.detail.value}></lc-input>
          </div>
          <div class="flex flex-col gap-1">
            <label class="text-xs font-medium text-muted">Description (optional)</label>
            <lc-input type="text" size="sm" fullWidth placeholder="Short note about this snippet"
              .value=${this.description}
              @input=${e=>this.description=e.detail.value}></lc-input>
          </div>
          <div class="text-[11px] text-muted">
            Saves to your workspace snippets folder. You'll be able to insert it into any project from the Snippets browser.
          </div>
          ${this.error?a`<div class="text-xs text-danger">${this.error}</div>`:""}
        </div>
        <div slot="footer" class="flex items-center justify-end gap-2">
          <lc-button size="sm" variant="ghost" @click=${()=>this._close()}>Cancel</lc-button>
          <lc-button size="sm" variant="primary" ?disabled=${this.saving||!this.name.trim()}
            @click=${()=>this._save()}>
            <lc-icon name="check" size="13"></lc-icon> ${this.saving?"Saving\u2026":"Save snippet"}
          </lc-button>
        </div>
      </lc-modal>
    `:a``}});var $m=[{mime:"video/mp4;codecs=avc1.42E01E,mp4a.40.2",ext:"mp4"},{mime:"video/webm;codecs=vp9,opus",ext:"webm"},{mime:"video/webm;codecs=vp8,opus",ext:"webm"},{mime:"video/webm",ext:"webm"}],wm=()=>{if(typeof MediaRecorder>"u")return null;for(let e of $m)if(MediaRecorder.isTypeSupported(e.mime))return e;return{mime:"",ext:"webm"}},km=e=>{let t=Math.floor(e/1e3);return`${Math.floor(t/60)}:${String(t%60).padStart(2,"0")}`},mc=T({tag:"studio-screen-recorder",style:!0,props:{open:!1,audio:!0,recording:!1,elapsedMs:0,error:"",_chunks:l.array({reactive:!1,defaultValue:[]}),_startAt:l.number({reactive:!1,defaultValue:0}),_tick:l.number({reactive:!1,defaultValue:0}),_recorder:l.object({reactive:!1,defaultValue:null}),_stream:l.object({reactive:!1,defaultValue:null}),_mime:l.string({reactive:!1,defaultValue:""}),_ext:l.string({reactive:!1,defaultValue:""})},events:{close:l.any(),recorded:l.object({blob:l.any(),durationMs:l.number(),ext:l.string()})},disconnected(){this._cleanup()},updated({changedProps:e}){e.has("open")&&(this.open?this._reset():this._cleanup())},_reset(){this.recording=!1,this.elapsedMs=0,this.error="",this._chunks=[],this._startAt=0,this._tick=0},_cleanup(){this._tick&&(clearInterval(this._tick),this._tick=0);try{this._recorder?.state==="recording"&&this._recorder.stop()}catch{}try{this._stream?.getTracks?.().forEach(t=>t.stop())}catch{}this._recorder=null,this._stream=null;let e=this._previewEl();e&&(e.srcObject=null)},_previewEl(){return this.querySelector?.("video.preview")},async _start(){if(this.error="",!navigator.mediaDevices?.getDisplayMedia){this.error="Screen capture not supported in this browser.";return}let e=wm();if(!e){this.error="MediaRecorder unsupported.";return}let t;try{t=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:30},audio:this.audio})}catch(s){s instanceof Error&&s.name==="NotAllowedError"?this.error="Screen-capture permission denied.":this.error=`Could not start capture: ${s instanceof Error?s.message:s}`;return}this._stream=t,this._chunks=[],this._mime=e.mime,this._ext=e.ext;let i=this._previewEl();i&&(i.srcObject=t,i.muted=!0,await i.play().catch(()=>{})),t.getVideoTracks()[0]?.addEventListener("ended",()=>{this.recording&&this._stop()});let o=new MediaRecorder(t,e.mime?{mimeType:e.mime}:void 0);o.ondataavailable=s=>{s.data?.size&&this._chunks.push(s.data)},o.onstop=()=>this._onStopped(),o.start(250),this._recorder=o,this._startAt=performance.now(),this.recording=!0,this._tick=window.setInterval(()=>{this.elapsedMs=performance.now()-this._startAt},100)},_stop(){if(this._recorder)try{this._recorder.state==="recording"&&this._recorder.stop()}catch{}},_onStopped(){this._tick&&(clearInterval(this._tick),this._tick=0);let e=new Blob(this._chunks,{type:this._mime||"video/webm"}),t=performance.now()-this._startAt;try{this._stream?.getTracks?.().forEach(i=>i.stop())}catch{}this._stream=null,this.recording=!1,this.$emit("recorded",{blob:e,durationMs:t,ext:this._ext||"webm"}),this.open=!1,this.$emit("close")},_cancel(){this._cleanup(),this.open=!1,this.$emit("close")},render(){return this.open?a`
      <lc-modal size="md" ?open=${this.open}
        .closeOnBackdropClick=${!this.recording}
        .closeOnEscape=${!this.recording}
        @modal-close=${()=>{this.recording||this._cancel()}}>
        <div slot="header" class="flex items-center gap-2 text-sm font-semibold">
          <lc-icon name="monitor-dot" size="16"></lc-icon> Screen recording
        </div>

        <div class="flex flex-col gap-3">
          ${this.error?a`
            <div class="alert-error">${this.error}</div>
          `:""}

          <div class="preview-frame">
            ${this.recording?a`<video class="preview" autoplay muted playsinline></video>`:a`
                <div class="preview-placeholder">
                  <lc-icon name="monitor" size="36"></lc-icon>
                  <div class="mt-2">Click <strong class="text-primary">Start recording</strong> and pick a screen, window, or browser tab.</div>
                  <div class="mt-1 text-xs text-muted">When you stop, the recording is added to the timeline at the playhead.</div>
                </div>
              `}
          </div>

          <label class="flex items-center gap-2 text-xs ${this.recording?"opacity-40":""}">
            <input type="checkbox" .checked=${this.audio} ?disabled=${this.recording}
              @change=${e=>this.audio=e.target.checked} />
            Capture system / tab audio (when offered by the picker)
          </label>

          <div class="flex items-center gap-2">
            <div class="flex-1 font-mono text-sm">
              ${this.recording?a`<span class="rec-dot">●</span> Recording · <strong>${km(this.elapsedMs)}</strong>`:a`<span class="text-muted">Idle</span>`}
            </div>
          </div>
        </div>

        <div slot="footer" class="flex items-center justify-end gap-2">
          ${this.recording?a`
              <lc-button danger size="sm" @click=${()=>this._stop()}>
                <lc-icon name="square" size="13" solid></lc-icon> Stop &amp; add to timeline
              </lc-button>
            `:a`
              <lc-button ghost size="sm" @click=${()=>this._cancel()}>Cancel</lc-button>
              <lc-button primary size="sm" @click=${()=>this._start()}>
                <lc-icon name="monitor-up" size="14"></lc-icon> Start recording
              </lc-button>
            `}
        </div>
      </lc-modal>
    `:a``}});var _m=150,fc=T({tag:"studio-snippet-fill-modal",style:!0,props:{open:!1,snippetId:"",values:l.object({defaultValue:{}}),previewUrl:"",rendering:!1,_previewTimer:l.number({reactive:!1,defaultValue:0})},events:{insert:l.object({snippetId:l.string(),inputs:l.any()}),close:l.any()},willUpdate({changedProps:e}){if(e.has?.("open")&&this.open){let t=Ge(this.snippetId);this.values=Vt(t?.inputs||[]),this.previewUrl="",queueMicrotask(()=>this._schedulePreview())}if(e.has?.("snippetId")&&this.open){let t=Ge(this.snippetId);this.values=Vt(t?.inputs||[]),this.previewUrl="",this._schedulePreview()}},disconnected(){this._previewTimer&&(clearTimeout(this._previewTimer),this._previewTimer=0)},_onChange(e,t){this.values={...this.values,[e]:t},this._schedulePreview()},_schedulePreview(){this._previewTimer&&clearTimeout(this._previewTimer),this._previewTimer=window.setTimeout(()=>this._renderPreview(),_m)},async _renderPreview(){let e=Ge(this.snippetId);if(typeof e?.build=="function"){this.rendering=!0;try{let t=await N.snippetPreview(e,this.values);this.previewUrl=t}catch(t){console.warn("[studio/snippet-preview] failed:",t instanceof Error?t.message:t)}this.rendering=!1}},_close(){this.open=!1,this.$emit("close")},_insert(){this.snippetId&&(this.$emit("insert",{snippetId:this.snippetId,inputs:this.values}),this._close())},render(){if(!this.open)return a``;let e=Ge(this.snippetId);return e?a`
      <lc-modal size="lg" ?open=${this.open} @modal-close=${()=>this._close()}>
        <div slot="header" class="flex items-center gap-2 text-sm font-semibold">
          <lc-icon name=${e.icon||"sparkles"} size="16"></lc-icon>
          ${e.name}
        </div>
        <div class="sf-grid">
          <div class="sf-form">
            ${e.description?a`<div class="sf-desc">${e.description}</div>`:""}
            ${le(e.inputs||[],this.values,(t,i)=>this._onChange(t,i))}
          </div>
          <div class="sf-preview-wrap">
            <div class="sf-preview-label">
              Preview ${this.rendering?a`<span class="sf-rendering">rendering…</span>`:""}
            </div>
            <div class="sf-preview-frame">
              ${this.previewUrl?a`<img src=${this.previewUrl} alt="Snippet preview" />`:a`<div class="sf-preview-empty">Preparing preview…</div>`}
            </div>
          </div>
        </div>
        <div slot="footer" class="flex items-center justify-end gap-2">
          <lc-button size="sm" variant="ghost" @click=${()=>this._close()}>Cancel</lc-button>
          <lc-button size="sm" variant="primary" @click=${()=>this._insert()}>
            <lc-icon name="check" size="13"></lc-icon> Insert
          </lc-button>
        </div>
      </lc-modal>
    `:a``}});var hc=T({tag:"studio-template-fill-strip",style:!0,props:{templateId:"",output:"",lengths:l.object({attribute:!1,defaultValue:null}),savedAt:0,_thumbs:l.array({defaultValue:[]}),_warnings:l.array({defaultValue:[]}),_pending:!1,_seq:l.number({reactive:!1,defaultValue:0})},updated({changedProps:e}){if(["templateId","output","lengths","savedAt"].some(t=>e.has(t)))return this._load()},async _load(){let e=++this._seq;if(!this.templateId||!this.output)return;this._pending=!0;let t=this.lengths??{},i=await N.loadTemplate(this.templateId).catch(()=>null),o=i?N.templateKind(i.manifest.kind):null,s=o?await N.fillTemplate({templateId:this.templateId,inputs:sr(o,t),outputs:[this.output]}).catch(()=>null):null;if(e!==this._seq)return;let n=s?.outputs[this.output]?.pages??[];this._warnings=s?.warnings??[];let r=await Promise.all(n.map((c,d)=>N.templatePreview(this.templateId,{output:this.output,page:d,lengths:t,width:120})));e===this._seq&&(this._thumbs=r,this._pending=!1)},render(){let e=this._thumbs.length;return a`
      <div class="tfs-head">
        <span>The sample fills ${e} ${e===1?"page":"pages"}</span>
        ${this._pending?a`<lc-icon name="loader-circle" size="11" class="animate-spin"></lc-icon>`:""}
      </div>
      <div class="tfs-pages">
        ${this._thumbs.map((t,i)=>t?a`<img class="tfs-page" src=${t} alt=${`Page ${i+1}`} title=${`Page ${i+1}`}>`:a`<div class="tfs-page tfs-empty">${i+1}</div>`)}
      </div>
      ${this._warnings.map(t=>a`<div class="tfs-warning">${t}</div>`)}
    `}});var eo=({id:e,icon:t,title:i,badge:o=null,actions:s="",collapsed:n,onToggle:r,onClose:c=null,body:d})=>a`
  <section class="insp-panel ${n?"is-collapsed":""}" data-panel=${e}>
    <header class="insp-panel-header" @click=${r}>
      <lc-icon name=${n?"chevron-right":"chevron-down"} size="11" class="insp-panel-chevron"></lc-icon>
      <lc-icon name=${t} size="12"></lc-icon>
      <span class="insp-panel-title">${i}</span>
      ${o!=null&&o>0?a`<span class="insp-panel-badge">${o}</span>`:""}
      <div class="insp-panel-actions" @click=${f=>f.stopPropagation()}>${s}</div>
      ${c?a`
        <button class="insp-panel-close" title="Close panel" @click=${f=>{f.stopPropagation(),c()}}>
          <lc-icon name="x" size="12"></lc-icon>
        </button>
      `:""}
    </header>
    ${n?"":a`<div class="insp-panel-body">${d}</div>`}
  </section>
`,gc=({context:e="",items:t})=>a`
  <div class="insp-topbar">
    <span class="insp-topbar-title">Inspector</span>
    ${e?a`<span class="insp-topbar-context">${e}</span>`:""}
    <div class="insp-topbar-spacer"></div>
    <button class="insp-topbar-btn" title="Panels"
      @click=${i=>i.currentTarget.nextElementSibling?.toggle(i.currentTarget)}>
      <lc-icon name="sliders-horizontal" size="14"></lc-icon>
    </button>
    <lc-dropdown position="bottom-right" .items=${t}></lc-dropdown>
  </div>
`;var bc=(e,{timeline:t})=>{let i=k,o=(t?.layers||[]).filter(s=>s.parentId===e.id).length;return a`
    <div class="flex flex-col gap-2">
      <label class="text-[10px] uppercase tracking-wider text-muted font-semibold">Group name</label>
      <lc-input type="text" size="sm" fullWidth placeholder="Group"
        .value=${e.name||""}
        @input=${s=>i.updateClip(e.id,{name:(s.detail.value||"").trim()||null})}></lc-input>
      <div class="text-[11px] text-muted">${o} child${o===1?"":"ren"} · click an item in the layer list (or double-click on canvas) to edit individually.</div>
      <label class="flex items-center gap-1.5 mt-2 text-xs text-muted cursor-pointer">
        <input type="checkbox" .checked=${!!e.hidden}
          @change=${s=>i.updateClip(e.id,{hidden:s.target.checked})} />
        Hide group (cascades to all children)
      </label>
    </div>
  `},yc=(e,{clip:t,slug:i,timeline:o})=>{if(e==="captions")return a`<studio-captions-panel .clip=${t} .slug=${i}></studio-captions-panel>`;let s=t?.type?ae[t.type]:null,n=e==="properties"?"fields":e;return a`<studio-props-editor .clip=${t} .fields=${s?.fields||[]} .layers=${o?.layers||[]} .slug=${i} section=${n}></studio-props-editor>`};var Sm=e=>`${Math.max(0,Math.round((e||0)/100)/10).toFixed(1)}s`,Tm=({w:e,h:t})=>{let i=e>=t?34:Math.round(34*e/t),o=e>=t?Math.round(34*t/e):34;return a`<div slot="media" class="insp-format-box" style="width:${i}px;height:${o}px;"></div>`},vc=({project:e,meta:t,timeline:i})=>{let o=k;if(!t)return a`<div class="text-xs text-muted">No timeline loaded.</div>`;let s=e?.kind||"video",n=s==="video";return a`
    <div class="insp-row">
      <span class="insp-row-label">Name</span>
      <lc-input size="sm" fullWidth .value=${e?.name||""}
        @change=${r=>{let c=String(r.detail.value||"").trim();c&&c!==e?.name&&o.renameProject(c)}}></lc-input>
    </div>
    <div class="insp-format-tiles">
      ${br(e?.kind).map(r=>a`
        <lc-tile size="sm" aspect="auto" interactive label=${r.label} meta=${`${r.w}\xD7${r.h} \xB7 ${r.hint}`}
          ?selected=${t.width===r.w&&t.height===r.h}
          @select=${()=>o.patchMeta({width:r.w,height:r.h})}>
          ${Tm(r)}
        </lc-tile>
      `)}
    </div>
    <div class="insp-row">
      <span class="insp-row-label">Size</span>
      <lc-number-input .showButtons=${!1} min="16" step="1" .value=${t.width}
        @change=${r=>{let c=Math.max(16,Math.round(Number(r.detail.value)||0));c&&o.patchMeta({width:c})}}></lc-number-input>
      <span class="insp-unit">×</span>
      <lc-number-input .showButtons=${!1} min="16" step="1" unit="px" .value=${t.height}
        @change=${r=>{let c=Math.max(16,Math.round(Number(r.detail.value)||0));c&&o.patchMeta({height:c})}}></lc-number-input>
    </div>
    ${n?a`
      <div class="insp-row">
        <span class="insp-row-label">FPS</span>
        <lc-number-input .showButtons=${!1} min="1" max="60" step="1" .value=${t.fps}
          @change=${r=>{let c=Math.min(60,Math.max(1,Math.round(Number(r.detail.value)||0)));c&&o.patchMeta({fps:c})}}></lc-number-input>
      </div>
      <div class="insp-row">
        <span class="insp-row-label">Duration</span>
        <lc-number-input .showButtons=${!1} min="1" step="0.1" unit="s" .value=${Math.round(t.duration/100)/10}
          @change=${r=>{let c=Number(r.detail.value);Number.isFinite(c)&&c>=1&&o.patchMeta({duration:Math.round(c*1e3)})}}></lc-number-input>
        <lc-button ghost size="sm" icon="fold-horizontal" tooltip="Trim duration to the end of the last media clip" @click=${()=>o.fitToContent()}>Fit</lc-button>
      </div>
    `:""}
    <div class="insp-row">
      <span class="insp-row-label">Background</span>
      <lc-color-picker .value=${t.background||"#0a0a0a"}
        @change=${r=>o.patchMeta({background:r.detail.value})}></lc-color-picker>
    </div>
    ${n?a`
      <div class="insp-row">
        <span class="insp-row-label">Cover</span>
        <span class="text-xs ${e?.coverMs!=null?"text-default":"text-muted"} flex-1">
          ${e?.coverMs!=null?`at ${Sm(e.coverMs)}`:"not set"}
        </span>
        <lc-button ghost size="sm" icon="camera" tooltip="Use the current playhead frame as the render cover" @click=${()=>o.setCover()}>Use current frame</lc-button>
      </div>
    `:""}
    ${s==="carousel"?a`
      <div class="insp-row">
        <span class="insp-row-label">Motion</span>
        ${xr(i)?a`
          <lc-button border size="xs" @click=${()=>o.togglePlay()}>
            <lc-icon name=${o.playing?"pause":"play"} size="12"></lc-icon> ${o.playing?"Pause":"Play"}
          </lc-button>
          ${$r(i)?"":a`<lc-button border size="xs" @click=${()=>o.removeSlideMotion()}><lc-icon name="image" size="12"></lc-icon> Static</lc-button>`}
        `:wr(i)?a`
          <lc-button border size="xs" @click=${()=>o.addSlideMotion()}><lc-icon name="scan-search" size="12"></lc-icon> Add motion</lc-button>
        `:a`<span class="text-xs text-muted">Add a photo to animate the slide.</span>`}
      </div>
      <div class="insp-row" style="align-items:flex-start">
        <span class="insp-row-label">Recurring</span>
        <div class="flex flex-1 flex-col gap-2">
          <label class="flex items-center justify-between gap-2 text-xs text-default">Title reminder
            <lc-switch ?checked=${e?.elementToggles?.["title-reminder"]!==!1}
              @change=${r=>o.toggleElement("title-reminder",!!r.target.checked)}></lc-switch></label>
          <label class="flex items-center justify-between gap-2 text-xs text-default">Branding (@handle)
            <lc-switch ?checked=${e?.elementToggles?.branding!==!1}
              @change=${r=>o.toggleElement("branding",!!r.target.checked)}></lc-switch></label>
        </div>
      </div>
    `:""}
  `},xc=({project:e})=>{let t=k,i=gr(e?.objective),o=t.objectiveChecklist();return a`
    <div class="obj-chips">
      <lc-tag size="sm" clickable ?selected=${!i} @click=${()=>t.setObjective(null)}>None</lc-tag>
      ${hr.map(s=>a`
        <lc-tag size="sm" clickable ?selected=${i?.id===s.id} title=${s.description} @click=${()=>t.setObjective(s.id)}>
          <lc-icon name=${s.icon} size="12"></lc-icon> ${s.label}
        </lc-tag>
      `)}
    </div>
    ${i?a`
      <div class="obj-desc">${i.description}</div>
      <ul class="obj-tips">
        ${i.tips.map(s=>a`<li>${s}</li>`)}
      </ul>
      <div class="obj-checklist">
        ${o.map(s=>a`
          <div class="obj-check ${s.done?"is-done":""}">
            <lc-icon name=${s.done?"circle-check":"circle"} size="14"></lc-icon>
            <span>${s.label}</span>
          </div>
        `)}
      </div>
    `:a`<div class="text-xs text-muted">Pick what this content is optimized for.</div>`}
  `},$c=({timeline:e})=>a`
  <studio-filter-stack
    .filters=${e?.filters||[]}
    clipType="any"
    emptyText="Apply a filter to the whole composition; stacks with per-clip filters."
    @filters-change=${t=>k.updateScene({filters:t.detail.filters})}>
  </studio-filter-stack>
`,wc=({caption:e,perSlideCaptions:t,slideCaptions:i,activePage:o,pageCount:s})=>{let n=k,r=t?i[o]||"":e;return a`
    <div class="flex items-center justify-between gap-2 mb-1.5">
      <span class="text-xs text-muted">${t?`Slide ${o+1} of ${s}`:"Whole post"}</span>
      <div class="flex items-center gap-2">
        <lc-switch size="sm" label="Per-slide" ?checked=${t}
          @change=${c=>n.togglePerSlideCaptions(!!c.detail.checked)}></lc-switch>
        <lc-button ghost size="sm" icon="copy" tooltip="Copy the main caption and every per-slide caption as one block"
          @click=${()=>n.copyCaptions()}>Copy all</lc-button>
      </div>
    </div>
    <lc-textarea rows="3" fullWidth resize="vertical"
      placeholder=${t?`Caption for slide ${o+1}\u2026`:"One caption for the whole post\u2026"}
      .value=${r}
      @input=${c=>n.setActiveCaption(c.detail.value)}></lc-textarea>
    ${t?a`<div class="text-2xs text-muted mt-1">Select a slide to caption it. Empty slides fall back to the main caption.</div>`:""}
  `};var Cm=["opacity","box.x","box.y","rotation"],Mm=["$n","$page","$pages","$rest","$total"],Cs=e=>e.label||fe(e),to=e=>e.variables.filter(t=>t.type==="list"),Ms=e=>Array.isArray(e)?e.join(" & "):typeof e=="string"?e:"",Es=e=>{let t=String(e??"").split("&").map(i=>i.trim()).filter(Boolean);return t.length?t.length===1?t[0]:t:null},Em=e=>navigator.clipboard?.writeText(e).catch(()=>{}),Ts=e=>a`<lc-tag size="xs" clickable title="Copy {${e}}" @click=${()=>Em(`{${e}}`)}>{${e}}</lc-tag>`,Im=e=>a`
  <div class="insp-template-chips">
    ${e.variables.filter(t=>t.type!=="list").map(t=>Ts(fe(t)))}
    ${Mm.map(Ts)}
  </div>
  ${to(e).map(t=>a`
    <div class="insp-template-list">
      <span class="text-[10px] uppercase tracking-wider text-muted font-semibold">In a repeat over ${fe(t)}</span>
      <div class="insp-template-chips">${(t.itemSchema??[]).map(i=>Ts(fe(i)))}</div>
    </div>
  `)}
`,kc=(e,{template:t,timeline:i})=>{let o=t?N.templateKind(t.kind):null;if(!o)return[];let s=Po(o),r=((e.parentId?i?.layers.find(u=>u.id===e.parentId):null)??e).repeat,c=r?.over?{as:r.as||"item",list:s.get(r.over.split(".")[0])??null}:null,d=Object.values(e.bind??{}).flatMap(u=>di(typeof u=="string"?u:u.path??"")?.path.split("||").map(g=>g.trim())??[]),f=e.type==="text"?[...Fe(e.text),...(e.spans??[]).flatMap(u=>Fe(u.text))]:[];return[...new Set([...Ye(e.showIf),...d,...f])].filter(u=>!jo(s,u,c))},_c=e=>e.length?a`<div class="insp-template-warn">Not in this template's data: ${e.join(", ")}</div>`:"",Sc=({template:e})=>{if(!e)return"";let t=k,i=to(e),o=e.outputs.find(s=>s.name===e.output);return a`
    <div class="insp-template">
      <div class="text-xs text-muted">${e.kindName} template · ${o?.label??e.output}</div>
      <lc-switch size="sm" label="Preview with sample data" ?checked=${t.templatePreviewOn}
        @change=${s=>t.setTemplatePreview(s.detail.checked)}></lc-switch>
      ${!t.templatePageShown&&t.templatePreviewOn?a`<div class="insp-template-warn">This page does not show for the sample.</div>`:""}
      ${i.length?le(i.map(s=>({key:fe(s),label:`${Cs(s)} in the sample`,type:"number",min:0,max:60})),t.templateLengths,(s,n)=>t.setTemplateLength(s,Number(n))):""}
      <span class="text-[10px] uppercase tracking-wider text-muted font-semibold">Data, click to copy</span>
      ${Im(e)}
      <studio-template-fill-strip .templateId=${e.id} .output=${e.output}
        .lengths=${t.templateLengths} .savedAt=${t.savedAt}></studio-template-fill-strip>
    </div>
  `},Tc=({template:e,timeline:t})=>{if(!e||!t)return"";let i=k,o=t,s={over:o.repeat?.over??"",per:o.repeat?.per??1,balance:o.repeat?.balance!==!1,showIf:Ms(o.showIf)},n=[{key:"over",label:"Repeat this page over",type:"select",options:[{label:"No repeat",value:""},...to(e).map(r=>({label:Cs(r),value:fe(r)}))]},...s.over?[{key:"per",label:"Items per page",type:"number",min:1,max:30},{key:"balance",label:"Balance the pages",type:"boolean"}]:[],{key:"showIf",label:"Show this page when",type:"text",placeholder:"$multi",help:"Terms joined by &, such as items & !photo."}];return le(n,s,(r,c)=>{if(r==="showIf")return i.patchPageTemplate({showIf:Es(c)});let d={...s,[r]:c};i.patchPageTemplate({repeat:d.over?{over:d.over,per:Math.max(1,Math.floor(Number(d.per)||1)),balance:!!d.balance}:null})})},Am=e=>{let t=ae[e.type]?.fields??[];return[...t.map(o=>o.key),...Cm].filter((o,s,n)=>n.indexOf(o)===s&&o!=="start"&&o!=="duration").map(o=>({label:t.find(s=>s.key===o)?.label??o,value:o}))},Cc=e=>{let{clip:t}=e;if(!e.template||!t)return"";let i=k,o=t.bind??{},s=Object.entries(o).map(([r,c])=>({prop:r,from:typeof c=="string"?c:c.path??""})),n=[{key:"showIf",label:"Show when",type:"text",placeholder:"photo",help:"Terms joined by &: a path, !path, path=value."},{key:"bind",label:"Take props from the data",type:"list",itemSchema:[{key:"prop",label:"Prop",type:"select",options:Am(t)},{key:"from",label:"From",type:"text",placeholder:"item.color||accent"}]}];return a`
    ${le(n,{showIf:Ms(t.showIf),bind:s},(r,c)=>{if(r==="showIf")return i.updateClip(t.id,{showIf:Es(c)??void 0});let d=Object.fromEntries((c??[]).filter(f=>f.prop&&f.from).map(f=>{let u=o[f.prop];return[f.prop,u&&typeof u=="object"?{...u,path:f.from}:f.from]}));i.updateClip(t.id,{bind:Object.keys(d).length?d:void 0})},{addLabel:"Add a bind"})}
    ${_c(kc(t,e))}
  `},Mc=(e,t)=>{if(!t.template)return"";let i=k,o=e.repeat,s=o?.place?.step??{},n={over:o?.over??"",as:o?.as??"",max:o?.max??"",columns:o?.place?.columns??"",stepX:s.x??0,stepY:s.y??0,showIf:Ms(e.showIf),keep:!!e.keep},r=[{key:"over",label:"Repeat over",type:"select",options:[{label:"No repeat",value:""},...to(t.template).map(c=>({label:Cs(c),value:fe(c)}))]},...n.over?[{key:"as",label:"Item name",type:"text",placeholder:"item"},{key:"max",label:"At most",type:"number",min:0,help:"The rest count as {$rest}."},{key:"columns",label:"Columns",type:"number",min:0},{key:"stepX",label:"Step across",type:"number",step:.005},{key:"stepY",label:"Step down",type:"number",step:.005}]:[],{key:"showIf",label:"Show when",type:"text",placeholder:"items"},{key:"keep",label:"Keep as a group in the post",type:"boolean"}];return a`
    ${le(r,n,async(c,d)=>{if(c==="showIf")return i.updateClip(e.id,{showIf:Es(d)??void 0});if(c==="keep")return i.updateClip(e.id,{keep:d?!0:void 0});let f={...n,[c]:d},u=h=>h===""||h==null?void 0:Math.max(0,Math.floor(Number(h)||0)),g=f.over?{over:String(f.over),...f.as?{as:String(f.as)}:{},...u(f.max)!==void 0?{max:u(f.max)}:{},place:{step:{x:Number(f.stepX)||0,y:Number(f.stepY)||0},...u(f.columns)?{columns:u(f.columns)}:{}}}:void 0;await i.updateClip(e.id,{repeat:g}),g&&!o&&await i.fitRepeatStep(e.id)})}
    ${o?a`<lc-button size="xs" ghost icon="ruler" @click=${()=>i.fitRepeatStep(e.id)}>Fit the step to the row</lc-button>`:""}
    ${_c(kc(e,t))}
  `},Ec=({project:e})=>{if(!e?.templateId)return"";let t=k,i=e.templateKind?N.templateKind(e.templateKind):null;return i?a`
    <div class="insp-template">
      <div class="text-xs text-muted">Made from the ${i.name} template <strong>${e.templateId}</strong>.</div>
      <lc-button size="sm" border icon="layout-template" data-change-template @click=${()=>t.openModal("template-swap")}>Change template or inputs…</lc-button>
      <div class="flex gap-1">
        <lc-button size="xs" ghost icon="refresh-cw" @click=${()=>t.refillFromTemplate()}>Refill</lc-button>
        <lc-button size="xs" ghost icon="pencil" @click=${()=>t.editProjectTemplate()}>Edit the template</lc-button>
      </div>
    </div>
  `:a`<div class="insp-template-warn">Made from ${e.templateId}, a ${e.templateKind} template this app does not have.</div>`};var io=[{id:"data",scope:"element",icon:"braces",title:"Data",applies:e=>!!e.template&&!!e.clip,badge:e=>Object.keys(e.clip?.bind??{}).length+(e.clip?.showIf?1:0)},{id:"properties",scope:"element",icon:"settings-2",title:"Properties",applies:e=>!!e.clip},{id:"captions",scope:"element",icon:"captions",title:"Captions",applies:e=>e.clip?.type==="captions",badge:e=>e.clip?.pages?.length||0},{id:"layout",scope:"element",icon:"layout",title:"Layout",applies:e=>!!e.clip&&Ss.has(e.clip.type)},{id:"motion",scope:"element",icon:"sparkles",title:"Motion",applies:e=>e.clip&&e.clip.type!=="audio",badge:e=>(e.clip?.animations?.length||0)+(e.clip?.type==="color-bg"?0:e.clip?.keyframes?.length||0)},{id:"repeat",scope:"group",icon:"repeat",title:"Repeat",applies:e=>!!e.template},{id:"style",scope:"element",icon:"palette",title:"Style",applies:e=>e.clip&&e.clip.type!=="audio"&&e.clip.type!=="color-bg",badge:e=>(e.clip?.filters?.length||0)+(e.clip?.effects?.length||0)+(e.clip?.mask?1:0)+(e.clip?.blend&&e.clip.blend!=="normal"?1:0)},{id:"template",scope:"project",icon:"layout-template",title:"Template",applies:e=>!!e.template},{id:"page",scope:"project",icon:"file",title:"Page",applies:e=>!!e.template&&e.project?.kind==="carousel"},{id:"instance",scope:"project",icon:"layout-template",title:"Template",applies:e=>!e.template&&!!e.project?.templateId&&!!e.project?.templateKind},{id:"project",scope:"project",icon:"clapperboard",title:"Project"},{id:"objective",scope:"project",icon:"target",title:"Objective",applies:e=>!e.template},{id:"scene-filters",scope:"project",icon:"palette",title:"Scene filters",badge:e=>e.timeline?.filters?.length||0},{id:"caption",scope:"project",icon:"captions",title:"Caption",applies:e=>e.project?.kind==="carousel"&&!e.template}],Pm=(e,t)=>e==="template"?Sc(t):e==="instance"?Ec(t):e==="page"?Tc(t):e==="data"?Cc(t):e==="repeat"?t.selectedClip?Mc(t.selectedClip,t):"":e==="project"?vc(t):e==="objective"?xc(t):e==="scene-filters"?$c(t):e==="caption"?wc(t):yc(e,t),oo=(e,t)=>{let i=k;return io.filter(o=>o.scope===e&&!i.isPanelClosed(o.id)&&(!o.applies||o.applies(t))).map(o=>{let s=i.isPanelCollapsed(o);return eo({id:o.id,icon:o.icon,title:o.title,badge:o.badge?o.badge(t):null,collapsed:s,onToggle:()=>i.togglePanel(o),onClose:()=>i.togglePanelClosed(o.id),body:s?"":Pm(o.id,t)})})},Ic=e=>{let t=k,i=s=>({label:s.title,icon:s.icon,checked:!t.isPanelClosed(s.id),keepOpen:!0,onClick:()=>t.togglePanelClosed(s.id)}),o=[];return e.selectedClips.length>1?o.push({header:"Selection"},{label:`${e.selectedClips.length} clips selected`,icon:"layers",checked:!0,disabled:!0}):e.selectedClip?.type==="group"?o.push({header:"Selection"},{label:"Group",icon:"folder",checked:!0,disabled:!0},...io.filter(s=>s.scope==="group"&&(!s.applies||s.applies(e))).map(i)):e.clip&&o.push({header:"Selection"},...io.filter(s=>s.scope==="element"&&(!s.applies||s.applies(e))).map(i)),o.push({header:"Project"},...io.filter(s=>s.scope==="project"&&(!s.applies||s.applies(e))).map(i)),o},Ac=e=>{if(e.selectedClips.length>1)return`${e.selectedClips.length} selected`;let t=e.selectedClip;return t?.type==="group"?t.name||"Group":e.clip?ae[e.clip.type]?.label||e.clip.type:e.project?.name||""},jm=e=>{let t=k,i=e.selectedClips.filter(r=>r.type!=="group"),o=oc(i,r=>ae[r.type]?.fields||[]);if(!o.length)return a`<div class="text-xs text-muted">These clips share no editable property. Select one clip to edit it.</div>`;let s=Qi(o,null).filter(r=>!r.cmsType||r.cmsType==="clip-color"),n=i.map(r=>r.id);return a`
    <div class="insp-multi">
      <lc-form layout="stacked" .fields=${s} .data=${sc(i,o)}
        @field-change=${r=>t.updateClips(n,{[r.detail.name]:Zi(s.find(c=>c.name===r.detail.name),r.detail.value)})}>
      </lc-form>
    </div>
  `},Pc=e=>{let t=k,i=e.selectedClip;if(i?.type==="group")return a`${eo({id:"_group",icon:"folder",title:"Group",collapsed:!1,onToggle:()=>{},onClose:null,actions:a`
        <button class="icon-button" title="Ungroup (Cmd+Shift+G)" @click=${()=>t.ungroup(i.id)}>
          <lc-icon name="ungroup" size="12"></lc-icon>
        </button>
        <button class="icon-button danger" title="Delete group + children" @click=${()=>t.deleteGroupCascade(i.id)}>
          <lc-icon name="trash-2" size="12"></lc-icon>
        </button>
      `,body:bc(i,e)})}${oo("group",e)}`;if(e.selectedClips.length>1)return eo({id:"_multi",icon:"layers",title:`${e.selectedClips.length} clips selected`,collapsed:!1,onToggle:()=>{},onClose:null,actions:a`
        <button class="icon-button" title="Group selected (Cmd+G)" @click=${()=>t.groupSelection()}>
          <lc-icon name="folder-plus" size="12"></lc-icon>
        </button>
        <button class="icon-button danger" title="Delete all selected" @click=${()=>t.deleteSelection()}>
          <lc-icon name="trash-2" size="12"></lc-icon>
        </button>
      `,body:jm(e)});let o=e.clip;if(!o)return"";let s=ae[o.type],n=(o.type==="video"||o.type==="audio")&&!!o.src;return a`
    <div class="insp-selection-strip">
      <lc-icon name=${s?.icon||"circle"} size="13" class="text-primary"></lc-icon>
      <span class="insp-selection-type">${s?.label||o.type}</span>
      <div class="insp-selection-actions">
        ${n?a`
          <button class="icon-button" title="Generate captions from the transcript" ?disabled=${e.captionsBusy}
            @click=${()=>t.generateCaptions(o)}>
            <lc-icon name=${e.captionsBusy?"loader":"captions"} size="12"></lc-icon>
          </button>
        `:""}
        ${o.type==="video"&&o.src?a`
          <button class="icon-button" title="Detach audio (extract to library + aligned track)" ?disabled=${e.detachingAudio}
            @click=${()=>t.detachAudio(o)}>
            <lc-icon name=${e.detachingAudio?"loader":"audio-lines"} size="12"></lc-icon>
          </button>
        `:""}
        ${o.parentId?a`
          <button class="icon-button" title="Remove from group" @click=${()=>t.removeFromGroup(o.id)}>
            <lc-icon name="folder-minus" size="12"></lc-icon>
          </button>
        `:""}
        <button class="icon-button danger" title="Delete clip" @click=${()=>t.deleteSelection()}>
          <lc-icon name="trash-2" size="12"></lc-icon>
        </button>
      </div>
    </div>
    ${oo("element",e)}
  `};var Om=80,jc=T({tag:"studio-inspector",style:!0,props:{activeSlug:l.string({defaultValue:"",sync:"studioDoc"}),activeTimeline:l.object({defaultValue:null,sync:"studioDoc"}),project:l.object({defaultValue:null,sync:"studioDoc",key:"activeProject"}),selectedClip:l.object({defaultValue:null,sync:"studioDoc"}),selectedClips:l.array({defaultValue:[],sync:"studioDoc"}),panelScrollRequest:l.object({defaultValue:null,sync:"studioDoc"}),detachingAudio:l.boolean({defaultValue:!1,sync:"studioDoc"}),captionsBusy:l.boolean({defaultValue:!1,sync:"studioDoc"}),caption:l.string({defaultValue:"",sync:"studioDoc"}),perSlideCaptions:l.boolean({defaultValue:!1,sync:"studioDoc"}),slideCaptions:l.array({defaultValue:[],sync:"studioDoc"}),activePage:l.number({defaultValue:0,sync:"studioDoc"}),pages:l.array({defaultValue:[],sync:"studioDoc"}),inspectorPanelsState:l.object({defaultValue:{closed:{},collapsed:{}},sync:"studioDoc"}),sessionExpanded:l.array({defaultValue:[],sync:"studioDoc"}),templateInfo:l.object({defaultValue:null,sync:"studioDoc"}),templatePreviewOn:l.boolean({defaultValue:!0,sync:"studioDoc"}),templateLengths:l.object({defaultValue:{},sync:"studioDoc"}),savedAt:l.number({defaultValue:0,sync:"studioDoc"}),_scrollTimer:l.number({reactive:!1,defaultValue:0})},connected(){this.$own(()=>clearTimeout(this._scrollTimer))},updated({changedProps:e}){e.has("panelScrollRequest")&&this.panelScrollRequest&&this._scrollToPanel(this.panelScrollRequest.id)},_scrollToPanel(e){clearTimeout(this._scrollTimer),this._scrollTimer=window.setTimeout(()=>{this.querySelector(`[data-panel="${e}"]`)?.scrollIntoView({behavior:"smooth",block:"nearest"})},Om)},render(){let e=this.selectedClip,t={clip:e&&e.type!=="group"&&this.selectedClips.length<=1?e:null,selectedClip:e,selectedClips:this.selectedClips,timeline:this.activeTimeline,meta:this.activeTimeline?.meta??null,project:this.project,slug:this.activeSlug,hasSelection:k.hasSelection(),captionsBusy:this.captionsBusy,detachingAudio:this.detachingAudio,caption:this.caption,perSlideCaptions:this.perSlideCaptions,slideCaptions:this.slideCaptions,activePage:this.activePage,pageCount:this.pages.length,template:this.templateInfo};return a`
      <div class="rs-root text-default bg-surface">
        ${this.activeSlug?a`
            ${gc({context:Ac(t),items:Ic(t)})}
            ${Pc(t)}
            ${oo("project",t)}
          `:a`
            <div class="rs-card">
              <div class="text-center py-3.5 px-1 text-muted">
                <lc-icon name="clapperboard" size="28" class="opacity-35"></lc-icon>
                <div class="mt-2">No project open.</div>
              </div>
            </div>
          `}
      </div>
    `}});var Oc=T({tag:"studio-template-swap-modal",style:!0,mixins:[Wi({build:"_previewJob",delay:250})],props:{open:!1,slug:"",project:l.object({attribute:!1,defaultValue:null}),selectedId:"",values:l.object({attribute:!1,defaultValue:{}}),entries:l.array({defaultValue:[]}),applying:!1},events:{close:l.any()},willUpdate({changedProps:e}){if(e.has("open")&&this.open&&this.project)return this._start()},async _start(){let e=this.project;this.selectedId=e.templateId??"",this.values=structuredClone(e.templateInputs??{}),this.entries=await N.templateEntries({kind:e.templateKind}),this.resetPreviews(),this.schedulePreviews()},_kind(){return this.project?.templateKind?N.templateKind(this.project.templateKind):null},async _previewJob(){let e=this._kind();if(!this.open||!e||!this.project)return null;let t=this.project.templateOutput&&e.outputs[this.project.templateOutput]?this.project.templateOutput:Object.keys(e.outputs)[0],i=await N.templateData(e.id,this.values),o=await N.brandKit(),s=[];for(let n of this.entries){let c=(await N.fillTemplate({templateId:n.id,data:i,outputs:[t]}).catch(()=>null))?.outputs[t]?.pages[0];c&&s.push({id:n.id,scene:c,options:{format:"webp",quality:.8,scale:240/c.meta.width,fs:de(),brand:o}})}return{key:JSON.stringify([t,this.values,this.entries.map(n=>`${n.id}:${n.updatedAt??""}`)]),items:s}},_onChange(e,t){this.values={...this.values,[e]:t},this.schedulePreviews()},_close(){this.open=!1,this.$emit("close")},async _apply(){let e=this.project,t=this._kind();if(!(!this.selectedId||!e||!t||!await Q.confirm(`Refill this project from the template?

Edits made by hand to its layers are replaced; undo brings them back.`))){this.applying=!0;try{t.manage?.change?await N.changeTemplate(this.slug,this.selectedId):await N.refillTemplate(this.slug,{templateId:this.selectedId,inputs:this.values}),this._close()}finally{this.applying=!1}}},render(){let e=this._kind();if(!this.open||!this.project||!e)return a``;let t=this.project.templateId;return a`
      <lc-modal size="xl" ?open=${this.open} @modal-close=${()=>this._close()}>
        <div slot="header" class="flex items-center gap-2 text-sm font-semibold">
          <lc-icon name="layout-template" size="16"></lc-icon>
          ${e.name} template
          ${this.previewsPending?a`<span class="ts-rendering">drawing…</span>`:""}
        </div>
        <div class="ts-grid ${e.manage?.change?"is-managed":""}">
          <div class="ts-cards">
            ${this.entries.map(i=>a`
              <lc-tile size="fill" aspect="4/5" interactive data-template-card=${i.id}
                ?selected=${i.id===this.selectedId} src=${this.previews[i.id]||""} icon=${this.previews[i.id]?"":"layout-template"}
                label=${i.name} meta=${i.id===t?"Current":i.edited?"Edited":""}
                @select=${()=>{this.selectedId=i.id}}></lc-tile>
            `)}
          </div>
          ${e.manage?.change?"":a`
            <div class="ts-form">
              ${le(e.variables,this.values,(i,o)=>this._onChange(i,o))}
            </div>
          `}
        </div>
        <div slot="footer" class="flex items-center justify-end gap-2">
          <lc-button size="sm" ghost @click=${()=>this._close()}>Cancel</lc-button>
          <lc-button size="sm" primary icon="check" data-template-apply ?disabled=${!this.selectedId||this.applying} @click=${()=>this._apply()}>Apply</lc-button>
        </div>
      </lc-modal>
    `}});var so=[{id:"all",label:"All"},{id:"reels",label:"Reels"},{id:"carousels",label:"Carousels"},{id:"stories",label:"Stories"},{id:"series",label:"Series"},{id:"yours",label:"Yours"}],Dm={video:"Reel",carousel:"Carousel",image:"Image"},Lm=["coverTitle","title","headline","heading","placeName","hook","quote"],Dc=e=>/[?&]kind=([^&]+)/.exec(e||"")?.[1]??"",Rm=e=>Re.value.includes(e),Rc=e=>{let t=Object.values(e.outputs)[0]?.meta;return e.id.includes("story")||!!t?.width&&!!t.height&&Math.abs(t.width/t.height-.5625)<.02&&e.creates!=="video"},Is=e=>!!e.creates&&e.variables.some(t=>t.type==="list"),zm=e=>Rc(e)?"Story":Dm[e.creates||""]||"Building block",Fm=e=>{let t=Lm.map(i=>e.sample?.[i]).find(i=>typeof i=="string"&&i.trim());return typeof t=="string"?t.replace(/\s+/g," ").trim():""},Lc=(e,t,i)=>e==="reels"?i.creates==="video":e==="carousels"?i.creates==="carousel":e==="stories"?Rc(i):e==="series"?Is(i):e==="yours"?t.source==="workspace":!0,zc=T({tag:"studio-templates-view",style:!0,mixins:[Gi({selector:"[data-template]",key:"template",load:"_ensureThumb"})],props:{uri:"",entries:l.array({defaultValue:[]}),defaults:l.object({attribute:!1,defaultValue:{}}),thumbs:l.object({attribute:!1,defaultValue:{}}),filter:"",tab:l.string({defaultValue:"all",enum:so.map(e=>e.id)}),creates:l.array({defaultValue:[]}),myLook:!0,usage:l.object({attribute:!1,defaultValue:{}}),using:l.object({attribute:!1,defaultValue:null}),creating:l.object({attribute:!1,defaultValue:null}),busy:!1,_pending:l.object({reactive:!1,defaultValue:null})},async connected(){if(this._pending=new Set,!(await ct()).ready)return;this.filter=Dc(this.uri);let e=()=>(this._pending.clear(),this.thumbs={},this._load());this.$own(Pe(dr,e)),this.$own(Re.subscribe(e));let t=N.social();if(t){let i=()=>this._loadUsage();this.$own(t.$state.subscribe("posts",i)),this.$own(t.$state.subscribe("scope",i)),this._loadUsage()}return this._load()},willUpdate({changedProps:e}){e.has("uri")&&(this.filter=Dc(this.uri))},async _load(){this.entries=await N.templateEntries();let e={};for(let t of N.templateKinds())e[t.id]=await N.defaultTemplateId(t.id)??"";this.defaults=e},_loadUsage(){let e=N.social();if(!e)return;let t=e.scopedPosts(),i=e.kpis(t).avgViews,o=e.buildCuts(t),s={};for(let n of o.byTemplate)s[String(n.key)]={n:n.n,ratio:i&&n.avgViews?Math.round(n.avgViews/i*10)/10:null};this.usage=s},async _ensureThumb(e){if(!e||this.thumbs[e]||this._pending.has(e))return;this._pending.add(e);let t=this.myLook,i=await N.templatePreview(e,{width:360,brand:t});i&&t===this.myLook&&(this.thumbs={...this.thumbs,[e]:i})},_setMyLook(e){e!==this.myLook&&(this.myLook=e,this._pending.clear(),this.thumbs={})},_startSeries(e){return ye(`series://new?templateId=${encodeURIComponent(e.id)}`)},async _use(e){let t=N.templateKind(e.kind);if(t){if(t.manage?.use)return t.manage.use(e.id);this.using={entry:e,name:e.name,values:ir(t,{})}}},async _createFromUse(){let e=this.using;if(!(!e||!e.name.trim())){this.busy=!0;try{await N.createFromTemplate({templateId:e.entry.id,name:e.name.trim(),inputs:e.values,open:!0}),this.using=null}finally{this.busy=!1}}},async _edit(e){let t=await N.customizeTemplate(e.id);t.outputs[0]&&await ye(t.outputs[0].uri)},_menu(e,t){e.stopPropagation();let i=[{label:"Edit",icon:"pencil",action:()=>this._edit(t)},{label:"Duplicate",icon:"copy",action:()=>N.duplicateTemplate(t.id)},{label:"Rename",icon:"text-cursor-input",action:async()=>{let o=await Q.prompt("Rename template",{value:t.name});o?.trim()&&await N.renameTemplate(t.id,o.trim())}},{label:"Use for every new one",icon:"star",disabled:this.defaults[t.kind]===t.id,action:()=>N.setDefaultTemplate(t.kind,t.id)},...this._canStartSeries(t)?[{label:"Start a series",icon:"repeat",action:()=>this._startSeries(t)}]:[],{separator:!0},t.builtin?{label:"Reset to the built-in",icon:"rotate-ccw",disabled:!t.edited,action:async()=>{await Q.confirm(`Reset "${t.name}"?

Your changes to it go; undo brings them back.`)&&await N.resetTemplate(t.id)}}:{label:"Delete",icon:"trash-2",group:"danger",action:async()=>{await Q.confirm(`Delete "${t.name}"?

Projects made from it keep their pages.`)&&await N.deleteTemplate(t.id)}}];ke(e,{items:i,anchor:e.currentTarget,position:"bottom-right"})},_startNew(){let e=N.templateKinds(),t=this.filter&&e.some(i=>i.id===this.filter)?this.filter:e[0]?.id??"";this.creating={kind:t,name:""}},async _createNew(){let e=this.creating;if(!(!e?.kind||!e.name.trim())){this.busy=!0;try{let t=await N.createTemplate({kind:e.kind,name:e.name.trim()});this.creating=null,t.outputs[0]&&await ye(t.outputs[0].uri)}finally{this.busy=!1}}},_canStartSeries(e){let t=N.templateKind(e.kind);return!!t&&Is(t)&&Rm("series")},_usageLine(e,t){let i=this.usage[e.id];return[zm(t),i?.n?`used ${i.n} ${i.n===1?"time":"times"}`:"",i?.ratio?`${i.ratio}x`:""].filter(Boolean).join(", ")},_renderCard(e,t){let i=Fm(t),o=this.thumbs[e.id]||"",s=this.defaults[t.id]===e.id;return a`
      <div class="tv-card" data-kind=${t.id}>
        <lc-media-card aspect="4/5" data-template=${e.id} src=${o} alt=${e.name} .scrim=${!!i}
          @click=${()=>this._use(e)}>
          ${o?"":a`<span slot="top" class="tv-card-placeholder"><lc-icon name=${t.icon||"layout-template"} size="16"></lc-icon></span>`}
          ${Is(t)?a`<lc-tag slot="top" size="sm" data-series-tag>Series</lc-tag>`:""}
          ${s?a`<lc-tag slot="top" size="sm" variant="primary">Default</lc-tag>`:""}
          ${i?a`<strong slot="bottom" class="tv-card-sample">${i}</strong>`:""}
          <div class="tv-card-body">
            <div class="tv-card-text">
              <span class="tv-card-name">${e.name}</span>
              <span class="tv-card-meta">${e.name===t.name?this._usageLine(e,t):`${t.name}. ${this._usageLine(e,t)}`}</span>
            </div>
            <div class="tv-card-actions">
              ${this._canStartSeries(e)?a`<lc-button size="xs" iconOnly icon="repeat" tooltip="Start a series" data-template-series=${e.id}
                @click=${n=>{n.stopPropagation(),this._startSeries(e)}}></lc-button>`:""}
              <lc-button size="xs" iconOnly icon="pencil" tooltip="Edit" data-template-edit=${e.id}
                @click=${n=>{n.stopPropagation(),this._edit(e)}}></lc-button>
              <lc-button size="xs" iconOnly icon="ellipsis-vertical" tooltip="More" data-template-menu=${e.id}
                @click=${n=>this._menu(n,e)}></lc-button>
            </div>
          </div>
        </lc-media-card>
      </div>
    `},_pairs(){let e=new Map(N.templateKinds().map(i=>[i.id,i])),t=Array.isArray(this.creates)&&this.creates.length?this.creates:null;return this.entries.filter(i=>!this.filter||i.kind===this.filter).map(i=>({entry:i,kind:e.get(i.kind)})).filter(i=>{if(!i.kind)return!1;if(!t)return!0;let o=i.kind.creates;return!!o&&t.includes(o)}).map(i=>i)},_renderUse(){let e=this.using;if(!e)return"";let t=N.templateKind(e.entry.kind);if(!t)return"";let i=t.variables.filter(n=>!n.advanced),o=t.variables.filter(n=>n.advanced),s=(n,r)=>{this.using={...e,values:{...e.values,[n]:r}}};return a`
      <lc-modal size="lg" open @modal-close=${()=>{this.using=null}}>
        <div slot="header" class="text-sm font-semibold">New from ${e.entry.name}</div>
        <div class="tv-use">
          ${le([{key:"name",label:"Project name",type:"text",required:!0}],{name:e.name},(n,r)=>{this.using={...e,name:String(r??"")}})}
          ${le(i,e.values,s)}
          ${o.length?a`
            <details class="tv-advanced">
              <summary>More settings</summary>
              ${le(o,e.values,s)}
            </details>
          `:""}
        </div>
        <div slot="footer" class="flex items-center justify-end gap-2">
          <lc-button size="sm" ghost @click=${()=>{this.using=null}}>Cancel</lc-button>
          <lc-button size="sm" primary icon="plus" data-template-create ?disabled=${this.busy||!e.name.trim()} @click=${()=>this._createFromUse()}>Create</lc-button>
        </div>
      </lc-modal>
    `},_renderNew(){let e=this.creating;if(!e)return"";let i=[{key:"kind",label:"Kind",type:"select",options:N.templateKinds().map(o=>({label:o.name,value:o.id}))},{key:"name",label:"Name",type:"text",required:!0}];return a`
      <lc-modal size="md" open @modal-close=${()=>{this.creating=null}}>
        <div slot="header" class="text-sm font-semibold">New template</div>
        ${le(i,e,(o,s)=>{this.creating={...e,[o]:String(s??"")}})}
        <p class="tv-kind-desc">It starts blank at the kind's sizes and opens in the editor.</p>
        <div slot="footer" class="flex items-center justify-end gap-2">
          <lc-button size="sm" ghost @click=${()=>{this.creating=null}}>Cancel</lc-button>
          <lc-button size="sm" primary icon="plus" ?disabled=${this.busy||!e.name.trim()||!e.kind} @click=${()=>this._createNew()}>Create</lc-button>
        </div>
      </lc-modal>
    `},render(){let e=N.templateKinds(),t=this._pairs(),i=t.filter(({entry:r,kind:c})=>Lc(this.tab,r,c)),o=this.filter?e.find(r=>r.id===this.filter):null,s=Math.max(0,so.findIndex(r=>r.id===this.tab)),n=!(Array.isArray(this.creates)&&this.creates.length===1);return a`
      <div class="tv-root">
        <header class="tv-head">
          ${n?a`
            <lc-tabs class="tv-tabs" variant="underline" .activeTab=${s}
              @tab-change=${r=>{this.tab=so[r.detail]?.id??"all"}}>
              ${so.map(r=>a`<button slot="tab" data-tab=${r.id}>${r.label} <span class="tv-tab-count">${t.filter(({entry:c,kind:d})=>Lc(r.id,c,d)).length}</span></button>`)}
              <div slot="panel"></div>
            </lc-tabs>
          `:a`<span class="tv-note">${this.creates[0]==="video"?"Reels":this.creates[0]==="carousel"?"Carousels":"Templates"}</span>`}
          <div class="tv-head-actions">
            <lc-switch size="sm" label="My look" ?checked=${this.myLook} data-my-look
              @change=${r=>this._setMyLook(r.detail.checked)}></lc-switch>
            <lc-button size="sm" primary icon="plus" ?disabled=${!e.length} @click=${()=>this._startNew()}>New template</lc-button>
          </div>
        </header>
        ${o?a`
          <div class="tv-filter">
            <lc-tag clickable selected data-kind-filter @click=${()=>{this.filter=""}}>${o.name} <lc-icon name="x" size="12"></lc-icon></lc-tag>
            ${o.description?a`<span class="tv-note">${o.description}</span>`:""}
          </div>
        `:""}
        ${n&&this.tab==="series"?a`<p class="tv-note">Series templates take a list or a data source and fill themselves.</p>`:""}
        ${e.length?i.length?a`<div class="tv-cards">${i.map(({entry:r,kind:c})=>this._renderCard(r,c))}</div>`:a`<lc-empty-state icon="layout-template" description=${this.tab==="yours"?"Templates you make or edit show here.":"No templates here yet."}></lc-empty-state>`:a`<lc-empty-state icon="layout-template" description="No template kinds are installed here."></lc-empty-state>`}
        ${this._renderUse()}
        ${this._renderNew()}
      </div>
    `}});var Fc=e=>re({connected(){let t=new ResizeObserver(()=>this[e]());t.observe(this),this.$own(()=>t.disconnect()),this[e]()}});var As=(e,t=12)=>{let i=Math.max(0,Number(e)||0),o=Math.max(1,Math.floor(t));return Array.from({length:o},(s,n)=>Math.round((n+.5)*i/o))},Nc=(e,t,i=12)=>{let o=Math.max(1,Number(t)||0),s=Math.max(1,Math.floor(i)),n=Math.max(0,Number(e)||0);return Math.min(s-1,Math.max(0,Math.floor(n/o*s)))};var Nm=12,Vm=4,Vc=1500,tt=new Map,Ps=0,Bc=[],Bm=()=>new Promise(e=>{let t=()=>{Ps++,e(void 0)};Ps<Vm?t():Bc.push(t)}),qm=()=>{Ps--,Bc.shift()?.()},qc=(e,t)=>Promise.race([e,new Promise((i,o)=>setTimeout(()=>o(new Error("filmstrip: first frame over budget")),t))]),js=(e,t,i)=>{let o=36/Math.max(1,i),s=document.createElement("canvas");return s.width=Math.max(1,Math.round(t*o)),s.height=36,s.getContext("2d")?.drawImage(e,0,0,s.width,s.height),s},Um=async e=>{let{createDecodedVideoSource:t}=await import("./decoded-video-WORS2HW2.js"),i=await t(e);if(!i)return null;try{let o=Math.round(i.duration*1e3),s=As(o),n=await qc(i.frameAt("filmstrip",s[0]),Vc);if(!n)return null;let r=i.width||n.width,c=i.height||n.height,d=[js(n,r,c)];for(let f of s.slice(1)){let u=await i.frameAt("filmstrip",f);d.push(js(u||n,r,c))}return{frames:d,durationMs:o,width:d[0].width,height:36}}finally{i.dispose()}},Wm=async e=>{let{createVideoSource:t,awaitFrameAt:i,disposeVideoSource:o}=await import("./video-sources-PI5YFGEM.js"),s=await qc(t(e),Vc);try{let n=Math.round((s.duration||0)*1e3),r=[];for(let c of As(n))await i(s,c),r.push(js(s.videoEl,s.width,s.height));return{frames:r,durationMs:n,width:r[0]?.width||0,height:36}}finally{o(s)}},Hm=async(e,t,i)=>{let o=await tr(i)??await e?.readFileAsBlob?.(Pt(t,i));if(!o)return null;await Bm();try{return await Um(o)??await Wm(o)}catch(s){return console.warn("[studio] filmstrip unavailable:",s instanceof Error?s.message:s),null}finally{qm()}},Uc=(e,t,i)=>{let o=`${t}:${i}`,s=tt.get(o);if(s)return tt.delete(o),tt.set(o,s),s;let n=Hm(e,t,i);for(tt.set(o,n);tt.size>Nm;){let r=tt.keys().next().value;if(r===void 0)break;tt.delete(r)}return n};var Wc=T({tag:"studio-tl-filmstrip",mixins:[Fc("_draw"),Wl("_reveal")],props:{src:"",slug:"",inMs:0,spanMs:0,_visible:l.boolean({reactive:!1,defaultValue:!1}),_strip:l.object({reactive:!1,defaultValue:null})},updated({changedProps:e}){if((e.has("src")||e.has("slug"))&&(this._strip=null),e.has("src")||e.has("slug")||e.has("inMs")||e.has("spanMs"))return this._draw()},_reveal(){this._visible||(this._visible=!0,this._draw())},async _draw(){if(!this._visible||!this.src||!this.slug)return;let e=de();if(!e)return;this._strip||(this._strip=await Uc(e,this.slug,this.src));let t=this._strip,i=this.querySelector("canvas");if(!t||!t.frames.length||!i||!i.clientWidth)return;let o=i.clientWidth,s=i.clientHeight||t.height;i.width=o,i.height=s;let n=i.getContext("2d");if(!n)return;let r=Math.max(8,Math.round(t.width/Math.max(1,t.height)*s)),c=this.spanMs||t.durationMs||1;for(let d=0;d<o;d+=r){let f=(this.inMs||0)+(d+r/2)/o*c,u=t.frames[Nc(f,t.durationMs,t.frames.length)];u&&n.drawImage(u,d,0,r,s)}},render(){return a`<canvas style="width:100%;height:100%;display:block;"></canvas>`}});var Os=[{id:"text",label:"Text",icon:ae.text?.icon||"type",types:["text"]},{id:"overlay",label:"Overlay",icon:"layers",types:["shape","scene","editor-ui"]},{id:"scenes",label:"Scenes",icon:"folder",types:["group"]},{id:"video",label:"Video",icon:ae.video?.icon||"film",types:["video","image"]},{id:"audio",label:"Audio",icon:ae.audio?.icon||"audio-lines",types:["audio"]},{id:"background",label:"Background",icon:ae["color-bg"]?.icon||"square",types:["color-bg"]}],Km=e=>Os.find(t=>t.types.includes(e))?.id||"overlay",Ym=e=>e.type==="audio"?Math.max(0,(Number(e.out)||0)-(Number(e.in)||0)):Number(e.duration)||0,Gm=e=>{let t=[...e].sort((o,s)=>o.startMs-s.startMs),i=[];for(let o of t){let s=i.findIndex(n=>n<=o.startMs);s===-1&&(s=i.length,i.push(0)),o.subRow=s,i[s]=o.startMs+o.durationMs}return{items:t,subRowCount:Math.max(1,i.length)}},Hc=e=>{let t=e?.layers||[],i=Object.fromEntries(Os.map(s=>[s.id,[]]));for(let s of t){if(s.parentId)continue;if(s.type==="group"){let r=si(e,s.id);i.scenes.push({clip:s,isGroup:!0,startMs:r.start,durationMs:Math.max(0,r.end-r.start),subRow:0});continue}let n=Km(s.type);i[n].push({clip:s,startMs:Number(s.start)||0,durationMs:Ym(s),subRow:0})}let o=[];for(let s of Os){let n=i[s.id];if(!n.length)continue;let r=Gm(n);o.push({id:s.id,label:s.label,icon:s.icon,items:r.items,subRowCount:r.subRowCount})}return o},Kc=e=>e.items.length>0&&e.items.every(t=>e.id==="audio"?!!t.clip.muted:!!t.clip.hidden),Yc=e=>e.items.length>0&&e.items.every(t=>!!t.clip.locked);var Wt=[{major:100,minor:50},{major:250,minor:50},{major:500,minor:100},{major:1e3,minor:250},{major:2e3,minor:500},{major:5e3,minor:1e3},{major:1e4,minor:2e3},{major:15e3,minor:5e3},{major:3e4,minor:1e4},{major:6e4,minor:15e3},{major:12e4,minor:3e4},{major:3e5,minor:6e4}],Xm=2e3,ro=e=>{let t=Math.max(0,Number(e)||0);if(t>=6e4){let i=Math.floor(t/6e4),o=Math.round(t%6e4/1e3);return`${i}:${String(o).padStart(2,"0")}`}return`${(t/1e3).toFixed(2).replace(/\.?0+$/,"")}s`},Gc=({durationMs:e,msPerPx:t,minLabelPx:i=56})=>{let o=Math.max(Number(t)||0,.001),s=Math.max(0,Number(e)||0),n=Wt.findIndex(f=>f.major/o>=i);for(n<0&&(n=Wt.length-1);n<Wt.length-1&&s/Wt[n].minor>Xm;)n++;let r=Wt[n],c=[],d=[];for(let f=0;f<=s;f+=r.minor){let u=f/o;f%r.major===0?c.push({ms:f,px:u,label:ro(f)}):d.push({ms:f,px:u})}return{step:r.major,minorStep:r.minor,major:c,minor:d}};var Xc=({getTimeline:e,getRows:t,getSelectedIds:i,getRowsEl:o,getMode:s,getMsPerPx:n,$requestUpdate:r,setCursor:c,getPlayheadMs:d,onSnapGuide:f})=>{let u=()=>s?.()==="tracks",g=()=>n?.()??bi,h=null,y=null,I=null,C=x=>{x!==I&&(I=x,f?.(x))},S=x=>{let E=e(),D=new Set([0]);E?.meta?.duration&&D.add(E.meta.duration);let F=d?.();typeof F=="number"&&Number.isFinite(F)&&D.add(F);for(let U of E?.layers||[]){if(!U||x.has(U.id)||U.type==="group"||U.hidden)continue;let W=U.start||0,H=U.type==="audio"?Math.max(0,(U.out??0)-(U.in??0)):U.duration||0;D.add(W),H&&D.add(W+H)}return[...D]},p=x=>{if(!h?.snapEdges)return null;let E=null;for(let D of x)for(let F of h.snapEdges){let U=Math.abs(F-D);U<=10*g()&&(!E||U<E.dist)&&(E={dist:U,edge:F,shift:F-D})}return E};return{beginDrag:(x,E,D)=>{if(x.button!==0)return;if(x.preventDefault(),x.stopPropagation(),ge(e()?.layers||[],E)){k.selectClip(E.id,x.shiftKey||x.metaKey||x.ctrlKey?"toggle":"set");return}let F=D;if(F==="pending"&&E.type!=="group"){let q=x.currentTarget.getBoundingClientRect(),v=x.clientX-q.left;v<pt?F="resize-left":v>q.width-pt&&(F="resize-right")}let W=t().findIndex(q=>q.layer.id===E.id);if(h={type:F,clipId:E.id,clipType:E.type,startX:x.clientX,startY:x.clientY,origStart:E.start,origDuration:E.duration,sourceDisplayIdx:W,targetDisplayIdx:W,moved:!1,modKey:x.shiftKey||x.metaKey||x.ctrlKey,batchOpen:!1},E.type==="group"){let v=(e()?.layers||[]).filter(j=>j.parentId===E.id);h.origChildStarts=Object.fromEntries(v.map(j=>[j.id,Number(j.start)||0]))}let H=new Set([E.id]);if(h.origChildStarts)for(let q of Object.keys(h.origChildStarts))H.add(q);h.snapEdges=S(H),F==="vertical-locked"&&(c("grabbing"),k.beginUndoBatch("Reorder layer"),h.batchOpen=!0,r())},beginMarquee:x=>{if(x.button!==0)return;let D=x.target?.classList;if(!D?.contains?.("tl-strip-col")&&!D?.contains?.("tl-rows"))return;let F=o();if(!F)return;let U=F.getBoundingClientRect();x.preventDefault(),y={startX:x.clientX-U.left,startY:x.clientY-U.top,endX:x.clientX-U.left,endY:x.clientY-U.top,modKey:x.shiftKey||x.metaKey||x.ctrlKey,moved:!1},r()},onMove:x=>{let E=k;if(y){let H=o();if(!H)return;let q=H.getBoundingClientRect();y={...y,endX:x.clientX-q.left,endY:x.clientY-q.top,moved:!0},r();return}if(!h)return;let D=x.clientX-h.startX,F=x.clientY-h.startY;if(!h.moved){if(Math.abs(D)<zo&&Math.abs(F)<zo)return;if(h.moved=!0,h.type==="pending"){u()||Math.abs(D)>=Math.abs(F)?h.type="horizontal":(h.type="vertical",c("grabbing"));let H=h.type==="horizontal"?"Time-shift clip":"Reorder layer";E.beginUndoBatch(H),h.batchOpen=!0,r()}else!h.batchOpen&&(h.type==="resize-left"||h.type==="resize-right")&&(E.beginUndoBatch("Resize clip"),h.batchOpen=!0)}let U=D*g(),W=yi(U);if(h.type==="horizontal"){if(h.clipType==="group"&&h.origChildStarts){let R=Math.min(...Object.values(h.origChildStarts)),Y=Math.max(W,-R);E.timeShiftGroupSet(h.clipId,Y,h.origChildStarts);return}let H=h.origStart+U,q=h.origDuration||0,v=p([H,H+q]),j=Math.max(0,v?H+v.shift:h.origStart+W);C(v?v.edge:null),E.updateClip(h.clipId,{start:j});return}if(h.type==="resize-right"){let H=h.origStart+h.origDuration+U,q=p([H]),v=q?q.edge:h.origStart+h.origDuration+W;C(q?q.edge:null),E.updateClip(h.clipId,{duration:Math.max(100,v-h.origStart)});return}if(h.type==="resize-left"){let H=h.origStart+U,q=p([H]),v=Math.max(0,q?q.edge:h.origStart+W);C(q?q.edge:null);let j=v-h.origStart,R=Math.max(100,h.origDuration-j);E.updateClip(h.clipId,{start:v,duration:R});return}if(h.type==="vertical"||h.type==="vertical-locked"){let H=o();if(!H)return;let q=H.getBoundingClientRect(),v=t(),j=x.clientY-q.top,R=Math.max(0,Math.min(v.length,Math.round(j/Je)));R!==h.targetDisplayIdx&&(h.targetDisplayIdx=R,r())}},onUp:()=>{let x=k;if(y){let D=y;if(y=null,!D.moved){D.modKey||x.selectClips([],"set"),r();return}let F=Ir(D,t(),g());x.selectClips(F,D.modKey?"append":"set"),r();return}if(!h)return;let E=h;if(h=null,C(null),c(""),!E.moved){E.batchOpen&&x.commitUndoBatch(),x.selectClip(E.clipId,E.modKey?"toggle":"set"),r();return}if(E.type==="vertical"||E.type==="vertical-locked"){let D=e()?.layers||[],F=t(),U=i(),W=U.includes(E.clipId)&&U.length>1?U.slice():[E.clipId],H=Xi(E.clipId,D);for(let v of W)H.add(v);let q=Ut({rows:F,displayIdx:E.targetDisplayIdx,allLayers:D,sourceSet:H});H.size>1?x.moveLayers([...H],q):x.moveLayer(E.clipId,q)}E.batchOpen&&x.commitUndoBatch(),r()},cancel:()=>{h=null,y=null,C(null),c("")},dragInfo:()=>h,marqueeState:()=>y,marqueeRect:()=>{if(!y?.moved)return null;let x=Math.min(y.startX,y.endX),E=Math.min(y.startY,y.endY),D=Math.abs(y.endX-y.startX),F=Math.abs(y.endY-y.startY);return{x,y:E,w:D,h:F}}}};var Jm={"color-bg":"bg",image:"image",video:"video",text:"text",audio:"audio",shape:"shape",group:"group",captions:"text",gif:"image"},Jc={"color-bg":"square",image:"image",video:"film",text:"type",audio:"audio-lines",shape:"shapes",group:"folder",captions:"captions",gif:"sticker"},Qc=e=>e.type==="audio"?(e.out??0)-(e.in??0):e.duration,Zc=(e,t)=>a`
  <input type="text" class="tl-rename" data-rename=${e.id}
    .value=${e.name||""}
    @blur=${i=>t.commitRename(e,i.target.value)}
    @keydown=${i=>{i.key==="Enter"?i.target.blur():i.key==="Escape"&&(t.cancelRename(),i.target.blur())}} />
`,Ds=(e,{width:t,style:i,classes:o,tooltip:s,resizable:n,locked:r,filmstrip:c,fs:d,on:f})=>{let u=Jm[e.type]||"other",g=Jc[e.type]||"circle",h=e.type==="audio",y=!!c&&e.type==="video"&&!!e.src&&t>40,I=e.type==="group"?e.name||"Group":ze(e),C=e.animations||[],S=C.some(m=>m.range==="in"),p=C.some(m=>m.range==="out");return a`
    <div class="tl-clip tl-clip-${u} ${o} ${r?"is-locked":""} ${y?"has-strip":""}" style=${i} title=${r?`${s} \xB7 locked`:s} data-clip=${e.id}
      @mousedown=${m=>f.clipDown(m,e)}
      @contextmenu=${m=>f.clipContextMenu(m,e)}>
      ${y?a`
        <studio-tl-filmstrip class="tl-filmstrip" .src=${e.src} .slug=${c.slug} .inMs=${e.in||0} .spanMs=${Qc(e)}></studio-tl-filmstrip>
      `:""}
      ${h&&e.src&&t>24?a`
        <asset-wave class="tl-wave" .fs=${d} .src=${e.src} .inMs=${e.in||0} .outMs=${e.out??0}></asset-wave>
      `:""}
      ${n&&!r?a`<div class="tl-resize tl-resize-left" style="width:${pt}px;"></div>`:""}
      ${r&&t>20?a`<lc-icon name="lock" size="10" class="tl-clip-lock"></lc-icon>`:""}
      ${t>28?a`<lc-icon name=${g} size="11" class="tl-clip-icon"></lc-icon>`:""}
      ${t>48?a`<span class="tl-clip-label">${I}</span>`:""}
      ${S?a`<div class="tl-anim-marker tl-anim-in" title="Has intro animation"></div>`:""}
      ${p?a`<div class="tl-anim-marker tl-anim-out" title="Has outro animation"></div>`:""}
      ${n&&!r?a`<div class="tl-resize tl-resize-right" style="width:${pt}px;"></div>`:""}
    </div>
  `},Qm=(e,t)=>{let{msPerPx:i,timelineWidth:o,selectedClipIds:s,renamingId:n,isVerticalDrag:r,dragInfo:c,timeline:d,on:f}=t,u=s?.includes(e.id),g=!!e.hidden,h=si(d,e.id),y=Math.max(0,h.end-h.start),I=h.start/Math.max(i,.001),C=Math.max(4,y/Math.max(i,.001)),S=(d?.layers||[]).filter(O=>O.parentId===e.id).length,p=e.name||"Group",m=n===e.id,M=r&&c?.clipId===e.id,L=!!e.locked;return a`
    <div class="tl-row tl-group-row ${M?"is-dragging":""}"
      style="height:${dt}px;margin-bottom:${Xe}px;">
      <div class="tl-label" style="width:${se}px;flex:0 0 ${se}px;">
        <div class="cr-row-grip" role="button" aria-label="Drag to reorder group"
          title="Drag up or down to reorder this group"
          @mousedown=${O=>f.gripDown(O,e)}>
          <lc-icon name="grip-vertical" size="14"></lc-icon>
        </div>
        <button class="cr-row-eye ${g?"is-off":""}"
          title=${g?"Show group":"Hide group"}
          @click=${O=>f.toggleVisibility(O,e)}>
          <lc-icon name=${g?"eye-off":"eye"} size="12"></lc-icon>
        </button>
        <button class="cr-row-lock ${L?"is-on":""}" data-lock
          title=${L?"Unlock group":"Lock group"}
          @click=${O=>f.toggleLock(O,e)}>
          <lc-icon name=${L?"lock":"lock-open"} size="11"></lc-icon>
        </button>
        <button class="cr-row-caret" title=${e.collapsed?"Expand":"Collapse"}
          @click=${()=>f.toggleGroupCollapse(e)}>
          <lc-icon name=${e.collapsed?"chevron-right":"chevron-down"} size="11"></lc-icon>
        </button>
        <lc-icon name="folder" size="11" class="tl-row-type cr-group-icon"></lc-icon>
        ${m?Zc(e,f):a`
          <span class="tl-name" title=${p}
            @dblclick=${()=>f.startRename(e)}>${p}</span>
        `}
        <span class="tl-group-count">${S}</span>
        <button class="cr-row-kebab tl-kebab" title="More"
          @click=${O=>f.openMenu(O,e)}>
          <lc-icon name="ellipsis-vertical" size="11"></lc-icon>
        </button>
      </div>
      <div class="tl-strip-col" style="width:${o}px;flex:0 0 ${o}px;">
        ${S>0?Ds(e,{width:C,style:`left:${I}px;width:${C}px;`,classes:`${u?"is-selected":""} ${g?"is-off":""}`,tooltip:`${p} \xB7 ${S} child${S===1?"":"ren"}`,resizable:!1,locked:L,filmstrip:null,fs:t.fs,on:f}):""}
      </div>
    </div>
  `},Zm=(e,t,i)=>{let{msPerPx:o,timelineWidth:s,selectedClipIds:n,renamingId:r,isVerticalDrag:c,dragInfo:d,on:f}=i,u=n?.includes(e.id),g=Jc[e.type]||"circle",h=ae[e.type],y=e.type==="audio",I=y?e.muted:e.hidden,C=y?I?"volume-x":"volume-2":I?"eye-off":"eye",S=ze(e),p=e.start/Math.max(o,.001),m=Math.max(4,Qc(e)/Math.max(o,.001)),M=e.animations||[],L=`${h?.label||e.type}${M.length?" \xB7 "+M.map(P=>P.presetId).join(", "):""}${I?y?" \xB7 muted":" \xB7 hidden":""}`,O=r===e.id,$=ge(i.timeline.layers||[],e),b=c&&d&&(d.clipId===e.id||n.length>1&&n.includes(d.clipId)&&n.includes(e.id));return a`
    <div class="tl-row ${t?"tl-child-row":""} ${b?"is-dragging":""}"
      style="height:${dt}px;margin-bottom:${Xe}px;">
      <div class="tl-label" style="width:${se}px;flex:0 0 ${se}px;padding-left:${t*Mr}px;">
        <div class="cr-row-grip" role="button" aria-label="Drag up or down to reorder"
          title="Drag up or down to reorder this layer"
          @mousedown=${P=>f.gripDown(P,e)}>
          <lc-icon name="grip-vertical" size="14"></lc-icon>
        </div>
        <button class="cr-row-eye ${I?"is-off":""}"
          title=${y?I?"Unmute":"Mute":I?"Show":"Hide"}
          @click=${P=>f.toggleVisibility(P,e)}>
          <lc-icon name=${C} size="12"></lc-icon>
        </button>
        <button class="cr-row-lock ${$?"is-on":""}" data-lock
          title=${$?"Unlock":"Lock"}
          @click=${P=>f.toggleLock(P,e)}>
          <lc-icon name=${$?"lock":"lock-open"} size="11"></lc-icon>
        </button>
        <lc-icon name=${g} size="11" class="tl-row-type"></lc-icon>
        ${O?Zc(e,f):a`
          <span class="tl-name" title=${S}
            @dblclick=${()=>f.startRename(e)}>${S}</span>
        `}
        <button class="cr-row-kebab tl-kebab" title="More"
          @click=${P=>f.openMenu(P,e)}>
          <lc-icon name="ellipsis-vertical" size="11"></lc-icon>
        </button>
      </div>
      <div class="tl-strip-col" style="width:${s}px;flex:0 0 ${s}px;">
        ${Ds(e,{width:m,style:`left:${p}px;width:${m}px;`,classes:`${u?"is-selected":""} ${I?"is-off":""}`,tooltip:L,resizable:!0,locked:$,filmstrip:i.filmstrips?{slug:i.slug}:null,fs:i.fs,on:f})}
      </div>
    </div>
  `},ed=(e,t)=>e.isGroup?Qm(e.layer,t):Zm(e.layer,e.depth,t),ef=(e,t)=>{let{msPerPx:i,selectedClipIds:o,on:s,timeline:n}=t,r=e.clip,c=o?.includes(r.id),d=e.startMs/Math.max(i,.001),f=Math.max(6,e.durationMs/Math.max(i,.001)),u=e.subRow*(dt+2),g=r.type==="audio",h=e.isGroup?!!r.hidden:g?r.muted:r.hidden,y=e.isGroup?(n?.layers||[]).filter(S=>S.parentId===r.id).length:0,I=e.isGroup?r.name||"Group":ze(r),C=ge(n.layers||[],r);return Ds(r,{width:f,style:`left:${d}px;width:${f}px;top:${u}px;height:${dt}px;`,classes:`tl-lane-clip ${c?"is-selected":""} ${h?"is-off":""}`,tooltip:e.isGroup?`${I} \xB7 ${y} child${y===1?"":"ren"}`:I,resizable:!e.isGroup,locked:C,filmstrip:t.filmstrips&&!e.isGroup?{slug:t.slug}:null,fs:t.fs,on:s})},td=(e,t)=>{let{timelineWidth:i,on:o}=t,s=e.subRowCount*(dt+2)+Xe,n=Kc(e),r=e.id==="audio",c=r?n?"volume-x":"volume-2":n?"eye-off":"eye",d=r?n?"Unmute lane":"Mute lane":n?"Show lane":"Hide lane",f=Yc(e);return a`
    <div class="tl-lane" data-lane=${e.id} style="height:${s}px;">
      <div class="tl-lane-label" style="width:${se}px;flex:0 0 ${se}px;">
        <button class="cr-row-eye ${n?"is-off":""}" data-lane-toggle title=${d}
          @click=${u=>o.toggleLane(u,e)}>
          <lc-icon name=${c} size="12"></lc-icon>
        </button>
        <button class="cr-row-lock ${f?"is-on":""}" data-lane-lock title=${f?"Unlock lane":"Lock lane"}
          @click=${u=>o.toggleLaneLock(u,e)}>
          <lc-icon name=${f?"lock":"lock-open"} size="11"></lc-icon>
        </button>
        <lc-icon name=${e.icon} size="12"></lc-icon>
        <span class="tl-lane-name">${e.label}</span>
        <span class="tl-lane-count">${e.items.length}</span>
      </div>
      <div class="tl-strip-col" style="width:${i}px;flex:0 0 ${i}px;">
        ${e.items.map(u=>ef(u,t))}
      </div>
    </div>
  `};var tf=[{value:"layers",label:"Layers"},{value:"tracks",label:"Tracks"}],id=({timelineStyle:e,zoom:t,hasSelection:i,canSplit:o,filmstrips:s,on:n})=>{let r=k;return a`
    <lc-toolbar size="xs" variant="ghost" class="tl-toolbar" data-timeline-toolbar>
      <lc-segmented size="sm" .options=${tf} value=${e} data-timeline-mode
        @change=${c=>{r.timelineStyle=c.detail.value}}></lc-segmented>
      <lc-divider vertical></lc-divider>
      <lc-button ghost size="sm" iconOnly icon="scissors" tooltip="Split at playhead (Ctrl+B)" data-split ?disabled=${!o}
        @click=${()=>r.splitAtPlayhead()}></lc-button>
      <lc-button ghost size="sm" iconOnly icon="flag" tooltip="Add marker (M)" data-marker-add
        @click=${()=>r.addMarkerAtPlayhead()}></lc-button>
      <lc-button ghost size="sm" iconOnly icon="trash-2" tooltip="Delete selection" ?disabled=${!i}
        @click=${()=>r.deleteSelection()}></lc-button>
      <div class="tl-toolbar-spacer"></div>
      <lc-button ghost size="sm" iconOnly icon="film" tooltip=${s?"Hide filmstrips":"Show filmstrips"} data-filmstrips
        aria-pressed=${s?"true":"false"} @click=${()=>{r.timelineFilmstrips=!s}}></lc-button>
      <lc-divider vertical></lc-divider>
      <lc-button ghost size="sm" iconOnly icon="zoom-out" tooltip="Zoom out" data-zoom-out ?disabled=${t<=Lo}
        @click=${()=>r.zoomTimeline(-1)}></lc-button>
      <lc-slider class="tl-zoom" min=${Math.log2(Lo)} max=${Math.log2(Ro)} step="0.05" .value=${Math.log2(t)}
        @input=${c=>r.setTimelineZoom(2**c.detail.value)}></lc-slider>
      <lc-button ghost size="sm" iconOnly icon="zoom-in" tooltip="Zoom in" data-zoom-in ?disabled=${t>=Ro}
        @click=${()=>r.zoomTimeline(1)}></lc-button>
      <lc-button ghost size="sm" tooltip="Fit the whole timeline" data-zoom-fit @click=${()=>n.fit()}>Fit</lc-button>
    </lc-toolbar>
  `};var od=be(null);var of=16,Ls=(e,t)=>e/Math.max(t,.001),sd=T({tag:"studio-timeline-view",style:!0,props:{timeline:l.object(),selectedClipIds:l.array({defaultValue:[]}),playheadMs:0,renamingId:"",dropPreview:l.object(),timelineStyle:l.string({defaultValue:"layers",sync:"studioDoc"}),timelineZoom:l.number({defaultValue:1,sync:"studioDoc"}),timelineFilmstrips:l.boolean({defaultValue:!0,sync:"studioDoc"}),slug:l.string({defaultValue:"",sync:"studioDoc",key:"activeSlug"}),snapGuideMs:-1,_dragCtl:l.object({reactive:!1,defaultValue:null}),_scrubRect:l.object({reactive:!1,defaultValue:null})},connected(){this._dragCtl=Xc({getTimeline:()=>this.timeline,getRows:()=>this._displayRows(),getSelectedIds:()=>this.selectedClipIds||[],getRowsEl:()=>this.querySelector(".tl-rows"),getMode:()=>this.timelineStyle,getMsPerPx:()=>this._msPerPx(),$requestUpdate:()=>this.$requestUpdate(),setCursor:i=>{document.body.style.cursor=i},getPlayheadMs:()=>this.playheadMs,onSnapGuide:i=>{this.snapGuideMs=i??-1}});let e=i=>{this._scrubRect?this._scrubTo(i.clientX):this._dragCtl.onMove(i)},t=()=>{this._scrubRect=null,this._dragCtl.onUp()};window.addEventListener("mousemove",e),window.addEventListener("mouseup",t),this.$own([()=>window.removeEventListener("mousemove",e),()=>window.removeEventListener("mouseup",t)])},disconnected(){document.body.style.cursor="",this._dragCtl?.cancel?.()},_msPerPx(){return Er(this.timelineZoom)},_timelineWidth(){return(this.timeline?.meta?.duration||1e3)/this._msPerPx()},_displayRows(){return li(this.timeline?.layers||[])},_fit(){let t=(this.querySelector(".tl-scroll")?.clientWidth||this.clientWidth)-se-of;k.fitTimeline(t)},_onWheel(e){(e.ctrlKey||e.metaKey)&&(e.preventDefault(),k.zoomTimeline(e.deltaY<0?1:-1))},_onClipDown(e,t){this._dragCtl.beginDrag(e,t,"pending")},_onGripDown(e,t){this._dragCtl.beginDrag(e,t,"vertical-locked")},_onRowsDown(e){this._dragCtl.beginMarquee(e)},_onClipContextMenu(e,t){e.preventDefault(),e.stopPropagation();let i=k;this.selectedClipIds.includes(t.id)||i.selectClip(t.id,"set"),et(t,{x:e.clientX,y:e.clientY},{onRename:o=>this._startRename(o)})},_openRowMenu(e,t){e.stopPropagation(),k.selectClip(t.id,"set");let i=e.currentTarget.getBoundingClientRect();et(t,{x:i.left,y:i.bottom+4},{onRename:o=>this._startRename(o)})},_dropContext(e){return Xl({event:e,stripCol:this.querySelector(".tl-strip-col"),rowsEl:this.querySelector(".tl-rows"),msPerPx:this._msPerPx()})},_onAssetDragOver(e){let t=e.dataTransfer;if(!t||!ti(t))return;e.preventDefault(),t.dropEffect="copy";let i=this._dropContext(e);i&&(this.dropPreview=i)},_onAssetDragLeave(e){let t=e.relatedTarget;t&&this.contains(t)||(this.dropPreview=null)},_onAssetDrop(e){let t=ii(e.dataTransfer);if(!t)return;e.preventDefault(),e.stopPropagation(),e.stopImmediatePropagation?.();let i=this._dropContext(e)||{ms:0,displayIdx:0};this.dropPreview=null;let o=Jl({rows:this._displayRows(),displayIdx:i.displayIdx,allLayers:this.timeline?.layers||[]});k.addClipsAt(t,i.ms,o)},_onScaleDown(e){e.button===0&&(e.preventDefault(),this._scrubRect=e.currentTarget.getBoundingClientRect(),this._scrubTo(e.clientX))},_onMarkerContextMenu(e,t){e.preventDefault(),e.stopPropagation(),ke(null,{items:[{label:"Remove marker",icon:"trash-2",action:()=>k.removeMarker(t.id)}],point:{x:e.clientX,y:e.clientY}})},_scrubTo(e){let t=this._scrubRect;if(!t)return;let i=this.timeline?.meta?.duration||0,o=Math.max(0,Math.min(i,Math.round((e-t.left)*this._msPerPx())));k.scrub(o)},_toggleVisibility(e,t){let i=k;e.stopPropagation(),e.preventDefault(),t.type==="audio"?i.updateClip(t.id,{muted:!t.muted}):i.updateClip(t.id,{hidden:!t.hidden})},_toggleLock(e,t){e.stopPropagation(),e.preventDefault(),k.toggleLock(t.id)},_toggleLaneLock(e,t){e.stopPropagation(),k.setLaneLocked(t.items.map(i=>i.clip.id),!t.items.every(i=>i.clip.locked))},_toggleLane(e,t){let i=k;e.stopPropagation();let o=t.items.map(s=>s.clip.id);t.id==="audio"?i.setLaneMuted(o,!t.items.every(s=>s.clip.muted)):i.setLaneVisibility(o,t.items.every(s=>s.clip.hidden))},_startRename(e){this.renamingId=e.id,setTimeout(()=>{let t=this.querySelector(`input[data-rename="${e.id}"]`);t?.focus(),t?.select()},0)},_commitRename(e,t){this.renamingId="";let i=(t||"").trim();i!==(e.name||"")&&k.updateClip(e.id,{name:i||null})},_toggleGroupCollapse(e){e.type==="group"&&k.updateClip(e.id,{collapsed:!e.collapsed})},_rowCtx(e){return{...e,timeline:this.timeline,selectedClipIds:this.selectedClipIds,renamingId:this.renamingId,filmstrips:this.timelineFilmstrips,slug:this.slug,fs:de(),on:{gripDown:(t,i)=>this._onGripDown(t,i),clipDown:(t,i)=>this._onClipDown(t,i),clipContextMenu:(t,i)=>this._onClipContextMenu(t,i),toggleVisibility:(t,i)=>this._toggleVisibility(t,i),toggleLock:(t,i)=>this._toggleLock(t,i),openMenu:(t,i)=>this._openRowMenu(t,i),startRename:t=>this._startRename(t),commitRename:(t,i)=>this._commitRename(t,i),cancelRename:()=>{this.renamingId=""},toggleGroupCollapse:t=>this._toggleGroupCollapse(t)}}},_renderRuler({ticks:e,msPerPx:t,timelineWidth:i,playPx:o}){return a`
      <div class="tl-scale-row" style="height:${Cr}px;">
        <div class="tl-label-gutter" style="width:${se}px;flex:0 0 ${se}px;"></div>
        <div class="tl-scale" data-ruler style="width:${i}px;flex:0 0 ${i}px;"
          @mousedown=${s=>this._onScaleDown(s)}>
          ${e.minor.map(s=>a`<div class="tl-tick is-minor" style="left:${s.px}px;"></div>`)}
          ${e.major.map(s=>a`
            <div class="tl-tick" style="left:${s.px}px;"></div>
            <span class="tl-tick-label" style="left:${s.px+3}px;">${s.label}</span>
          `)}
          ${(this.timeline.markers||[]).map(s=>a`
            <button class="tl-marker" data-marker=${s.id} style="left:${s.ms/t}px;"
              title=${s.label?`${s.label} \xB7 ${ro(s.ms)}`:ro(s.ms)}
              @mousedown=${n=>n.stopPropagation()}
              @click=${()=>k.scrub(s.ms)}
              @contextmenu=${n=>this._onMarkerContextMenu(n,s)}>
              <lc-icon name="flag" size="10"></lc-icon>
            </button>
          `)}
          <div class="tl-playhead" style="left:${o}px;"></div>
          ${this.snapGuideMs>=0?a`<div class="tl-snap-guide" style="left:${this.snapGuideMs/t}px;"></div>`:""}
        </div>
      </div>
    `},_renderEditMarks(e){let t=od.value;if(!t||!Array.isArray(t.ranges)||t.ranges.length===0)return"";let i=Ls(t.ranges[0].startMs,e);return a`
      <div class="tl-edit-marks" style="left:${se}px;">
        ${t.ranges.map(o=>{let s=Ls(o.startMs,e),n=Math.max(2,Ls(o.endMs-o.startMs,e));return a`<div class="tl-edit-mark" style="transform:translateX(${s}px);width:${n}px;"></div>`})}
        ${t.by==="carlos"?a`<span class="tl-edit-mark-tag" style="transform:translateX(${i}px) translateY(-100%);">Carlos</span>`:""}
      </div>
    `},_renderTracks({ticks:e,msPerPx:t,timelineWidth:i}){let o=this.playheadMs/t,s=se+i,n=Hc(this.timeline),r={msPerPx:t,timelineWidth:i,selectedClipIds:this.selectedClipIds,filmstrips:this.timelineFilmstrips,slug:this.slug,fs:de(),timeline:this.timeline,on:{clipDown:(c,d)=>this._onClipDown(c,d),clipContextMenu:(c,d)=>this._onClipContextMenu(c,d),toggleLane:(c,d)=>this._toggleLane(c,d),toggleLaneLock:(c,d)=>this._toggleLaneLock(c,d)}};return a`
      <div class="tl-root tl-root-tracks" style="min-width:${s}px;"
        @dragover=${c=>this._onAssetDragOver(c)}
        @dragleave=${c=>this._onAssetDragLeave(c)}
        @drop=${c=>this._onAssetDrop(c)}>
        ${this._renderRuler({ticks:e,msPerPx:t,timelineWidth:i,playPx:o})}
        <div class="tl-rows tl-lanes" style="min-width:${s}px;">
          ${n.length===0?a`<div class="tl-empty">No layers yet.</div>`:""}
          ${n.map(c=>td(c,r))}
          ${this._renderEditMarks(t)}
          <div class="tl-row-playhead" style="left:${se+o}px;"></div>
          ${this.snapGuideMs>=0?a`<div class="tl-snap-guide" style="left:${se+this.snapGuideMs/t}px;"></div>`:""}
        </div>
      </div>
    `},_renderLayers({ticks:e,msPerPx:t,timelineWidth:i}){let o=this._displayRows(),s=this.playheadMs/t,n=se+i,r=this._dragCtl?.dragInfo?.(),c=!!(r?.moved&&(r.type==="vertical"||r.type==="vertical-locked")),d=c?r:null,f=c?r.targetDisplayIdx*Je-Math.floor(Xe/2)-1:null,u=this.dropPreview,g=u?se+u.ms/t:null,h=u?u.displayIdx*Je-Math.floor(Xe/2)-1:0,y=this._rowCtx({msPerPx:t,timelineWidth:i,isVerticalDrag:c,dragInfo:d}),I=this._dragCtl?.marqueeRect?.();return a`
      <div class="tl-root" style="min-width:${n}px;"
        @dragover=${C=>this._onAssetDragOver(C)}
        @dragleave=${C=>this._onAssetDragLeave(C)}
        @drop=${C=>this._onAssetDrop(C)}>
        ${this._renderRuler({ticks:e,msPerPx:t,timelineWidth:i,playPx:s})}
        <div class="tl-rows" style="min-width:${n}px;" @mousedown=${C=>this._onRowsDown(C)}>
          ${o.length===0?a`<div class="tl-empty">No layers yet.</div>`:""}
          ${o.map(C=>ed(C,y))}
          ${this._renderEditMarks(t)}
          ${f!=null?a`<div class="tl-drop-indicator" style="top:${f}px;"></div>`:""}
          ${I?a`<div class="tl-marquee" style="left:${I.x}px;top:${I.y}px;width:${I.w}px;height:${I.h}px;"></div>`:""}
          <div class="tl-row-playhead" style="left:${se+s}px;"></div>
          ${this.snapGuideMs>=0?a`<div class="tl-snap-guide" style="left:${se+this.snapGuideMs/t}px;"></div>`:""}
          ${g!=null?a`
            <div class="tl-drop-time" style="left:${g}px;"></div>
            <div class="tl-drop-row" style="top:${Math.max(0,h??0)}px;"></div>
          `:""}
        </div>
      </div>
    `},render(){if(!this.timeline)return a``;let e=this.timeline.meta,t=this._msPerPx(),i=this._timelineWidth(),s={ticks:Gc({durationMs:e.duration,msPerPx:t}),msPerPx:t,timelineWidth:i};return a`
      ${id({timelineStyle:this.timelineStyle,zoom:this.timelineZoom,hasSelection:this.selectedClipIds.length>0,canSplit:this.selectedClipIds.some(n=>k.canSplitLayer(n,this.playheadMs)),filmstrips:this.timelineFilmstrips,on:{fit:()=>this._fit()}})}
      <div class="tl-scroll" @wheel=${n=>this._onWheel(n)}>
        ${this.timelineStyle==="tracks"?this._renderTracks(s):this._renderLayers(s)}
      </div>
    `}});var Rs=({timeline:e,tool:t,safeGuide:i,selectedClipIds:o,drillInId:s,playheadMs:n,canvas:r,assets:c,marquee:d,guides:f,on:u})=>{let g=()=>{let S=e?.meta;if(!i||!S?.width||!S?.height)return"";let p=S.height/S.width,m,M;if(p>=.99&&p<=1.4){let L=(1-S.width/S.height)/2*100;m={top:L,bottom:L,left:6,right:6},M="square-safe"}else if(p>1.6)m={top:7,bottom:20,left:5,right:12},M="reels-safe";else return"";return a`
      <div class="safe-overlay" style="top:${m.top}%;bottom:${m.bottom}%;left:${m.left}%;right:${m.right}%;">
        <span class="safe-label">${M}</span>
      </div>
    `},h=()=>{let S=d;if(!S||!e)return"";let p=e.meta,m=Math.min(S.startX,S.endX),M=Math.min(S.startY,S.endY),L=Math.abs(S.endX-S.startX),O=Math.abs(S.endY-S.startY);return a`
      <div class="marquee" style="left:${m/p.width*100}%;top:${M/p.height*100}%;width:${L/p.width*100}%;height:${O/p.height*100}%;"></div>
    `},y=()=>{if(!f?.length||!e)return"";let S=e.meta;return a`
      <div class="sel-overlay">
        ${f.map(p=>p.axis==="x"?a`<div class="align-guide align-guide-v" style="left:${p.pos/S.width*100}%;"></div>`:a`<div class="align-guide align-guide-h" style="top:${p.pos/S.height*100}%;"></div>`)}
      </div>
    `},I=()=>{if(t!=="select"||!e)return"";let S=e.meta,p=r?.getContext?.("2d"),m=new Set(o||[]),M=[];for(let L of e.layers||[]){if(!L||L.hidden||m.has(L.id)||L.type==="audio"||L.type==="color-bg"||L.type==="group"||n<(L.start||0)||n>=(L.start||0)+(L.duration||0))continue;let O=Ke(L,S,p||null,c);if(!O)continue;(O.x+O.w<0||O.x>S.width||O.y+O.h<0||O.y>S.height)&&M.push({...O,id:L.id})}return M.length?a`
      <div class="sel-overlay">
        ${M.map(L=>a`
          <div class="offcanvas-box"
            style="left:${L.x/S.width*100}%;top:${L.y/S.height*100}%;width:${L.w/S.width*100}%;height:${L.h/S.height*100}%;"
            title="Off-canvas clip, drag it back"
            @mousedown=${O=>u.bodyDown(O,L.id)}></div>
        `)}
      </div>
    `:""},C=()=>{if(!o.length||!e)return"";let S=e.meta,p=r?.getContext?.("2d"),m=o.find(O=>Eo(e,O)?.type==="group");if(m&&!s){let $=(e.layers||[]).filter(D=>D.parentId===m).filter(D=>n>=(D.start||0)&&n<(D.start||0)+(D.duration||0)),b=jt($,S,p||null,c);if(!b)return"";let P=`${b.x/S.width*100}%`,B=`${b.y/S.height*100}%`,x=`${b.w/S.width*100}%`,E=`${b.h/S.height*100}%`;return a`
        <div class="sel-overlay">
          <div class="sel-box sel-box-group"
            style="left:${P};top:${B};width:${x};height:${E};"
            title="Drag to move the group. Click a layer inside it to select that layer.">
            <div class="sel-badge">Group · ${$.length}</div>
          </div>
        </div>
      `}let M=[];for(let O of o){let $=Eo(e,O);if(!$||$.type==="audio"||$.type==="color-bg"||$.type==="group"||n<$.start||n>=$.start+$.duration)continue;let b=Ke($,S,p,c);b&&M.push({...b,id:O,locked:ge(e.layers||[],$)})}if(!M.length)return"";let L=M.length===1;return a`
      <div class="sel-overlay">
        ${M.map(O=>{let $=`${O.x/S.width*100}%`,b=`${O.y/S.height*100}%`,P=`${O.w/S.width*100}%`,B=`${O.h/S.height*100}%`,x=O.rotation?`transform:rotate(${O.rotation}deg);`:"";return a`
            <div class="sel-box ${O.locked?"is-locked":""}" style="left:${$};top:${b};width:${P};height:${B};${x}"
              @mousedown=${E=>u.bodyDown(E,O.id)}>
              <div class="sel-badge">${Math.round(O.w)}×${Math.round(O.h)}${O.locked?" \xB7 Locked":""}</div>
              ${L&&!O.locked?a`
                <div class="sel-handle sel-handle-tl" @mousedown=${E=>u.handleDown(E,"tl",O.id)}></div>
                <div class="sel-handle sel-handle-tr" @mousedown=${E=>u.handleDown(E,"tr",O.id)}></div>
                <div class="sel-handle sel-handle-bl" @mousedown=${E=>u.handleDown(E,"bl",O.id)}></div>
                <div class="sel-handle sel-handle-br" @mousedown=${E=>u.handleDown(E,"br",O.id)}></div>
                <div class="sel-rot" @mousedown=${E=>u.handleDown(E,"rotate",O.id)}>
                  <lc-icon name="rotate-cw" size="10"></lc-icon>
                </div>
              `:""}
            </div>
          `})}
      </div>
    `};return[g(),C(),I(),h(),y()]};var sf=new Set(["done","error","cancelled"]),nd=e=>e?e.stage==="decode"?`Decoding (${(e.index??0)+1}/${e.total??0})`:e.stage==="frame"?`Encoding frame ${(e.index??0)+1}/${e.total??0}`:e.stage==="mux"?"Muxing MP4\u2026":e.stage==="transcode"?`Transcoding audio to AAC (${e.index??0}%)\u2026`:e.stage==="done"?"Done":e.stage==="cancelled"?"Cancelled":e.stage==="error"?`Failed: ${e.error||"unknown"}`:e.stage==="init"?"Starting\u2026":e.stage:"Idle",rd=e=>!e||e.total==null||e.index==null?null:Math.round(e.index/e.total*100),ad=e=>!!e&&!sf.has(e.stage);var nf=[{value:"normal",label:"Normal \xB7 2\xD7"},{value:"fast",label:"Fast \xB7 1\xD7"},{value:"quality",label:"Quality \xB7 4\xD7"},{value:"max",label:"Maximum \xB7 8\xD7"}],zs=(e,t)=>a`
  <div class="export-section">
    <div class="export-title">${e}</div>
    ${t}
  </div>
`,xt=(e,t,i)=>a`
  <button class="export-action" @click=${i}>
    <lc-icon name=${e} size="13"></lc-icon>
    <span>${t}</span>
  </button>
`,Fs=e=>e.map(t=>({value:t.id,label:t.label})),rf=({meta:e,renderProgress:t,renderScaleId:i,renderFps:o,renderSpeed:s,renderNoAudio:n})=>{let r=k,c=rd(t);return a`
    <div class="export-grid">
      <label>Size</label>
      <lc-select .options=${Fs(Do(e||void 0))} .value=${i}
        @change=${d=>{r.renderScaleId=String(d.detail.value)}}></lc-select>
      <label>Frame rate</label>
      <lc-select .options=${Fs(yr(e||void 0))} .value=${o}
        @change=${d=>{r.renderFps=String(d.detail.value)}}></lc-select>
      <label>Speed</label>
      <lc-select .options=${nf} .value=${s}
        @change=${d=>{r.renderSpeed=String(d.detail.value)}}></lc-select>
      <label>Audio</label>
      <lc-switch size="sm" label="Strip audio" ?checked=${n}
        @change=${d=>{r.renderNoAudio=!!d.detail.checked}}></lc-switch>
    </div>
    ${ad(t)?a`<lc-button danger size="sm" class="w-full mt-2" icon="x" @click=${()=>r.cancelRender()}>Cancel</lc-button>`:a`<lc-button primary size="sm" class="w-full mt-2" icon="clapperboard" data-render @click=${()=>r.requestRender()}>Render video</lc-button>`}
    <div class="export-status">${nd(t)}</div>
    ${c!=null?a`<lc-progress-bar size="sm" value=${c} max="100"></lc-progress-bar>`:""}
  `},af=({project:e,pages:t,exportScaleId:i})=>{let o=k,s=e?.kind||"video";return s==="carousel"?a`
      <div class="export-grid">
        <label>Resolution</label>
        <lc-select .options=${Fs(Do(t[0]?.meta))} .value=${i}
          @change=${n=>{o.exportScaleId=String(n.detail.value)}}></lc-select>
      </div>
      ${xt("download","Download slides",()=>o.downloadEachCarousel())}
      ${xt("file-archive","Download .zip",()=>o.downloadCarousel())}
    `:s==="image"?xt("image-down","Export image\u2026",()=>o.openModal("image-export")):a`
    ${xt("image-down","Export frame (PNG)",()=>o.exportPng())}
    ${xt("file-output","Export .otio",()=>o.exportOtio())}
    ${xt("monitor-dot","Record screen\u2026",()=>o.openModal("recorder"))}
  `},lf=({slug:e,renders:t,renderThumbs:i})=>{let o=k;return t.length===0?a`<div class="text-muted">No renders yet.</div>`:a`
    <div class="flex flex-col gap-1.5">
      ${t.map(s=>a`
        <div class="render-row">
          <div class="render-thumb ${s.kind==="png"?"is-png":"is-mp4"}"
            style=${i[s.id]?`background-image:url(${i[s.id]});background-size:cover;background-position:center;`:""}>
            ${i[s.id]?"":a`<lc-icon name=${s.kind==="png"?"image":"film"} size="16"></lc-icon>`}
          </div>
          <div class="flex-1 min-w-0">
            <div class="font-semibold">${s.kind==="png"?"PNG":"MP4"} · ${s.width}×${s.height}</div>
            <div class="text-muted font-mono text-2xs truncate">${s.id}</div>
          </div>
          <div class="flex-none text-right">
            <div class="text-2xs text-muted">${Math.round((s.size||0)/1024)} KB</div>
            <div class="flex gap-0.5 mt-0.5">
              <button class="row-action" title="Create post from this render" @click=${()=>o.createPostFromRender(s)}>
                <lc-icon name="send" size="11"></lc-icon>
              </button>
              <button class="row-action" title="Download" @click=${()=>o.downloadRender(s)}>
                <lc-icon name="download" size="11"></lc-icon>
              </button>
              ${s.hasCover?a`
                <button class="row-action" title="Download cover.jpg (upload as the IG cover)"
                  @click=${()=>o.downloadUri(qn(e,s.id,"cover.jpg"),`${e}-${s.id}-cover.jpg`)}>
                  <lc-icon name="camera" size="11"></lc-icon>
                </button>
              `:""}
              <button class="row-action" title="Delete render" @click=${()=>o.deleteRender(s.id)}>
                <lc-icon name="trash-2" size="11"></lc-icon>
              </button>
            </div>
          </div>
        </div>
      `)}
    </div>
  `},ld=e=>{let t=e.project?.kind||"video";return a`
    <lc-popover id="pv-export-panel" class="export-panel" position="bottom-right" .arrow=${!1}
      style="--lc-popover-min-width: 320px; --lc-popover-max-width: 360px; --lc-popover-padding: 0;">
      <div class="export-body" data-export-panel>
        ${t==="video"?zs("Render",rf(e)):""}
        ${zs(t==="video"?"More":"Export",af(e))}
        ${zs(e.renders.length?`History \xB7 ${e.renders.length}`:"History",lf(e))}
      </div>
    </lc-popover>
  `};var cd=({canUndo:e,canRedo:t,undoLabel:i,redoLabel:o})=>{let s=k;return a`
    <lc-button ghost size="sm" iconOnly icon="undo-2" data-undo ?disabled=${!e} tooltip=${e?`Undo ${i}`:"Undo"} tooltipPosition="bottom" @click=${()=>s.undo()}></lc-button>
    <lc-button ghost size="sm" iconOnly icon="redo-2" data-redo ?disabled=${!t} tooltip=${t?`Redo ${o}`:"Redo"} tooltipPosition="bottom" @click=${()=>s.redo()}></lc-button>
  `},cf=e=>{let t=k,{template:i,saveLabel:o}=e;return a`
    <header class="project-header is-template" data-template-header>
      <lc-button ghost size="sm" iconOnly icon="arrow-left" tooltip="Back" tooltipPosition="bottom" @click=${()=>t.leaveEditor()}></lc-button>
      <div class="project-name">
        <lc-editable size="md" .value=${i.name} .onSave=${s=>t.renameTemplateDoc(s)}></lc-editable>
      </div>
      <lc-tag size="xs" variant="primary">${i.kindName} template</lc-tag>
      <div class="save-state" data-save-state>${o?a`<span class="save-dot ${o.startsWith("Saved")?"is-saved":""}"></span>${o}`:""}</div>
      <div class="flex-1 min-w-0"></div>
      ${i.outputs.length>1?a`
        <lc-segmented size="sm" data-template-outputs .options=${i.outputs.map(s=>({value:s.name,label:s.label}))} value=${i.output}
          @change=${s=>t.openTemplateOutput(s.detail.value)}></lc-segmented>
      `:""}
      <lc-switch size="sm" label="Sample" data-template-preview ?checked=${e.templatePreviewOn}
        @change=${s=>t.setTemplatePreview(s.detail.checked)}></lc-switch>
      <div class="header-divider"></div>
      ${cd(e)}
    </header>
  `},Ns=e=>{let{project:t,slug:i,template:o,saveLabel:s,canUndo:n,canRedo:r,undoLabel:c,redoLabel:d,exporting:f,exportIndex:u,exportTotal:g,exportPct:h,exportPanel:y,on:I}=e;if(o)return cf({...e,template:o});let C=k,S=[{label:"Rename",icon:"pencil",onClick:()=>I.query("lc-editable")?.startEditing?.()},{label:"Duplicate",icon:"copy",onClick:()=>C.duplicateProject()},...N.social()?[{label:"Create trial variants\u2026",icon:"flask-conical",onClick:()=>C.openModal("trial")}]:[],{label:"Project settings",icon:"settings-2",onClick:()=>C.openProjectSettings()},{divider:!0},{label:"Delete project",icon:"trash-2",danger:!0,onClick:()=>C.deleteProject()}],p=f?a`<div class="save-state" data-save-state role="status" aria-live="polite"><lc-icon name="loader-circle" size="13" class="animate-spin"></lc-icon> Rendering slide ${u}/${g}${h?` \xB7 ${h}%`:""}</div>`:a`<div class="save-state" data-save-state>${s?a`<span class="save-dot ${s.startsWith("Saved")?"is-saved":""}"></span>${s}`:""}</div>`;return a`
    <header class="project-header">
      <lc-button ghost size="sm" iconOnly icon="arrow-left" tooltip="Back" tooltipPosition="bottom" @click=${()=>C.leaveEditor()}></lc-button>
      <div class="project-name">
        <lc-editable size="md" .value=${t?.name||i} .onSave=${m=>C.commitRename(m)}></lc-editable>
      </div>
      ${p}
      <div class="flex-1 min-w-0"></div>
      ${cd({canUndo:n,canRedo:r,undoLabel:c,redoLabel:d})}
      <div class="header-divider"></div>
      <lc-button border size="sm" icon="share-2" @click=${()=>C.share()}>Share</lc-button>
      <div class="overflow-wrap">
        <lc-button primary size="sm" icon="chevron-down" data-export @click=${m=>I.query("#pv-export-panel")?.toggle(m.currentTarget)}>Export</lc-button>
        ${ld(y)}
      </div>
      <div class="overflow-wrap">
        <lc-button ghost size="sm" iconOnly icon="ellipsis-vertical" tooltip="More" tooltipPosition="bottom"
          @click=${m=>I.query("#pv-overflow-menu")?.toggle(m.currentTarget)}></lc-button>
        <lc-dropdown id="pv-overflow-menu" position="bottom-right" .items=${S}></lc-dropdown>
      </div>
    </header>
  `};var dd=({tool:e,browserCollapsed:t,selectionLabel:i})=>{let o=k;return a`
    <div class="toolbar">
      <button class="tool-button" data-browser-toggle
        title=${t?"Show browser":"Hide browser"}
        @click=${()=>{o.browserCollapsed=!t}}>
        <lc-icon name=${t?"panel-left-open":"panel-left-close"} size="15"></lc-icon>
      </button>
      <div class="toolbar-divider"></div>
      <button class="tool-button ${e==="select"?"is-active":""}" title="Select" @click=${()=>{o.tool="select"}}>
        <lc-icon name="mouse-pointer-2" size="15"></lc-icon>
      </button>
      <button class="tool-button" title="Insert" data-insert-open @click=${()=>o.openInsertBrowser(o.insertTab)}>
        <lc-icon name="plus" size="15"></lc-icon>
      </button>
      <div class="toolbar-spacer"></div>
      ${i?a`<span class="toolbar-selection">${i}</span>`:""}
    </div>
  `};var Vs=e=>{let{meta:t,project:i,playing:o,loop:s,playheadMs:n,editingDuration:r,zoomLabel:c,safeGuide:d,phone:f=!1,canUndo:u=!1,canRedo:g=!1,on:h}=e,y=k,I=(i?.kind||"video")==="video",C=a`
    <span class="timecode">
      <span class="text-primary">${pi(n)}</span><span class="text-muted"> / </span>${r?a`
        <input type="number" min="1" step="0.1"
          class="w-[64px] bg-surface-darker border border-dim rounded px-1 py-0.5 text-xs text-default"
          .value=${(t.duration/1e3).toFixed(1)}
          @keydown=${S=>{S.key==="Enter"&&y.commitDuration(S.target.value),S.key==="Escape"&&(y.editingDuration=!1)}}
          @blur=${S=>y.commitDuration(S.target.value)} />
      `:a`
        <span class="text-muted cursor-pointer hover:text-default" title="Click to edit project duration"
          @click=${()=>y.editingDuration=!0}>${pi(t.duration)}</span>
      `}
    </span>`;if(f){let S=[...I?[{label:s?"Loop off":"Loop on",icon:"repeat",onClick:()=>{y.loop=!s}},{label:"Fit duration to content",icon:"fold-horizontal",onClick:()=>y.fitToContent()},{label:i?.coverMs!=null?"Cover frame set":"Set cover frame",icon:"camera",onClick:()=>y.setCover()},{divider:!0}]:[],{label:"Zoom out",icon:"minus",onClick:()=>h.zoomOut()},{label:`Fit (${c})`,onClick:()=>h.zoomFit()},{label:"Zoom in",icon:"plus",onClick:()=>h.zoomIn()},{label:d?"Hide safe-zone guide":"Show safe-zone guide",icon:"scan",checked:d,onClick:()=>{y.safeGuide=!d}}];return a`
      <div class="transport is-phone" data-phone-transport>
        ${I?a`
          <button class="play-button ${o?"is-playing":""}"
            title=${o?"Pause (Space)":"Play (Space)"}
            @click=${()=>y.togglePlay()}>
            <lc-icon name=${o?"pause":"play"} size="16"></lc-icon>
          </button>
          ${C}
        `:""}
        <div class="transport-spacer"></div>
        <button class="loop-button compact-undo" title="Undo" aria-label="Undo" data-transport-undo
          ?disabled=${!u} @click=${()=>y.undo()}>
          <lc-icon name="undo-2" size="16"></lc-icon>
        </button>
        <button class="loop-button compact-redo" title="Redo" aria-label="Redo" data-transport-redo
          ?disabled=${!g} @click=${()=>y.redo()}>
          <lc-icon name="redo-2" size="16"></lc-icon>
        </button>
        <button class="loop-button" title="More" data-transport-more
          @click=${p=>p.currentTarget?.parentElement?.querySelector("#pv-transport-more")?.toggle(p.currentTarget)}>
          <lc-icon name="ellipsis-vertical" size="16"></lc-icon>
        </button>
        <lc-dropdown id="pv-transport-more" position="top-right" .items=${S}></lc-dropdown>
      </div>
    `}return a`
    <div class="transport">
      ${I?a`
        <button class="play-button ${o?"is-playing":""}"
          title=${o?"Pause (Space)":"Play (Space)"}
          @click=${()=>y.togglePlay()}>
          <lc-icon name=${o?"pause":"play"} size="16"></lc-icon>
        </button>
        <button class="loop-button ${s?"is-on":""}"
          title=${s?"Loop on":"Loop off"}
          @click=${()=>y.loop=!s}>
          <lc-icon name="repeat" size="14"></lc-icon>
        </button>
        ${C}
        <button class="loop-button" title="Fit duration to content (end of last clip)"
          @click=${()=>y.fitToContent()}>
          <lc-icon name="fold-horizontal" size="14"></lc-icon>
        </button>
        <button class="loop-button ${i?.coverMs!=null?"is-on":""}"
          title=${i?.coverMs!=null?`Cover frame: ${pi(i.coverMs)}. Click to set to current frame.`:"Set current frame as the reel cover"}
          @click=${()=>y.setCover()}>
          <lc-icon name="camera" size="14"></lc-icon>
        </button>
      `:""}
      <div class="transport-spacer"></div>
      <div class="transport-zoom">
        <button class="loop-button" title="Zoom out" @click=${()=>h.zoomOut()}>
          <lc-icon name="minus" size="14"></lc-icon>
        </button>
        <button class="loop-button zoom-fit" title="Fit" @click=${()=>h.zoomFit()}>
          <span class="zoom-label">${c}</span>
        </button>
        <button class="loop-button" title="Zoom in" @click=${()=>h.zoomIn()}>
          <lc-icon name="plus" size="14"></lc-icon>
        </button>
        <button class="loop-button ${d?"is-on":""}" title="Safe-zone guide"
          @click=${()=>{y.safeGuide=!d}}>
          <lc-icon name="scan" size="14"></lc-icon>
        </button>
      </div>
    </div>
  `};var pd="(max-width: 599px)",$t=()=>typeof globalThis.matchMedia=="function"&&globalThis.matchMedia(pd).matches?!0:Te.width<600,Bs=be($t()),ud=e=>{let t=()=>{let s=$t();Bs.value!==s&&(Bs.value=s),e()},i=typeof globalThis.matchMedia=="function"?globalThis.matchMedia(pd):null,o=Te.subscribe(t);return i?.addEventListener?.("change",t),Bs.value=$t(),()=>{o(),i?.removeEventListener?.("change",t)}};var qs=({saving:e,dirty:t,savedAt:i,now:o=Date.now()})=>{if(e)return"Saving\u2026";if(t)return"Unsaved changes";if(!i)return"";let s=Math.max(0,o-i);return s<1e4?"Saved just now":s<6e4?`Saved ${Math.floor(s/1e3)} s ago`:s<36e5?`Saved ${Math.floor(s/6e4)} min ago`:s<864e5?`Saved ${Math.floor(s/36e5)} h ago`:"Saved earlier"};var md=({getTimeline:e,getAssets:t,getPlayheadMs:i,getSelectedIds:o,getTool:s,getDrillInId:n,getCanvas:r,$requestUpdate:c})=>{let d=null,f=null,u=[],g=()=>f,h=()=>u,y=($,b,P,B,x,E)=>{let D=P.width,F=P.height,U=[$.x,$.x+$.w/2,$.x+$.w],W=[$.y,$.y+$.h/2,$.y+$.h],H=[0,D/2,D],q=[0,F/2,F],v=i();for(let te of b.layers||[]){if(!te||x.has(te.id)||te.hidden||te.type==="color-bg"||te.type==="audio"||te.type==="group"||v<(te.start||0)||v>=(te.start||0)+(te.duration||0))continue;let ne=Ke(te,P,B,t());ne&&(H.push(ne.x,ne.x+ne.w/2,ne.x+ne.w),q.push(ne.y,ne.y+ne.h/2,ne.y+ne.h))}let j=(te,ne)=>{let De=null;for(let he of te)for(let Ie of ne){let Ct=Math.abs(he-Ie);Ct<=E&&(!De||Ct<De.d)&&(De={d:Ct,delta:Ie-he,pos:Ie})}return De},R=j(U,H),Y=j(W,q),J=[];return R&&J.push({axis:"x",pos:R.pos}),Y&&J.push({axis:"y",pos:Y.pos}),{dx:R?R.delta:0,dy:Y?Y.delta:0,guides:J}},I=$=>{let b=k,P=e();if(s()!=="select"||!P)return;let B=r();if(!B)return;let x=B.getBoundingClientRect();if(x.width===0||x.height===0)return;let E=P.meta,D={x:($.clientX-x.left)*(E.width/x.width),y:($.clientY-x.top)*(E.height/x.height)},F=B.getContext("2d"),U=i(),W=ci(P,F,t(),D,U),H=$.shiftKey||$.metaKey||$.ctrlKey,q=o(),v=H?null:q.find(j=>Ne(P,j)?.type==="group"&&C(P,j,D,F));if(v){S($,v,W?.parentId===v?W.id:"");return}if(W){if(H){b.selectClip(W.id,"toggle");return}let j=W.parentId&&q.includes(W.parentId);if(W.parentId&&!j){b.selectClip(W.parentId),S($,W.parentId,"");return}b.setDrillInId(""),b.selectClip(W.id),S($,W.id,"");return}f={startX:D.x,startY:D.y,endX:D.x,endY:D.y,modKey:$.shiftKey||$.metaKey||$.ctrlKey},c()},C=($,b,P,B)=>{let x=i(),E=($.layers||[]).filter(F=>F.parentId===b&&!F.hidden&&x>=(F.start||0)&&x<(F.start||0)+(F.duration||0)),D=jt(E,$.meta,B,t());return!!D&&P.x>=D.x&&P.x<=D.x+D.w&&P.y>=D.y&&P.y<=D.y+D.h},S=($,b,P)=>{let B=k,x=e();if(s()!=="select"||!x)return;$.preventDefault(),$.stopPropagation();let E=x.layers||[],D=o().slice();D.includes(b)||(B.selectClip(b),D=[b]),D=B.expandedSelectionIds(D,E).filter(U=>!ge(E,Ne(x,U)));let F=D.map(U=>{let W=Ne(x,U);return W?.box?{id:U,box:{...W.box}}:null}).filter(Boolean);!F.length&&!P||(B.beginUndoBatch("Move on canvas"),d={type:"body",startX:$.clientX,startY:$.clientY,snapshot:F,drillTo:P,moved:!1})};return{onCanvasDown:I,onBodyDown:($,b)=>S($,b,""),onHandleDown:($,b,P)=>{let B=e();if(B&&ge(B.layers||[],Ne(B,P))||!B)return;$.preventDefault(),$.stopPropagation();let x=Ne(B,P);if(!x)return;let D=r()?.getContext?.("2d"),F=Ke(x,B.meta,D,t());F&&(k.beginUndoBatch(b==="rotate"?"Rotate on canvas":"Resize on canvas"),d={type:b==="rotate"?"rotate":"scale",handle:b,clipId:P,startX:$.clientX,startY:$.clientY,centerX:F.x+F.w/2,centerY:F.y+F.h/2,origRotation:x.rotation||0,origScale:typeof x.scale=="number"?x.scale:1,origBox:{...x.box||{}},origFontSize:Number(x.fontSize)||64,origDiag:Math.max(20,Math.hypot(F.w,F.h))})},onMove:$=>{let b=k,P=e();if(!P)return;let B=r();if(!B)return;let x=B.getBoundingClientRect();if(x.width===0)return;let E=P.meta,D=E.width/x.width,F=E.height/x.height;if(f){f={...f,endX:($.clientX-x.left)*D,endY:($.clientY-x.top)*F},c();return}if(d){if(d.type==="body"){if(!d.moved&&Math.hypot($.clientX-d.startX,$.clientY-d.startY)<3)return;d.moved=!0;let U=($.clientX-d.startX)*D,W=($.clientY-d.startY)*F,H=0,q=0;if(u=[],d.snapshot.length&&!$.altKey){let v=B.getContext("2d"),j=d.snapshot.flatMap(Y=>{let J=Ne(P,Y.id);if(!J?.box)return[];let te=Y.box.x,ne=Y.box.y;return[{...J,box:{...Y.box,x:(te??.5)+U/E.width,y:(ne??.5)+W/E.height}}]}),R=jt(j,E,v,t());if(R){let Y=y(R,P,E,v,new Set(d.snapshot.map(J=>J.id)),6*D);H=Y.dx,q=Y.dy,u=Y.guides}}for(let v of d.snapshot){let j=v.box.x,R=v.box.y,Y=(j??.5)+(U+H)/E.width,J=(R??.5)+(W+q)/E.height;b.updateClip(v.id,{box:{...v.box,x:Y,y:J}})}c();return}if(d.type==="scale"){let U=($.clientX-x.left)*D,W=($.clientY-x.top)*F,H=Math.hypot(U-d.centerX,W-d.centerY)*2,q=Math.max(.05,H/d.origDiag),v=Ne(P,d.clipId);if(!v)return;if(v.type==="shape"){let j=d.origBox.w,R=d.origBox.h,Y=Math.max(10/E.width,(j??.2)*q),J=Math.max(10/E.height,(R??.2)*q);b.updateClip(v.id,{box:{...d.origBox,w:Y,h:J}})}else if(v.type==="image"||v.type==="video"){let j=Math.max(.1,d.origScale*q);b.updateClip(v.id,{scale:j})}else if(v.type==="text"||v.type==="captions"){let j=Math.max(8,Math.round(d.origFontSize*q));b.updateClip(v.id,{fontSize:j})}else{let j=Math.max(.1,d.origScale*q);b.updateClip(v.id,{scale:j})}c();return}if(d.type==="rotate"){let U=($.clientX-x.left)*D,W=($.clientY-x.top)*F,H=(d.startX-x.left)*D,q=(d.startY-x.top)*F,v=Math.atan2(q-d.centerY,H-d.centerX),j=Math.atan2(W-d.centerY,U-d.centerX),R=d.origRotation+(j-v)*180/Math.PI;$.shiftKey&&(R=Math.round(R/15)*15),R=R%360,R>180&&(R-=360),R<-180&&(R+=360),b.updateClip(d.clipId,{rotation:Math.round(R)}),c()}}},onUp:()=>{let $=k;if(d){let b=d.type==="body"&&!d.moved?d.drillTo:"";d=null,u=[],$.scheduleSave(),$.commitUndoBatch(),b&&($.setDrillInId(b),$.selectClip(b)),c();return}if(f){let b=f;f=null;let P=Math.min(b.startX,b.endX),B=Math.min(b.startY,b.endY),x=Math.max(b.startX,b.endX),E=Math.max(b.startY,b.endY),D=x-P,F=E-B;if(D<4&&F<4){b.modKey||$.selectClip(""),c();return}let U=e(),H=r()?.getContext?.("2d"),q=U.meta,v=i(),j=[];for(let R of U.layers||[]){if(R.hidden||ge(U.layers||[],R)||R.type==="color-bg"||R.type==="audio"||R.type==="group"||v<R.start||v>=R.start+R.duration)continue;let Y=Ke(R,q,H,t());Y&&Y.x<x&&Y.x+Y.w>P&&Y.y<E&&Y.y+Y.h>B&&j.push(R.id)}$.selectClips(j,b.modKey?"append":"set"),c()}},cancel:()=>{d=null,f=null,u=[]},marqueeState:g,alignGuides:h}};var fd=T({tag:"studio-project-view",mixins:[Hi("_onKey")],style:!0,props:{uri:"",slug:"",activeSlug:l.string({defaultValue:"",sync:"studioDoc",key:"activeSlug"}),project:l.object({defaultValue:null,sync:"studioDoc",key:"activeProject"}),timeline:l.object({defaultValue:null,sync:"studioDoc",key:"activeTimeline"}),loading:l.boolean({defaultValue:!1,sync:"studioDoc"}),playheadMs:l.number({defaultValue:0,sync:"studioDoc"}),assetsReady:l.boolean({defaultValue:!1,sync:"studioDoc"}),assets:l.object({defaultValue:null,sync:"studioDoc"}),selectedClipIds:l.array({defaultValue:[],sync:"studioDoc"}),selectedClip:l.object({defaultValue:null,sync:"studioDoc"}),playing:l.boolean({defaultValue:!1,sync:"studioDoc"}),loop:l.boolean({defaultValue:!0,sync:"studioDoc"}),drillInId:l.string({defaultValue:"",sync:"studioDoc"}),pages:l.array({defaultValue:[],sync:"studioDoc"}),activePage:l.number({defaultValue:0,sync:"studioDoc"}),exporting:l.boolean({defaultValue:!1,sync:"studioDoc"}),exportIndex:l.number({defaultValue:0,sync:"studioDoc"}),exportTotal:l.number({defaultValue:0,sync:"studioDoc"}),exportPct:l.number({defaultValue:0,sync:"studioDoc"}),exportScaleId:l.string({defaultValue:"2k",sync:"studioDoc"}),exportOpenRequest:l.number({defaultValue:0,sync:"studioDoc"}),renderProgress:l.object({defaultValue:null,sync:"studioDoc"}),renders:l.array({defaultValue:[],sync:"studioDoc"}),renderThumbs:l.object({defaultValue:{},sync:"studioDoc"}),renderScaleId:l.string({defaultValue:"project",sync:"studioDoc"}),renderFps:l.string({defaultValue:"project",sync:"studioDoc"}),renderSpeed:l.string({defaultValue:"quality",sync:"studioDoc"}),renderNoAudio:l.boolean({defaultValue:!1,sync:"studioDoc"}),editingName:l.boolean({defaultValue:!1,sync:"studioDoc"}),editingDuration:l.boolean({defaultValue:!1,sync:"studioDoc"}),modal:l.string({defaultValue:"",sync:"studioDoc"}),modalPayload:l.object({defaultValue:{},sync:"studioDoc"}),tool:l.string({defaultValue:"select",sync:"studioDoc"}),zoom:l.number({defaultValue:0,sync:"studioDoc"}),safeGuide:l.boolean({defaultValue:!0,sync:"studioDoc"}),browserCollapsed:l.boolean({defaultValue:!1,sync:"studioDoc"}),saving:l.boolean({defaultValue:!1,sync:"studioDoc"}),dirty:l.boolean({defaultValue:!1,sync:"studioDoc"}),savedAt:l.number({defaultValue:0,sync:"studioDoc"}),canUndo:l.boolean({defaultValue:!1,sync:"studioDoc"}),canRedo:l.boolean({defaultValue:!1,sync:"studioDoc"}),undoLabel:l.string({defaultValue:"",sync:"studioDoc"}),redoLabel:l.string({defaultValue:"",sync:"studioDoc"}),templateInfo:l.object({defaultValue:null,sync:"studioDoc"}),templatePreviewOn:l.boolean({defaultValue:!0,sync:"studioDoc"}),phone:l.boolean({defaultValue:!1}),compact:l.boolean({defaultValue:!1}),compactPivot:l.string({defaultValue:"words"}),compactMediaOpen:l.boolean({defaultValue:!1}),now:0,_clock:l.number({reactive:!1,defaultValue:0}),_canvasCtl:l.object({reactive:!1,defaultValue:null}),_io:l.object({reactive:!1,defaultValue:null})},async connected(){let e=k;this._canvasCtl=md({getTimeline:()=>this.timeline,getAssets:()=>e.assets,getPlayheadMs:()=>e.playheadNow(),getSelectedIds:()=>this.selectedClipIds,getTool:()=>this.tool,getDrillInId:()=>this.drillInId,getCanvas:()=>this.querySelector("canvas"),$requestUpdate:()=>this.$requestUpdate()});let t=o=>this._canvasCtl.onMove(o),i=()=>this._canvasCtl.onUp();if(window.addEventListener("mousemove",t),window.addEventListener("mouseup",i),this.$own([()=>window.removeEventListener("mousemove",t),()=>window.removeEventListener("mouseup",i)]),this._io=new IntersectionObserver(o=>{o[0]?.isIntersecting&&this._projectUri()&&e.open(this._projectUri())}),this._io.observe(this),this.now=Date.now(),this._clock=window.setInterval(()=>{this.now=Date.now()},3e4),this.compact=$t(),this.phone=this.compact,this._syncSizeClass(),this.$own([()=>this._io.disconnect(),()=>clearInterval(this._clock),e.onFrame(()=>this._drawPreview()),ud(()=>{this.compact=$t(),this.phone=this.compact,this._syncSizeClass()})]),!!(await ct()).ready)return e.open(this._projectUri())},_projectUri(){if(this.uri)return this.uri;let e=this._slug();return e?oi(e):""},_slug(){return this.slug||this.activeSlug},_togglePhonePanel(e,t){let i=e.currentTarget.closest(".project-view-root");if(i===null)return;let o=`phone-${t}`,s=i.classList.contains(o);i.classList.toggle(o,!s)},_syncSizeClass(){if(typeof document>"u")return;let e=this.compact?"compact":"expanded";document.documentElement.dataset.size!==e&&(document.documentElement.dataset.size=e)},_setCompactPivot(e){this.compactPivot=e},_onCompactCommand(e){let t=e.detail?.id;if(t==="split")k.splitAtPlayhead();else if(t==="trim"){let i=e.currentTarget instanceof Element?e.currentTarget:this.querySelector(".compact-command-bar");ke(null,{anchor:i,items:[{label:"Trim start to playhead",icon:"arrow-right",action:()=>k.trimSelectionToPlayhead("start")},{label:"Trim end to playhead",icon:"arrow-left",action:()=>k.trimSelectionToPlayhead("end")}]})}else t==="move"?k.moveSelectionToPlayhead():t==="delete"&&k.deleteSelection()},_openExportPanel(){let e=this.querySelector("#pv-export-panel"),t=this.querySelector("[data-export]");e&&t&&!e.open&&e.toggle?.(t)},disconnected(){return k.close(this._projectUri())},async willUpdate({changedProps:e}){(e.has("uri")||e.has("slug"))&&this._projectUri()&&await k.open(this._projectUri())},updated({changedProps:e}){["assetsReady","assets","timeline","pages","templatePreviewOn"].some(t=>e.has(t))&&this._drawPreview(),e.has("exportOpenRequest")&&this.exportOpenRequest>0&&this._openExportPanel(),this._syncSizeClass()},_drawPreview(){let e=k;if(!this.timeline||!this.assetsReady)return;let t=this.querySelector("canvas"),i=e.resolvedTimeline();!t||!i||(t.width=i.meta.width,t.height=i.meta.height,Gn(t.getContext("2d"),i,e.playheadNow(),e.assets))},_onAssetDragOver(e){ti(e.dataTransfer)&&(e.preventDefault(),e.dataTransfer&&(e.dataTransfer.dropEffect="copy"))},_onAssetDrop(e){let t=ii(e.dataTransfer);t&&(e.preventDefault(),k.dropAssets(t))},_onRecorded(e){return k.addRecording(e.detail||{})},_onImageExport(e){return k.exportImage(e.detail||{})},_onKey(e){let t=k,i=e.target;if(i&&(i.tagName==="INPUT"||i.tagName==="TEXTAREA"||i.isContentEditable)||!this.isConnected)return;if(e.code==="Space"){e.preventDefault(),t.togglePlay();return}if((e.code==="Delete"||e.code==="Backspace")&&this.selectedClipIds.length){e.preventDefault(),t.deleteClips(this.selectedClipIds.slice());return}if(e.code==="Escape"&&this.drillInId){e.preventDefault(),this.drillInId="";return}if(e.code==="Escape"&&this.selectedClipIds.length){e.preventDefault(),t.selectClips([],"set");return}if(this.selectedClipIds.length&&(e.code==="ArrowLeft"||e.code==="ArrowRight"||e.code==="ArrowUp"||e.code==="ArrowDown")){e.preventDefault(),t.nudgeSelection(e.code,e.shiftKey?10:1);return}let o=e.metaKey||e.ctrlKey;if(o&&e.code==="KeyG"){e.preventDefault(),e.shiftKey?t.ungroupSelection():t.groupSelection();return}if(o&&e.code==="KeyB"){e.preventDefault(),t.splitAtPlayhead();return}!o&&!e.altKey&&e.code==="KeyM"&&(e.preventDefault(),t.addMarkerAtPlayhead())},_zoomFit(){this.zoom=0},_zoomIn(){let e=this.zoom||this._fitZoom();this.zoom=Math.min(4,Math.round((e+.25)*100)/100)},_zoomOut(){let e=this.zoom||this._fitZoom(),t=Math.max(.1,Math.round((e-.25)*100)/100);this.zoom=t},_zoomSet(e){this.zoom=e},_fitZoom(){let e=this.querySelector?.(".canvas-stage"),t=this.timeline?.meta;if(!e||!t)return 1;let i=48,o=Math.max(0,e.clientWidth-i),s=Math.max(0,e.clientHeight-i);return o===0||s===0?1:Math.min(o/t.width,s/t.height)},_zoomLabel(){return this.zoom?`${Math.round(this.zoom*100)}%`:"Fit"},_onBodyDown(e,t){this._canvasCtl.onBodyDown(e,t)},_onHandleDown(e,t,i){this._canvasCtl.onHandleDown(e,t,i)},_onCanvasDown(e){this._canvasCtl.onCanvasDown(e)},_onCanvasContextMenu(e){let t=k,i=this.timeline,o=this.querySelector("canvas");if(!i||!o)return;let s=o.getBoundingClientRect();if(!s.width||!s.height)return;let n=i.meta,r={x:(e.clientX-s.left)*(n.width/s.width),y:(e.clientY-s.top)*(n.height/s.height)},c=ci(i,o.getContext("2d"),t.assets,r,t.playheadNow());c&&(e.preventDefault(),t.selectClip(c.id),et(c,{x:e.clientX,y:e.clientY},{onRename:async d=>{let f=await Q.prompt("Rename layer",{value:d.name||""});f!=null&&t.updateClip(d.id,{name:f.trim()||null})}}))},_compactCaptionsClip(e){return e.layers.find(i=>i.type==="captions")||{id:"",type:"captions",start:0,duration:0,pages:[]}},_renderCompact(e,t,i){let o=k,s=this.project?.kind||"video",n=s==="carousel",r=s==="image",c=["words","timeline","layers"],d=c.includes(this.compactPivot)?this.compactPivot:"words",f=this.selectedClipIds.length>0,u=[{id:"split",icon:"split",short:"Split",long:"Split"},{id:"trim",icon:"scissors",short:"Trim",long:"Trim"},{id:"move",icon:"move",short:"Move",long:"Move"},{id:"delete",icon:"trash-2",short:"Delete",long:"Delete"}];return a`
      <div class="project-view-root is-compact flex flex-col h-full text-default" data-compact-editor>
        ${Ns({project:this.project,slug:this._slug(),template:this.templateInfo,templatePreviewOn:this.templatePreviewOn,saveLabel:qs({saving:this.saving,dirty:this.dirty,savedAt:this.savedAt,now:this.now||Date.now()}),canUndo:this.canUndo,canRedo:this.canRedo,undoLabel:this.undoLabel,redoLabel:this.redoLabel,exporting:this.exporting,exportIndex:this.exportIndex,exportTotal:this.exportTotal,exportPct:this.exportPct,exportPanel:{project:this.project,meta:t,slug:this._slug(),pages:this.pages,exportScaleId:this.exportScaleId,renderProgress:this.renderProgress,renders:this.renders,renderThumbs:this.renderThumbs,renderScaleId:this.renderScaleId,renderFps:this.renderFps,renderSpeed:this.renderSpeed,renderNoAudio:this.renderNoAudio},on:{query:g=>this.querySelector(g)}})}
        <div class="canvas-stage compact-stage"
          @mousedown=${g=>this._onCanvasDown(g)}
          @contextmenu=${g=>this._onCanvasContextMenu(g)}
          @dragover=${g=>this._onAssetDragOver(g)}
          @drop=${g=>this._onAssetDrop(g)}>
          <div class="canvas-frame" style=${`aspect-ratio:${t.width}/${t.height};`}>
            <canvas style="background:${t.background||"#000"};max-width:100%;"></canvas>
            ${Rs({timeline:e,tool:this.tool,safeGuide:this.safeGuide,selectedClipIds:this.selectedClipIds,drillInId:this.drillInId,playheadMs:this.playheadMs,canvas:this.querySelector("canvas"),assets:o.assets,marquee:this._canvasCtl?.marqueeState?.(),guides:this._canvasCtl?.alignGuides?.(),on:{bodyDown:(g,h)=>this._onBodyDown(g,h),handleDown:(g,h,y)=>this._onHandleDown(g,h,y)}})}
            <div class="canvas-badge">
              <span class="text-primary">●</span> ${t.width}×${t.height} · ${i} · ${this._zoomLabel()}
            </div>
          </div>
        </div>
        ${Vs({meta:t,project:this.project,playing:this.playing,loop:this.loop,playheadMs:this.playheadMs,editingDuration:this.editingDuration,zoomLabel:this._zoomLabel(),safeGuide:this.safeGuide,phone:!0,canUndo:this.canUndo,canRedo:this.canRedo,on:{zoomIn:()=>this._zoomIn(),zoomOut:()=>this._zoomOut(),zoomFit:()=>this._zoomFit()}})}
        <div class="compact-pivots" role="tablist">
          ${c.map(g=>a`
            <button type="button" role="tab" class="compact-pivot ${d===g?"is-active":""}"
              aria-selected=${d===g?"true":"false"} data-compact-pivot=${g}
              @click=${()=>this._setCompactPivot(g)}>${g}</button>
          `)}
        </div>
        <div class="compact-pivot-panel ${f?"has-selection":""}" data-compact-panel=${d}>
          ${d==="words"?a`
            <studio-captions-panel class="compact-words" .clip=${this._compactCaptionsClip(e)} .slug=${this._slug()}></studio-captions-panel>
          `:d==="timeline"?a`
            <studio-timeline-view
              .timeline=${e}
              .selectedClipIds=${this.selectedClipIds}
              .playheadMs=${this.playheadMs}
              class="timeline-panel compact-timeline">
            </studio-timeline-view>
          `:a`
            <div class="compact-layers">
              <studio-layer-panel
                .timeline=${e}
                .selectedClipIds=${this.selectedClipIds}
                class="layer-panel compact-layer-panel">
              </studio-layer-panel>
              <studio-inspector class="compact-inspector"></studio-inspector>
              <div class="compact-layers-foot">
                <button type="button" class="compact-add-media" data-add-media @click=${()=>{this.compactMediaOpen=!0}}>
                  <lc-icon name="plus" size="14"></lc-icon><span>Add media</span>
                </button>
              </div>
            </div>
          `}
        </div>
        ${f?a`
          <carlos-command-bar class="compact-command-bar" .items=${u} @command=${g=>this._onCompactCommand(g)}></carlos-command-bar>
        `:""}
        <carlos-sheet class="compact-media-sheet" ?open=${this.compactMediaOpen} ?grip=${!0} title="Add media"
          @close=${()=>{this.compactMediaOpen=!1}}>
          <studio-insert-browser class="compact-insert-browser"></studio-insert-browser>
        </carlos-sheet>

        ${r?"":a`
          <studio-screen-recorder
            ?open=${this.modal==="recorder"}
            @recorded=${g=>this._onRecorded(g)}
            @close=${()=>o.closeModal()}>
          </studio-screen-recorder>
        `}
        ${r?a`
          <studio-image-export-modal
            ?open=${this.modal==="image-export"}
            .meta=${t}
            @export=${g=>this._onImageExport(g)}
            @close=${()=>o.closeModal()}>
          </studio-image-export-modal>
        `:""}
        <studio-snippet-fill-modal
          ?open=${this.modal==="snippet-fill"}
          .snippetId=${String(this.modalPayload.snippetId||"")}
          @insert=${g=>{o.applySnippet(g.detail.snippetId,void 0,g.detail.inputs)}}
          @close=${()=>o.closeModal()}>
        </studio-snippet-fill-modal>
        <studio-save-snippet-modal
          ?open=${this.modal==="save-snippet"}
          .groupId=${String(this.modalPayload.groupId||"")}
          .timeline=${this.timeline}
          .slug=${this._slug()}
          @close=${()=>o.closeModal()}>
        </studio-save-snippet-modal>
        ${this.project?.templateKind?a`
          <studio-template-swap-modal
            ?open=${this.modal==="template-swap"}
            .slug=${this._slug()}
            .project=${this.project}
            @close=${()=>o.closeModal()}>
          </studio-template-swap-modal>
        `:""}
        ${n?a`
          <studio-design-swap-modal
            ?open=${this.modal==="design-swap"}
            .slug=${this._slug()}
            .page=${this.pages[Number(this.modalPayload.idx)||0]||null}
            .pageIdx=${Number(this.modalPayload.idx)||0}
            @apply=${g=>o.applyPageDesign(g.detail.idx,g.detail.templateId,g.detail.inputs)}
            @close=${()=>o.closeModal()}>
          </studio-design-swap-modal>
        `:""}
      </div>
    `},render(){let e=k;if(this.loading)return a`<div class="px-5 py-4 text-muted">Loading…</div>`;if(!this.timeline)return a`<div class="px-5 py-4 text-muted">No scene in this project.</div>`;let t=this.timeline,{meta:i}=t,o=vr(i.width,i.height),s=this.project?.kind||"video",n=s==="carousel",r=s==="image",c=r||n,d=this.zoom>0,f=d?`width:${i.width*this.zoom}px;height:${i.height*this.zoom}px;`:`aspect-ratio:${i.width}/${i.height};`;return this.compact?this._renderCompact(t,i,o):a`
      <div class="project-view-root flex flex-col h-full text-default">
        <div class="phone-panels">
          <button type="button" class="phone-panel-button" @click=${u=>this._togglePhonePanel(u,"browser")}>
            <lc-icon name="panel-left-close"></lc-icon><span>Media</span>
          </button>
          <button type="button" class="phone-panel-button" @click=${u=>this._togglePhonePanel(u,"inspector")}>
            <lc-icon name="sliders-horizontal"></lc-icon><span>Inspector</span>
          </button>
        </div>
        ${Ns({project:this.project,slug:this._slug(),template:this.templateInfo,templatePreviewOn:this.templatePreviewOn,saveLabel:qs({saving:this.saving,dirty:this.dirty,savedAt:this.savedAt,now:this.now||Date.now()}),canUndo:this.canUndo,canRedo:this.canRedo,undoLabel:this.undoLabel,redoLabel:this.redoLabel,exporting:this.exporting,exportIndex:this.exportIndex,exportTotal:this.exportTotal,exportPct:this.exportPct,exportPanel:{project:this.project,meta:i,slug:this._slug(),pages:this.pages,exportScaleId:this.exportScaleId,renderProgress:this.renderProgress,renders:this.renders,renderThumbs:this.renderThumbs,renderScaleId:this.renderScaleId,renderFps:this.renderFps,renderSpeed:this.renderSpeed,renderNoAudio:this.renderNoAudio},on:{query:u=>this.querySelector(u)}})}
        <lc-split-pane direction="vertical" resizable storageKey="studio-editor" initialSize="64%" minSize="240px" minSecondary="140px" class="editor-split">
          <div slot="primary" class="editor-row ${this.browserCollapsed?"browser-collapsed":""}">
            <studio-insert-browser class="editor-browser"></studio-insert-browser>
            <div class="editor-stage">
              ${dd({tool:this.tool,browserCollapsed:this.browserCollapsed,selectionLabel:this.selectedClip&&this.selectedClipIds.length<=1?ze(this.selectedClip):this.selectedClipIds.length>1?`${this.selectedClipIds.length} selected`:""})}
              <div class="canvas-stage ${d?"is-zoomed":""}"
                @mousedown=${u=>this._onCanvasDown(u)}
                @contextmenu=${u=>this._onCanvasContextMenu(u)}
                @dragover=${u=>this._onAssetDragOver(u)}
                @drop=${u=>this._onAssetDrop(u)}>
                <div class="canvas-frame" style=${f}>
                  <canvas style="background:${i.background||"#000"};"></canvas>
                  ${Rs({timeline:t,tool:this.tool,safeGuide:this.safeGuide,selectedClipIds:this.selectedClipIds,drillInId:this.drillInId,playheadMs:this.playheadMs,canvas:this.querySelector("canvas"),assets:e.assets,marquee:this._canvasCtl?.marqueeState?.(),guides:this._canvasCtl?.alignGuides?.(),on:{bodyDown:(u,g)=>this._onBodyDown(u,g),handleDown:(u,g,h)=>this._onHandleDown(u,g,h)}})}
                  <div class="canvas-badge">
                    <span class="text-primary">●</span> ${i.width}×${i.height} · ${o} · ${this._zoomLabel()}
                  </div>
                </div>
              </div>
              ${n?a`
                <studio-carousel-filmstrip
                  .pages=${this.pages}
                  .activePage=${this.activePage}
                  .slug=${this._slug()}
                  @select=${u=>e.selectPage(u.detail.idx)}
                  @add=${()=>e.carouselPageOp({type:"add"})}
                  @duplicate=${u=>e.carouselPageOp({type:"duplicate",idx:u.detail.idx})}
                  @remove=${u=>e.carouselPageOp({type:"remove",idx:u.detail.idx})}
                  @move=${u=>e.carouselPageOp({type:"move",from:u.detail.from,to:u.detail.to})}
                  @design=${u=>e.openDesignSwap(u.detail.idx)}>
                </studio-carousel-filmstrip>
              `:""}
              ${Vs({meta:i,project:this.project,playing:this.playing,loop:this.loop,playheadMs:this.playheadMs,editingDuration:this.editingDuration,zoomLabel:this._zoomLabel(),safeGuide:this.safeGuide,phone:this.phone,on:{zoomIn:()=>this._zoomIn(),zoomOut:()=>this._zoomOut(),zoomFit:()=>this._zoomFit()}})}
            </div>
            <studio-inspector class="editor-inspector"></studio-inspector>
          </div>
          <div slot="secondary" class="editor-bottom">
            ${c?a`
              <studio-layer-panel
                .timeline=${this.timeline}
                .selectedClipIds=${this.selectedClipIds}
                class="layer-panel">
              </studio-layer-panel>
            `:a`
              <studio-timeline-view
                .timeline=${this.timeline}
                .selectedClipIds=${this.selectedClipIds}
                .playheadMs=${this.playheadMs}
                class="timeline-panel">
              </studio-timeline-view>
            `}
          </div>
        </lc-split-pane>

        ${r?"":a`
          <studio-screen-recorder
            ?open=${this.modal==="recorder"}
            @recorded=${u=>this._onRecorded(u)}
            @close=${()=>e.closeModal()}>
          </studio-screen-recorder>
        `}

        ${r?a`
          <studio-image-export-modal
            ?open=${this.modal==="image-export"}
            .meta=${i}
            @export=${u=>this._onImageExport(u)}
            @close=${()=>e.closeModal()}>
          </studio-image-export-modal>
        `:""}

        <studio-snippet-fill-modal
          ?open=${this.modal==="snippet-fill"}
          .snippetId=${String(this.modalPayload.snippetId||"")}
          @insert=${u=>{e.applySnippet(u.detail.snippetId,void 0,u.detail.inputs)}}
          @close=${()=>e.closeModal()}>
        </studio-snippet-fill-modal>

        <studio-save-snippet-modal
          ?open=${this.modal==="save-snippet"}
          .groupId=${String(this.modalPayload.groupId||"")}
          .timeline=${this.timeline}
          .slug=${this._slug()}
          @close=${()=>e.closeModal()}>
        </studio-save-snippet-modal>

        ${this.project?.templateKind?a`
          <studio-template-swap-modal
            ?open=${this.modal==="template-swap"}
            .slug=${this._slug()}
            .project=${this.project}
            @close=${()=>e.closeModal()}>
          </studio-template-swap-modal>
        `:""}

        ${n?a`
          <studio-design-swap-modal
            ?open=${this.modal==="design-swap"}
            .slug=${this._slug()}
            .page=${this.pages[Number(this.modalPayload.idx)||0]||null}
            .pageIdx=${Number(this.modalPayload.idx)||0}
            @apply=${u=>e.applyPageDesign(u.detail.idx,u.detail.templateId,u.detail.inputs)}
            @close=${()=>e.closeModal()}>
          </studio-design-swap-modal>
        `:""}
      </div>
    `}});V("carlos-sheet",sa);V("lc-badge",na);V("lc-container",ra);V("lc-divider",aa);V("lc-draggable",la);V("lc-droparea",ca);V("lc-flex",da);V("lc-icon",va);V("carlos-command-bar",xa);V("lc-card",$a);V("lc-color-picker",ka);V("lc-dropdown",Ca);V("lc-empty-state",Ea);V("lc-join",Ia);V("lc-label",Aa);V("lc-form",Ua);V("lc-input",Wa);V("lc-media-card",Ha);V("lc-modal",Ka);V("lc-number-input",Ya);V("lc-popover",Ga);V("lc-progress-bar",Xa);V("lc-segmented",Ja);V("lc-sidebar-section",Qa);V("lc-slider",Za);V("lc-split-pane",el);V("lc-switch",il);V("lc-tabs",ol);V("lc-tag",sl);V("lc-select",nl);V("lc-textarea",rl);V("lc-tile",al);V("lc-toolbar",ll);V("lc-tooltip",cl);V("lc-link",pl);V("lc-button",ul);V("lc-editable",ml);V("lc-tree",fl);V("lc-tree-item",hl);V("studio-captions-panel",wl);V("studio-carousel-filmstrip",kl);V("studio-design-swap-modal",Al);V("studio-filter-strip",jl);V("studio-filter-stack",Ol);V("studio-font-picker",Dl);V("studio-image-export-modal",Ll);V("studio-insert-browser",Gl);V("studio-layer-panel",ec);V("studio-props-editor",pc);V("studio-save-snippet-modal",uc);V("studio-screen-recorder",mc);V("studio-snippet-fill-modal",fc);V("studio-template-fill-strip",hc);V("studio-inspector",jc);V("studio-template-swap-modal",Oc);V("studio-templates-view",zc);V("studio-tl-filmstrip",Wc);V("studio-timeline-view",sd);V("studio-project-view",fd);Na(e=>e==="lc-accordion"?import("./accordion-6WOJZDPE.js").then(t=>V("lc-accordion",t.default)):e==="lc-checkbox"?import("./checkbox-RJ5JXMQI.js").then(t=>V("lc-checkbox",t.default)):e==="lc-file-upload"?import("./file-upload-5S7AOSDF.js").then(t=>V("lc-file-upload",t.default)):e==="lc-week-hours"?import("./week-hours-UGO2PRDE.js").then(t=>V("lc-week-hours",t.default)):Promise.resolve());var gd=Symbol("light.jsonSchema"),df=new Set(["string","number","integer","boolean","array","object","null"]),pf=new Set(["$schema","$id","$comment","title","description","default","examples","format"]),uf=new Set([...pf,"type","enum","const","minLength","maxLength","pattern","minimum","maximum","exclusiveMinimum","exclusiveMaximum","multipleOf","properties","required","additionalProperties","items","minItems","maxItems","anyOf","oneOf","allOf","nullable"]),_e=e=>e!==null&&typeof e=="object"&&!Array.isArray(e),ao=(e,t)=>Object.prototype.hasOwnProperty.call(e,t),mf=(e,t)=>{switch(t){case"null":return e===null;case"object":return _e(e);case"array":return Array.isArray(e);case"string":return typeof e=="string";case"number":return typeof e=="number"&&Number.isFinite(e);case"integer":return typeof e=="number"&&Number.isFinite(e)&&Number.isInteger(e);case"boolean":return typeof e=="boolean";default:return!1}},lo=(e,t)=>e?`${e}.${t}`:t,ff=(e,t)=>`${e}[${t}]`,ce=(e,t,i)=>({code:t,message:e?`${e}: ${i}`:i}),co=(e,t)=>{if(e===t||typeof e=="number"&&typeof t=="number"&&Number.isNaN(e)&&Number.isNaN(t))return!0;if(e===null||t===null||typeof e!="object"||typeof t!="object")return!1;if(Array.isArray(e)||Array.isArray(t))return!Array.isArray(e)||!Array.isArray(t)||e.length!==t.length?!1:e.every((n,r)=>co(n,t[r]));let i=e,o=t,s=Object.keys(i);return s.length!==Object.keys(o).length?!1:s.every(n=>ao(o,n)&&co(i[n],o[n]))},hd=e=>{let t=JSON.stringify(e);return t===void 0?String(e):t},hf=e=>{if(e.length===1){let t=e[0];return t==="null"?"null":t==="integer"?"an integer":t==="object"?"an object":t==="array"?"an array":`a ${t}`}return`one of: ${e.join(", ")}`},gf=e=>{switch(e){case"string":return l.string();case"number":case"integer":return l.number();case"boolean":return l.boolean();case"array":return l.array();case"object":return l.object();default:return l.any()}},Ht=(e,t)=>{if(!_e(e))return{problem:`schema must be an object at ${t}`};let i=e;for(let v of Object.keys(i))if(!uf.has(v))return{problem:`unsupported keyword ${v} at ${t}`};for(let v of["minimum","maximum","exclusiveMinimum","exclusiveMaximum","multipleOf"]){let j=i[v];if(j!==void 0&&!(typeof j=="number"&&Number.isFinite(j)))return{problem:`malformed ${v} at ${t}`}}if(typeof i.multipleOf=="number"&&i.multipleOf<=0)return{problem:`malformed multipleOf at ${t}`};for(let v of["minLength","maxLength","minItems","maxItems"]){let j=i[v];if(j!==void 0&&!(typeof j=="number"&&Number.isInteger(j)&&j>=0))return{problem:`malformed ${v} at ${t}`}}let o=null;if(i.pattern!==void 0){if(typeof i.pattern!="string")return{problem:`malformed pattern at ${t}`};try{o=new RegExp(i.pattern)}catch(v){let j=v instanceof Error?v.message:String(v);return{problem:`pattern at ${t} does not compile: ${j}`}}}let s=null;if(i.type!==void 0){if(typeof i.type=="string")s=[i.type];else if(Array.isArray(i.type)){let v=i.type;if(!v.every(j=>typeof j=="string"))return{problem:`malformed type at ${t}`};s=v}else return{problem:`malformed type at ${t}`};if(s.length===0)return{problem:`malformed type at ${t}`};for(let v of s)if(!df.has(v))return{problem:`unsupported type "${v}" at ${t}`}}let n=!1;if(i.nullable!==void 0){if(typeof i.nullable!="boolean")return{problem:`malformed nullable at ${t}`};n=i.nullable}let r=n||s!==null&&s.includes("null"),c=null,d;if(i.properties!==void 0){if(!_e(i.properties))return{problem:`malformed properties at ${t}`};c=[],d={};for(let[v,j]of Object.entries(i.properties)){let R=Ht(j,`${t}.properties.${v}`);if("problem"in R)return R;c.push([v,R]),d[v]=R.descriptor}}let f=null;if(i.required!==void 0){if(!Array.isArray(i.required))return{problem:`malformed required at ${t}`};let v=i.required;if(!v.every(j=>typeof j=="string"))return{problem:`malformed required at ${t}`};f=v}let u=null;if(i.enum!==void 0){if(!Array.isArray(i.enum))return{problem:`malformed enum at ${t}`};u=i.enum}let g=ao(i,"const"),h=i.const,y=null;if(i.items!==void 0){if(Array.isArray(i.items))return{problem:`unsupported keyword items at ${t} (tuple form)`};if(!_e(i.items))return{problem:`malformed items at ${t}`};let v=Ht(i.items,`${t}.items`);if("problem"in v)return v;y=v}let I=null;if(i.additionalProperties!==void 0)if(typeof i.additionalProperties=="boolean")I=i.additionalProperties;else if(_e(i.additionalProperties)){let v=Ht(i.additionalProperties,`${t}.additionalProperties`);if("problem"in v)return v;I=v}else return{problem:`malformed additionalProperties at ${t}`};let C=v=>{let j=i[v];if(j===void 0)return{nodes:null,problem:null};if(!Array.isArray(j))return{nodes:null,problem:`malformed ${v} at ${t}`};let R=j,Y=[];for(let J=0;J<R.length;J+=1){let te=Ht(R[J],`${t}.${v}[${J}]`);if("problem"in te)return{nodes:null,problem:te.problem};Y.push(te)}return{nodes:Y,problem:null}},S=C("anyOf");if(S.problem)return{problem:S.problem};let p=C("oneOf");if(p.problem)return{problem:p.problem};let m=C("allOf");if(m.problem)return{problem:m.problem};let M=i.minimum,L=i.maximum,O=i.exclusiveMinimum,$=i.exclusiveMaximum,b=i.multipleOf,P=i.minLength,B=i.maxLength,x=i.minItems,E=i.maxItems,D=new Set(c?c.map(([v])=>v):[]),F=(v,j)=>{if(s!==null&&!s.some(R=>mf(v,R))&&!(n&&v===null))return ce(j,"type",`must be ${hf(s)}`);if(g&&!co(v,h))return ce(j,"const",`must equal ${hd(h)}`);if(u!==null&&!u.some(R=>co(v,R)))return ce(j,"enum",`must be one of ${hd(u)}`);if(typeof v=="string"){let R=[...v].length;if(P!==void 0&&R<P)return ce(j,"minLength",`must be at least ${P} characters`);if(B!==void 0&&R>B)return ce(j,"maxLength",`must be at most ${B} characters`);if(o!==null&&!o.test(v))return ce(j,"pattern",`must match ${o}`)}if(typeof v=="number"&&Number.isFinite(v)){if(M!==void 0&&v<M)return ce(j,"minimum",`must be at least ${M}`);if(L!==void 0&&v>L)return ce(j,"maximum",`must be at most ${L}`);if(O!==void 0&&v<=O)return ce(j,"exclusiveMinimum",`must be greater than ${O}`);if($!==void 0&&v>=$)return ce(j,"exclusiveMaximum",`must be less than ${$}`);if(b!==void 0){let R=v/b;if(Math.abs(R-Math.round(R))>1e-9)return ce(j,"multipleOf",`must be a multiple of ${b}`)}}if(Array.isArray(v)){if(x!==void 0&&v.length<x)return ce(j,"minItems",`must have at least ${x} items`);if(E!==void 0&&v.length>E)return ce(j,"maxItems",`must have at most ${E} items`);if(y!==null)for(let R=0;R<v.length;R+=1){let Y=y.check(v[R],ff(j,R));if(Y)return Y}}if(_e(v)){if(f!==null){for(let R of f)if(!ao(v,R))return ce(lo(j,R),"required","required")}if(c!==null){for(let[R,Y]of c)if(ao(v,R)){let J=Y.check(v[R],lo(j,R));if(J)return J}}if(I!==null&&I!==!0){for(let R of Object.keys(v))if(!D.has(R)){if(I===!1)return{code:"additionalProperties",message:j?`${j}: extra key: ${R}`:`extra key: ${R}`};let Y=I.check(v[R],lo(j,R));if(Y)return Y}}}if(S.nodes!==null&&!S.nodes.some(Y=>Y.check(v,j)===null))return ce(j,"anyOf","must match at least one schema in anyOf");if(p.nodes!==null){let R=p.nodes.filter(Y=>Y.check(v,j)===null).length;if(R!==1)return ce(j,"oneOf",`must match exactly one schema in oneOf (matched ${R})`)}if(m.nodes!==null)for(let R of m.nodes){let Y=R.check(v,j);if(Y)return Y}return null},W={nullable:r,customValidator:v=>{let j=F(v,"");return j?[j.code,j.message]:[null,v]}},H=s===null?null:s.filter(v=>v!=="null"),q;if(H===null||H.length===0)q=l.any(W);else if(H.length===1){let v=H[0];switch(v){case"string":q=l.string(W);break;case"number":case"integer":q=l.number({...W,...M!==void 0?{min:M}:{},...L!==void 0?{max:L}:{},...v==="integer"?{integer:!0}:{}});break;case"boolean":q=l.boolean(W);break;case"array":q=l.array({...W,...y!==null?{itemType:y.descriptor}:{}});break;case"object":q=l.object({...W,...d!==void 0?{props:d}:{}});break;default:q=l.any(W)}}else q=l.union({...W,types:H.map(v=>gf(v))});return{descriptor:bf(q,i),check:F}},bf=(e,t)=>{let i=t;try{i=structuredClone(t)}catch{i=t}return Object.defineProperty(e,gd,{value:i,enumerable:!0,configurable:!0}),e},Us=e=>{let t=Ht(e,"$");return"problem"in t?{problem:t.problem}:{type:t.descriptor}},bd=(e,t)=>{let i=Us(e);if("problem"in i)return{ok:!1,problem:i.problem};let o=i.type.validate(t);return o.valid?{ok:!0,value:o.value}:{ok:!1,problem:typeof o.details=="string"?o.details:o.error??"invalid"}},Ws=e=>_e(e)&&"$type"in e,wt=e=>_e(e)&&typeof e.problem=="string"&&Object.keys(e).length===1,yf=e=>{try{return structuredClone(e)}catch{return e}},vf=(e,t)=>{let i={...e};return typeof t.title=="string"&&(i.title=t.title),typeof t.description=="string"&&(i.description=t.description),i},xf=e=>typeof e.type=="string"?e.type==="null"?e:{...e,type:[e.type,"null"]}:Array.isArray(e.type)?e.type.includes("null")?e:{...e,type:[...e.type,"null"]}:Array.isArray(e.anyOf)?{...e,anyOf:[...e.anyOf,{type:"null"}]}:e,Hs=(e,t)=>{let i={},o=[];for(let[s,n]of Object.entries(e)){let r=$n(n),c=po(r,lo(t,s));if(wt(c))return{problem:c.problem};i[s]=c,r.required===!0&&o.push(s)}return{properties:i,required:o}},$f=(e,t)=>{if(Ws(e))return po(e,t);if(_e(e)){let i=Hs(e,t);return wt(i)?i:{type:"object",properties:i.properties,...i.required.length>0?{required:i.required}:{}}}return{problem:`malformed itemType at ${t}`}},po=(e,t)=>{if(!Ws(e))return{problem:`descriptor must be an object at ${t}`};let i=e,o=i[gd];if(o!==void 0)return yf(o);if(i.relationship!==void 0)return{problem:`relationship cannot be expressed in JSON Schema at ${t}`};if(i.timestamp===!0)return{problem:`timestamp cannot be expressed in JSON Schema at ${t}`};if(i.fieldType==="file"||i.fieldType==="files")return{problem:`file cannot be expressed in JSON Schema at ${t}`};if(typeof i.customValidator=="function")return{problem:`customValidator cannot be expressed in JSON Schema at ${t}`};let s;switch(i.$type){case"any":s={};break;case"string":s={type:"string"},Array.isArray(i.enum)&&(s.enum=[...i.enum]);break;case"number":s={type:i.integer===!0?"integer":"number"},typeof i.min=="number"&&(s.minimum=i.min),typeof i.max=="number"&&(s.maximum=i.max);break;case"boolean":s={type:"boolean"};break;case"array":{if(s={type:"array"},i.itemType!==void 0){let r=$f(i.itemType,`${t}.items`);if(wt(r))return r;s.items=r}typeof i.minItems=="number"&&(s.minItems=i.minItems),typeof i.maxItems=="number"&&(s.maxItems=i.maxItems);break}case"object":{if(s={type:"object"},i.props!==void 0){if(!_e(i.props))return{problem:`malformed props at ${t}`};let r=Hs(i.props,`${t}.properties`);if(wt(r))return r;s.properties=r.properties,r.required.length>0&&(s.required=r.required)}break}case"union":{let r=Array.isArray(i.types)?i.types:[],c=[];for(let d=0;d<r.length;d+=1){let f=po(r[d],`${t}.anyOf[${d}]`);if(wt(f))return f;c.push(f)}s={anyOf:c};break}default:return{problem:`unsupported type "${String(i.$type)}" at ${t}`}}let n=vf(s,i);return i.nullable===!0?xf(n):n},yd=e=>{if(Ws(e))return po(e,"$");if(_e(e)){let t=Hs(e,"$.properties");return wt(t)?t:{type:"object",properties:t.properties,...t.required.length>0?{required:t.required}:{},additionalProperties:!1}}return{problem:"toJsonSchema needs a T descriptor or a fields record at $"}};var wf=/^[A-Za-z0-9_.-]{1,128}$/,kf=new Set(["$schema","$id","$comment","$ref","type","enum","const","title","description","default","examples","format","nullable","oneOf","anyOf","allOf","not","if","then","else","properties","patternProperties","additionalProperties","required","dependentRequired","items","minItems","maxItems","minLength","maxLength","pattern","minimum","maximum","exclusiveMinimum","exclusiveMaximum","multipleOf"]),wd=globalThis,kt=e=>e!==null&&typeof e=="object"&&!Array.isArray(e),vd=e=>kt(e)&&typeof e.$type=="string",kd=e=>kt(e)&&typeof e.registerTool=="function",_d=e=>kt(e)&&typeof e.problem=="string"&&Object.keys(e).length===1,_f=()=>{let e=wd.document;if(!kt(e))return null;let t=e.modelContext;return kd(t)?t:null},Sf=()=>{let e=wd.window;if(!kt(e))return null;let t=e.toolManager;return kd(t)?t:null},Tf=()=>{let e=Sf();if(e!==null)return{kind:"v2",registerTool:(i,o)=>e.registerTool(i,o)};let t=_f();return t!==null?{kind:"v1",registerTool:(i,o)=>t.registerTool(i,o)}:null};var xd=(e,t,i)=>{let o=yd(e);if(_d(o))throw new Error(`webmcp: tool "${t}" has ${i} JSON Schema cannot express: ${o.problem}`);return o},$d=(e,t,i)=>{if(kt(e)&&!vd(e)){let o=Object.keys(e),s=Object.values(e);if(!(s.some(vd)||s.length>0&&!o.some(r=>kf.has(r)))){let r=Us(e);if(_d(r))throw new Error(`webmcp: tool "${t}" has ${i} schema that cannot be checked: ${r.problem}`);return xd(r.type,t,i)}}return xd(e,t,i)},Cf=e=>{if(e===void 0)return;let t={};return e.readOnly!==void 0&&(t.readOnlyHint=e.readOnly),e.consequential!==void 0&&(t.consequentialHint=e.consequential),e.untrustedContent!==void 0&&(t.untrustedContentHint=e.untrustedContent),Object.keys(t).length>0?t:void 0},Mf=e=>{if(typeof e.name!="string"||!wf.test(e.name))throw new Error(`webmcp: tool name "${String(e.name)}" must be 1-128 characters of A-Z a-z 0-9 _ - .`);if(typeof e.description!="string"||e.description==="")throw new Error(`webmcp: tool "${e.name}" needs a description`);let t=$d(e.input,e.name,"an input"),i=e.output===void 0?void 0:$d(e.output,e.name,"an output"),o=Cf(e.annotations),s=async(c,d)=>{let f=bd(t,c);if(!f.ok)throw new Error(`webmcp: tool "${e.name}" got invalid input: ${f.problem}`);return await e.execute(c,{signal:d?.signal??new AbortController().signal})},n={name:e.name,description:e.description,inputSchema:t,execute:s};e.title!==void 0&&(n.title=e.title),i!==void 0&&(n.outputSchema=i),o!==void 0&&(n.annotations=o);let r={description:e.description,inputSchema:t,outputSchema:i??{}};return e.title!==void 0&&(r.title=e.title),o!==void 0&&(r.annotations=o),{v1:n,v2:{name:e.name,naturalLanguageProperties:r,execute:s}}},Sd=(e,t={})=>{let i=Tf();if(i===null)return()=>{};let o=e.map(r=>Mf(r)),s=o.map(()=>new AbortController),n=()=>{for(let r of s)r.abort()};t.signal?.aborted?n():t.signal?.addEventListener("abort",n,{once:!0});for(let r=0;r<o.length;r+=1){let c=s[r],d=i.kind==="v2"?o[r].v2:o[r].v1;c.signal.aborted||i.registerTool(d,{signal:c.signal})}return n};var uo=e=>e!==null&&typeof e=="object"?e:{},Ue=(e,t)=>{let i=e[t];return typeof i=="string"?i:""},Ef=e=>(e?.layers??[]).map(t=>({id:t.id,type:t.type,start:t.start??0,duration:t.duration??0,...typeof t.text=="string"?{text:t.text}:{}})),If=e=>({slug:e.slug,name:e.name,kind:e.kind||"image",updatedAt:e.updatedAt??null}),Td=(e,t,i)=>[{name:"list_projects",title:"List image projects",description:"List the person's image projects, newest first.",input:{},annotations:{readOnly:!0},execute:async()=>({projects:(await e.listProjects({kinds:["image"]})).map(If)})},{name:"describe_project",title:"Describe an image project",description:"Read an image project's layers and canvas size by its slug.",input:{slug:l.string({required:!0})},annotations:{readOnly:!0},execute:async o=>{let s=Ue(uo(o),"slug").trim(),n=await e.readProject({slug:s}),r=n.timeline?.meta;return{slug:n.slug,name:n.project.name,kind:n.project.kind||"image",size:{width:r?.width??0,height:r?.height??0},layers:Ef(n.timeline)}}},{name:"make_project",title:"Make an image project",description:"Create an image project, blank or from a template, and answer its slug.",input:{name:l.string({required:!0}),template:l.string()},annotations:{readOnly:!1,consequential:!1},execute:async o=>{let s=uo(o),n=Ue(s,"template").trim(),r=await e.createProject({name:Ue(s,"name").trim(),kind:"image",...n.length>0?{templateId:n}:{}});return{slug:r.slug,kind:r.kind||"image",ok:r.ok!==!1}}},{name:"set_text",title:"Set a layer's text",description:"Replace the text of one text layer in an image project, by the layer's id.",input:{slug:l.string({required:!0}),layer:l.string({required:!0}),text:l.string({required:!0})},annotations:{readOnly:!1,consequential:!1},execute:async o=>{let s=uo(o),n=Ue(s,"slug").trim(),r=Ue(s,"layer").trim(),d=((await e.readProject({slug:n})).timeline?.layers??[]).find(u=>u.id===r);if(d===void 0)throw new Error(`Image's project "${n}" has no layer "${r}".`);if(d.type!=="text")throw new Error(`Image's layer "${r}" is a ${d.type}, not text.`);let f=await e.edit({slug:n,ops:[{op:"patch_layer",id:r,patch:{text:Ue(s,"text")}}],label:"Set text"});return{slug:n,layer:r,ok:f.ok!==!1}}},{name:"export",title:"Export an image",description:"Export an image project to a PNG, JPG or WebP file in its renders folder.",input:{slug:l.string({required:!0}),format:l.string({enum:["png","jpg","webp"],defaultValue:"png"})},annotations:{readOnly:!1,consequential:!1},execute:async o=>{let s=uo(o),n=Ue(s,"slug").trim(),r=Ue(s,"format").trim()||"png";await i.open(t.projectUri(n));let c=await i.exportImage({format:r});return{slug:n,format:r,path:c?.path??null,id:c?.renderId??null}}}];var Cd=Xn({name:"tools",connected(){this.$own(Sd(Td(N,N,k)))}});var Md={"/":{name:"image-projects",title:"Image",view:"image-projects-page"},"/project/:slug":{name:"image-project",title:"Image",view:"image-project-page"},"/templates":{name:"image-templates",title:"Image",view:"image-templates-page"}};var Af=()=>{let e=document.getElementById("image-dialogs");return e===null&&(e=document.createElement("div"),e.id="image-dialogs",document.body.append(e)),e},Ed=()=>{let e=Mo.value,t=Af();if(e===null){t.replaceChildren();return}let i=e.kind==="confirm";t.innerHTML=`
    <lc-modal variant="sheet" size="sm">
      <h2 slot="header" class="image-dialog-title">${i?"Confirm":"Enter a value"}</h2>
      <p class="image-dialog-text"></p>
      ${i?"":'<input class="image-dialog-input" type="text" />'}
      <div slot="footer" class="image-dialog-actions">
        <lc-button class="image-dialog-cancel">Cancel</lc-button>
        <lc-button class="image-dialog-confirm" variant="${i&&e.danger?"danger":"primary"}">${i?e.confirmLabel:"OK"}</lc-button>
      </div>
    </lc-modal>`;let o=t.querySelector(".image-dialog-text");o!==null&&(o.textContent=e.text);let s=t.querySelector(".image-dialog-input");s!==null&&e.kind==="prompt"&&(s.value=e.value,s.placeholder=e.placeholder);let n=t.querySelector("lc-modal");n!==null&&(n.open=!0);let r=()=>{i?Q.settle(!0):Q.settle(s===null?e.value:s.value)},c=()=>Q.settle(i?!1:null);t.querySelector(".image-dialog-cancel")?.addEventListener("click",c),t.querySelector(".image-dialog-confirm")?.addEventListener("click",r),t.querySelector("lc-modal")?.addEventListener("modal-close",c),s!==null&&s.addEventListener("keydown",d=>{d.key==="Enter"&&r()}),s?.focus()},Id=!1,Ad=()=>{Id||(Id=!0,Mo.subscribe(Ed),Ed())};Ad();var Ks=class extends ie{render(){let t=En.value,i=t?.name==="image-project",o=t?.name==="image-templates";return a`
      <main class="image-app ${i?"editing":"browsing"}">
        <header class="image-bar">
          <button class="image-title" aria-label="Projects" @click=${()=>Jt("/")}>Image</button>
          <span class="image-spacer"></span>
          ${i?a`<button class="image-link" @click=${()=>this._pick()}>Pick media</button>`:a`<button class="image-link" @click=${()=>this._new()}>New</button>`}
          <button class="image-link ${o?"on":""}" @click=${()=>Jt("/templates")}>Templates</button>
          <button class="image-link ${t?.name==="image-projects"?"on":""}" @click=${()=>Jt("/")}>Projects</button>
        </header>
        <section class="image-body"><app-container></app-container></section>
      </main>
    `}async _new(){let i=(await Q.prompt("Name the image",{value:"Untitled image"})??"").trim();if(!i)return;let o=await N.createProject({name:i,kind:"image",format:"portrait-45",open:!0});o?.ok===!1&&Q.message((o.errors||[]).join("; ")||"The image could not be made.",{kind:"error"})}async _pick(){let t=await ea();if(t.length===0){Q.message("No media picked.",{kind:"info"});return}for(let i of t)await k.insertItem({id:`asset:${i.uri}`,kind:"asset",label:i.name,icon:"image",category:i.kind,asset:{uri:i.uri,kind:i.kind,ext:i.ext}})}};ie.register("app-root",Ks);var We={id:"Xenova/modnet",model:"MODNet",url:"https://huggingface.co/Xenova/modnet/resolve/main/onnx/model.onnx",page:"https://huggingface.co/Xenova/modnet",licence:"Apache-2.0",bytes:25888640,size:"25 MB",downloadLine:"Downloads a 25 MB model from Hugging Face, once.",cacheName:"transformers-cache"},He={id:"Carve/LaMa-ONNX",model:"LaMa",url:"https://huggingface.co/Carve/LaMa-ONNX/resolve/main/lama_fp32.onnx",page:"https://huggingface.co/Carve/LaMa-ONNX",licence:"Apache-2.0",bytes:208044816,size:"208 MB",downloadLine:"Downloads a 208 MB model from Hugging Face, once.",cacheName:"image-inpaint-models",inputSize:512},Pd="1.22.0-dev.20250409-89f8206ba4",DC=`/.carlos/runtime/onnxruntime/${Pd}/`;var LC=`https://cdn.jsdelivr.net/npm/onnxruntime-web@${Pd}/dist/`;var jd=(e,t)=>e instanceof Error&&e.message?e.message:e?String(e):t;var Gs=null,Ys=null,Xs=()=>{if(Ys===null){if(Gs===null)throw new Error("The Image worker has not started.");Ys=Gs()}return Ys},Od=e=>(Gs=e,Xs());var mo=null;var Js=null,Dd=()=>(Js===null&&(Js=Ce(Xs(),{idPrefix:"image",timeoutMs:0})),Js),Ld=async(e,{onProgress:t}={})=>mo?.removeBackground?await mo.removeBackground(e,{onProgress:t}):(await Dd().request("remove-bg",{blob:e,modelId:We.id},{onProgress:o=>t?.(o),timeoutMs:0})).blob,Rd=async(e,t,{onProgress:i}={})=>mo?.inpaint?await mo.inpaint(e,t,{onProgress:i}):(await Dd().request("inpaint",{imageBlob:e,maskBlob:t,modelId:He.id},{onProgress:s=>i?.(s),timeoutMs:0})).blob;var Pf=e=>e<.5?2*e*e:1-Math.pow(-2*e+2,2)/2,jf=(e,t,i)=>({scale:e.scale+(t.scale-e.scale)*i,x:e.x+(t.x-e.x)*i,y:e.y+(t.y-e.y)*i}),zd=(e,t,i,o,s)=>{let n=Nn(e.box,t),r=e.duration||0,c=r>0?Pf(Math.min(1,Math.max(0,(s-(e.start||0))/r))):0,d=e.panFrom||{scale:1,x:0,y:0},f=e.panTo||d,u=jf(d,f,c),h=(e.fit==="contain"?Math.min(n.w/i,n.h/o):Math.max(n.w/i,n.h/o))*u.scale,y=i*h,I=o*h,C=n.x+(n.w-y)/2+u.x,S=n.y+(n.h-I)/2+u.y;return{ox:C,oy:S,factor:h,drawW:y,drawH:I,mirror:e.mirror===!0,iw:i,ih:o}},Of=(e,t)=>{let i=e.factor||1,o=(t.x-e.ox)/i;return{x:e.mirror?e.iw-o:o,y:(t.y-e.oy)/i}},Fd=(e,t,i)=>({strokes:t.map(o=>o.map(s=>Of(e,s))),radius:i/(e.factor||1)});var Df=(e,t,i,o,s,n)=>{let r=s-i,c=n-o,d=r*r+c*c;if(d===0)return Math.hypot(e-i,t-o);let f=Math.max(0,Math.min(1,((e-i)*r+(t-o)*c)/d));return Math.hypot(e-(i+f*r),t-(o+f*c))},Lf=({width:e,height:t,strokes:i,radius:o=24})=>{let s=new Uint8Array(e*t),n=Math.max(1,o),r=(c,d,f,u)=>{let g=Math.max(0,Math.floor(Math.min(c,f)-n)),h=Math.min(e-1,Math.ceil(Math.max(c,f)+n)),y=Math.max(0,Math.floor(Math.min(d,u)-n)),I=Math.min(t-1,Math.ceil(Math.max(d,u)+n));for(let C=y;C<=I;C++)for(let S=g;S<=h;S++)Df(S+.5,C+.5,c,d,f,u)<=n&&(s[C*e+S]=255)};for(let c of i)if(c.length){if(c.length===1){let d=c[0];r(d.x,d.y,d.x,d.y);continue}for(let d=1;d<c.length;d++){let f=c[d-1],u=c[d];r(f.x,f.y,u.x,u.y)}}return s},Rf=({width:e,height:t,strokes:i,radius:o})=>{let s=Lf({width:e,height:t,strokes:i,radius:o}),n=new Uint8ClampedArray(e*t*4);for(let r=0;r<s.length;r++)n[r*4]=255,n[r*4+1]=255,n[r*4+2]=255,n[r*4+3]=s[r];return n},Nd=async({width:e,height:t,strokes:i,radius:o})=>{let s=new OffscreenCanvas(e,t);return s.getContext("2d").putImageData(new ImageData(Rf({width:e,height:t,strokes:i,radius:o}),e,t),0,0),await s.convertToBlob({type:"image/png"})};var Vd=e=>`${Be}/${Ii}/${e}`,zf=(e,t)=>t.startsWith("file:///")?t.slice(8):`${Vd(e)}/${t.replace(/^\/+/,"")}`,Bd=(e,t)=>`${Vd(e)}/assets/${t}`,qd=e=>`${e}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,7)}.png`,Ud=(e,t)=>{let i=t||e.selectedClip?.id||"",o=(e.activeTimeline?.layers||[]).find(s=>s.id===i);if(!o)throw new Error("Select an image layer first.");if(o.type!=="image"||typeof o.src!="string"||o.src==="")throw new Error("Select an image layer first.");return o},Wd=async(e,t)=>{let i=ta();if(!i)throw new Error("The project's files are not available.");let o=await i.readBlob(zf(e.activeSlug,t.src));if(!o)throw new Error("The layer's image could not be read.");return{backend:i,blob:o}},Qs=e=>{try{return localStorage.getItem(`image.model.${e.id}`)==="1"}catch{return!1}},Hd=e=>{try{localStorage.setItem(`image.model.${e.id}`,"1")}catch{}},Zs=e=>e.downloadLine,Kd=async(e,{clipId:t,onProgress:i}={})=>{let o=Ud(e,t),{backend:s,blob:n}=await Wd(e,o),r=await Ld(n,{onProgress:i}),c=qd("cutout");return await s.write(Bd(e.activeSlug,c),r),await e.updateClip(o.id,{src:`assets/${c}`}),Hd(We),{src:`assets/${c}`,name:c}},Yd=async(e,{clipId:t,strokes:i=[],radius:o=40,onProgress:s}={})=>{let n=Ud(e,t);if(!i.length)throw new Error("Paint over what should be erased first.");let{backend:r,blob:c}=await Wd(e,n),d=await createImageBitmap(c),f=zd(n,e.activeTimeline.meta,d.width,d.height,e.playheadNow()),u=Fd(f,i,o),g=await Nd({width:d.width,height:d.height,strokes:u.strokes,radius:u.radius}),h=await Rd(c,g,{onProgress:s}),y=qd("erased");return await r.write(Bd(e.activeSlug,y),h),await e.updateClip(n.id,{src:`assets/${y}`}),Hd(He),{src:`assets/${y}`,name:y}},en=(e,t)=>jd(e,t);var Ff=T({tag:"image-actions",style:!1,props:{activeSlug:l.string({defaultValue:""}),selectedClip:l.object({defaultValue:null}),selectedClips:l.array({defaultValue:[]}),mode:l.string({defaultValue:"idle"}),busy:l.boolean({defaultValue:!1}),progress:"",error:"",strokeCount:l.number({defaultValue:0}),brushRadius:l.number({defaultValue:40}),_drawing:l.boolean({reactive:!1,defaultValue:!1}),_overlay:l.object({reactive:!1,defaultValue:null})},_strokes:[],connected(){let e=()=>{this.activeSlug=k.activeSlug,this.selectedClip=k.selectedClip,this.selectedClips=k.selectedClips};e(),this.$own([k.$state.subscribe("activeSlug",e),k.$state.subscribe("selectedClip",e),k.$state.subscribe("selectedClips",e),()=>this._removeOverlay()])},disconnected(){this._removeOverlay()},_selected(){let e=this.selectedClip;return e&&e.type==="image"&&typeof e.src=="string"&&e.src!==""&&this.selectedClips.length<=1},_sceneCanvas(){return document.querySelector("studio-project-view .canvas-frame canvas")},_removeOverlay(){this._overlay!==null&&(this._overlay.remove(),this._overlay=null),this._drawing=!1},_note(e,t){let i=e.device?` \xB7 ${e.device}`:"",o=e.pct>0&&e.pct<1?` ${Math.round(e.pct*100)}%`:"",s=e.model||t;this.progress=e.stage==="model"?`Downloading ${s} from Hugging Face${o}${i}`:`Running ${s}${o}${i}`},_removeClick(){if(this.error="",!Qs(We)){this.mode="bg-confirm";return}return this._runRemove()},async _runRemove(){this.mode="idle",this.busy=!0,this.progress="Preparing MODNet";try{await Kd(k,{onProgress:e=>this._note(e,We.model)})}catch(e){this.error=en(e,"Removing the background failed.")}finally{this.busy=!1,this.progress=""}},_eraseClick(){if(this.error="",!Qs(He)){this.mode="erase-confirm";return}return this._startErase()},_startErase(){let e=this._sceneCanvas();if(e===null){this.error="The canvas is not ready yet.";return}this._removeOverlay();let t=document.createElement("canvas");t.className="image-brush-overlay",t.width=e.width,t.height=e.height;let i=e.getBoundingClientRect();Object.assign(t.style,{position:"fixed",left:`${i.left}px`,top:`${i.top}px`,width:`${i.width}px`,height:`${i.height}px`}),document.body.append(t),this._overlay=t,this._strokes=[],this.strokeCount=0,this.mode="erasing",this.error="";let o=r=>{let c=e.getBoundingClientRect();return{x:(r.clientX-c.left)*(e.width/c.width),y:(r.clientY-c.top)*(e.height/c.height)}},s=(r,c)=>{let d=t.getContext("2d");d&&(d.strokeStyle="rgba(255, 64, 64, 0.55)",d.lineWidth=this.brushRadius*2,d.lineCap="round",d.beginPath(),d.moveTo(r.x,r.y),d.lineTo(c.x,c.y),d.stroke())};t.addEventListener("pointerdown",r=>{if(this.busy)return;r.preventDefault(),r.stopPropagation(),t.setPointerCapture(r.pointerId);let c=o(r);this._strokes.push([c]),this.strokeCount=this._strokes.length,this._drawing=!0,s(c,c)}),t.addEventListener("pointermove",r=>{if(!this._drawing)return;r.preventDefault(),r.stopPropagation();let c=this._strokes[this._strokes.length-1];if(!c)return;let d=o(r);s(c[c.length-1],d),c.push(d)});let n=r=>{r.preventDefault(),r.stopPropagation(),this._drawing=!1};t.addEventListener("pointerup",n),t.addEventListener("pointercancel",n)},_cancelErase(){this._removeOverlay(),this._strokes=[],this.strokeCount=0,this.mode="idle",this.error=""},async _applyErase(){let e=this._strokes.map(t=>t.slice());if(!e.length){this.error="Paint over what should be erased first.";return}this.busy=!0,this.error="",this.progress="Preparing LaMa";try{await Yd(k,{strokes:e,radius:this.brushRadius,onProgress:t=>this._note(t,He.model)}),this._cancelErase()}catch(t){this.error=en(t,"Erasing failed.")}finally{this.busy=!1,this.progress=""}},render(){if(!this._selected())return a``;let e=this.busy;return a`
      <section class="image-actions" data-image-actions>
        <div class="ia-head">
          <lc-icon name="image" size="14"></lc-icon>
          <span>Image actions</span>
        </div>
        <button type="button" class="ia-button" data-action="remove-bg" ?disabled=${e} @click=${()=>this._removeClick()}>
          <lc-icon name="scissors" size="14"></lc-icon><span>Remove background</span>
        </button>
        ${this.mode==="bg-confirm"?a`<div class="ia-confirm">
              <p class="ia-line">${Zs(We)}</p>
              <div class="ia-row">
                <button type="button" class="ia-button primary" data-action="confirm-bg" ?disabled=${e} @click=${()=>this._runRemove()}>Download and remove</button>
                <button type="button" class="ia-button" data-action="cancel-bg" @click=${()=>{this.mode="idle"}}>Cancel</button>
              </div>
            </div>`:""}
        <button type="button" class="ia-button" data-action="erase" ?disabled=${e||this.mode==="erasing"} @click=${()=>this._eraseClick()}>
          <lc-icon name="eraser" size="14"></lc-icon><span>Erase</span>
        </button>
        ${this.mode==="erase-confirm"?a`<div class="ia-confirm">
              <p class="ia-line">${Zs(He)}</p>
              <div class="ia-row">
                <button type="button" class="ia-button primary" data-action="confirm-erase" ?disabled=${e} @click=${()=>this._startErase()}>Download and paint</button>
                <button type="button" class="ia-button" data-action="cancel-erase" @click=${()=>{this.mode="idle"}}>Cancel</button>
              </div>
            </div>`:""}
        ${this.mode==="erasing"?a`<div class="ia-confirm">
              <p class="ia-line">Paint over what should be erased, then apply.</p>
              <div class="ia-row">
                <button type="button" class="ia-button primary" data-action="apply-erase" ?disabled=${e||this.strokeCount===0} @click=${()=>this._applyErase()}>Erase</button>
                <button type="button" class="ia-button" data-action="cancel-brush" ?disabled=${e} @click=${()=>this._cancelErase()}>Cancel</button>
              </div>
            </div>`:""}
        ${this.progress?a`<p class="ia-progress" data-progress>${this.progress}</p>`:""}
        ${this.error?a`<p class="ia-error" data-error>${this.error}</p>`:""}
      </section>
    `}}),tn=class extends ie.props({slug:l.string({defaultValue:""})}){render(){return a`
      <div class="image-page editor">
        <studio-project-view .slug=${this.slug}></studio-project-view>
        <image-actions></image-actions>
      </div>
    `}};ie.register("image-project-page",tn);ie.define(Ff);var Nf=T({tag:"image-projects-view",style:!1,props:{projects:l.array({defaultValue:[]}),covers:l.object({attribute:!1,defaultValue:{}}),loaded:l.boolean({defaultValue:!1}),unavailable:""},async connected(){let e=await ct();if(!e.ready){this.unavailable=e.error,this.loaded=!0;return}return this.$own(Pe(ui,()=>this._load())),this._load()},async _load(){let e=await N.listProjects({kinds:["image"]}).catch(()=>[]);this.projects=e,this.covers={},this.loaded=!0;for(let t of this.projects){let i=await N.projectCover(t).catch(()=>null);this.covers={...this.covers,[t.slug]:i||""}}},async _new(){let t=(await Q.prompt("Name the image",{value:"Untitled image"})??"").trim();if(!t)return;let i=await N.createProject({name:t,kind:"image",format:"portrait-45",open:!0});i?.ok===!1&&Q.message((i.errors||[]).join("; ")||"The image could not be made.",{kind:"error"})},_card(e){let t=this.covers[e.slug],i=()=>ye(`studio://project/${e.slug}`),o=e.width&&e.height?`${e.width}\xD7${e.height}`:"";return a`
      <lc-media-card class="iv-card" role="button" tabindex="0" aspect="4/5" .scrim=${!1} src=${t||""} alt=${e.name}
        data-project=${e.slug}
        @click=${i} @keydown=${s=>{s.key==="Enter"&&i()}}>
        ${t?"":a`<lc-icon slot="bottom" class="iv-kind-icon" name="image" size="20"></lc-icon>`}
        <span class="iv-name">${e.name}</span>
        <span class="iv-meta">Image${o?` \xB7 ${o}`:""}</span>
      </lc-media-card>
    `},render(){return this.unavailable?a`
        <div class="iv-root">
          <div class="iv-inner">
            <lc-empty-state icon="folder" title="Studio is unavailable" description=${this.unavailable}></lc-empty-state>
          </div>
        </div>
      `:a`
      <div class="iv-root">
        <div class="iv-inner">
          <div class="iv-head">
            <h1 class="iv-title">Images</h1>
            <span class="iv-spacer"></span>
            <lc-button primary size="sm" icon="plus" @click=${()=>this._new()}>New</lc-button>
          </div>
          <div class="iv-grid">
            ${this.projects.map(e=>this._card(e))}
            <lc-card class="iv-new" border-style="dashed" hover role="button" tabindex="0" data-new
              @click=${()=>this._new()} @keydown=${e=>{e.key==="Enter"&&this._new()}}>
              <lc-empty-state size="sm" icon="plus" title="New image" description="A blank 1080×1350 canvas."></lc-empty-state>
            </lc-card>
          </div>
          ${this.loaded&&!this.projects.length?a`<p class="iv-none">No images yet. Make one, or start from a template.</p>`:""}
        </div>
      </div>
    `}});ie.define(Nf);var on=class extends ie{render(){return a`<div class="image-page"><image-projects-view></image-projects-view></div>`}};ie.register("image-projects-page",on);var sn=class extends ie{render(){return a`<div class="image-page"><studio-templates-view .creates=${["image"]}></studio-templates-view></div>`}};ie.register("image-templates-page",sn);Yo.base="/apps/image";var Vf={app:Yo,models:[],seeds:[],controllers:[{name:"studio-doc",controller:k},{name:"studio",controller:N},{name:"tools",controller:Cd}],routes:Md,views:["app-root","dialogs","project-page","projects-page","templates-page"]},Gd=Vf;var Bf="abcdefghijklmnopqrstuvwxyz0123456789",Xd=()=>{let e="";for(let t=0;t<15;t++)e+=Bf[Math.floor(Math.random()*36)];return e},Jd=async(e,t)=>{throw new Error(`Model "${t}": ${e} has no request to go through; call configureModel({ request })`)},qf=Jd,Uf=Xd,nn=(e={})=>{qf=e.request??Jd,Uf=e.makeId??Xd};var Gf={modelError:Zt,modelWarn:ko,idbError:_o,idbLog:So,idbWarn:To},Qd={modelChanged:Qt,...Gf},rn=3e4,Xf=e=>new Error(`worker: request "${e}" waited for stores that closed before they opened`),ln=class e{client;port;worker;closePort;relayed=null;served=null;mirrored=[];failure="";opened=!1;onClosed=null;constructor(t,i,o,s){this.client=i,this.port=t,this.worker=o,this.closePort=s,t.addEventListener?.("error",n=>{let r=n.error,c=Reflect.get(n,"message");this.failure=r instanceof Error?r.message:typeof c=="string"?c:String(r)})}static connect(t){if(typeof Worker<"u"&&t instanceof Worker){let o=xi(t);return new e(o,Ce(o,{timeoutMs:rn}),t,null)}if(typeof MessagePort<"u"&&t instanceof MessagePort)return t.start(),new e(t,Ce(t,{timeoutMs:rn}),null,()=>t.close());let i=xi(t);return new e(i,Ce(i,{timeoutMs:rn}),null,null)}failedMessage(){return this.failure}isOpened(){return this.opened}apply(t){this.served?.dispose(),this.relayed?.dispose();for(let s of this.mirrored)s.dispose();this.mirrored=[];let i={};for(let s of t.serve)Object.assign(i,s);let o={...Qd};for(let s of t.relay)Object.assign(o,s);this.relayed=ut(this.port,o),this.served=wi(this.port,i),this.mirrored=t.mirror.map(s=>Qe(this.port,s.name,s.signal,{owner:s.owner}))}markOpened(){this.opened=!0}request(t,i,o){return this.client.request(t,i,o===void 0?{}:{timeoutMs:o})}dispose(){this.served?.dispose(),this.served=null,this.relayed?.dispose(),this.relayed=null;for(let i of this.mirrored)i.dispose();this.mirrored=[],this.client.close(),this.worker!==null?this.worker.terminate():this.closePort?.();let t=this.onClosed;this.onClosed=null,t?.()}},cn=class{connection;closed=!1;constructor(t){this.connection=t}count(t,i){return this.connection.request("store.count",{model:t,opts:i})}addMany(t,i,o){return this.connection.request("store.addMany",{model:t,rows:i,opts:o})}async close(){if(!this.closed){this.closed=!0;try{await this.connection.request("store.close",{},6e4)}finally{this.connection.dispose()}}}},dn=class{declarations={serve:[],relay:[],mirror:[]};connection=null;waiting=[];request(t,i,o){let s=this.connection;return s!==null&&s.isOpened()?s.request(t,i,o):new Promise((n,r)=>{this.waiting.push({name:t,payload:i,timeoutMs:o,resolve:n,reject:r})})}relay(t){for(let i of Object.keys(t))if(i in Qd)throw new Error(`The page's relay names "${i}", which light's worker already relays`);this.declarations.relay.push(t),this.reapply()}mirror(t,i,o){this.declarations.mirror.push({name:t,signal:i,owner:o.owner}),this.reapply()}serve(t){this.declarations.serve.push(t),this.reapply()}attach(t){this.connection=t,t.apply(this.declarations)}opened(t){t.markOpened();let i=this.waiting;this.waiting=[];for(let o of i)t.request(o.name,o.payload,o.timeoutMs).then(o.resolve,o.reject)}detach(t){if(this.connection!==t)return;this.connection=null;let i=this.waiting;this.waiting=[];for(let o of i)o.reject(Xf(o.name))}reapply(){this.connection!==null&&this.connection.apply(this.declarations)}},an=new dn;var fo=class{factory;constructor(t){this.factory=t}async open(t,i,o){let s=ln.connect(this.factory());s.onClosed=()=>an.detach(s),an.attach(s);try{await s.request("open",{memoryOnly:o})}catch(n){let r=s.failedMessage();throw s.dispose(),r===""?n:new Error(r)}return an.opened(s),nn({request:(n,r,c)=>s.request("model",{action:n,model:r,payload:c})}),new cn(s)}};var Zd=(e,t)=>{let i=[],o=0,s=0;for(let n=0;n<e.length;n++){let r=e[n];r==="["||r==="("?o++:r==="]"||r===")"?o--:r===t&&o===0&&(i.push(e.slice(s,n)),s=n+1)}return i.push(e.slice(s)),i},pn=e=>{if(typeof e!="string"||!e)return null;let t=Zd(e,":"),i=[];for(let u of t){let g=i[i.length-1];g!==void 0&&g.includes("[")&&!Jf(g)?i[i.length-1]=`${g}:${u}`:i.push(u)}let o=i.pop(),s=i;if(o===void 0||o==="")return null;let n=!1;o.startsWith("!")?(n=!0,o=o.slice(1)):o.endsWith("!")&&(n=!0,o=o.slice(0,-1));let r=!1;o.startsWith("-")&&o.length>1&&!o.startsWith("-[")&&(r=!0,o=o.slice(1));let c=o,d=null,f=Zd(o,"/");if(f.length>1){let u=f[f.length-1];(/^\d+(?:\.\d+)?$/.test(u)||/^\[.*\]$/.test(u))&&(d=u.startsWith("[")?u.slice(1,-1):u,c=f.slice(0,-1).join("/"))}return{raw:e,variants:s,important:n,negative:r,base:o,stem:c,modifier:d}},Jf=e=>{let t=0;for(let i of e)i==="["?t++:i==="]"&&t--;return t<=0},_t=e=>{let t="",i=0;for(let o=0;o<e.length;o++){let s=e[o];e.slice(o,o+4).toLowerCase()==="url("&&i++,i>0&&s===")"&&i--,s==="\\"&&e[o+1]==="_"?(t+="_",o++):s==="_"&&i===0?t+=" ":t+=s}return Qf(t)},Qf=e=>/(?:calc|min|max|clamp)\(/i.test(e)?e.replace(/(?:calc|min|max|clamp)\([^()]*(?:\([^()]*\)[^()]*)*\)/gi,t=>t.replace(/(?<=[\d%)])\+(?=[\d.(])/g," + ").replace(/(?<=[\d%)])-(?=[\d.(])/g," - ").replace(/(?<=[\d%)])([*/])(?=[\d.(])/g," $1 ")):e,X=e=>{if(!e.startsWith("[")||!e.endsWith("]"))return null;let t=e.slice(1,-1);if(!t)return null;let i=/^([a-z-]+):(.+)$/.exec(t);return i&&!i[1].startsWith("--")&&Zf.has(i[1])?{type:i[1],value:_t(i[2])}:{type:null,value:_t(t)}},Zf=new Set(["length","color","size","number","angle","percentage","url","image","position","family-name","generic-name","line-width","absolute-size","relative-size","shadow"]);var ip=/^(?:#[0-9a-f]{3,8}$|rgba?\(|hsla?\(|oklch\(|oklab\(|lab\(|lch\(|hwb\(|color-mix\(|color\(|var\()/i,eh=new Set(["transparent","currentColor","inherit"]),th=e=>ip.test(e)||eh.has(e),ih=e=>ip.test(e),St=e=>/^-?(?:\d+(?:\.\d+)?|\.\d+)(?:px|rem|em|vh|vw|dvh|svh|lvh|dvw|svw|lvw|vmin|vmax|ch|ex|cm|mm|in|pt|pc|%)?$/.test(e)||/^calc\(|^min\(|^max\(|^clamp\(/.test(e)||e==="0",oh=e=>{if(!/^\d+(?:\.\d+)?$/.test(e))return null;let t=Number(e);return t===0?"0px":`${t*.25}rem`},sh=e=>{let t=/^(\d+)\/(\d+)$/.exec(e);if(!t)return null;let i=Number(t[1])/Number(t[2])*100;return`${Number(i.toFixed(6))}%`};function je(e,t={},i={}){let{keywords:o={},fractions:s=!0,arbitraryTypes:n=["length","size","percentage"]}=i;if(o[e]!==void 0)return o[e];if(t[e]!==void 0)return t[e];let r=oh(e);if(r!==null)return r;if(s){let d=sh(e);if(d!==null)return d}let c=X(e);return c&&(c.type===null||n.includes(c.type))?c.type===null&&ih(c.value)&&!c.value.startsWith("var(")?null:c.value:null}var Kt=(e,t,i)=>{let o=t===void 0?{}:t;if(o[e]!==void 0)return o[e];let s=X(e);return s?i!==null?i(s.value,s.type):s.value:null},ep=e=>{if(typeof e=="string")return e;let t=e.DEFAULT;return typeof t=="string"?t:null},tp=(e,t)=>{if(e[t]!==void 0)return ep(e[t]);let i=t.split("-");for(let o=i.length-1;o>0;o--){let s=i.slice(0,o).join("-"),n=i.slice(o).join("-"),r=e[s];if(r&&typeof r=="object"&&r[n]!==void 0)return ep(r[n])}return null},un=(e,t)=>{if(t==null)return e;let i=/^\d+(?:\.\d+)?$/.test(t)?`${t}%`:t;return`color-mix(in srgb, ${e} ${i}, transparent)`},ho=(e,t,i,o={})=>{let s=tp(o,e),n=s!==null?s:tp(i,e);if(n!==null)return un(n,t);let r=X(e);return r&&(r.type==="color"||r.type===null&&th(r.value))?un(r.value,t):null},Tt=(e,t={})=>{let i=t.max===void 0?100:t.max;if(/^\d+(?:\.\d+)?$/.test(e)){let s=Number(e);if(s<=i*2)return String(s/100)}let o=X(e);return o&&(o.type===null||o.type==="number"||o.type==="percentage")?o.value:null};function we(e,t={}){let i=t.keywords===void 0?{}:t.keywords;if(i[e]!==void 0)return i[e];if(/^\d+$/.test(e))return e;let o=X(e);return o&&(o.type===null||o.type==="number")?o.value:null}var Ee=e=>/^-?\d/.test(e)?e.startsWith("-")?e.slice(1):`-${e}`:`calc(${e} * -1)`,nh={block:"display:block","inline-block":"display:inline-block",inline:"display:inline",flex:"display:flex","inline-flex":"display:inline-flex",grid:"display:grid","inline-grid":"display:inline-grid",table:"display:table","inline-table":"display:inline-table","table-caption":"display:table-caption","table-cell":"display:table-cell","table-column":"display:table-column","table-column-group":"display:table-column-group","table-footer-group":"display:table-footer-group","table-header-group":"display:table-header-group","table-row-group":"display:table-row-group","table-row":"display:table-row","flow-root":"display:flow-root",contents:"display:contents","list-item":"display:list-item",hidden:"display:none",visible:"visibility:visible",invisible:"visibility:hidden",collapse:"visibility:collapse",static:"position:static",fixed:"position:fixed",absolute:"position:absolute",relative:"position:relative",sticky:"position:sticky",isolate:"isolation:isolate","isolation-auto":"isolation:auto","float-left":"float:left","float-right":"float:right","float-none":"float:none","float-start":"float:inline-start","float-end":"float:inline-end","clear-left":"clear:left","clear-right":"clear:right","clear-both":"clear:both","clear-none":"clear:none","box-border":"box-sizing:border-box","box-content":"box-sizing:content-box","sr-only":"position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0, 0, 0, 0);white-space:nowrap;border-width:0","not-sr-only":"position:static;width:auto;height:auto;padding:0;margin:0;overflow:visible;clip:auto;white-space:normal","flex-row":"flex-direction:row","flex-row-reverse":"flex-direction:row-reverse","flex-col":"flex-direction:column","flex-col-reverse":"flex-direction:column-reverse","flex-wrap":"flex-wrap:wrap","flex-wrap-reverse":"flex-wrap:wrap-reverse","flex-nowrap":"flex-wrap:nowrap","flex-1":"flex:1 1 0%","flex-auto":"flex:1 1 auto","flex-initial":"flex:0 1 auto","flex-none":"flex:none",grow:"flex-grow:1","grow-0":"flex-grow:0",shrink:"flex-shrink:1","shrink-0":"flex-shrink:0","flex-grow":"flex-grow:1","flex-grow-0":"flex-grow:0","flex-shrink":"flex-shrink:1","flex-shrink-0":"flex-shrink:0","grid-flow-row":"grid-auto-flow:row","grid-flow-col":"grid-auto-flow:column","grid-flow-dense":"grid-auto-flow:dense","grid-flow-row-dense":"grid-auto-flow:row dense","grid-flow-col-dense":"grid-auto-flow:column dense","auto-cols-auto":"grid-auto-columns:auto","auto-cols-min":"grid-auto-columns:min-content","auto-cols-max":"grid-auto-columns:max-content","auto-cols-fr":"grid-auto-columns:minmax(0, 1fr)","auto-rows-auto":"grid-auto-rows:auto","auto-rows-min":"grid-auto-rows:min-content","auto-rows-max":"grid-auto-rows:max-content","auto-rows-fr":"grid-auto-rows:minmax(0, 1fr)","justify-normal":"justify-content:normal","justify-start":"justify-content:flex-start","justify-end":"justify-content:flex-end","justify-center":"justify-content:center","justify-between":"justify-content:space-between","justify-around":"justify-content:space-around","justify-evenly":"justify-content:space-evenly","justify-stretch":"justify-content:stretch","justify-items-start":"justify-items:start","justify-items-end":"justify-items:end","justify-items-center":"justify-items:center","justify-items-stretch":"justify-items:stretch","justify-self-auto":"justify-self:auto","justify-self-start":"justify-self:start","justify-self-end":"justify-self:end","justify-self-center":"justify-self:center","justify-self-stretch":"justify-self:stretch","content-normal":"align-content:normal","content-center":"align-content:center","content-start":"align-content:flex-start","content-end":"align-content:flex-end","content-between":"align-content:space-between","content-around":"align-content:space-around","content-evenly":"align-content:space-evenly","content-baseline":"align-content:baseline","content-stretch":"align-content:stretch","items-start":"align-items:flex-start","items-end":"align-items:flex-end","items-center":"align-items:center","items-baseline":"align-items:baseline","items-stretch":"align-items:stretch","self-auto":"align-self:auto","self-start":"align-self:flex-start","self-end":"align-self:flex-end","self-center":"align-self:center","self-stretch":"align-self:stretch","self-baseline":"align-self:baseline","place-content-center":"place-content:center","place-content-start":"place-content:start","place-content-end":"place-content:end","place-content-between":"place-content:space-between","place-content-around":"place-content:space-around","place-content-evenly":"place-content:space-evenly","place-content-baseline":"place-content:baseline","place-content-stretch":"place-content:stretch","place-items-start":"place-items:start","place-items-end":"place-items:end","place-items-center":"place-items:center","place-items-baseline":"place-items:baseline","place-items-stretch":"place-items:stretch","place-self-auto":"place-self:auto","place-self-start":"place-self:start","place-self-end":"place-self:end","place-self-center":"place-self:center","place-self-stretch":"place-self:stretch","overflow-auto":"overflow:auto","overflow-hidden":"overflow:hidden","overflow-clip":"overflow:clip","overflow-visible":"overflow:visible","overflow-scroll":"overflow:scroll","overflow-x-auto":"overflow-x:auto","overflow-y-auto":"overflow-y:auto","overflow-x-hidden":"overflow-x:hidden","overflow-y-hidden":"overflow-y:hidden","overflow-x-clip":"overflow-x:clip","overflow-y-clip":"overflow-y:clip","overflow-x-visible":"overflow-x:visible","overflow-y-visible":"overflow-y:visible","overflow-x-scroll":"overflow-x:scroll","overflow-y-scroll":"overflow-y:scroll","overscroll-auto":"overscroll-behavior:auto","overscroll-contain":"overscroll-behavior:contain","overscroll-none":"overscroll-behavior:none","overscroll-x-auto":"overscroll-behavior-x:auto","overscroll-x-contain":"overscroll-behavior-x:contain","overscroll-x-none":"overscroll-behavior-x:none","overscroll-y-auto":"overscroll-behavior-y:auto","overscroll-y-contain":"overscroll-behavior-y:contain","overscroll-y-none":"overscroll-behavior-y:none","scroll-auto":"scroll-behavior:auto","scroll-smooth":"scroll-behavior:smooth",truncate:"overflow:hidden;text-overflow:ellipsis;white-space:nowrap","text-ellipsis":"text-overflow:ellipsis","text-clip":"text-overflow:clip","text-left":"text-align:left","text-center":"text-align:center","text-right":"text-align:right","text-justify":"text-align:justify","text-start":"text-align:start","text-end":"text-align:end","text-wrap":"text-wrap:wrap","text-nowrap":"text-wrap:nowrap","text-balance":"text-wrap:balance","text-pretty":"text-wrap:pretty",uppercase:"text-transform:uppercase",lowercase:"text-transform:lowercase",capitalize:"text-transform:capitalize","normal-case":"text-transform:none",italic:"font-style:italic","not-italic":"font-style:normal",underline:"text-decoration-line:underline",overline:"text-decoration-line:overline","line-through":"text-decoration-line:line-through","no-underline":"text-decoration-line:none","decoration-solid":"text-decoration-style:solid","decoration-double":"text-decoration-style:double","decoration-dotted":"text-decoration-style:dotted","decoration-dashed":"text-decoration-style:dashed","decoration-wavy":"text-decoration-style:wavy","underline-offset-auto":"text-underline-offset:auto",antialiased:"-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale","subpixel-antialiased":"-webkit-font-smoothing:auto;-moz-osx-font-smoothing:auto","normal-nums":"font-variant-numeric:normal",ordinal:"font-variant-numeric:ordinal","slashed-zero":"font-variant-numeric:slashed-zero","lining-nums":"font-variant-numeric:lining-nums","oldstyle-nums":"font-variant-numeric:oldstyle-nums","proportional-nums":"font-variant-numeric:proportional-nums","tabular-nums":"font-variant-numeric:tabular-nums","diagonal-fractions":"font-variant-numeric:diagonal-fractions","stacked-fractions":"font-variant-numeric:stacked-fractions","whitespace-normal":"white-space:normal","whitespace-nowrap":"white-space:nowrap","whitespace-pre":"white-space:pre","whitespace-pre-line":"white-space:pre-line","whitespace-pre-wrap":"white-space:pre-wrap","whitespace-break-spaces":"white-space:break-spaces","break-normal":"overflow-wrap:normal;word-break:normal","break-words":"overflow-wrap:break-word","break-all":"word-break:break-all","break-keep":"word-break:keep-all","break-inside-avoid":"break-inside:avoid","hyphens-none":"hyphens:none","hyphens-manual":"hyphens:manual","hyphens-auto":"hyphens:auto","align-baseline":"vertical-align:baseline","align-top":"vertical-align:top","align-middle":"vertical-align:middle","align-bottom":"vertical-align:bottom","align-text-top":"vertical-align:text-top","align-text-bottom":"vertical-align:text-bottom","align-sub":"vertical-align:sub","align-super":"vertical-align:super","list-none":"list-style-type:none","list-disc":"list-style-type:disc","list-decimal":"list-style-type:decimal","list-inside":"list-style-position:inside","list-outside":"list-style-position:outside","line-clamp-none":"overflow:visible;display:block;-webkit-box-orient:horizontal;-webkit-line-clamp:none","bg-fixed":"background-attachment:fixed","bg-local":"background-attachment:local","bg-scroll":"background-attachment:scroll","bg-auto":"background-size:auto","bg-cover":"background-size:cover","bg-contain":"background-size:contain","bg-center":"background-position:center","bg-top":"background-position:top","bg-bottom":"background-position:bottom","bg-left":"background-position:left","bg-right":"background-position:right","bg-left-top":"background-position:left top","bg-left-bottom":"background-position:left bottom","bg-right-top":"background-position:right top","bg-right-bottom":"background-position:right bottom","bg-repeat":"background-repeat:repeat","bg-no-repeat":"background-repeat:no-repeat","bg-repeat-x":"background-repeat:repeat-x","bg-repeat-y":"background-repeat:repeat-y","bg-repeat-round":"background-repeat:round","bg-repeat-space":"background-repeat:space","bg-clip-border":"background-clip:border-box","bg-clip-padding":"background-clip:padding-box","bg-clip-content":"background-clip:content-box","bg-clip-text":"background-clip:text","bg-origin-border":"background-origin:border-box","bg-origin-padding":"background-origin:padding-box","bg-origin-content":"background-origin:content-box","bg-none":"background-image:none","bg-gradient-to-t":"background-image:linear-gradient(to top, var(--tw-gradient-stops))","bg-gradient-to-tr":"background-image:linear-gradient(to top right, var(--tw-gradient-stops))","bg-gradient-to-r":"background-image:linear-gradient(to right, var(--tw-gradient-stops))","bg-gradient-to-br":"background-image:linear-gradient(to bottom right, var(--tw-gradient-stops))","bg-gradient-to-b":"background-image:linear-gradient(to bottom, var(--tw-gradient-stops))","bg-gradient-to-bl":"background-image:linear-gradient(to bottom left, var(--tw-gradient-stops))","bg-gradient-to-l":"background-image:linear-gradient(to left, var(--tw-gradient-stops))","bg-gradient-to-tl":"background-image:linear-gradient(to top left, var(--tw-gradient-stops))","bg-linear-to-t":"background-image:linear-gradient(to top, var(--tw-gradient-stops))","bg-linear-to-tr":"background-image:linear-gradient(to top right, var(--tw-gradient-stops))","bg-linear-to-r":"background-image:linear-gradient(to right, var(--tw-gradient-stops))","bg-linear-to-br":"background-image:linear-gradient(to bottom right, var(--tw-gradient-stops))","bg-linear-to-b":"background-image:linear-gradient(to bottom, var(--tw-gradient-stops))","bg-linear-to-bl":"background-image:linear-gradient(to bottom left, var(--tw-gradient-stops))","bg-linear-to-l":"background-image:linear-gradient(to left, var(--tw-gradient-stops))","bg-linear-to-tl":"background-image:linear-gradient(to top left, var(--tw-gradient-stops))","border-solid":"border-style:solid","border-dashed":"border-style:dashed","border-dotted":"border-style:dotted","border-double":"border-style:double","border-hidden":"border-style:hidden","border-none":"border-style:none","border-collapse":"border-collapse:collapse","border-separate":"border-collapse:separate","table-auto":"table-layout:auto","table-fixed":"table-layout:fixed","caption-top":"caption-side:top","caption-bottom":"caption-side:bottom","outline-none":"outline:2px solid transparent;outline-offset:2px",outline:"outline-style:solid","outline-dashed":"outline-style:dashed","outline-dotted":"outline-style:dotted","outline-double":"outline-style:double","object-contain":"object-fit:contain","object-cover":"object-fit:cover","object-fill":"object-fit:fill","object-none":"object-fit:none","object-scale-down":"object-fit:scale-down","object-bottom":"object-position:bottom","object-center":"object-position:center","object-left":"object-position:left","object-left-bottom":"object-position:left bottom","object-left-top":"object-position:left top","object-right":"object-position:right","object-right-bottom":"object-position:right bottom","object-right-top":"object-position:right top","object-top":"object-position:top","aspect-auto":"aspect-ratio:auto","aspect-square":"aspect-ratio:1 / 1","aspect-video":"aspect-ratio:16 / 9","transition-none":"transition-property:none",grayscale:"filter:grayscale(100%)","grayscale-0":"filter:grayscale(0)",invert:"filter:invert(100%)","invert-0":"filter:invert(0)",sepia:"filter:sepia(100%)","sepia-0":"filter:sepia(0)","filter-none":"filter:none","backdrop-grayscale":"backdrop-filter:grayscale(100%)","backdrop-invert":"backdrop-filter:invert(100%)","backdrop-filter-none":"backdrop-filter:none","transform-none":"transform:none;translate:none;rotate:none;scale:none","transform-gpu":"transform:translateZ(0)","origin-center":"transform-origin:center","origin-top":"transform-origin:top","origin-top-right":"transform-origin:top right","origin-right":"transform-origin:right","origin-bottom-right":"transform-origin:bottom right","origin-bottom":"transform-origin:bottom","origin-bottom-left":"transform-origin:bottom left","origin-left":"transform-origin:left","origin-top-left":"transform-origin:top left","select-none":"user-select:none","select-text":"user-select:text","select-all":"user-select:all","select-auto":"user-select:auto","pointer-events-none":"pointer-events:none","pointer-events-auto":"pointer-events:auto",resize:"resize:both","resize-none":"resize:none","resize-x":"resize:horizontal","resize-y":"resize:vertical","touch-auto":"touch-action:auto","touch-none":"touch-action:none","touch-pan-x":"touch-action:pan-x","touch-pan-y":"touch-action:pan-y","touch-manipulation":"touch-action:manipulation","will-change-auto":"will-change:auto","will-change-scroll":"will-change:scroll-position","will-change-contents":"will-change:contents","will-change-transform":"will-change:transform","appearance-none":"appearance:none","appearance-auto":"appearance:auto","content-none":"content:none","fill-none":"fill:none","stroke-none":"stroke:none"},rh=new Set(["auto","default","pointer","wait","text","move","help","not-allowed","none","context-menu","progress","cell","crosshair","vertical-text","alias","copy","no-drop","grab","grabbing","all-scroll","col-resize","row-resize","n-resize","e-resize","s-resize","w-resize","ne-resize","nw-resize","se-resize","sw-resize","ew-resize","ns-resize","nesw-resize","nwse-resize","zoom-in","zoom-out"]),go=e=>Array.isArray(e)?e.join(","):e,it=(e,t)=>{let i=go(t);return e.map(o=>`${o}:${i}`)},ot=" > :not([hidden]) ~ :not([hidden])",ah={spin:["spin 1s linear infinite","@keyframes spin{to{transform:rotate(360deg)}}"],ping:["ping 1s cubic-bezier(0, 0, 0.2, 1) infinite","@keyframes ping{75%,100%{transform:scale(2);opacity:0}}"],pulse:["pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite","@keyframes pulse{50%{opacity:.5}}"],bounce:["bounce 1s infinite","@keyframes bounce{0%,100%{transform:translateY(-25%);animation-timing-function:cubic-bezier(0.8,0,1,1)}50%{transform:none;animation-timing-function:cubic-bezier(0,0,0.2,1)}}"]},lh={DEFAULT:"color, background-color, border-color, text-decoration-color, fill, stroke, opacity, box-shadow, transform, filter, backdrop-filter",all:"all",colors:"color, background-color, border-color, text-decoration-color, fill, stroke",opacity:"opacity",shadow:"box-shadow",transform:"transform, translate, rotate, scale"},mn=class{constructor(t,i){this.prefix=t,this.fn=i,this.order=0}},w=(e,t)=>new mn(e,t),op=e=>{let t=(p,m)=>M=>{if(M.negative&&!m.negative)return null;let L=je(M.restBase,e.spacing,m);return L===null?null:it(p,M.negative?Ee(L):L)},i=(p,m)=>M=>{if(M.negative)return null;let L=ho(M.restStem,M.modifier,e.colors,m);return L===null?null:it(p,L)},o=(p,m,M,L)=>O=>{if(O.negative&&!M.negative)return null;let $=O.restBase===""?"DEFAULT":O.restBase,b=Kt($,m,L);return b===null?null:O.negative?typeof b=="string"?it(p,Ee(b)):null:it(p,b)},s=(p,m,M)=>[w(p,t([m],M)),w(`${p}x`,t([`${m}-left`,`${m}-right`],M)),w(`${p}y`,t([`${m}-top`,`${m}-bottom`],M)),w(`${p}t`,t([`${m}-top`],M)),w(`${p}r`,t([`${m}-right`],M)),w(`${p}b`,t([`${m}-bottom`],M)),w(`${p}l`,t([`${m}-left`],M))],n=p=>m=>{if(m.negative)return null;if(m.restBase==="")return it(p,"1px");if(/^\d+(?:\.\d+)?$/.test(m.restBase))return it(p,`${m.restBase}px`);let M=X(m.restBase);return M&&(M.type==="length"||M.type==="line-width"||M.type===null&&St(M.value))?it(p,M.value):null},r=(p,m,M)=>L=>{if(L.negative)return null;let O=M?Tt(L.restBase):we(L.restBase);return O===null?null:[`${p}:${m}(${O})`]},c=(p,m)=>M=>{let L=null;if(/^\d+(?:\.\d+)?$/.test(M.restBase))L=`${M.restBase}deg`;else{let O=X(M.restBase);O&&(O.type===null||O.type==="angle")&&(L=O.value)}return L===null?null:(M.negative&&(L=Ee(L)),m?[`${p}:${m}(${L})`]:[`${p}:${L}`])},d=p=>{let m=e.fontSize[p.restStem];if(m!==void 0){let L=Array.isArray(m)?m[0]:m,O=Array.isArray(m)?m[1]??null:null,b=(p.modifier!==null?je(p.modifier,e.spacing):null)??O;return b?[`font-size:${L}`,`line-height:${b}`]:[`font-size:${L}`]}let M=X(p.restBase);return M&&(M.type==="length"||M.type==="absolute-size"||M.type==="relative-size"||M.type===null&&St(M.value))?[`font-size:${M.value}`]:null},f=p=>m=>{if(m.negative)return null;let M=ho(m.restStem,m.modifier,e.colors);return M===null?null:p==="from"?[`--tw-gradient-from:${M}`,"--tw-gradient-stops:var(--tw-gradient-from), var(--tw-gradient-to, transparent)"]:p==="via"?[`--tw-gradient-stops:var(--tw-gradient-from, transparent), ${M}, var(--tw-gradient-to, transparent)`]:[`--tw-gradient-to:${M}`]},u=[w("inset",t(["inset"],{negative:!0,keywords:{auto:"auto",full:"100%"}})),w("inset-x",t(["left","right"],{negative:!0,keywords:{auto:"auto",full:"100%"}})),w("inset-y",t(["top","bottom"],{negative:!0,keywords:{auto:"auto",full:"100%"}})),w("top",t(["top"],{negative:!0,keywords:{auto:"auto",full:"100%"}})),w("right",t(["right"],{negative:!0,keywords:{auto:"auto",full:"100%"}})),w("bottom",t(["bottom"],{negative:!0,keywords:{auto:"auto",full:"100%"}})),w("left",t(["left"],{negative:!0,keywords:{auto:"auto",full:"100%"}})),w("z",p=>{let m=we(p.restBase,{keywords:{auto:"auto",...e.zIndex}});return m===null?null:[`z-index:${p.negative?Ee(m):m}`]}),w("order",p=>{let m=we(p.restBase,{keywords:{first:"-9999",last:"9999",none:"0"}});return m===null?null:[`order:${p.negative?Ee(m):m}`]}),w("basis",t(["flex-basis"],{keywords:{auto:"auto",full:"100%"}})),w("flex",p=>{let m=X(p.restBase);return m?[`flex:${m.value}`]:null}),w("grow",p=>{let m=we(p.restBase);return m===null?null:[`flex-grow:${m}`]}),w("shrink",p=>{let m=we(p.restBase);return m===null?null:[`flex-shrink:${m}`]}),w("grid-cols",p=>{if(p.restBase==="none")return["grid-template-columns:none"];if(/^\d+$/.test(p.restBase))return[`grid-template-columns:repeat(${p.restBase}, minmax(0, 1fr))`];let m=X(p.restBase);return m?[`grid-template-columns:${m.value}`]:null}),w("grid-rows",p=>{if(p.restBase==="none")return["grid-template-rows:none"];if(/^\d+$/.test(p.restBase))return[`grid-template-rows:repeat(${p.restBase}, minmax(0, 1fr))`];let m=X(p.restBase);return m?[`grid-template-rows:${m.value}`]:null}),w("col-span",p=>p.restBase==="full"?["grid-column:1 / -1"]:/^\d+$/.test(p.restBase)?[`grid-column:span ${p.restBase} / span ${p.restBase}`]:null),w("col-start",p=>{let m=we(p.restBase,{keywords:{auto:"auto"}});return m===null?null:[`grid-column-start:${m}`]}),w("col-end",p=>{let m=we(p.restBase,{keywords:{auto:"auto"}});return m===null?null:[`grid-column-end:${m}`]}),w("col",p=>{if(p.restBase==="auto")return["grid-column:auto"];let m=X(p.restBase);return m?[`grid-column:${m.value}`]:null}),w("row-span",p=>p.restBase==="full"?["grid-row:1 / -1"]:/^\d+$/.test(p.restBase)?[`grid-row:span ${p.restBase} / span ${p.restBase}`]:null),w("row-start",p=>{let m=we(p.restBase,{keywords:{auto:"auto"}});return m===null?null:[`grid-row-start:${m}`]}),w("row-end",p=>{let m=we(p.restBase,{keywords:{auto:"auto"}});return m===null?null:[`grid-row-end:${m}`]}),w("row",p=>{if(p.restBase==="auto")return["grid-row:auto"];let m=X(p.restBase);return m?[`grid-row:${m.value}`]:null}),w("gap",t(["gap"],{})),w("gap-x",t(["column-gap"],{})),w("gap-y",t(["row-gap"],{})),w("space-x",p=>{let m=je(p.restBase,e.spacing);return m===null?null:{decls:[`margin-left:${p.negative?Ee(m):m}`],childSelector:ot,keyframes:null}}),w("space-y",p=>{let m=je(p.restBase,e.spacing);return m===null?null:{decls:[`margin-top:${p.negative?Ee(m):m}`],childSelector:ot,keyframes:null}}),w("divide-x",p=>p.restBase===""?{decls:["border-left-width:1px"],childSelector:ot,keyframes:null}:/^\d+$/.test(p.restBase)?{decls:[`border-left-width:${p.restBase}px`],childSelector:ot,keyframes:null}:null),w("divide-y",p=>p.restBase===""?{decls:["border-top-width:1px"],childSelector:ot,keyframes:null}:/^\d+$/.test(p.restBase)?{decls:[`border-top-width:${p.restBase}px`],childSelector:ot,keyframes:null}:null),w("divide",p=>{let m=ho(p.restStem,p.modifier,e.colors,e.borderColor);return m===null?null:{decls:[`border-color:${m}`],childSelector:ot,keyframes:null}}),w("columns",p=>{let m=we(p.restBase,{keywords:{auto:"auto"}});return m===null?null:[`columns:${m}`]})],g=[];for(let p of u)g.push(p);for(let p of s("p","padding",{}))g.push(p);for(let p of s("m","margin",{negative:!0,keywords:{auto:"auto"}}))g.push(p);let h=[w("w",t(["width"],{keywords:{auto:"auto",full:"100%",screen:"100vw",svw:"100svw",lvw:"100lvw",dvw:"100dvw",min:"min-content",max:"max-content",fit:"fit-content"}})),w("h",t(["height"],{keywords:{auto:"auto",full:"100%",screen:"100vh",svh:"100svh",lvh:"100lvh",dvh:"100dvh",min:"min-content",max:"max-content",fit:"fit-content"}})),w("size",t(["width","height"],{keywords:{auto:"auto",full:"100%",min:"min-content",max:"max-content",fit:"fit-content"}})),w("min-w",t(["min-width"],{keywords:{full:"100%",min:"min-content",max:"max-content",fit:"fit-content"}})),w("min-h",t(["min-height"],{keywords:{full:"100%",screen:"100vh",svh:"100svh",lvh:"100lvh",dvh:"100dvh",min:"min-content",max:"max-content",fit:"fit-content"}})),w("max-w",p=>{if(p.negative)return null;let m=/^screen-(.+)$/.exec(p.restBase);if(m&&e.screens[m[1]])return[`max-width:${e.screens[m[1]]}`];let M=e.maxWidth[p.restBase];if(M!==void 0)return[`max-width:${M}`];let L=je(p.restBase,e.spacing,{keywords:{full:"100%",min:"min-content",max:"max-content",fit:"fit-content"}});return L===null?null:[`max-width:${L}`]}),w("max-h",t(["max-height"],{keywords:{none:"none",full:"100%",screen:"100vh",svh:"100svh",lvh:"100lvh",dvh:"100dvh",min:"min-content",max:"max-content",fit:"fit-content"}})),w("text",d),w("text",i(["color"],e.textColor)),w("font",o(["font-weight"],e.fontWeight,{},(p,m)=>m==="number"||m===null&&/^\d+$/.test(p)?p:null)),w("font",o(["font-family"],e.fontFamily,{},(p,m)=>m==="family-name"||m==="generic-name"||m===null?p:null)),w("leading",p=>{let m=e.lineHeight[p.restBase];if(m!==void 0)return[`line-height:${m}`];let M=je(p.restBase,e.spacing,{fractions:!1});return M===null?null:[`line-height:${M}`]}),w("tracking",o(["letter-spacing"],e.letterSpacing,{negative:!0},null)),w("line-clamp",p=>{let m=we(p.restBase);return m===null?null:["overflow:hidden","display:-webkit-box","-webkit-box-orient:vertical",`-webkit-line-clamp:${m}`]}),w("indent",t(["text-indent"],{negative:!0})),w("decoration",i(["text-decoration-color"],{})),w("decoration",p=>{if(p.restBase==="auto")return["text-decoration-thickness:auto"];if(p.restBase==="from-font")return["text-decoration-thickness:from-font"];if(/^\d+$/.test(p.restBase))return[`text-decoration-thickness:${p.restBase}px`];let m=X(p.restBase);return m&&(m.type==="length"||m.type===null&&St(m.value))?[`text-decoration-thickness:${m.value}`]:null}),w("underline-offset",p=>{if(/^\d+$/.test(p.restBase))return[`text-underline-offset:${p.restBase}px`];let m=X(p.restBase);return m?[`text-underline-offset:${m.value}`]:null}),w("bg",i(["background-color"],e.backgroundColor)),w("bg",p=>{let m=X(p.restBase);return m?m.type==="url"||m.type==="image"||/^url\(/.test(m.value)?[`background-image:${m.value}`]:m.type==="length"||m.type==="size"?[`background-size:${m.value}`]:m.type==="position"?[`background-position:${m.value}`]:null:null}),w("from",f("from")),w("via",f("via")),w("to",f("to")),w("border",n(["border-width"])),w("border",i(["border-color"],e.borderColor)),w("border-x",n(["border-left-width","border-right-width"])),w("border-x",i(["border-left-color","border-right-color"],e.borderColor)),w("border-y",n(["border-top-width","border-bottom-width"])),w("border-y",i(["border-top-color","border-bottom-color"],e.borderColor)),w("border-t",n(["border-top-width"])),w("border-t",i(["border-top-color"],e.borderColor)),w("border-r",n(["border-right-width"])),w("border-r",i(["border-right-color"],e.borderColor)),w("border-b",n(["border-bottom-width"])),w("border-b",i(["border-bottom-color"],e.borderColor)),w("border-l",n(["border-left-width"])),w("border-l",i(["border-left-color"],e.borderColor)),w("border-spacing",t(["border-spacing"],{})),w("rounded",o(["border-radius"],e.borderRadius,{},null)),w("rounded-t",o(["border-top-left-radius","border-top-right-radius"],e.borderRadius,{},null)),w("rounded-r",o(["border-top-right-radius","border-bottom-right-radius"],e.borderRadius,{},null)),w("rounded-b",o(["border-bottom-right-radius","border-bottom-left-radius"],e.borderRadius,{},null)),w("rounded-l",o(["border-top-left-radius","border-bottom-left-radius"],e.borderRadius,{},null)),w("rounded-tl",o(["border-top-left-radius"],e.borderRadius,{},null)),w("rounded-tr",o(["border-top-right-radius"],e.borderRadius,{},null)),w("rounded-br",o(["border-bottom-right-radius"],e.borderRadius,{},null)),w("rounded-bl",o(["border-bottom-left-radius"],e.borderRadius,{},null)),w("outline",p=>{if(/^\d+$/.test(p.restBase))return[`outline-width:${p.restBase}px`];let m=X(p.restBase);return m&&(m.type==="length"||m.type===null&&St(m.value))?[`outline-width:${m.value}`]:null}),w("outline",i(["outline-color"],{})),w("outline-offset",p=>{let m=null;if(/^\d+$/.test(p.restBase))m=`${p.restBase}px`;else{let M=X(p.restBase);M&&(m=M.value)}return m===null?null:[`outline-offset:${p.negative?Ee(m):m}`]}),w("shadow",o(["box-shadow"],e.boxShadow,{},(p,m)=>m===null||m==="shadow"?p:null)),w("ring",p=>{let m=null;return p.restBase===""?m="3px":/^\d+$/.test(p.restBase)&&(m=`${p.restBase}px`),m===null?null:[`box-shadow:0 0 0 ${m} var(--tw-ring-color, rgb(59 130 246 / 0.5))`]}),w("ring",i(["--tw-ring-color"],{})),w("opacity",p=>{let m=Tt(p.restBase);return m===null?null:[`opacity:${m}`]}),w("blur",p=>{let m=Kt(p.restBase===""?"DEFAULT":p.restBase,e.blur,null);return m===null?null:[`filter:blur(${go(m)})`]}),w("brightness",r("filter","brightness",!0)),w("contrast",r("filter","contrast",!0)),w("saturate",r("filter","saturate",!0)),w("hue-rotate",c("filter","hue-rotate")),w("drop-shadow",p=>{let m=Kt(p.restBase===""?"DEFAULT":p.restBase,e.dropShadow,null);return m===null?null:[`filter:drop-shadow(${go(m)})`]}),w("backdrop-blur",p=>{let m=Kt(p.restBase===""?"DEFAULT":p.restBase,e.blur,null);return m===null?null:[`backdrop-filter:blur(${go(m)})`]}),w("backdrop-brightness",r("backdrop-filter","brightness",!0)),w("backdrop-contrast",r("backdrop-filter","contrast",!0)),w("backdrop-saturate",r("backdrop-filter","saturate",!0)),w("backdrop-opacity",r("backdrop-filter","opacity",!0)),w("transition",p=>{let m=lh[p.restBase===""?"DEFAULT":p.restBase];if(m===void 0){let M=X(p.restBase);return M?[`transition-property:${M.value}`,`transition-timing-function:${e.transitionTimingFunction.DEFAULT}`,"transition-duration:150ms"]:null}return[`transition-property:${m}`,`transition-timing-function:${e.transitionTimingFunction.DEFAULT}`,"transition-duration:150ms"]}),w("duration",p=>{if(/^\d+$/.test(p.restBase))return[`transition-duration:${p.restBase}ms`];let m=X(p.restBase);return m?[`transition-duration:${m.value}`]:null}),w("delay",p=>{if(/^\d+$/.test(p.restBase))return[`transition-delay:${p.restBase}ms`];let m=X(p.restBase);return m?[`transition-delay:${m.value}`]:null}),w("ease",o(["transition-timing-function"],e.transitionTimingFunction,{},null)),w("animate",p=>{if(p.restBase==="none")return["animation:none"];let m=ah[p.restBase];if(m)return{decls:[`animation:${m[0]}`],childSelector:null,keyframes:m[1]};let M=X(p.restBase);return M?[`animation:${M.value}`]:null}),w("translate-x",p=>{let m=je(p.restBase,e.spacing,{keywords:{full:"100%"}});return m===null?null:[`--tw-translate-x:${p.negative?Ee(m):m}`,"translate:var(--tw-translate-x, 0) var(--tw-translate-y, 0)"]}),w("translate-y",p=>{let m=je(p.restBase,e.spacing,{keywords:{full:"100%"}});return m===null?null:[`--tw-translate-y:${p.negative?Ee(m):m}`,"translate:var(--tw-translate-x, 0) var(--tw-translate-y, 0)"]}),w("rotate",c("rotate",null)),w("scale",p=>{let m=Tt(p.restBase);return m===null?null:[`scale:${m}`]}),w("scale-x",p=>{let m=Tt(p.restBase);return m===null?null:[`scale:${m} 1`]}),w("scale-y",p=>{let m=Tt(p.restBase);return m===null?null:[`scale:1 ${m}`]}),w("skew-x",c("transform","skewX")),w("skew-y",c("transform","skewY")),w("cursor",p=>{if(rh.has(p.restBase))return[`cursor:${p.restBase}`];let m=X(p.restBase);return m?[`cursor:${m.value}`]:null}),w("will-change",p=>{let m=X(p.restBase);return m?[`will-change:${m.value}`]:null}),w("caret",i(["caret-color"],{})),w("accent",i(["accent-color"],{})),w("placeholder",i(["color"],{})),w("fill",i(["fill"],{})),w("stroke",i(["stroke"],{})),w("stroke",p=>{if(/^\d+$/.test(p.restBase))return[`stroke-width:${p.restBase}`];let m=X(p.restBase);return m&&(m.type==="length"||m.type==="number"||m.type===null&&St(m.value))?[`stroke-width:${m.value}`]:null}),w("aspect",p=>{let m=X(p.restBase);return m?[`aspect-ratio:${m.value}`]:null}),w("object",p=>{let m=X(p.restBase);return m?[`object-position:${m.value}`]:null}),w("content",p=>{let m=X(p.restBase);return m?[`content:${m.value}`]:null}),w("align",p=>{let m=X(p.restBase);return m?[`vertical-align:${m.value}`]:null}),w("list",p=>{let m=X(p.restBase);return m?[`list-style-type:${m.value}`]:null})];for(let p of h)g.push(p);let y=new Map,I=0;for(let[p,m]of Object.entries(nh))y.set(p,{decls:m.split(";"),childSelector:null,keyframes:null,order:I++});for(let p of g)p.order=I++;let C=p=>{let m=/^\[(--[\w-]+|[a-z-]+):(.+)\]$/.exec(p);return m?{decls:[`${m[1]}:${m[2].replace(/_/g," ")}`],childSelector:null,keyframes:null,order:I}:null};return{match:p=>{if(!p.negative&&!p.modifier){let m=y.get(p.base);if(m)return m}for(let m of g){let M=null;if(p.base===m.prefix?M="":p.base.startsWith(`${m.prefix}-`)&&(M=p.base.slice(m.prefix.length+1)),M===null)continue;let L=p.stem===m.prefix?"":p.stem.startsWith(`${m.prefix}-`)?p.stem.slice(m.prefix.length+1):M,O=m.fn({raw:p.raw,variants:p.variants,important:p.important,negative:p.negative,base:p.base,stem:p.stem,modifier:p.modifier,restBase:M,restStem:L});if(O!==null)return Array.isArray(O)?{decls:O,childSelector:null,keyframes:null,order:m.order}:{decls:O.decls,childSelector:O.childSelector,keyframes:O.keyframes,order:m.order}}return p.base.startsWith("[")?C(p.base):null}}};var fn=e=>{let t="";for(let i=0;i<e.length;i++){let o=e[i];i===0&&/\d/.test(o)?t+=`\\3${o} `:/[a-zA-Z0-9_-]/.test(o)?t+=o:t+=`\\${o}`}return t},bo={hover:":hover",focus:":focus","focus-within":":focus-within","focus-visible":":focus-visible",active:":active",visited:":visited",target:":target",first:":first-child",last:":last-child",only:":only-child",odd:":nth-child(odd)",even:":nth-child(even)","first-of-type":":first-of-type","last-of-type":":last-of-type","only-of-type":":only-of-type",empty:":empty",disabled:":disabled",enabled:":enabled",checked:":checked",indeterminate:":indeterminate",default:":default",required:":required",optional:":optional",valid:":valid",invalid:":invalid","in-range":":in-range","out-of-range":":out-of-range","placeholder-shown":":placeholder-shown",autofill:":autofill","read-only":":read-only",open:"[open]"},sp={before:"::before",after:"::after",placeholder:"::placeholder",file:"::file-selector-button",marker:"::marker",selection:"::selection","first-line":"::first-line","first-letter":"::first-letter",backdrop:"::backdrop"},np={print:["print",3e5],"motion-reduce":["(prefers-reduced-motion: reduce)",31e4],"motion-safe":["(prefers-reduced-motion: no-preference)",31e4],portrait:["(orientation: portrait)",32e4],landscape:["(orientation: landscape)",32e4],"contrast-more":["(prefers-contrast: more)",33e4],"contrast-less":["(prefers-contrast: less)",33e4]},rp=e=>{let t=i=>parseInt(e[i]??"",10)||0;return(i,o)=>{let s=[],n="",r=[],c=0;for(let u of i){if(bo[u]!==void 0){n+=bo[u];continue}if(sp[u]!==void 0){n+=sp[u];continue}if(e[u]!==void 0){r.push(`(min-width: ${e[u]})`),c=Math.max(c,t(u));continue}if(u.startsWith("max-")&&e[u.slice(4)]!==void 0){let g=u.slice(4);r.push(`(max-width: ${parseInt(e[g]??"",10)-.02}px)`),c=Math.max(c,1e5+(1e5-t(g)));continue}if(np[u]!==void 0){let[g,h]=np[u];r.push(g),c=Math.max(c,h);continue}if(u==="dark"){s.push(":root.dark");continue}if(u==="ltr"||u==="rtl"){s.push(`[dir="${u}"]`);continue}if(u.startsWith("group-")){let g=bo[u.slice(6)];if(g===void 0)return null;s.push(`.group${g}`);continue}if(u.startsWith("peer-")){let g=bo[u.slice(5)];if(g===void 0)return null;s.push(`.peer${g} ~`);continue}if(u.startsWith("aria-")){let g=u.slice(5);g.startsWith("[")&&g.endsWith("]")?n+=`[aria-${_t(g.slice(1,-1))}]`:n+=`[aria-${g}="true"]`;continue}if(u.startsWith("data-")){let g=u.slice(5);g.startsWith("[")&&g.endsWith("]")?n+=`[data-${_t(g.slice(1,-1))}]`:n+=`[data-${g}]`;continue}if(u.startsWith("[")&&u.endsWith("]")){let g=_t(u.slice(1,-1));if(!g.includes("&"))return null;let h=`.${fn(o)}${n}`,y=g.replaceAll("&",h);return{selector:s.length?`${s.join(" ")} ${y}`:y,medias:r,weight:c}}return null}let d=`.${fn(o)}${n}`;return{selector:s.length?`${s.join(" ")} ${d}`:d,medias:r,weight:c}}};var yo=e=>{let t=new Map,i=new Set;for(let n of e){n.keyframes&&i.add(n.keyframes);let r=n.medias.join(" and "),c=t.get(r);c||t.set(r,c={weight:n.weight,rules:[]}),c.weight=Math.max(c.weight,n.weight),c.rules.push(n)}let o=Array.from(t.entries()).sort((n,r)=>n[0]===""?-1:r[0]===""?1:n[1].weight-r[1].weight||(n[0]<r[0]?-1:1)),s=[...Array.from(i).sort()];for(let[n,r]of o){r.rules.sort((d,f)=>d.order-f.order||(d.cls<f.cls?-1:d.cls>f.cls?1:0));let c=r.rules.map(d=>{let f=d.important?d.decls.map(u=>`${u} !important`).join(";"):d.decls.join(";");return`${d.selector}{${f}}`});n===""?s.push(...c):s.push(`@media ${n}{${c.join("")}}`)}return s.join(`
`)};var ch=/^(?:#|rgba?\(|hsla?\(|oklch\(|oklab\(|color-mix\(|var\()/i,vo=e=>typeof e=="string"&&ch.test(e.trim()),hn=(e={})=>{let t={};for(let[i,o]of Object.entries(e?.color??{}))vo(o)&&(t[i]=`var(--color-${i})`);for(let[i,o]of Object.entries(e?.text??{}))i==="color"||t[i]||!vo(o)||(t[i]=`var(--text-${i})`);return t},dh=e=>{let t={};for(let[i,o]of Object.entries(e??{}))typeof o=="string"&&/^[\d.]+(?:rem|px|em)$/.test(o.trim())&&(t[i]=`var(--text-${i})`);return t},Oe=e=>({DEFAULT:`var(--color-${e})`,lighter:`var(--color-${e}-lighter)`,light:`var(--color-${e}-light)`,dark:`var(--color-${e}-dark)`,darker:`var(--color-${e}-darker)`}),ap={default:"var(--text-color)",muted:"var(--text-muted)",inverted:"var(--color-inverse)",canvas:"var(--canvas-background)",surface:Oe("surface"),accent:Oe("accent"),inverse:Oe("inverse"),primary:Oe("primary"),secondary:Oe("secondary"),success:Oe("success"),danger:Oe("danger"),warning:Oe("warning"),info:Oe("info"),hover:"var(--color-hover)",focus:"var(--color-focus)",dim:"var(--border-color)",ide:{sidebar:"var(--ide-sidebar-background, var(--color-inverse))","sidebar-border":"var(--ide-sidebar-border, var(--color-surface))",content:"var(--ide-content-background, var(--color-inverse))"},"on-surface":"var(--color-on-surface)","on-accent":"var(--color-on-accent)","on-inverse":"var(--color-on-inverse)","on-primary":"var(--color-on-primary)","on-secondary":"var(--color-on-secondary)","on-success":"var(--color-on-success)","on-danger":"var(--color-on-danger)","on-warning":"var(--color-on-warning)","on-info":"var(--color-on-info)"},ph={inherit:"inherit",current:"currentColor",transparent:"transparent",black:"#000",white:"#fff"},Se={screens:{sm:"640px",md:"768px",lg:"1024px",xl:"1280px","2xl":"1536px"},colors:{...ph,...ap},textColor:{DEFAULT:"var(--text-color)",bg:"var(--canvas-background)"},backgroundColor:{DEFAULT:"var(--canvas-background)",bg:"var(--canvas-background)"},borderColor:{DEFAULT:"var(--border-color)",bg:"var(--canvas-background)"},spacing:{px:"1px"},fontSize:{xs:["0.75rem","1rem"],sm:["0.875rem","1.25rem"],base:["1rem","1.5rem"],lg:["1.125rem","1.75rem"],xl:["1.25rem","1.75rem"],"2xl":["1.5rem","2rem"],"3xl":["1.875rem","2.25rem"],"4xl":["2.25rem","2.5rem"],"5xl":["3rem","1"],"6xl":["3.75rem","1"],"7xl":["4.5rem","1"],"8xl":["6rem","1"],"9xl":["8rem","1"]},fontWeight:{thin:"var(--font-thin, 100)",extralight:"var(--font-extralight, 200)",light:"var(--font-light, 300)",normal:"var(--font-normal, 400)",medium:"var(--font-medium, 500)",semibold:"var(--font-semibold, 600)",bold:"var(--font-bold, 700)",extrabold:"var(--font-extrabold, 800)",black:"var(--font-black, 900)"},fontFamily:{sans:'ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"',serif:'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',mono:'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace'},borderRadius:{none:"0px",xs:"0.125rem",sm:"0.25rem",DEFAULT:"0.25rem",md:"0.375rem",lg:"0.5rem",xl:"0.75rem","2xl":"1rem","3xl":"1.5rem","4xl":"2rem",full:"9999px"},boxShadow:{sm:"0 1px 2px 0 rgb(0 0 0 / 0.05)",DEFAULT:"0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)",md:"0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",lg:"0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)",xl:"0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)","2xl":"0 25px 50px -12px rgb(0 0 0 / 0.25)",inner:"inset 0 2px 4px 0 rgb(0 0 0 / 0.05)",none:"0 0 #0000"},dropShadow:{sm:"0 1px 1px rgb(0 0 0 / 0.05)",DEFAULT:"0 1px 2px rgb(0 0 0 / 0.1)",md:"0 4px 3px rgb(0 0 0 / 0.07)",lg:"0 10px 8px rgb(0 0 0 / 0.04)",xl:"0 20px 13px rgb(0 0 0 / 0.03)","2xl":"0 25px 25px rgb(0 0 0 / 0.15)",none:"0 0 #0000"},lineHeight:{none:"1",tight:"1.25",snug:"1.375",normal:"1.5",relaxed:"1.625",loose:"2"},letterSpacing:{tighter:"-0.05em",tight:"-0.025em",normal:"0em",wide:"0.025em",wider:"0.05em",widest:"0.1em"},blur:{none:"0",sm:"4px",DEFAULT:"8px",md:"12px",lg:"16px",xl:"24px","2xl":"40px","3xl":"64px"},zIndex:{auto:"auto"},maxWidth:{none:"none",xs:"20rem",sm:"24rem",md:"28rem",lg:"32rem",xl:"36rem","2xl":"42rem","3xl":"48rem","4xl":"56rem","5xl":"64rem","6xl":"72rem","7xl":"80rem",prose:"65ch"},transitionTimingFunction:{DEFAULT:"cubic-bezier(0.4, 0, 0.2, 1)",linear:"linear",in:"cubic-bezier(0.4, 0, 1, 1)",out:"cubic-bezier(0, 0, 0.2, 1)","in-out":"cubic-bezier(0.4, 0, 0.2, 1)"}},Yt=(e,t,i=()=>!0)=>{let o={};for(let[s,n]of Object.entries(e??{}))typeof n=="string"&&i(s,n)&&(o[s]=`var(--${t}-${s})`);return o},uh=e=>{let t={};for(let[i,o]of Object.entries(e))typeof o=="string"&&!i.startsWith("on-")&&!e[`on-${i}`]&&(t[`on-${i}`]=`var(--color-on-${i})`);return t},mh=e=>{let t={};for(let[i,o]of Object.entries(e??{}))typeof o=="string"?t[i]=o:typeof o=="number"&&(t[i]=String(o));return t},Gt=(e={},t={})=>{let i=t.palette===void 0?null:t.palette,o=hn(e),s=hn({color:e?.color}),n=i!==null?{...i,...Se.colors}:{...Se.colors};for(let[r,c]of Object.entries({...o,...uh(s)})){let d=n[r];n[r]=d&&typeof d=="object"?{...d,DEFAULT:c}:c}return{...Se,screens:{...Se.screens,...mh(e?.screens)},colors:n,spacing:{...Se.spacing,...Yt(e?.spacing,"spacing")},borderRadius:{...Se.borderRadius,...Yt(e?.radius,"radius")},boxShadow:{...Se.boxShadow,...Yt(e?.shadow,"shadow")},lineHeight:{...Se.lineHeight,...Yt(e?.leading,"leading")},fontSize:{...Se.fontSize,...dh(e?.text)},fontFamily:{...Se.fontFamily,...Yt(e?.font,"font",(r,c)=>r!=="google"&&r!=="size"&&!/^\d/.test(c)&&!vo(c))}}};var gn=`*,::before,::after{box-sizing:border-box;border-width:0;border-style:solid;border-color:var(--border-color,currentColor)}
::before,::after{--tw-content:''}`;var lp=(e={})=>{let t=e.theme===void 0?Gt():e.theme,i=e.safelist===void 0?[]:e.safelist,o=op(t),s=rp(t.screens),n=new Map,r=f=>{if(n.has(f))return n.get(f)??null;let u=c(f);return n.set(f,u),u},c=f=>{let u=pn(f);if(!u)return null;let g=o.match(u);if(!g)return null;let h=s(u.variants,f);return h?{cls:f,selector:g.childSelector!==null?h.selector+g.childSelector:h.selector,medias:h.medias,weight:h.weight,decls:g.decls,order:g.order,important:u.important,keyframes:g.keyframes===null?void 0:g.keyframes}:null};return{compile:r,generate:(f=[])=>{let u=[],g=[],h=[],y=new Set;for(let I of[...i,...f]){if(y.has(I))continue;y.add(I);let C=r(I);C?(u.push(I),h.push(C)):g.push(I)}return{css:yo(h),matched:u,unknown:g}},stringify:yo,theme:t}};var cp=(e,t={})=>{let i=t.doc??globalThis.document,o=t.raf??(b=>requestAnimationFrame(b)),s=t.preflight??!0,n=new Set,r=[],c=null,d=!1,f=null,u=()=>c||(c=i.querySelector("style[data-tw-runtime]"),c||(c=i.createElement("style"),c.setAttribute("data-tw-runtime",""),i.head.appendChild(c)),c),g=()=>{d=!1;let b=e.stringify(r),P=s?`${gn}
${b}`:b;u().textContent=P},h=()=>{d||(d=!0,o(g))},y=b=>{if(n.has(b))return;n.add(b);let P=e.compile(b);P?(r.push(P),h()):/[:[/]/.test(b)&&/[a-z]/i.test(b)&&!/^[a-z]+\/[a-z.+-]+$/.test(b)&&console.warn(`[tw] unknown class: ${b}`)},I=b=>{for(let P of b)y(P)},C=b=>{if(b.classList)for(let P of b.classList)y(P)},S=b=>{if(C(b),b.querySelectorAll)for(let P of b.querySelectorAll("[class]"))C(P)},p=b=>{for(let P of b)if(P.type==="attributes")C(P.target);else for(let B of P.addedNodes)B.nodeType===1&&S(B)},m={subtree:!0,childList:!0,attributes:!0,attributeFilter:["class"]},M=typeof WeakSet<"u"?new WeakSet:null,L=b=>{!b||M?.has(b)||(M?.add(b),S(b),f?.observe(b,m))};return{start:()=>{typeof MutationObserver<"u"&&(f=new MutationObserver(p)),L(i.documentElement),h()},stop:()=>{f?.disconnect(),f=null},addClasses:I,flush:g,seen:n,unknown:()=>[...n].filter(b=>!e.compile(b))}};var xo=class{runtime=null;start(t){if(this.runtime!==null)return;let i=lp({theme:Gt(t)}),o=cp(i);o.start(),this.runtime=o}stop(){let t=this.runtime;this.runtime=null,t?.stop()}};await In(Gd,{stores:new fo(()=>Od(()=>new Worker(new URL("./worker.js",import.meta.url),{type:"module"}))),utilities:new xo});
