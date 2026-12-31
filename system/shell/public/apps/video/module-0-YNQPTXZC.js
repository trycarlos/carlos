import{A as Ae,B as ft,C as nt,D as za,E as Ne,F as wi,G as Fa,H as xi,I as Gs,J as es,K as it,L as Xs,M as Ve,N as $i,O as ki,P as _i,Q as Si,R as Mi,S as Qs,T as Na,U as Ti,V as Ci,W as P,a as be,b as st,c as Ds,d as Ea,e as Ia,f as Aa,g as Pa,h as Hs,i as Ws,j as Ks,k as bi,l as yi,m as Mt,n as pt,o as mt,p as ja,q as le,r as Tt,s as vi,t as Ra,u as Oa,v as Ys,w as Da,x as La,y as Fe,z as _e}from"./chunk-2QEKGING.js";import{a as Va,b as Me}from"./chunk-KI5VSJ5I.js";import{a as G}from"./chunk-LKNYJB77.js";import{j as Ma,k as Ta,l as Ca}from"./chunk-LDCJY4F7.js";import"./chunk-WNCMXQAI.js";import{$ as ta,A as qr,B as Br,C as Rs,Ca as ma,D as tt,E as ct,Fa as ut,Ga as Zt,Ha as qs,Ia as ga,Ka as ba,La as Bs,Ma as Us,Na as ya,Oa as va,X as ea,a as Mr,aa as sa,b as Ee,ba as na,bb as wa,c as Tr,ca as dt,cb as xa,d as De,da as ge,db as $a,e as Cr,ea as pi,f as Er,fa as Os,fb as St,g as Ir,ga as oa,gb as B,h as Le,ha as mi,i as xs,ia as fi,j as $s,ja as ra,k as ks,l as Qe,m as ze,ma as aa,n as ri,na as la,o as _s,oa as ca,p as Ss,pa as da,q as Ar,r as Ms,ra as ua,s as Ts,t as Pr,ta as hi,u as jr,ua as pa,v as ai,va as Ls,w as Je,wa as zs,x as Rr,xa as Fs,y as Or,z as Dr,za as Ie}from"./chunk-U3YP65EZ.js";import{a as $r,d as l,j as D,m as a,o as Sr,r as re,s as j,t as pe}from"./chunk-DGWJK2GJ.js";import{e as oi,h as Lr,j as zr,o as li,p as Fr,q as Nr,s as Vr,t as ci,u as se}from"./chunk-APE4V3UI.js";import{a as oe,d as ae,e as kr,f as _r}from"./chunk-TNOC6UAQ.js";import{a as ia,d as fa,e as ha,f as Jt,h as Ns,i as Vs,l as _t,n as ka,p as gi,q as _a,r as Sa}from"./chunk-TSOQNNML.js";import{Aa as ui,Ba as kt,Ca as Xr,Da as Qr,Ea as Ps,Fa as Jr,Ga as lt,Ha as js,Ia as Qt,Ja as me,L as Xt,La as Zr,M as Kr,Q as di,aa as et,f as Ur,fa as Cs,ka as Es,ma as ke,n as Hr,o as Ze,r as Wr,ua as $t,wa as Is,xa as Yr,ya as Gr,za as As}from"./chunk-37ZY6SUA.js";import"./chunk-LVRRAJ5F.js";import"./chunk-SQE76S5B.js";var Ei=class{values={};string(t){let s=this.values[t];return typeof s=="string"?s:void 0}flag(t){return this.values[t]===!0}list(t){let s=this.values[t];return Array.isArray(s)?s.filter(n=>typeof n=="string"):[]}},Ii=class{name;host;title;theme;scheme;locale;locales;localized;icons;url;base;prerender;prerenderRenderer;worker;transitions;utilities;focusOnNavigate;stores;root;layout;extensionsOff;profiles;argsSchema;args=new Ei;lifecycle=null;constructor(t){this.name=t.name,this.host=t.host,this.title=t.title,this.theme=t.theme,this.scheme=t.scheme??"system",this.locale=t.locale??"en";let s=t.locales??[];if(this.locales=s.length>0?[...s]:[this.locale],!this.locales.includes(this.locale))throw new Error(`The app's locale "${this.locale}" is not among its locales (${this.locales.join(", ")})`);this.localized=this.locales.length>1,this.icons=t.icons??"lucide",this.url=t.url===void 0?void 0:t.url.replace(/\/+$/,""),this.base=oi(t),this.prerender=t.prerender===!0||typeof t.prerender=="string",this.prerenderRenderer=t.prerender==="markup"||t.prerender==="browser"?t.prerender:void 0,this.worker=t.worker===!0,this.transitions=t.transitions===!0,this.utilities=t.utilities===!0,this.focusOnNavigate=t.focusOnNavigate!==!1;let n={};n.main={};let i=t.stores??{};for(let r of Object.keys(i))n[r]=i[r]??{};this.stores=n,this.root=t.root,this.layout=t.layout,this.extensionsOff=t.extensions?.off??[];let o=t.profiles??{};for(let r of Object.keys(o))if(!/^[a-z][a-z0-9-]*$/.test(r))throw new Error(`The profile name "${r}" is not lower-case letters, digits and dashes starting with a letter`);this.profiles=o,this.argsSchema=t.args??{}}restart(t){return this.lifecycle===null?Promise.reject(new Error("the app is not running")):this.lifecycle.restart(t)}quit(t){return this.lifecycle===null?Promise.reject(new Error("the app is not running")):this.lifecycle.quit(t)}},qa=e=>new Ii(e);var ot=(e,t,s)=>{if(typeof e.addEventListener=="function")return e.start?.(),e.addEventListener(t,s),()=>e.removeEventListener?.(t,s);if(typeof e.on=="function"){let n=e.on(t,s);return typeof n=="function"?n:()=>{}}throw new TypeError("port has no addEventListener or on")};var qp=e=>{if(!(e instanceof Error))return{name:"Error",message:String(e)};let t={name:e.name,message:e.message},n=JSON.parse(JSON.stringify(e)??"{}");if(typeof n=="object"&&n!==null&&!Array.isArray(n)){let i=n;for(let o of Object.keys(i))t[o]=i[o]}return t},Bp=e=>{let t=new Error(e.message);t.name=e.name;for(let s of Object.keys(e))s!=="name"&&s!=="message"&&Reflect.set(t,s,e[s]);return t},Js=e=>e.data,Ba=(e,t)=>({dispose:ot(e,"message",n=>{let i=Js(n);if(typeof i!="object"||i===null)return;let o=i;if(o.kind!=="request"||typeof o.id!="string"||typeof o.name!="string")return;let r=o.id,c=o.name,d=o.payload,u=y=>e.postMessage(y),p=t[c];if(typeof p!="function"){u({kind:"response",id:r,ok:!1,error:{name:"Error",message:"unknown request"}});return}let w={progress:y=>e.postMessage({kind:"progress",id:r,value:y})};Promise.resolve().then(()=>p(d,w)).then(y=>u({kind:"response",id:r,ok:!0,value:y}),y=>u({kind:"response",id:r,ok:!1,error:qp(y)}))})}),Zs=(e,t={})=>{let s=t.timeoutMs??5e3,n=t.idPrefix??"",i=0,o=!1,r=new Map,c=S=>{let M=r.get(S);if(M)return r.delete(S),M.timer!==null&&clearTimeout(M.timer),M},d=ot(e,"message",S=>{let M=Js(S);if(typeof M!="object"||M===null)return;let m=M;if(typeof m.id!="string")return;if(m.kind==="progress"){let h=r.get(m.id);h&&h.onProgress?.(m.value);return}if(m.kind!=="response")return;let f=c(m.id);f&&(m.ok?f.resolve(m.value):f.reject(Bp(m.error??{name:"Error",message:"the request failed"})))}),u=()=>{if(o)return;o=!0;let S=[...r.values()];r.clear();for(let M of S)M.timer!==null&&clearTimeout(M.timer),M.reject(new Error(`rpc: closed with request "${M.name}" in flight`));d()},p=ot(e,"error",u),w=ot(e,"messageerror",u),y=(S,M,m={})=>{if(o)return Promise.reject(new Error(`rpc: request "${S}" sent after close`));let f=`${n}${i++}`,h=m.timeoutMs??s;return new Promise((b,x)=>{let v={name:S,resolve:b,reject:x,timer:null,onProgress:m.onProgress};h>0&&(v.timer=setTimeout(()=>{let g=c(f);g&&g.reject(new Error(`rpc: request "${S}" timed out after ${h}ms`))},h)),r.set(f,v);try{e.postMessage({kind:"request",id:f,name:S,payload:M},m.transfer)}catch(g){let _=c(f);_&&_.reject(g instanceof Error?g:new Error(String(g)))}})},$=(S,M,m={})=>{e.postMessage({kind:"request",id:`${n}${i++}`,name:S,payload:M},m.transfer)},T=()=>{p(),w()};return{request:y,post:$,close:()=>{u(),T()}}},Ct=(e,t)=>{let s=[],n=new Map,i=!1,o=0;for(let c of Object.keys(t)){let d=t[c];d!==void 0&&(n.set(c,d),s.push(d.on(u=>{i||e.postMessage({kind:"event",event:c,value:u})})))}let r=ot(e,"message",c=>{let d=Js(c);if(typeof d!="object"||d===null)return;let u=d;if(u.kind!=="event"||typeof u.event!="string")return;let p=n.get(u.event);if(!p){o++;return}i=!0;try{p.emit(u.value)}finally{i=!1}});return{dispose:()=>{r();for(let c of s)c()},ignored:()=>o}},ts=(e,t,s,n)=>{let i=n.owner,o=[],r=!0;i&&o.push(s.subscribe(d=>{if(r){r=!1;return}e.postMessage({kind:"mirror",signal:t,value:d})}));let c=ot(e,"message",d=>{let u=Js(d);if(typeof u!="object"||u===null)return;let p=u;if(p.signal===t){if(i&&p.kind==="hello"){e.postMessage({kind:"mirror",signal:t,value:s.peek()});return}!i&&p.kind==="mirror"&&(s.value=p.value)}});return o.push(c),i||e.postMessage({kind:"hello",signal:t}),{dispose:()=>{for(let d of o)d()}}};var Up=Object.freeze(["app.paused","app.resumed","bluetooth.disconnected","bluetooth.value","calls.on","capture.state","computer.sessions","heart.rate","library.changed","library.transcribe","live.action","lock.pin","lock.wake","lock.sleep","home.pressed","media.transcode","messages.onSend","page.message","stores.event","assistant.acting","tasks.done","terminal.data","terminal.exit","window.fullscreen","workout.control","workout.sample","workout.state"]);var Ua=new WeakMap,Ha=null,en=(e=3e3)=>new Promise(t=>{let s=Date.now(),n=()=>{let i=globalThis.carlos;if(i!==void 0){let o=Ua.get(i);if(o!==void 0){Ha=o,t(o.carlos);return}let r=Zs(i.port,{idPrefix:"app:"}),c={};for(let y of Up)c[y]=oe();Ct(i.port,c);let d=null,p={present:!0,ready:r.request("app.info",[]).then(y=>(y!==null&&typeof y=="object"&&(d=y),y)),can:y=>d!==null&&Array.isArray(d.capabilities)&&d.capabilities.includes(y),request:(y,$,T)=>r.request(y,$===void 0?[]:$,T),on:(y,$)=>c[y]?.on($)??(()=>{}),port:i.port},w={port:i.port,carlos:p};Ua.set(i,w),Ha=w,t(p)}else Date.now()-s>e?t(null):setTimeout(n,20)};n()});var tn=e=>{let t=parseInt(e.slice(1),16);return[t>>16&255,t>>8&255,t&255]},Hp=e=>"#"+e.map(t=>Math.round(Math.min(255,Math.max(0,t))).toString(16).padStart(2,"0")).join(""),sn=e=>{if(typeof e!="string")return null;let t=e.trim().replace(/^#/,"").toLowerCase();return/^[0-9a-f]{6}$/.test(t)?"#"+t:/^[0-9a-f]{3}$/.test(t)?"#"+[...t].map(s=>s+s).join(""):null},It=(e,t,s)=>{let[n,i]=[tn(e),tn(t)];return Hp(n.map((o,r)=>o*s+i[r]*(1-s)))},At=e=>{let t=o=>{let r=o/255;return r<=.03928?r/12.92:((r+.055)/1.055)**2.4},[s,n,i]=tn(e);return .2126*t(s)+.7152*t(n)+.0722*t(i)},Et=(e,t)=>{let[s,n]=[At(e),At(t)].sort((i,o)=>o-i);return(s+.05)/(n+.05)};var Ai=(e,t,s)=>{for(let n=.5;n<=1;n+=.02){let i=It(e,t,n);if(Et(i,t)>=s)return i}return e},Wa=(e,t)=>{let[s,n,i]=tn(e);return`rgba(${s}, ${n}, ${i}, ${t})`},Wp=Object.freeze({layer:"#2a2320",layerText:"#f3ead8",layerText2:"#b9ad9c",layerQuiet:"#3a322e",layerPrimary:"#f3ead8",onLayerPrimary:"#2a2320"}),Kp=Object.freeze({layer:"#fbf7ef",layerText:"#2a2320",layerText2:"#6b5f57",layerQuiet:"#ece4d6",layerPrimary:"#2a2320",onLayerPrimary:"#fbf7ef"}),Pi=(e,t="calm")=>{let s=e.roles??{},n=s.ground??e.ground??"";if(t==="bold"){let i=s.text??e.ink??"",o=At(n)<.03?s.accent??e.accent??i:i;return{layer:o,layerText:n,layerText2:Ai(n,o,4.5),layerQuiet:It(n,o,.1),layerPrimary:n,onLayerPrimary:o}}return e.scheme==="light"||At(n)>.4?Kp:Wp},Ka=(e,t,s="calm")=>{let{ground:n,ink:i,accent:o,scheme:r}=e,c=p=>It(i,n,p),d=Et(n,o)>=4.5?n:["#ffffff","#000000"].sort((p,w)=>Et(w,o)-Et(p,o))[0],u={ground:n,bar:c(.025),pane:c(.04),surface:c(.06),chrome:c(.09),raised:c(.11),field:It("#000000",n,r==="dark"?.12:.05),hover:c(.14),scrim:Wa(It("#000000",n,.7),.6),text:i,text2:Ai(i,n,4.5),text3:Ai(i,n,3),accent:o,onAccent:d,accentSoft:Wa(o,.2),accentText:Et(o,n)>=4.5?o:i,secure:t.secure,warning:t.warning,danger:t.danger,shadow1:t.shadow1,shadow2:t.shadow2,shadow3:t.shadow3,shadow4:t.shadow4,...e.roles??{}};return{...u,...Pi({...e,roles:u},s)}};var ss=Object.freeze({cobalt:{id:"cobalt",name:"Cobalt",scheme:"dark",ground:"#2457c5",ink:"#f3ead8",accent:"#f3ead8",roles:{ground:"#2457c5",bar:"#295bc5",pane:"#2c5dc6",surface:"#3060c6",chrome:"#3764c7",raised:"#3b67c7",field:"#204dad",hover:"#416cc8",scrim:"rgba(11, 26, 59, 0.6)",text:"#f3ead8",text2:"#dad8d6",text3:"#a4b2d1",accent:"#f3ead8",onAccent:"#2457c5",accentSoft:"rgba(243, 234, 216, 0.2)",accentText:"#f3ead8",secure:"#6fcf97",warning:"#f0a30a",danger:"#e5484d",shadow1:"0 -6px 18px rgba(0, 0, 0, 0.22)",shadow2:"0 22px 60px rgba(0, 0, 0, 0.5), 0 6px 18px rgba(0, 0, 0, 0.25)",shadow3:"0 16px 44px rgba(0, 0, 0, 0.55), 0 4px 12px rgba(0, 0, 0, 0.3)",shadow4:"0 30px 90px rgba(0, 0, 0, 0.6), 0 8px 24px rgba(0, 0, 0, 0.35)",layer:"#2a2320",layerText:"#f3ead8",layerText2:"#b9ad9c",layerQuiet:"#3a322e",layerPrimary:"#f3ead8",onLayerPrimary:"#2a2320"},apps:{cobalt:"#0050ef",emerald:"#008a00",crimson:"#a20025",orange:"#fa6800",magenta:"#d80073",teal:"#00aba9",violet:"#6a00ff",steel:"#4d5b70",amber:"#f0a30a",mauve:"#76608a",cyan:"#1ba1e2",lime:"#60a917",night:"#1e2433"}},palette:{id:"palette",name:"Palette",scheme:"light",ground:"#0abfbc",ink:"#29221f",accent:"#29221f",roles:{ground:"#0abfbc",bar:"#0bbbb8",pane:"#0bb9b6",surface:"#0cb6b3",chrome:"#0db1ae",raised:"#0daeab",field:"#0ab5b3",hover:"#0ea9a6",scrim:"rgba(3, 57, 56, 0.6)",text:"#29221f",text2:"#224542",text3:"#1c6461",accent:"#29221f",onAccent:"#0abfbc",accentSoft:"rgba(41, 34, 31, 0.2)",accentText:"#29221f",secure:"#1f9d55",warning:"#b86e00",danger:"#d1343b",shadow1:"0 -4px 14px rgba(20, 24, 40, 0.08)",shadow2:"0 22px 60px rgba(20, 24, 40, 0.22), 0 6px 18px rgba(20, 24, 40, 0.1)",shadow3:"0 16px 44px rgba(20, 24, 40, 0.24), 0 4px 12px rgba(20, 24, 40, 0.12)",shadow4:"0 30px 90px rgba(20, 24, 40, 0.3), 0 8px 24px rgba(20, 24, 40, 0.14)",layer:"#fbf7ef",layerText:"#2a2320",layerText2:"#6b5f57",layerQuiet:"#ece4d6",layerPrimary:"#2a2320",onLayerPrimary:"#fbf7ef"},apps:{cobalt:"#0abfbc",emerald:"#13747d",crimson:"#f26b78",orange:"#f26b78",magenta:"#13747d",teal:"#13747d",violet:"#29221f",steel:"#13747d",amber:"#f26b78",mauve:"#13747d",cyan:"#0abfbc",lime:"#13747d",night:"#1e2433"}},night:{id:"night",name:"Night",scheme:"dark",ground:"#0c0e15",ink:"#eef0f4",accent:"#2d7dff",roles:{ground:"#0c0e15",bar:"#121419",pane:"#16181f",surface:"#1b1e26",chrome:"#23272f",raised:"#262a35",field:"#101218",hover:"#2b2f39",scrim:"rgba(6, 7, 12, 0.6)",text:"#eef0f4",text2:"#9ca3af",text3:"#6b7280",accent:"#2d7dff",onAccent:"#ffffff",accentSoft:"rgba(45, 125, 255, 0.2)",accentText:"#8fb6ff",secure:"#6fcf97",warning:"#f0a30a",danger:"#e5484d",shadow1:"0 -6px 18px rgba(0, 0, 0, 0.22)",shadow2:"0 22px 60px rgba(0, 0, 0, 0.5), 0 6px 18px rgba(0, 0, 0, 0.25)",shadow3:"0 16px 44px rgba(0, 0, 0, 0.55), 0 4px 12px rgba(0, 0, 0, 0.3)",shadow4:"0 30px 90px rgba(0, 0, 0, 0.6), 0 8px 24px rgba(0, 0, 0, 0.35)",layer:"#2a2320",layerText:"#f3ead8",layerText2:"#b9ad9c",layerQuiet:"#3a322e",layerPrimary:"#f3ead8",onLayerPrimary:"#2a2320"},apps:{cobalt:"#0050ef",emerald:"#008a00",crimson:"#a20025",orange:"#fa6800",magenta:"#d80073",teal:"#00aba9",violet:"#6a00ff",steel:"#4d5b70",amber:"#f0a30a",mauve:"#76608a",cyan:"#1ba1e2",lime:"#60a917",night:"#1e2433"}},day:{id:"day",name:"Day",scheme:"light",ground:"#e6e8ee",ink:"#15171c",accent:"#1f6bf0",roles:{ground:"#e6e8ee",bar:"#f4f5f8",pane:"#eef0f4",surface:"#ffffff",chrome:"#eceef2",raised:"#f5f6f9",field:"#e4e7ec",hover:"#e1e4ea",scrim:"rgba(20, 22, 30, 0.35)",text:"#15171c",text2:"#4b5563",text3:"#8a919c",accent:"#1f6bf0",onAccent:"#ffffff",accentSoft:"rgba(31, 107, 240, 0.14)",accentText:"#1a5ad0",secure:"#1f9d55",warning:"#b86e00",danger:"#d1343b",shadow1:"0 -4px 14px rgba(20, 24, 40, 0.08)",shadow2:"0 22px 60px rgba(20, 24, 40, 0.22), 0 6px 18px rgba(20, 24, 40, 0.1)",shadow3:"0 16px 44px rgba(20, 24, 40, 0.24), 0 4px 12px rgba(20, 24, 40, 0.12)",shadow4:"0 30px 90px rgba(20, 24, 40, 0.3), 0 8px 24px rgba(20, 24, 40, 0.14)",layer:"#fbf7ef",layerText:"#2a2320",layerText2:"#6b5f57",layerQuiet:"#ece4d6",layerPrimary:"#2a2320",onLayerPrimary:"#fbf7ef"},apps:{cobalt:"#0050ef",emerald:"#008a00",crimson:"#a20025",orange:"#fa6800",magenta:"#d80073",teal:"#00aba9",violet:"#6a00ff",steel:"#4d5b70",amber:"#f0a30a",mauve:"#76608a",cyan:"#1ba1e2",lime:"#60a917",night:"#1e2433"}},forest:{id:"forest",name:"Forest",scheme:"dark",ground:"#1f5c45",ink:"#f3ead8",accent:"#f3ead8",roles:{ground:"#1f5c45",bar:"#246049",pane:"#27624b",surface:"#2c654e",chrome:"#326952",raised:"#366c55",field:"#1b513d",hover:"#3d705a",scrim:"rgba(9, 28, 21, 0.6)",text:"#f3ead8",text2:"#c0c8b5",text3:"#91a994",accent:"#f3ead8",onAccent:"#1f5c45",accentSoft:"rgba(243, 234, 216, 0.2)",accentText:"#f3ead8",secure:"#6fcf97",warning:"#f0a30a",danger:"#e5484d",shadow1:"0 -6px 18px rgba(0, 0, 0, 0.22)",shadow2:"0 22px 60px rgba(0, 0, 0, 0.5), 0 6px 18px rgba(0, 0, 0, 0.25)",shadow3:"0 16px 44px rgba(0, 0, 0, 0.55), 0 4px 12px rgba(0, 0, 0, 0.3)",shadow4:"0 30px 90px rgba(0, 0, 0, 0.6), 0 8px 24px rgba(0, 0, 0, 0.35)",layer:"#2a2320",layerText:"#f3ead8",layerText2:"#b9ad9c",layerQuiet:"#3a322e",layerPrimary:"#f3ead8",onLayerPrimary:"#2a2320"},apps:{cobalt:"#0050ef",emerald:"#008a00",crimson:"#a20025",orange:"#fa6800",magenta:"#d80073",teal:"#00aba9",violet:"#6a00ff",steel:"#4d5b70",amber:"#f0a30a",mauve:"#76608a",cyan:"#1ba1e2",lime:"#60a917",night:"#1e2433"}},crimson:{id:"crimson",name:"Crimson",scheme:"dark",ground:"#9e1b32",ink:"#f3ead8",accent:"#f3ead8",roles:{ground:"#9e1b32",bar:"#a02036",pane:"#a12339",surface:"#a3273c",chrome:"#a62e41",raised:"#a73244",field:"#8b182c",hover:"#aa3849",scrim:"rgba(47, 8, 15, 0.6)",text:"#f3ead8",text2:"#e0bcb3",text3:"#cf9392",accent:"#f3ead8",onAccent:"#9e1b32",accentSoft:"rgba(243, 234, 216, 0.2)",accentText:"#f3ead8",secure:"#6fcf97",warning:"#f0a30a",danger:"#e5484d",shadow1:"0 -6px 18px rgba(0, 0, 0, 0.22)",shadow2:"0 22px 60px rgba(0, 0, 0, 0.5), 0 6px 18px rgba(0, 0, 0, 0.25)",shadow3:"0 16px 44px rgba(0, 0, 0, 0.55), 0 4px 12px rgba(0, 0, 0, 0.3)",shadow4:"0 30px 90px rgba(0, 0, 0, 0.6), 0 8px 24px rgba(0, 0, 0, 0.35)",layer:"#2a2320",layerText:"#f3ead8",layerText2:"#b9ad9c",layerQuiet:"#3a322e",layerPrimary:"#f3ead8",onLayerPrimary:"#2a2320"},apps:{cobalt:"#0050ef",emerald:"#008a00",crimson:"#a20025",orange:"#fa6800",magenta:"#d80073",teal:"#00aba9",violet:"#6a00ff",steel:"#4d5b70",amber:"#f0a30a",mauve:"#76608a",cyan:"#1ba1e2",lime:"#60a917",night:"#1e2433"}},graphite:{id:"graphite",name:"Graphite",scheme:"dark",ground:"#3a3f47",ink:"#f3ead8",accent:"#f3ead8",roles:{ground:"#3a3f47",bar:"#3f434b",pane:"#41464d",surface:"#454950",chrome:"#4b4e54",raised:"#4e5257",field:"#33373e",hover:"#54575b",scrim:"rgba(17, 19, 21, 0.6)",text:"#f3ead8",text2:"#ada9a1",text3:"#979590",accent:"#f3ead8",onAccent:"#3a3f47",accentSoft:"rgba(243, 234, 216, 0.2)",accentText:"#f3ead8",secure:"#6fcf97",warning:"#f0a30a",danger:"#e5484d",shadow1:"0 -6px 18px rgba(0, 0, 0, 0.22)",shadow2:"0 22px 60px rgba(0, 0, 0, 0.5), 0 6px 18px rgba(0, 0, 0, 0.25)",shadow3:"0 16px 44px rgba(0, 0, 0, 0.55), 0 4px 12px rgba(0, 0, 0, 0.3)",shadow4:"0 30px 90px rgba(0, 0, 0, 0.6), 0 8px 24px rgba(0, 0, 0, 0.35)",layer:"#2a2320",layerText:"#f3ead8",layerText2:"#b9ad9c",layerQuiet:"#3a322e",layerPrimary:"#f3ead8",onLayerPrimary:"#2a2320"},apps:{cobalt:"#0050ef",emerald:"#008a00",crimson:"#a20025",orange:"#fa6800",magenta:"#d80073",teal:"#00aba9",violet:"#6a00ff",steel:"#4d5b70",amber:"#f0a30a",mauve:"#76608a",cyan:"#1ba1e2",lime:"#60a917",night:"#1e2433"}},plum:{id:"plum",name:"Plum",scheme:"dark",ground:"#5b2a6e",ink:"#f3ead8",accent:"#f3ead8",roles:{ground:"#5b2a6e",bar:"#5f2f71",pane:"#613272",surface:"#643674",chrome:"#693b78",raised:"#6c3f7a",field:"#502561",hover:"#70457d",scrim:"rgba(27, 13, 33, 0.6)",text:"#f3ead8",text2:"#bca5b2",text3:"#a78aa3",accent:"#f3ead8",onAccent:"#5b2a6e",accentSoft:"rgba(243, 234, 216, 0.2)",accentText:"#f3ead8",secure:"#6fcf97",warning:"#f0a30a",danger:"#e5484d",shadow1:"0 -6px 18px rgba(0, 0, 0, 0.22)",shadow2:"0 22px 60px rgba(0, 0, 0, 0.5), 0 6px 18px rgba(0, 0, 0, 0.25)",shadow3:"0 16px 44px rgba(0, 0, 0, 0.55), 0 4px 12px rgba(0, 0, 0, 0.3)",shadow4:"0 30px 90px rgba(0, 0, 0, 0.6), 0 8px 24px rgba(0, 0, 0, 0.35)",layer:"#2a2320",layerText:"#f3ead8",layerText2:"#b9ad9c",layerQuiet:"#3a322e",layerPrimary:"#f3ead8",onLayerPrimary:"#2a2320"},apps:{cobalt:"#0050ef",emerald:"#008a00",crimson:"#a20025",orange:"#fa6800",magenta:"#d80073",teal:"#00aba9",violet:"#6a00ff",steel:"#4d5b70",amber:"#f0a30a",mauve:"#76608a",cyan:"#1ba1e2",lime:"#60a917",night:"#1e2433"}}}),Ya="cobalt";var Ga=Object.freeze({browser:"cobalt",files:"amber",music:"magenta",settings:"steel",terminal:"#0b0e14",notes:"violet",gallery:"emerald",calendar:"crimson",mail:"mauve",messages:"teal",store:"cyan",camera:"orange",tasks:"crimson"});var Yp=(e,t="calm")=>{let s=ss[e.scheme==="dark"?"night":"day"].roles;return Ka(e,{secure:s.secure,warning:s.warning,danger:s.danger,shadow1:s.shadow1,shadow2:s.shadow2,shadow3:s.shadow3,shadow4:s.shadow4},t)},nn=(e,t={})=>{let s=(typeof e=="string"?ss[e]:void 0)??ss[Ya],n=t.layers==="bold"?"bold":"calm",i=sn(t.ground),o=sn(t.ink),r=sn(t.accent);if(i===null&&o===null&&r===null)return{...s,roles:{...s.roles,...Pi(s,n)}};let c={scheme:i===null?s.scheme:At(i)>.35?"light":"dark",ground:i??s.ground,ink:o??s.ink,accent:r??o??s.accent};return{...s,...c,roles:Yp(c,n)}};var on=e=>{let t=e.roles,s=i=>t[i]??"",n=Object.fromEntries(Object.entries(Ga).map(([i,o])=>["app-"+i,e.apps[o]??o]));return{name:"carlos-"+e.id,canvas:{background:s("ground"),backdrop:s("scrim")},text:{color:s("text"),secondary:s("text2"),muted:s("text3"),accent:s("accentText")},color:{primary:s("accent"),"on-primary":s("onAccent"),"primary-soft":s("accentSoft"),bar:s("bar"),pane:s("pane"),surface:s("surface"),chrome:s("chrome"),raised:s("raised"),field:s("field"),hover:s("hover"),layer:s("layer"),"layer-text":s("layerText"),"layer-text-secondary":s("layerText2"),"layer-quiet":s("layerQuiet"),"layer-primary":s("layerPrimary"),"on-layer-primary":s("onLayerPrimary"),success:s("secure"),warning:s("warning"),danger:s("danger"),...e.apps,...n},border:{color:s("hover"),width:"1px"},shadow:{1:s("shadow1"),2:s("shadow2"),3:s("shadow3"),4:s("shadow4"),field:"none",box:s("shadow3")},spacing:{1:"4px",2:"8px",3:"12px",4:"16px",5:"24px",6:"32px",7:"48px",8:"64px"},radius:{field:"0",selector:"0",box:"0"},lc:{switch:{width:"44px",height:"22px",padding:"4px","thumb-size":"14px","border-radius":"0","thumb-border-radius":"0","thumb-shadow":"none","track-background":s("hover"),"checked-track-background":s("accent"),"thumb-background":s("text2"),"thumb-checked-background":"#ffffff"},segmented:{"track-background":s("field"),"border-radius":"0",gap:"0","track-padding":"0","option-padding":"0 12px","option-min-height":"32px","font-size":"13px","line-height":"1.3","font-weight":"400","selected-font-weight":"600",color:s("text2"),"hover-color":s("text"),"hover-background":s("hover"),"selected-background":s("accent"),"selected-color":s("onAccent")},input:{width:"100%",height:"44px","padding-x":"14px","padding-y":"0",background:s("field"),color:s("text"),"border-width":"0","border-radius":"0","font-size":"14px","font-weight":"400","line-height":"1.45","placeholder-color":s("text3"),shadow:"none","focus-shadow":"none","focus-background":s("field"),transition:"none"},search:{background:s("field"),color:s("text"),"border-width":"0","border-radius":"0","icon-color":s("text3"),placeholder:s("text3"),shadow:"none"},button:{"md-height":"32px","md-padding-x":"14px","md-font-size":"13px","line-height":"1.3","font-weight":"400","primary-font-weight":"600","border-radius":"0","border-width":"0",shadow:"none",background:s("hover"),color:s("text"),"default-hover-background":s("chrome"),"primary-background":s("accent"),"primary-border-color":s("accent"),"primary-color":s("onAccent"),"primary-hover-background":"var(--color-primary-light)","primary-hover-border-color":"var(--color-primary-light)","disabled-opacity":"0.4"},slider:{height:"32px","track-h":"4px","thumb-size":"0","thumb-border-width":"0","thumb-shadow":"none","border-radius":"0","thumb-border-radius":"0","fill-color":s("text"),"track-background":s("hover")},"empty-state":{gap:"0",padding:"16px",color:s("text2"),align:"stretch","text-align":"start","desc-size":"13px","desc-opacity":"1","desc-max-width":"none","desc-line-height":"1.3"},"list-row":{gap:"14px",padding:"0 16px",background:"transparent",color:s("text"),"border-width":"0","border-radius":"0","label-size":"14px","label-font-weight":"400","hint-size":"12px","hint-font-weight":"400","hint-color":s("text2"),"meta-size":"12px","meta-font-weight":"400","meta-color":s("text3"),"hover-background":s("hover")},"setting-row":{gap:"24px","min-height":"52px",padding:"14px 20px",background:s("raised"),"border-width":"0","text-gap":"2px","label-color":s("text"),"description-color":s("text2"),"control-gap":"12px"}}}};var Ob=new Map(Object.entries(ss.night.apps).map(([e,t])=>[t.toLowerCase(),e]));var Gp=["app.info","system.battery","system.network","notify","lock.info","lock.lines","lock.glance","lock.unlock","lock.opened","lock.shown","lock.music","lock.music.toggle","lock.music.next","lock.music.previous","lock.workout","lock.workout.control","lock.live","lock.live.action","home.info","home.lines","home.apps","home.music","home.music.toggle","home.music.next","home.music.previous","home.workout","home.workout.control","home.live","home.live.action","home.live.open","home.open","home.arrange","home.search","home.shown","window.setTitle","window.fullscreen","window.keepAwake","games.save","games.load","games.progress","games.progressRead","tile.set","system.vibrate","workout.start","workout.update","workout.pause","workout.resume","workout.lap","workout.end","workout.samples","workout.announce","workout.state","activity.today","activity.days","heart.pick","heart.connect","heart.disconnect","heart.devices","live.set","files.read","files.write","files.stat","media.play","media.queue","media.toggle","media.next","media.previous","media.seek","media.shuffle","media.repeat","music.scan","music.covers","media.pick","media.transcode","library.list","library.search","library.get","library.thumbs","library.update","library.scan","library.transcript","library.transcribe","library.transcribeState","tasks.contribute","tasks.contributed","page.open","page.send","page.close"],Xp=["lock.lines","lock.music","lock.workout","lock.live","lock.glance","lock.theme"],Qp=["home.info","home.lines","home.apps","home.music","home.workout","home.live"],Jp={"lock.music.toggle":"lock.music","lock.music.next":"lock.music","lock.music.previous":"lock.music","home.music.toggle":"home.music","home.music.next":"home.music","home.music.previous":"home.music","lock.workout.control":"lock.workout","home.workout.control":"home.workout","lock.live.action":"lock.live","home.live.action":"home.live"},Xa=()=>{let e=typeof globalThis.innerWidth=="number"?globalThis.innerWidth:0,t=typeof globalThis.innerHeight=="number"?globalThis.innerHeight:0,s=typeof globalThis.matchMedia=="function"?globalThis.matchMedia("(pointer: coarse)").matches:!1,n=e<600?"phone":"desktop",i=e<600?"compact":e<1200?"medium":"expanded";return{mode:n,size:i,width:e,height:t,input:{touch:s,keyboard:!s,pointer:!s}}},Zp={id:"cobalt",name:"Cobalt",ground:"#2457c5",ink:"#f3ead8",inkDim:"#e3dcd4",accent:"#f3ead8",font:"Selawik, sans-serif",fontUrl:""},em=nn("night"),tm={person:{name:"Jane Doe",picture:null},today:{done:3,total:7,next:{title:"Book the flat",time:"16:00",project:{name:"Lisbon trip",color:"#c8553d"}}},projects:[{name:"carlOS",color:"#5b4ee8",open:4,next:"Tasks: the app and Today"},{name:"Lisbon trip",color:"#c8553d",open:5,next:"Book the flat"}],hub:{total:4,apps:[]},weather:{temp:28,icon:"sun",place:"Rio de Janeiro"},wallpaper:"/.carlos/wallpapers/dunes-mist.jpg"},sm=[{kind:"messages",label:"Messages",text:"Ana, Jo\xE3o",detail:"3 new"},{kind:"next",label:"Next",text:"Book the flat",detail:"14:00"},{kind:"weather",label:"Weather",text:"27\xB0 clear",detail:"Rio"},{kind:"playing",label:"Playing",text:"\xC1guas de Mar\xE7o",detail:"Elis & Tom"}],nm={pinned:[{id:"browser",name:"Browser",live:"",mark:{image:"",glyph:"/.carlos/icons/os-app-browser.svg",text:"",color:"#0050ef",ink:!1}},{id:"files",name:"Files",live:"",mark:{image:"",glyph:"/.carlos/icons/os-app-files.svg",text:"",color:"#f0a30a",ink:!1}},{id:"notes",name:"Notes",live:"",mark:{image:"",glyph:"/.carlos/icons/os-app-notes.svg",text:"",color:"#6a00ff",ink:!1}}],others:[{id:"camera",name:"Camera",live:"",mark:{image:"",glyph:"/.carlos/icons/os-app-camera.svg",text:"",color:"#fa6800",ink:!1}},{id:"messages",name:"Messages",live:"6 new",mark:{image:"",glyph:"/.carlos/icons/os-app-messages.svg",text:"",color:"#00aba9",ink:!1}}],dock:[{id:"phone",name:"Phone",live:"1 missed",mark:{image:"",glyph:"/.carlos/icons/os-phone.svg",text:"",color:"#60a917",ink:!1}},{id:"browser",name:"Browser",live:"",mark:{image:"",glyph:"/.carlos/icons/os-globe.svg",text:"",color:"#0050ef",ink:!1}}]},im={present:!0,level:76,charging:"no"},om=e=>{let t=e,s=new Set;return{get value(){return t},set value(n){if(!Object.is(t,n)){t=n;for(let i of[...s])i(t)}},peek:()=>t,subscribe:n=>(s.add(n),n(t),()=>s.delete(n))}},rm=e=>e.startsWith("lock")?"lockscreen":e.startsWith("home")?"home":"light",Qa=({id:e,name:t,kind:s=rm(e),answers:n={}})=>{let i=globalThis;if(i.carlos!==void 0||globalThis.top!==globalThis.self)return null;let r=typeof i.__carlosDev=="object"&&i.__carlosDev!==null?i.__carlosDev:{},c="carlos:game:"+e+":save",d="carlos:game:"+e+":progress",u=new Map,p=A=>{try{let N=globalThis.localStorage?.getItem(A);if(N!==void 0)return N}catch{}return u.get(A)??null},w=(A,N)=>{try{if(globalThis.localStorage!==void 0){globalThis.localStorage.setItem(A,N);return}}catch{}u.set(A,N)},y={id:e,name:t,version:"dev",capabilities:[],window:typeof r.window=="string"?r.window:"dev-window",resumed:r.resumed===!0},$={...Zp},T={layout:"lines",marks:"square"},S={top:44,bottom:62},M={name:"Alan"},m={messages:"names",task:"title",weather:!0,music:!0,live:!0},f=sm.map(A=>({...A})),h=JSON.parse(JSON.stringify(tm)),b=JSON.parse(JSON.stringify(nm)),x={...im},v={online:!0,wifi:!0,cell:!0},g={title:"\xC1guas de Mar\xE7o",artist:"Elis & Tom",playing:!0,position:84,duration:245,at:Date.now()},_=g,R=A=>g.playing?g.position+(A-g.at)/1e3:g.position,k=()=>_===null?null:{...g},I=()=>({theme:{...$},options:{...T},insets:{...S},person:{...M},now:Date.now()}),O={app:"fitness",appName:"Fitness",kind:"run",state:"recording",title:"Run \xB7 5.24 km",figures:[{label:"Time",value:"28:41"},{label:"Pace",value:"5:28 /km"},{label:"Heart",value:"152 bpm"},{label:"Zone",value:"zone 3"}]},z=()=>({...O,figures:O.figures.map(A=>({...A}))}),V=(A,N)=>{let K=Array.isArray(A)?A:[A];return String(K[N])},H=A=>(A==="pause"?O.state="paused":A==="resume"&&(O.state="recording"),z()),W=[{app:"fitness",appName:"Fitness",label:"Moved",text:"6,240 steps \xB7 40 push-ups",action:{id:"count",label:"+20"}}],q=40,C=()=>W.map(A=>A.action===null?{...A}:{...A,action:{...A.action}}),L=(A,N)=>{let K=W[0];return K!==void 0&&K.action!==null&&A==="fitness"&&N==="count"&&(q+=20,K.text="6,240 steps \xB7 "+String(q)+" push-ups"),C()},F=[],J=[{hash:"0123456789abcdef01234567",kind:"image",mime:"image/png",name:"dunes.png",title:"Dunes",tags:["desert"],width:1024,height:768,added:17e11,notes:"",hasTranscript:!1,url:"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="},{hash:"89abcdef0123456789abcdef",kind:"audio",mime:"audio/mpeg",name:"field-recording.mp3",title:"Field recording",tags:["sound"],duration:84e3,added:169999e7,notes:"",hasTranscript:!0,url:"data:audio/mpeg;base64,"}],ie=A=>({...A,tags:[...A.tags]}),ce=A=>({...ie(A),paths:[A.name],missing:!1}),Xe=[],$e=A=>{let N=Array.isArray(A)?A[0]:A;return typeof N=="object"&&N!==null&&!Array.isArray(N)?N:{}},He=new Map,Wt=A=>{if(typeof A!="string")throw new Error("nothing to write");let N=atob(A),K=new Uint8Array(N.length);for(let Z=0;Z<N.length;Z+=1)K[Z]=N.charCodeAt(Z);return K},Dp=A=>{let N="";for(let K of A)N+=String.fromCharCode(K);return btoa(N)};He.set("Videos/Projects/demo/project.json",new TextEncoder().encode(JSON.stringify({format:"studio/0.1",title:"Demo project",tracks:[]},null,2)+`
`)),He.set("Videos/Projects/demo/notes.md",new TextEncoder().encode(`# Demo project
`));let Lp={"app.info":()=>({...y}),"system.battery":()=>({...x}),"system.network":()=>({...v}),notify:()=>null,"lock.info":()=>({theme:{...$},privacy:{...m},options:{},pinRequired:!1,now:Date.now()}),"lock.lines":()=>f,"lock.glance":()=>h,"lock.unlock":()=>"open","lock.opened":()=>null,"lock.shown":()=>null,"lock.music":()=>k(),"lock.music.toggle":()=>{let A=Date.now();return Object.assign(g,{position:R(A),at:A,playing:!g.playing}),k()},"lock.music.next":()=>k(),"lock.music.previous":()=>k(),"lock.workout":()=>z(),"lock.workout.control":A=>H(V(A,0)),"lock.live":()=>C(),"lock.live.action":A=>L(V(A,0),V(A,1)),"home.info":()=>I(),"home.lines":()=>f,"home.apps":()=>b,"home.music":()=>k(),"home.music.toggle":()=>{let A=Date.now();return Object.assign(g,{position:R(A),at:A,playing:!g.playing}),k()},"home.music.next":()=>k(),"home.music.previous":()=>k(),"home.workout":()=>z(),"home.workout.control":A=>H(V(A,0)),"home.live":()=>C(),"home.live.action":A=>L(V(A,0),V(A,1)),"home.live.open":()=>null,"home.open":()=>null,"home.search":()=>null,"home.shown":()=>null,"window.setTitle":A=>(typeof document<"u"&&(document.title=String(A)),null),"window.fullscreen":()=>!0,"window.keepAwake":()=>!0,"games.save":A=>(w(c,JSON.stringify(A)),!0),"games.load":()=>{let A=p(c);if(A===null)return null;try{return{data:JSON.parse(A),intact:!0}}catch{return null}},"games.progress":A=>(w(d,JSON.stringify(A)),!0),"games.progressRead":()=>{let A=p(d);if(A===null)return null;try{return{progress:JSON.parse(A),intact:!0}}catch{return null}},"tile.set":()=>!0,"system.vibrate":A=>{let N={tap:10,drop:30,win:80},K=globalThis.navigator;return typeof K?.vibrate=="function"&&K.vibrate(N[String(A)]??10),!0},"workout.start":()=>({id:"dev-workout-1"}),"workout.update":()=>!0,"workout.pause":()=>!0,"workout.resume":()=>!0,"workout.lap":()=>!0,"workout.end":()=>!0,"workout.samples":()=>[],"workout.announce":()=>!0,"workout.state":()=>null,"activity.today":()=>({available:!0,steps:6240,activeMinutes:32,byHour:[0,0,0,0,0,0,40,210,780,420,160,380,620,540,310,260,430,690,750,410,150,90,0,0]}),"activity.days":()=>[],"heart.pick":()=>({device:{id:"C8:1F:2A:3B:4C:5D",name:"Polar H10"}}),"heart.connect":()=>({ok:!0,reason:""}),"heart.disconnect":()=>!0,"heart.devices":()=>[],"live.set":()=>!0,"files.read":A=>{let N=$e(A),K=String(N.path??""),Z=He.get(K);if(Z===void 0)throw new Error("no such file");return N.as==="bytes"?{data:Dp(Z)}:{text:new TextDecoder().decode(Z)}},"files.write":A=>{let N=$e(A),K=String(N.path??""),Z=typeof N.text=="string"?new TextEncoder().encode(N.text):Wt(N.data);return He.set(K,Z),!0},"files.stat":A=>{let N=String($e(A).path??""),K=He.get(N);return K===void 0?N.length===0||N.endsWith("/Projects")||N.endsWith("/demo")?{kind:"folder",size:0,mtime:Date.now()}:null:{kind:"file",size:K.length,mtime:Date.now()}},"media.pick":()=>({items:J.slice(0,2).map(ie)}),"media.transcode":A=>{let N=$e(A),K=String(N.path??""),Z=typeof N.to=="string"?N.to:K.replace(/\.[^./]+$/,"")+"-aac.mp4";return setTimeout(()=>xt["media.transcode"].emit({input:K,output:Z,pct:100,state:"done"}),0),{path:Z}},"library.list":()=>({items:J.map(ie),total:J.length}),"library.search":A=>{let N=String($e(A).query??"").toLowerCase();return J.filter(K=>K.title.toLowerCase().includes(N)||K.name.toLowerCase().includes(N)).map(ie)},"library.get":A=>{let N=$e(A),K=typeof N.path=="string"?N.path.split("/").pop()??"":"",Z=K.length>0?J.find(We=>We.name===K):J.find(We=>We.hash===String(N.hash??""));return Z===void 0?null:ce(Z)},"library.thumbs":()=>({thumbs:[]}),"library.update":A=>{let N=$e(A),K=J.find(Z=>Z.hash===String(N.hash??""));if(K===void 0)throw new Error("no such asset");return typeof N.title=="string"&&(K.title=N.title),Array.isArray(N.tags)&&(K.tags=N.tags.map(String)),typeof N.notes=="string"&&(K.notes=N.notes),ce(K)},"library.scan":()=>({added:0,removed:0,changed:0}),"library.transcript":A=>{let N=String($e(A).hash??""),K=J.find(Z=>Z.hash===N);return K!==void 0&&K.hasTranscript?{text:"A field recording."}:null},"library.transcribe":A=>{let N=String($e(A).hash??"");if(J.find(Vp=>Vp.hash===N)===void 0)throw new Error("no such asset");let Z="dev-transcribe-"+String(Xe.length+1),We={id:Z,hash:N,state:"done",pct:100};return Xe.push(We),setTimeout(()=>xt["library.transcribe"].emit({...We}),0),{id:Z}},"library.transcribeState":()=>({available:!0,engine:"parakeet",model:"ggml-parakeet-tdt-0.6b-v3-q4_0.bin",jobs:Xe.map(A=>({...A}))}),"tasks.contribute":A=>{let N=$e(A).tasks;return F=Array.isArray(N)?N.filter(K=>typeof K=="object"&&K!==null).map(K=>({...K})):[],!0},"tasks.contributed":()=>({tasks:F.map(A=>({...A}))})},yr=s==="home"?Qp:s==="lockscreen"?Xp:["system.battery","system.theme","system.window","media.now","media.status","music.reading"],Kt={},zp={"lock.theme":$,"lock.lines":f,"lock.music":k(),"lock.workout":z(),"lock.live":C(),"lock.glance":h,"home.info":I(),"home.lines":f,"home.apps":b,"home.music":k(),"home.workout":z(),"home.live":C(),"system.battery":x,"system.theme":em,"system.window":Xa(),"media.now":null,"media.status":{state:"idle",trackId:"",problem:""},"music.reading":null};for(let A of yr){let N=n[A];Kt[A]=om(N===void 0?zp[A]:N())}let vr={};for(let A of Gp){let N=n[A]??Lp[A];vr[A]=(...K)=>{console.info("carlos (dev):",A);let Z=N===void 0?null:N(...K),We=Kt[Jp[A]??A];return We!==void 0&&(We.value=Z),Z}}let xt={"lock.pin":oe(),"lock.wake":oe(),"lock.sleep":oe(),"home.pressed":oe(),"app.paused":oe(),"app.resumed":oe(),"library.changed":oe(),"library.transcribe":oe(),"media.transcode":oe(),"tasks.done":oe(),"assistant.acting":oe(),"window.fullscreen":oe()},wr=new MessageChannel,Yt=wr.port1,ws=wr.port2,Gt=[Ba(Yt,vr)];for(let A of yr){let N=Kt[A];N!==void 0&&Gt.push(ts(Yt,A,N,{owner:!0}))}if(typeof globalThis.addEventListener=="function"){let A=()=>{let N=Kt["system.window"];N!==void 0&&(N.value=Xa())};globalThis.addEventListener("resize",A),Gt.push({dispose:()=>globalThis.removeEventListener("resize",A)})}if(typeof document<"u"&&typeof document.addEventListener=="function"){let A=()=>xt[document.visibilityState==="hidden"?"app.paused":"app.resumed"].emit(null);document.addEventListener("visibilitychange",A),Gt.push({dispose:()=>document.removeEventListener("visibilitychange",A)})}Gt.push(Ct(Yt,xt));let ii=Zs(ws,{idPrefix:"dev:"}),Fp=ii.request("app.info",[]);i.carlos={present:!0,ready:Fp,can:()=>!0,request:(A,N)=>ii.request(A,N===void 0?[]:N),on:(A,N)=>xt[A]?.on(N)??(()=>{}),port:ws};let xr=(A,N)=>{let K=Kt[A];K!==void 0?K.value=N:xt[A]?.emit(N),A==="lock.theme"&&Object.assign($,N)},Np=()=>{for(let A of Gt)try{A.dispose()}catch{}ii.close(),typeof Yt.close=="function"&&Yt.close(),typeof ws.close=="function"&&ws.close(),Reflect.get(globalThis,"carlos")===i.carlos&&Reflect.deleteProperty(globalThis,"carlos")};return Reflect.set(globalThis,"__dev",{emit:xr}),{emit:xr,close:Np}};var am=Object.freeze([{id:"selawik",name:"Selawik",family:"Selawik",faces:[{file:"selawkl.ttf",weight:"300"},{file:"selawksl.ttf",weight:"350"},{file:"selawk.ttf",weight:"400"},{file:"selawksb.ttf",weight:"600"},{file:"selawkb.ttf",weight:"700"}]},{id:"geist",name:"Geist",family:"Geist",faces:[{file:"geist.ttf",weight:"100 900"}]},{id:"sora",name:"Sora",family:"Sora",faces:[{file:"sora.ttf",weight:"100 900"}]},{id:"bricolage",name:"Bricolage Grotesque",family:"Bricolage Grotesque",faces:[{file:"bricolagegrotesque.ttf",weight:"200 800"}]},{id:"outfit",name:"Outfit",family:"Outfit",faces:[{file:"outfit.ttf",weight:"100 900"}]},{id:"ubuntu-sans",name:"Ubuntu Sans",family:"Ubuntu Sans",faces:[{file:"ubuntusans.ttf",weight:"100 800"}]}]),lm=Object.freeze([{id:"cascadia-code",name:"Cascadia Code",family:"Cascadia Code",faces:[{file:"cascadiacode.woff2",weight:"200 700"}]},{id:"annotation-mono",name:"Annotation Mono",family:"Annotation Mono",faces:[{file:"annotationmono.ttf",weight:"100 1000"}]},{id:"dm-mono",name:"DM Mono",family:"DM Mono",faces:[{file:"dmmono-regular.ttf",weight:"400"},{file:"dmmono-medium.ttf",weight:"500"}]},{id:"syne-mono",name:"Syne Mono",family:"Syne Mono",faces:[{file:"synemono.ttf",weight:"400"}]},{id:"ubuntu-sans-mono",name:"Ubuntu Sans Mono",family:"Ubuntu Sans Mono",faces:[{file:"ubuntusansmono.ttf",weight:"400 700"}]}]),cm='"Segoe UI", "Noto Sans", "DejaVu Sans", sans-serif',dm='"DejaVu Sans Mono", "Noto Sans Mono", monospace',Ja=e=>'"'+e+'", '+cm,Za=e=>'"'+e+'", '+dm,Vb=Object.freeze(Object.fromEntries([...am,...lm].map(e=>[e.id,Object.freeze({family:e.family,faces:Object.freeze(e.faces.map(t=>Object.freeze({...t})))})])));var el=e=>{if(typeof e!="object"||e===null)return!1;let t=e;return(t.scheme==="dark"||t.scheme==="light")&&typeof t.roles=="object"&&t.roles!==null},um=e=>on(e),pm=e=>{if(typeof e!="object"||e===null)return!1;let t=e,s=n=>{if(typeof n!="object"||n===null)return!1;let i=n;return typeof i.family=="string"&&Array.isArray(i.faces)&&i.faces.every(o=>typeof o=="object"&&o!==null&&typeof Reflect.get(o,"file")=="string"&&typeof Reflect.get(o,"weight")=="string")};return s(t.text)&&s(t.mono)},mm=e=>{let t=n=>n.endsWith(".woff2")?"woff2":n.endsWith(".otf")?"opentype":"truetype",s=n=>n.faces.map(i=>["@font-face {",`  font-family: "${n.family}";`,"  font-style: normal;",`  font-weight: ${i.weight};`,"  font-display: block;",`  src: url("/.carlos/fonts/${i.file}") format("${t(i.file)}");`,"}"].join(`
`)).join(`
`);return s(e.text)+`
`+s(e.mono)},fm=(e,t=globalThis.document)=>{if(!el(e)||!pm(e.fonts)||t===void 0)return;let s=e.fonts,n=t.documentElement;n!==void 0&&(n.style.setProperty("--font-family-base",Ja(s.text.family)),n.style.setProperty("--font-mono",Za(s.mono.family)));let i=t.head;if(i==null)return;let o=t.getElementById("carlos-fonts");o===null&&(o=t.createElement("style"),o.id="carlos-fonts",i.appendChild(o)),o.textContent=mm(s)},tl=e=>{let t=ae(null),s=()=>{let u=t.value;if(!el(u))return;Tr(um(u)),Cr(u.scheme);let p=globalThis.document?.documentElement;p!==void 0&&(p.dataset.scheme=u.scheme,p.dataset.colors=u.id),fm(u)},n=_r(s),i=()=>{},o=globalThis.document,r=globalThis.MutationObserver;if(o!==void 0&&typeof r=="function"){let u=!1,p=null,w=null;i=()=>{u=!0,p?.disconnect(),p=null,w!==null&&(o.removeEventListener?.("DOMContentLoaded",w),w=null)};let y=()=>{if(u)return;let $=o.body;$!=null&&(p=new r(T=>{u||!T.some(M=>Array.from(M.addedNodes??[]).some(m=>typeof m=="object"&&m!==null&&m.nodeType===1))||(s(),i())}),p.observe($,{childList:!0}))};o.body!==null&&o.body!==void 0?y():typeof o.addEventListener=="function"&&(w=()=>{w=null,y()},o.addEventListener("DOMContentLoaded",w,{once:!0}))}let c=!1;o!==void 0&&o.readyState!=="complete"&&(c=!0,globalThis.addEventListener("load",s,{once:!0}));let d=ts(e.port,"system.theme",t,{owner:!1});return()=>{n.dispose(),i(),c&&globalThis.removeEventListener("load",s),d.dispose()}};var ji=e=>e.replace(/\/+$/,""),sl={png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",webp:"image/webp",avif:"image/avif",gif:"image/gif",svg:"image/svg+xml",mp4:"video/mp4",webm:"video/webm",mov:"video/quicktime",m4v:"video/x-m4v",mkv:"video/x-matroska",wav:"audio/wav",mp3:"audio/mpeg",aac:"audio/aac",ogg:"audio/ogg",flac:"audio/flac",m4a:"audio/mp4",opus:"audio/opus"},nl=e=>["png","jpg","jpeg","webp","avif","gif","svg"].includes(e)?"image":["mp4","webm","mov","m4v","mkv"].includes(e)?"video":["wav","mp3","aac","ogg","flac","m4a","opus"].includes(e)?"audio":"other",ns=class{entries=new Map;async read(t){let s=this.entries.get(t);return s===void 0?null:typeof s=="string"?s:await s.text()}async readBlob(t){let s=this.entries.get(t);return s===void 0?null:typeof s=="string"?new Blob([s]):s}async write(t,s){this.entries.set(t,s)}async delete(t){let s=`${ji(t)}/`;for(let n of[...this.entries.keys()])(n===t||n.startsWith(s))&&this.entries.delete(n)}async list(t){let s=ji(t),n=s===""?"":`${s}/`,i=new Set;for(let r of this.entries.keys()){if(!r.startsWith(n))continue;let c=r.slice(n.length),d=c.indexOf("/");i.add(d<0?c:c.slice(0,d))}let o=[];for(let r of[...i].sort()){let c=`${s}/${r}`,d=this.entries.get(c);o.push({path:c,name:r,kind:d===void 0?"dir":"file",size:typeof d=="string"?d.length:d?.size??0,modified:0})}return o}async exists(t){if(this.entries.has(t))return!0;let s=`${ji(t)}/`;for(let n of this.entries.keys())if(n.startsWith(s))return!0;return!1}};var il=e=>/\.([a-z0-9]+)$/i.exec(e)?.[1]?.toLowerCase()??"bin",hm=async e=>{let t=await crypto.subtle.digest("SHA-256",e);return[...new Uint8Array(t)].map(s=>s.toString(16).padStart(2,"0")).join("").slice(0,24)},rn=class{constructor(t,s){this.files=t,this.root=s}prefix(t){return`${this.root}/media/_library/${t}`}async importToLibrary(t){let s=il(t.name??""),n=await hm(await t.arrayBuffer()),i=`${this.prefix(n)}.${s}`;return await this.files.exists(i)||await this.files.write(i,t),await this.files.write(`${this.prefix(n)}.md`,JSON.stringify({type:"asset",hash:n,ext:s,kind:nl(s),mimeType:t.type||sl[s]||"application/octet-stream",size:t.size,name:t.name??""},null,2)),`file:///media/_library/${n}.${s}`}libraryHashFromUri(t){let s=/^file:\/\/\/media\/_library\/([a-f0-9]+)\.[a-z0-9]+$/i.exec(t);return s?s[1]:null}newHashSource(t){return this.libraryHashFromUri(t)??t}async mediaItems(){let t=await this.files.list(`${this.root}/media/_library`),s=[];for(let n of t){if(n.kind!=="file"||/\.(md|json)$/i.test(n.name))continue;let[i]=n.name.split("."),o=il(n.name);s.push({uri:`file:///media/_library/${n.name}`,hash:i,name:n.name,title:n.name,kind:nl(o),ext:o,size:n.size,mimeType:sl[o]||"application/octet-stream"})}return s}async readTranscript(t){let s=this.newHashSource(t),n=await this.files.read(`${this.prefix(s)}.transcript.json`);if(n===null)return null;try{return JSON.parse(n)}catch{return null}}async removeFromLibrary(t){let s=this.newHashSource(t);if(s==="")return 0;let n=`${s}.`,i=await this.files.list(`${this.root}/media/_library`).catch(()=>[]),o=0;for(let r of i)r.name.startsWith(n)&&(await this.files.delete(r.path),o+=1);return o}importerFor(t){return null}async runImporter(){return null}};var an=12e4,ht=8*1024*1024,gm=()=>[...crypto.getRandomValues(new Uint8Array(8))].map(e=>e.toString(16).padStart(2,"0")).join(""),de=e=>typeof e=="object"&&e!==null&&!Array.isArray(e)?e:{},ue=e=>typeof e=="string"?e:"",Pt=e=>/\.([a-z0-9]+)$/i.exec(e)?.[1]?.toLowerCase()??"bin",ol=e=>{let t="";for(let s of e)t+=String.fromCharCode(s);return btoa(t)},ln=e=>{let t=atob(e),s=new Uint8Array(t.length);for(let n=0;n<t.length;n+=1)s[n]=t.charCodeAt(n);return s},rl=async e=>{try{let s=de(await e.ready).served;return typeof s=="number"?s:0}catch{return 0}},cn=(e,t)=>{try{return e.can(t)}catch{return!1}},al=e=>({async read(t){try{let s=de(await e.request("files.read",[{path:t,as:"text"}]));return typeof s.text=="string"?s.text:null}catch{return null}},async readBlob(t){try{let s=de(await e.request("files.stat",[{path:t}])),n=typeof s.size=="number"?s.size:0;if(n>ht){let c=[];for(let d=0;d<n;d+=ht){let u=de(await e.request("files.read",[{path:t,as:"bytes",range:{offset:d,length:ht}}],{timeoutMs:an}));c.push(ln(ue(u.data)).buffer)}return new Blob(c,{type:ut(Pt(t))})}let i=de(await e.request("files.read",[{path:t,as:"bytes"}],{timeoutMs:an})),o=ue(i.data);if(o==="")return null;let r=ln(o);return new Blob([r.buffer],{type:ut(Pt(t))})}catch{return null}},async write(t,s){if(typeof s=="string")await e.request("files.write",[{path:t,text:s}]);else if(s.size<=ht)await e.request("files.write",[{path:t,data:ol(new Uint8Array(await s.arrayBuffer()))}],{timeoutMs:an});else{let n=gm(),i=Math.ceil(s.size/ht);for(let o=0;o<i;o+=1){let r=s.slice(o*ht,(o+1)*ht),c=ol(new Uint8Array(await r.arrayBuffer()));await e.request("files.write",[{path:t,data:c,part:{id:n,index:o,last:o===i-1}}],{timeoutMs:an})}}},async delete(t){await e.request("files.remove",[t])},async list(t){let s;try{s=de(await e.request("files.list",[t]))}catch(i){if(i instanceof Error&&i.message.includes("no such folder"))return[];throw i}return(Array.isArray(s.entries)?s.entries:[]).map(i=>{let o=de(i),r=ue(o.name),c=o.kind==="folder";return{path:`${t.replace(/\/+$/,"")}/${r}`,name:r,kind:c?"dir":"file",size:typeof o.size=="number"?o.size:0,modified:typeof o.modified=="number"?o.modified:0}})},async exists(t){try{return await e.request("files.stat",[{path:t}])!==null}catch{return!1}}});var bm=["project.json","timeline.json","assets/photo.png"],ym=async e=>{let t=await fetch(e);if(!t.ok)throw new Error(`The seed file ${e} answered ${String(t.status)}`);return await t.text()},vm=async e=>{let t=await fetch(e);if(!t.ok)throw new Error(`The seed file ${e} answered ${String(t.status)}`);return await t.blob()},wm=async e=>{let t=[new URL(`./seed/${e}/`,import.meta.url)];typeof location<"u"&&t.push(new URL(`/seed/${e}/`,location.href)),t.push(new URL(`../../public/seed/${e}/`,import.meta.url));for(let s of t)try{if((await fetch(new URL("project.json",s),{method:"HEAD"})).ok)return s}catch{}return t[0]},ll=async(e,t,s="demo")=>{let n=await wm(s);for(let i of bm){let o=new URL(i,n).href;await e.write(`${t}/Projects/${s}/${i}`,i.endsWith(".png")?await vm(o):await ym(o))}};var xm=4e3,dn=ae(null),is=null,cl=(e,t=xm)=>{if(is!==null&&clearTimeout(is),is=null,dn.value=e,e===null)return;let s=setTimeout(()=>{is=null,dn.value=null},t);typeof s=="object"&&s!==null&&"unref"in s&&typeof s.unref=="function"&&s.unref(),is=s};var dl=(e,t,s)=>{let n=nt(e),i=Number(e.in)||0;e.type==="audio"?(t.in=i+s*n,e.out==null&&(t.out=Number(t.in)+ft(t)*n)):(e.type==="video"||e.in!=null||e.out!=null)&&(t.in=i+s*n)},ul=(e,t,s)=>{let n=nt(e),i=Number(e.in)||0;e.type==="audio"?(t.in=i,t.out=i+s*n):e.out!=null&&(t.out=i+s*n)},$m=(e,t,s,n,i)=>{let o=Number(e.start)||0,r=ft(e),c=o+r,d=o<t?o:o<s?t:o-n,u=c<=t?c:c<=s?t:c-n;if(u<=d)return[];let p=Array.isArray(e.pages)?e.pages:[],w=[];for(let $ of p){let T=[];for(let S of $.words||[]){let M=o+S.start,m=o+S.end;if(m>t&&M<s)continue;let f=M>=s?M-n:M,h=m>=s?m-n:m;T.push({...S,start:f-d,end:h-d})}T.length&&w.push({...$,start:T[0].start,end:T[T.length-1].end,words:T})}if(!w.length)return[];let y=Ve(e);return y.id=e.id||wi(i,"captions"),y.start=d,y.duration=u-d,y.pages=w,y.source&&(y.source={...y.source,windowMs:u-d}),[y]},km=(e,t,s)=>{let n=s-t,i=structuredClone(e),o=Fa(i),r=[];for(let c of za(i)){let d=String(c.type||"");if(d==="group"){r.push(c);continue}let u=Number(c.start)||0,p=ft(c),w=u+p;if(w<=t){r.push(c);continue}if(u>=s){r.push({...c,start:u-n});continue}if(!(u>=t&&w<=s)){if(d==="captions"){r.push(...$m(c,t,s,n,o));continue}if(u<t&&w>s){let y=t-u,$=w-s,T=Ve(c),S=Ve(c);S.duration=y,ul(T,S,y);let M=Ve(c);M.id=wi(o,String(c.id||"clip")),M.start=t,M.duration=$,dl(T,M,s-u),r.push(S,M);continue}if(u<t&&w<=s){let y=t-u;if(y<=0)continue;let $=Ve(c);$.duration=y,ul(c,$,y),r.push($);continue}if(u>=t&&u<s&&w>s){let y=w-s;if(y<=0)continue;let $=Ve(c);$.start=t,$.duration=y,dl(c,$,s-u),r.push($);continue}r.push(c)}}return r},un=(e,t)=>{let s=Fe(e,"cutRange");if(!t||typeof t!="object")throw new Error("cutRange: range must have startMs and endMs");let n=it("cutRange",t.startMs,"startMs"),i=es("cutRange",t.endMs,"endMs");if(i<=n)throw new Error("cutRange: endMs must be greater than startMs");let o=Ae(s);if(o<=0)throw new Error("cutRange: the timeline has no duration to cut");if(n>=o)throw new Error(`cutRange: startMs (${n}) must be before the timeline's end (${o})`);let r=Math.min(i,o),c=r-n;if(c<=0)throw new Error("cutRange: the range is empty inside the timeline");let d=structuredClone(s);d.layers=km(d,n,r);let u=Math.max(0,o-c);return d.meta={...d.meta,duration:u},Array.isArray(d.markers)&&(d.markers=d.markers.filter(p=>!(p.ms>=n&&p.ms<r)).map(p=>p.ms>=r?{...p,ms:p.ms-c}:p)),{timeline:d,summary:{removedMs:c,before:o,after:u}}},_m=(e,t,s)=>{let n=Number(t.start)||0;if(!La(n))throw new Error("wordsToRanges: clip must have a numeric start");let i=Number(t.in)||0,o=nt(t),r=[...new Set(s.filter(u=>Number.isInteger(u)&&u>=0&&u<e.words.length))].sort((u,p)=>u-p),c=[],d=-2;for(let u of r){let p=e.words[u],w=n+(p.start*1e3-i)/o,y=n+(p.end*1e3-i)/o;if(y<=0||(w=Math.round(Math.max(0,w)),y=Math.round(y),y<=w))continue;let $=c[c.length-1];$&&(u===d+1||w<=$.endMs)?$.endMs=Math.max($.endMs,y):c.push({startMs:w,endMs:y,index:u}),d=u}return c.map(({startMs:u,endMs:p})=>({startMs:u,endMs:p}))},gt=(e,t,s)=>{let n=_e(e,"wordsToRanges");if(!t||typeof t!="object")throw new Error("wordsToRanges: clip must be an object with a start");if(!s||typeof s!="object")throw new Error("wordsToRanges: range must have from and to");let i=n.words.length;if(!Number.isInteger(s.from)||!Number.isInteger(s.to))throw new Error("wordsToRanges: from and to must be integer word indexes");if(s.from<0||s.to<0||s.from>=i||s.to>=i)throw new Error(`wordsToRanges: word indexes must be between 0 and ${Math.max(0,i-1)}`);if(s.from>s.to)throw new Error("wordsToRanges: from must not be after to");let o=t,r=[];for(let c=s.from;c<=s.to;c+=1)r.push(c);return _m(n,o,r)},os=(e,t)=>{let s=Ae(e),n=Xs(t),i=e,o=0;for(let r=n.length-1;r>=0;r-=1){let c=un(i,n[r]);i=c.timeline,o+=c.summary.removedMs}return{timeline:i,summary:{removedMs:o,before:s,after:Ae(i)}}},Ri=(e,t)=>{let s=Fe(e,"cutWords");if(!t||typeof t!="object")throw new Error("cutWords: options must include clipId, transcript, from and to");let n=Ne(s,t.clipId,"cutWords"),i=_e(t.transcript,"cutWords"),o=gt(i,n,{from:t.from,to:t.to});if(!o.length)throw new Error("cutWords: no transcript words in that range fall inside the clip");let r=os(s,o),c=i.words.slice(t.from,t.to+1).map(d=>d.text);return{timeline:r.timeline,summary:{...r.summary,words:c}}};var Sm=new Set(["um","uh","erm","hmm"]),Mm=new Set(["h\xE3","ahn","\xE9","n\xE9","tipo"]),Tm=e=>e.toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu,""),Cm=(e,t)=>{let s=e==null?"en":String(e).toLocaleLowerCase();if(s.startsWith("pt"))return"pt";if(s.startsWith("en"))return"en";throw new Error(`${t}: language "${String(e)}" is not supported (use "en" or "pt")`)},Em=(e,t)=>t==="pt"?Mm.has(e):Sm.has(e),pl=(e,t={})=>{let s=_e(e,"findFillers");if(!t||typeof t!="object")throw new Error("findFillers: options must include language");let n=Cm(t.language,"findFillers"),i=[],o=s.words.map(r=>Tm(r.text));for(let r=0;r<o.length;r+=1){if(Em(o[r],n)){i.push(r);continue}n==="en"&&o[r]==="you"&&o[r+1]==="know"&&(i.push(r,r+1),r+=1)}return i},Oi=(e,t)=>{let s=Fe(e,"removeFillers");if(!t||typeof t!="object")throw new Error("removeFillers: options must include clipId, transcript and language");let n=Ne(s,t.clipId,"removeFillers"),i=_e(t.transcript,"removeFillers"),o=pl(i,{language:t.language}),r=Ae(s);if(!o.length)return{timeline:structuredClone(s),summary:{removedMs:0,before:r,after:r,words:[],removed:[],indexes:[]}};let c=[],d=o[0],u=o[0],p=(T,S)=>{let M=gt(i,n,{from:T,to:S});c.push(...M)};for(let T=1;T<o.length;T+=1){let S=o[T];if(S===u+1){u=S;continue}p(d,u),d=S,u=S}p(d,u);let w=Xs(c);if(!w.length)return{timeline:structuredClone(s),summary:{removedMs:0,before:r,after:r,words:[],removed:[],indexes:[]}};let y=os(s,w),$=o.map(T=>i.words[T].text);return{timeline:y.timeline,summary:{...y.summary,words:$,removed:$,indexes:o}}};var ml=(e,t)=>{let s=_e(e,"findPauses");if(!t||typeof t!="object")throw new Error("findPauses: options must include longerThanMs");let n=it("findPauses",t.longerThanMs,"longerThanMs"),i=[];for(let o=0;o<s.words.length-1;o+=1){let r=s.words[o],c=s.words[o+1],d=Math.round(r.end*1e3),u=Math.round(c.start*1e3),p=u-d;p<=n||i.push({startMs:d,endMs:u,gapMs:p,beforeIndex:o,afterIndex:o+1,before:r.text,after:c.text,atMs:d})}return i},Di=(e,t)=>{let s=Fe(e,"tightenPauses");if(!t||typeof t!="object")throw new Error("tightenPauses: options must include clipId, transcript, longerThanMs and keepMs");let n=Ne(s,t.clipId,"tightenPauses"),i=_e(t.transcript,"tightenPauses"),o=it("tightenPauses",t.longerThanMs,"longerThanMs"),r=it("tightenPauses",t.keepMs,"keepMs");if(r>o)throw new Error("tightenPauses: keepMs must not be longer than longerThanMs");let c=Ae(s),d=Number(n.start)||0,u=Number(n.in)||0,p=nt(n),w=ml(i,{longerThanMs:o}),y=[],$=[];for(let S of w){let M=d+(S.startMs-u)/p,m=d+(S.endMs-u)/p;if(m<=0)continue;let f=Math.max(0,M),h=m-f;if(h<=o)continue;let b=Math.round(f+r/2),x=Math.round(m-r/2);if(x<=b)continue;let v=Math.round(f);y.push({startMs:b,endMs:x,at:v,beforeMs:Math.round(h),afterMs:r,beforeWord:S.before,afterWord:S.after}),$.push({at:v,beforeMs:Math.round(h),afterMs:r,before:S.before,after:S.after,beforeWord:S.before,afterWord:S.after,words:{before:S.before,after:S.after}})}if(!y.length)return{timeline:structuredClone(s),summary:{removedMs:0,before:c,after:c,pauses:[]}};let T=os(s,y);return{timeline:T.timeline,summary:{...T.summary,pauses:$}}};var fl=e=>10**(e/20),Li=(e,t)=>{let s=Fe(e,"duckUnderVoice");if(!t||typeof t!="object")throw new Error("duckUnderVoice: options must include musicClipId, voiceClipId, transcript and db");let n=Ne(s,t.musicClipId,"duckUnderVoice"),i=Ne(s,t.voiceClipId,"duckUnderVoice"),o=_e(t.transcript,"duckUnderVoice"),r=es("duckUnderVoice",t.db,"db"),c=it("duckUnderVoice",t.rampMs===void 0?150:t.rampMs,"rampMs"),d=Ae(s),u=Number(i.start)||0,p=Number(i.in)||0,w=nt(i),y=[];for(let g of o.words){let _=u+(g.start*1e3-p)/w,R=u+(g.end*1e3-p)/w;if(R<=0)continue;let k=Math.max(0,_);R>k&&y.push({startMs:k,endMs:R})}y.sort((g,_)=>g.startMs-_.startMs);let $=[];for(let g of y){let _=$[$.length-1];_&&g.startMs-_.endMs<400?_.endMs=Math.max(_.endMs,g.endMs):$.push({...g})}let T=Number(n.start)||0,S=ft(n),M=fl(-Math.abs(r)),m=1,f=new Map;S>0&&(f.set(0,m),f.set(Math.round(S),m));let h=[];for(let g of $){let _=Math.max(g.startMs,T),R=Math.min(g.endMs,T+S);if(R<=_)continue;let k=_-T,I=R-T;h.push({startMs:Math.round(k+T),endMs:Math.round(I+T)}),k<=0?f.set(0,M):(f.set(Math.round(Math.max(0,k-c)),m),f.set(Math.round(k),M)),I>=S?f.set(Math.round(S),M):(f.set(Math.round(I),M),f.set(Math.round(Math.min(S,I+c)),m))}let b=[...f.entries()].sort((g,_)=>g[0]-_[0]).map(([g,_])=>({t:g,value:_})),x=structuredClone(s),v=x.layers.findIndex(g=>g.id===n.id);if(v>=0){let g=Ve(n);g.keyframes=xi(g,"volume",b),x.layers=x.layers.map((_,R)=>R===v?g:_)}return{timeline:x,summary:{before:d,after:Ae(x),spans:h,db:r,gain:M,keyframes:b.length}}},zi=(e,t)=>{let s=Fe(e,"setVolume");if(!t||typeof t!="object")throw new Error("setVolume: options must include clipId and db");let n=Ne(s,t.clipId,"setVolume"),i=es("setVolume",t.db,"db"),o=fl(i),r=ft(n),c=r>0?[{t:0,value:o},{t:Math.round(r),value:o}]:[{t:0,value:o}],d=structuredClone(s),u=Ve(n);u.keyframes=xi(u,"volume",c),u.type==="audio"&&(u.gain=o),d.layers=d.layers.map(w=>w.id===n.id?u:w);let p=Number(n.gain??n.volume??1);return{timeline:d,summary:{clipId:String(n.id||t.clipId),db:i,gain:o,before:p,after:o}}};var hl=e=>/[.!?]["')\]]?$/.test(e.trim()),Im=e=>{if(typeof e=="string")return e.split(/\s+/).map(Gs).filter(Boolean);if(Array.isArray(e))return e.flatMap(t=>typeof t=="string"?t.split(/\s+/):[]).map(Gs).filter(Boolean);throw new Error("findMoments: words must be a string or an array of strings")},Fi=(e,t)=>{let s=_e(e,"findMoments"),n=Im(t);if(!n.length)throw new Error("findMoments: words must not be empty");let i=s.words.map(r=>Gs(r.text)),o=[];for(let r=0;r<=i.length-n.length;r+=1){let c=!0;for(let $=0;$<n.length;$+=1)if(i[r+$]!==n[$]){c=!1;break}if(!c)continue;let d=r+n.length-1,u=r;for(;u>0&&!hl(s.words[u-1].text);)u-=1;let p=d;for(;p<s.words.length-1&&!hl(s.words[p].text);)p+=1;let w=Math.round(s.words[r].start*1e3),y=Math.round(s.words[d].end*1e3);o.push({startMs:w,endMs:y,atMs:w,ms:w,startIndex:r,endIndex:d,text:s.words.slice(r,d+1).map($=>$.text).join(" "),sentence:s.words.slice(u,p+1).map($=>$.text).join(" ")}),r=d}return o};var yl=null,vl=e=>{yl=e==null||e===""?null:String(e)},ee=e=>e!==null&&typeof e=="object"?e:{},Se=(e,t)=>{let s=e[t];return typeof s=="string"?s:""},te=(e,t)=>{let s=Se(e,t).trim();if(s.length===0)throw new Error(`${t} is required`);return s},Pe=(e,t)=>{let s=e[t];if(typeof s!="number"||!Number.isFinite(s))throw new Error(`${t} must be a number`);return s},pn=(e,t)=>{let s=e[t];if(s!=null){if(typeof s!="number"||!Number.isFinite(s))throw new Error(`${t} must be a number`);return s}},qe=e=>Math.round(e*1e3),gl=e=>{let t=Math.max(0,Math.floor(e/1e3));return`${Math.floor(t/60)}:${String(t%60).padStart(2,"0")}`},bl=e=>{let t=e?.meta?.duration;return typeof t=="number"&&Number.isFinite(t)?t:0},Am=e=>(e?.layers??[]).map(t=>({id:t.id,type:t.type,start:t.start??0,duration:t.duration??0,...typeof t.text=="string"?{text:t.text}:{}})),Pm=e=>({slug:e.slug,name:e.name,kind:e.kind||"video",updatedAt:e.updatedAt??null}),rs=(e,t)=>(e.layers??[]).find(s=>s&&s.id===t),jm=120,Ni=e=>{if(!e)return[];let t=Number(e.start)||0,s=e.type==="audio"&&e.out!=null?Number(e.out)-(Number(e.in)||0):Number(e.duration)||0;return s>0?[{startMs:t,endMs:t+s}]:[]},Rm=(e,t,s)=>{let n=ee(t);if(e==="tighten_pauses")return(Array.isArray(n.pauses)?n.pauses:[]).flatMap(o=>{let r=Number(ee(o).at);return Number.isFinite(r)?[{startMs:r,endMs:r+jm}]:[]});if(e==="split_at")return(Array.isArray(n.clips)?n.clips:[]).flatMap(o=>{let r=ee(o);return[r.clipId,r.newClipId].filter(d=>typeof d=="string").flatMap(d=>Ni(rs(s,String(d))))});if(e==="trim_clip"||e==="move_clip"||e==="set_volume"||e==="add_text"){let i=typeof n.clipId=="string"?n.clipId:"";return i?Ni(rs(s,i)):[]}return[]},Om=(e,t,s)=>{let n=Array.isArray(s)?s.filter(c=>Number.isInteger(c)):[],i=[...new Set(n)].sort((c,d)=>c-d),o=[];for(let c=0;c<i.length;){let d=c;for(;d+1<i.length&&i[d+1]===i[d]+1;)d+=1;o.push(...gt(e,t,{from:i[c],to:i[d]})),c=d+1}o.sort((c,d)=>c.startMs-d.startMs);let r=[];for(let c of o){let d=r[r.length-1];d&&c.startMs<=d.endMs?d.endMs=Math.max(d.endMs,c.endMs):r.push({...c})}return r},wl=(e,t={})=>{let s=t.history??Vr,n=t.library??wa,i=t.projectFile??Hr,o=t.reverted??pi,r=t.reload??(async()=>!1),c=t.toPath??(t.projectFile===void 0?ua:h=>h),d=new Map,u=new Set,p=async h=>{let b=d.get(h);if(b!==void 0)return b;for(let x of await e.listProjects({kinds:["video"]})){let v=await e.renderStatus(x.slug);if(v.rendering===h||(v.renders??[]).some(g=>g.id===h))return x.slug}return null},w=async h=>{if(!u.has(h)){u.add(h);try{await s.loadHistory(c(i(h,"history.json")))}catch{}}},y=async h=>{await r(h)||o.emit({uri:Ze(h)})},$=h=>i(h,"timeline.json"),T=h=>c(i(h,"history.json")),S=async h=>{let b=await e.readProject({slug:h});if(!b.timeline)throw new Error(`project "${h}" has no timeline`);return b.timeline},M=async h=>{let b=typeof h.src=="string"?h.src:"",x=b.length>0?n.libraryHashFromUri(b):null;if(!x)return{words:[]};let v=await n.readTranscript(x);return v&&Array.isArray(v.words)?{words:v.words.map(g=>({text:String(g.text),start:Number(g.start),end:Number(g.end)}))}:{words:[]}},m=async(h,b)=>{if(b.length>0){let x=rs(h,b);if(!x)throw new Error(`no clip with id "${b}"`);return{layer:x,transcript:await M(x)}}for(let x of h.layers??[]){if(!x||x.type!=="video"&&x.type!=="audio")continue;let v=await M(x);if(v.words.length>0)return{layer:x,transcript:v}}throw new Error("no clip with a transcript in this project")},f=async(h,b,x)=>{await w(h);let v=await S(h),g=bl(v),_=await x(v),R=bl(_.timeline),k=yl,I=k!==null?"carlos":"tool",O=$(h);await s.snapshot([c(O)],b,()=>e.writeTimeline({slug:h,timeline:_.timeline}),{author:I,task:k,summary:_.summary}),await s.saveHistory(T(h)),await y(h);let z=_.ranges??Rm(b,_.summary,_.timeline);cl({ranges:z,label:b,by:I});let V=s.steps().at(-1),H=V===void 0?{}:{undo:{tool:"undo_changes",input:{slug:h,since:V.id}}};return{changed:b,before:gl(g),after:gl(R),summary:_.summary,...H}};return[{name:"list_projects",title:"List video projects",description:"List the person's video projects, newest first.",input:{},annotations:{readOnly:!0},execute:async()=>({projects:(await e.listProjects({kinds:["video"]})).map(Pm)})},{name:"describe_project",title:"Describe a video project",description:"Read a video project's layers, duration and canvas size by its slug.",input:{slug:l.string({required:!0})},annotations:{readOnly:!0},execute:async h=>{let b=te(ee(h),"slug");await w(b);let x=await e.readProject({slug:b}),v=x.timeline?.meta;return{slug:x.slug,name:x.project.name,kind:x.project.kind||"video",duration:v?.duration??0,size:{width:v?.width??0,height:v?.height??0},layers:Am(x.timeline)}}},{name:"make_project",title:"Make a video project",description:"Create a video project, blank or from a template, and answer its slug.",input:{name:l.string({required:!0}),template:l.string(),format:l.string()},annotations:{readOnly:!1,consequential:!1},execute:async h=>{let b=ee(h),x=Se(b,"template").trim(),v=Se(b,"format").trim(),g=await e.createProject({name:Se(b,"name").trim(),kind:"video",...x.length>0?{templateId:x}:{},...v.length>0?{format:v}:{}});return{slug:g.slug,kind:g.kind||"video",ok:g.ok!==!1}}},{name:"render",title:"Render a video",description:"Start rendering a video project in the app; it runs in the background and takes time. Answer its render id and poll render_status for completion.",input:{slug:l.string({required:!0})},annotations:{readOnly:!1,consequential:!1},execute:async h=>{let b=te(ee(h),"slug");await w(b);let x=e.startProjectRender({slug:b});return d.set(x.id,b),{id:x.id,slug:b,started:x.started!==!1}}},{name:"render_status",title:"Render status",description:"Report whether a render has finished, and its entry once it has, by the id a render call answered.",input:{id:l.string({required:!0})},annotations:{readOnly:!0},execute:async h=>{let b=Se(ee(h),"id").trim(),x=await p(b);if(x===null)return{id:b,slug:null,rendering:!1,render:null};await w(x);let v=await e.renderStatus(x);return{id:b,slug:x,rendering:v.rendering===b,render:(v.renders??[]).find(g=>g.id===b)??null}}},{name:"read_transcript",title:"Read a video's transcript",description:"Read the words of a clip's transcript, with their indexes and times in seconds.",input:{slug:l.string({required:!0}),clip:l.string()},annotations:{readOnly:!0},execute:async h=>{let b=ee(h),x=te(b,"slug");await w(x);let v=await S(x),{layer:g,transcript:_}=await m(v,Se(b,"clip").trim());return{slug:x,clip:g.id,words:_.words.map((R,k)=>({index:k,text:R.text,start:R.start,end:R.end}))}}},{name:"find_moments",title:"Find moments in a video",description:"Find where a word or phrase is said in the project's transcript, with each match's time and sentence.",input:{slug:l.string({required:!0}),words:l.string({required:!0})},annotations:{readOnly:!0},execute:async h=>{let b=ee(h),x=te(b,"slug"),v=b.words,g=Array.isArray(v)?v.filter(O=>typeof O=="string"):typeof v=="string"?v:"";if(Array.isArray(g)&&g.length===0||typeof g=="string"&&g.trim().length===0)throw new Error("words is required");await w(x);let _=await S(x),{layer:R,transcript:k}=await m(_,""),I=Fi(k,g);return{slug:x,clip:R.id,moments:I.map(O=>({start:O.startMs/1e3,end:O.endMs/1e3,at:O.atMs/1e3,startIndex:O.startIndex,endIndex:O.endIndex,text:O.text,sentence:O.sentence}))}}},{name:"list_changes",title:"List a video's changes",description:"Read a project's history: each change, its id, label, who made it, its task, time and summary.",input:{slug:l.string({required:!0})},annotations:{readOnly:!0},execute:async h=>{let b=te(ee(h),"slug");return await w(b),{slug:b,changes:s.steps().map(x=>({id:x.id,label:x.label,author:x.author,task:x.task,time:x.time,summary:x.summary}))}}},{name:"remove_fillers",title:"Remove filler words",description:"Cut the filler words (um, uh, tipo, n\xE9\u2026) from the clip's transcript and the same spans from the timeline.",input:{slug:l.string({required:!0}),language:l.string(),clip:l.string()},annotations:{readOnly:!1,consequential:!1},execute:async h=>{let b=ee(h),x=te(b,"slug"),v=Se(b,"language").trim(),g=Se(b,"clip").trim();return f(x,"remove_fillers",async _=>{let R=await m(_,g),k=Oi(_,{clipId:String(R.layer.id),transcript:R.transcript,...v.length>0?{language:v}:{}});return{...k,ranges:Om(R.transcript,R.layer,ee(k.summary).indexes)}})}},{name:"tighten_pauses",title:"Tighten long pauses",description:"Shorten every pause longer than a length to a kept length, in seconds.",input:{slug:l.string({required:!0}),longer_than:l.number({required:!0}),keep:l.number({required:!0}),clip:l.string()},annotations:{readOnly:!1,consequential:!1},execute:async h=>{let b=ee(h),x=te(b,"slug"),v=qe(Pe(b,"longer_than")),g=qe(Pe(b,"keep")),_=Se(b,"clip").trim();return f(x,"tighten_pauses",async R=>{let k=await m(R,_);return Di(R,{clipId:String(k.layer.id),transcript:k.transcript,longerThanMs:v,keepMs:g})})}},{name:"cut_words",title:"Cut words",description:"Cut the transcript words from one word index to another and their video; captions follow.",input:{slug:l.string({required:!0}),from:l.number({required:!0}),to:l.number({required:!0}),clip:l.string()},annotations:{readOnly:!1,consequential:!1},execute:async h=>{let b=ee(h),x=te(b,"slug"),v=Pe(b,"from"),g=Pe(b,"to");if(!Number.isInteger(v)||!Number.isInteger(g))throw new Error("from and to must be whole word indexes");let _=Se(b,"clip").trim();return f(x,"cut_words",async R=>{let k=await m(R,_);return{...Ri(R,{clipId:String(k.layer.id),transcript:k.transcript,from:v,to:g}),ranges:gt(k.transcript,k.layer,{from:v,to:g})}})}},{name:"cut_range",title:"Cut a span of time",description:"Cut a span of time from every layer and ripple what follows left.",input:{slug:l.string({required:!0}),start:l.number({required:!0}),end:l.number({required:!0})},annotations:{readOnly:!1,consequential:!1},execute:async h=>{let b=ee(h),x=te(b,"slug"),v=qe(Pe(b,"start")),g=qe(Pe(b,"end"));return f(x,"cut_range",_=>{let R=un(_,{startMs:v,endMs:g});return{...R,ranges:[{startMs:v,endMs:Math.min(g,R.summary.before)}]}})}},{name:"duck_music",title:"Duck music under the voice",description:"Lower the music bed under the voice's words by decibels, ramping down before and up after each span.",input:{slug:l.string({required:!0}),db:l.number(),music:l.string(),clip:l.string()},annotations:{readOnly:!1,consequential:!1},execute:async h=>{let b=ee(h),x=te(b,"slug"),v=pn(b,"db")??12,g=Se(b,"music").trim(),_=Se(b,"clip").trim();return f(x,"duck_music",async R=>{let k=await m(R,_),I=String(k.layer.id),O;if(g.length>0){if(!rs(R,g))throw new Error(`no clip with id "${g}"`);O=[g]}else if(O=(R.layers??[]).filter(q=>q&&q.type==="audio"&&String(q.id)!==I).map(q=>String(q.id)),O.length===0)throw new Error("no music layer in this project; give music");let z=R,V=[],H=0,W=0;for(let q of O){let C=Li(z,{musicClipId:q,voiceClipId:I,transcript:k.transcript,db:v});z=C.timeline;let L=C.summary??{};V.push(...L.spans??[]),H+=L.keyframes??0,(L.keyframes??0)>0&&(W+=1)}return{timeline:z,summary:{db:v,spans:V.sort((q,C)=>q.startMs-C.startMs),keyframes:H,musicClips:O.length,duckedClips:W,note:W<O.length?`${O.length-W} music clip(s) have no speech under them and stay as they were.`:""},ranges:O.flatMap(q=>Ni(rs(z,q)))}})}},{name:"split_at",title:"Split at a time",description:"Split every clip crossing a time in two, keeping both halves on the same source frames.",input:{slug:l.string({required:!0}),time:l.number({required:!0})},annotations:{readOnly:!1,consequential:!1},execute:async h=>{let b=ee(h),x=te(b,"slug"),v=qe(Pe(b,"time"));return f(x,"split_at",g=>$i(g,{atMs:v}))}},{name:"trim_clip",title:"Trim a clip",description:"Move a clip's start and/or end to new timeline times in seconds.",input:{slug:l.string({required:!0}),clip:l.string({required:!0}),start:l.number(),end:l.number()},annotations:{readOnly:!1,consequential:!1},execute:async h=>{let b=ee(h),x=te(b,"slug"),v=te(b,"clip"),g=pn(b,"start"),_=pn(b,"end");if(g===void 0&&_===void 0)throw new Error("give start, end, or both");let R={clipId:v,...g!==void 0?{startMs:qe(g)}:{},..._!==void 0?{endMs:qe(_)}:{}};return f(x,"trim_clip",k=>ki(k,R))}},{name:"move_clip",title:"Move a clip",description:"Move a clip to a new start time in seconds.",input:{slug:l.string({required:!0}),clip:l.string({required:!0}),to:l.number({required:!0})},annotations:{readOnly:!1,consequential:!1},execute:async h=>{let b=ee(h),x=te(b,"slug"),v=te(b,"clip"),g=qe(Pe(b,"to"));return f(x,"move_clip",_=>_i(_,{clipId:v,toMs:g}))}},{name:"set_volume",title:"Set a clip's volume",description:"Set a clip's volume in decibels.",input:{slug:l.string({required:!0}),clip:l.string({required:!0}),db:l.number({required:!0})},annotations:{readOnly:!1,consequential:!1},execute:async h=>{let b=ee(h),x=te(b,"slug"),v=te(b,"clip"),g=Pe(b,"db");return f(x,"set_volume",_=>zi(_,{clipId:v,db:g}))}},{name:"add_text",title:"Add a text layer",description:"Add a title or caption of its own at a time in seconds for a length in seconds.",input:{slug:l.string({required:!0}),text:l.string({required:!0}),at:l.number({required:!0}),length:l.number({required:!0})},annotations:{readOnly:!1,consequential:!1},execute:async h=>{let b=ee(h),x=te(b,"slug"),v=te(b,"text"),g=qe(Pe(b,"at")),_=qe(Pe(b,"length"));return f(x,"add_text",R=>Si(R,{text:v,atMs:g,lengthMs:_}))}},{name:"reframe",title:"Reframe the stage",description:"Change the video's format: 9:16, 1:1 or 16:9.",input:{slug:l.string({required:!0}),format:l.string({required:!0})},annotations:{readOnly:!1,consequential:!1},execute:async h=>{let b=ee(h),x=te(b,"slug"),v=te(b,"format");return f(x,"reframe",g=>Mi(g,{format:v}))}},{name:"undo",title:"Undo a video change",description:"Undo the project's last change and answer what was undone.",input:{slug:l.string({required:!0})},annotations:{readOnly:!1,consequential:!1},execute:async h=>{let b=te(ee(h),"slug");await w(b);let x=s.steps(),v=await s.undo(),g=v?x[x.length-1]??null:null;return v&&(await s.saveHistory(T(b)),await y(b)),{slug:b,undone:g?g.label:null}}},{name:"redo",title:"Redo a video change",description:"Redo the last undone change of the project and answer what was redone.",input:{slug:l.string({required:!0})},annotations:{readOnly:!1,consequential:!1},execute:async h=>{let b=te(ee(h),"slug");await w(b);let x=await s.redo(),v=x?s.steps():[],g=x?v[v.length-1]??null:null;return x&&(await s.saveHistory(T(b)),await y(b)),{slug:b,redone:g?g.label:null}}},{name:"undo_changes",title:"Undo several video changes",description:"Undo every change since a step id, or every change of Carlos's task, and answer how many were undone.",input:{slug:l.string({required:!0}),since:l.number(),task:l.string()},annotations:{readOnly:!1,consequential:!1},execute:async h=>{let b=ee(h),x=te(b,"slug"),v=pn(b,"since"),g=Se(b,"task").trim();if(v===void 0&&g.length===0)throw new Error("undo_changes: give since or task");if(v!==void 0&&g.length>0)throw new Error("undo_changes: give since or task, not both");await w(x);let _=v!==void 0?await s.undoSince(v):await s.undoTask(g);return _>0&&(await s.saveHistory(T(x)),await y(x)),{slug:x,undone:_}}},{name:"delete_project",title:"Delete a video project",description:"Delete a video project and its files. This asks the person first.",input:{slug:l.string({required:!0})},annotations:{readOnly:!1,consequential:!0},execute:async h=>{let b=te(ee(h),"slug");return await w(b),await e.deleteProject(b),{slug:b,deleted:!0}}}]};var rt="Videos",mn="Projects",xl=6,Be=null,X={open:ae(!1),audio:ae("none"),state:ae(null),error:ae(""),unavailable:ae(""),busy:ae(!1)},Ke=null,kl=oe();kl.on(e=>{X.state.value=e===null?null:de(e)});var as=null,_l=oe();_l.on(e=>{if(as===null)return;let t=de(e);if(ue(t.output)!==as.output)return;let s=typeof t.pct=="number"?t.pct:0;as.onProgress(Math.max(0,Math.min(1,s/100)))});var Sl=oe();Sl.on(e=>{let t=de(e),s=ue(t.task),n=t.acting===!0;vl(n?s:null)});var Ml=e=>e instanceof Error?e.message:String(e),$l=(e,t,s)=>{let n=new rn(s,rt),i=new Map,o=p=>{let w=i.get(p);if(w!==void 0)return w;let y=n.libraryHashFromUri(p);if(y!==null)return y;let $=/\/library\/([a-f0-9]+)\b/i.exec(p)??/\/media\/_library\/([a-f0-9]+)\b/i.exec(p);return $?$[1]:null},r=async()=>{if(e===null||!t)return[];try{let p=de(await e.request("library.list",[{limit:200}]));return(Array.isArray(p.items)?p.items:[]).map(y=>{let $=de(y),T=ue($.hash),S=ue($.url),M=ue($.name)||ue($.title)||T,m=Pt(M);return i.set(S,T),{uri:S,hash:T,name:M,title:ue($.title)||M,kind:ue($.kind)||Zt(m),ext:m,size:typeof $.size=="number"?$.size:0,mimeType:ue($.mime)||ut(m),...typeof $.width=="number"?{width:$.width}:{},...typeof $.height=="number"?{height:$.height}:{},...typeof $.duration=="number"?{duration:$.duration}:{}}})}catch{return[]}},c=async p=>{let w=ue(p.url),y=ue(p.name)||ue(p.title)||"asset";if(w==="")return null;try{let T=await(await fetch(w)).blob(),S=Pt(y),M=new File([T],y.includes(".")?y:`${y}.${S}`,{type:T.type||ut(S)});return{uri:await n.importToLibrary(M),kind:Zt(S),ext:S,name:y}}catch{return null}};return{library:{importToLibrary:p=>n.importToLibrary(p),removeFromLibrary:p=>n.removeFromLibrary(p),async mediaItems(){let[p,w]=await Promise.all([r(),n.mediaItems()]);return[...p,...w]},libraryHashFromUri:o,async readTranscript(p){let w=o(p)??p;if(e!==null&&t&&cn(e,"library:read"))try{let y=await e.request("library.transcript",[{hash:w}]);if(y!==null&&typeof y=="object")return y}catch{}return await n.readTranscript(p)},importerFor:()=>null,runImporter:async()=>null},pick:async()=>{if(e===null||!t)return[];try{let p=de(await e.request("media.pick",[{kinds:["image","video","audio"]}])),w=Array.isArray(p.items)?p.items:[],y=[];for(let $ of w){let T=await c(de($));T!==null&&y.push(T)}return y}catch{return[]}}}},Vi=async()=>{if(Ke!==null)try{let e=await Ke.request("capture.state",[]);X.state.value=e===null?null:de(e)}catch{}},Dm=()=>{X.error.value="",X.state.value=null,X.open.value=!0,X.unavailable.value===""&&Vi()},qi=()=>{X.open.value=!1},Tl=async()=>{if(!(Ke===null||X.unavailable.value!==""||X.busy.value)){X.error.value="",X.busy.value=!0;try{await Ke.request("capture.start",[{audio:X.audio.value}]),await Vi()}catch(e){X.error.value=Ml(e)}finally{X.busy.value=!1}}},Lm=async(e,t)=>{if(e===""||Ke===null)throw new Error("the recording was not written");let s=de(await Ke.request("files.read",[{path:e,as:"bytes"}])),n=ue(s.data);if(n==="")throw new Error("the recording came back empty");let i=ln(n),o=Pt(e),r=new Blob([i.buffer],{type:ut(o)});await P.addRecording({blob:r,durationMs:Math.max(1,Math.round(t*1e3)),ext:o})},Cl=async()=>{if(!(Ke===null||X.busy.value)){X.error.value="",X.busy.value=!0;try{let e=de(await Ke.request("capture.stop",[])),t=ue(e.path),s=typeof e.seconds=="number"?e.seconds:Number(e.seconds)||0;await Lm(t,s),X.state.value=null,X.open.value=!1}catch(e){X.error.value=Ml(e)}finally{X.busy.value=!1}}},zm=(e,t)=>async(s,n)=>{let i="transcode-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,8),o=`${rt}/${mn}/${i}.mp4`,r=`${rt}/${mn}/${i}-aac.mp4`;as=n===void 0?null:{output:r,onProgress:n};try{await t.write(o,s),await e.request("media.transcode",[{path:o,to:r}],{timeoutMs:3e5});let c=await t.readBlob(r);if(c===null)throw new Error("the transcoded file came back empty");return c}finally{as=null;try{await t.delete(o)}catch{}try{await t.delete(r)}catch{}}},Fm=async()=>{let e=new ns,t=$l(null,!1,e);li({files:e,root:rt,media:mn,config:{title:"Video",folders:[rt]},library:t.library});try{await ll(e,rt)}catch(r){console.warn("video: the demo project could not be loaded",r)}let s=await en();if(qr({openScreenRecorder:Dm}),s===null){X.unavailable.value="Screen recording needs carlOS.";return}let n=await rl(s);if(n<xl?X.unavailable.value="Screen recording needs carlOS API level 6.":(X.unavailable.value="",Ke=s,Ct(s.port,{"capture.state":kl,"media.transcode":_l,...n>=7?{"assistant.acting":Sl}:{}}),cn(s,"screen")&&Vi()),n<xl||!cn(s,"files:videos"))return;let i=al(s),o=$l(s,!0,i);li({files:i,root:rt,media:mn,config:{title:"Video",folders:[rt]},library:o.library,transcode:zm(s,i)}),Be!==null&&(Be.pick=o.pick)},Bi=()=>(Be!==null||(Be={ready:Promise.resolve(),pick:null},Be.ready=Fm()),Be.ready),El=async()=>(await Bi(),Be?.pick===null||Be===null?[]:await Be.pick());var Il=typeof window>"u"?null:Qa({id:"video",name:"Video"});Il!==null&&Reflect.set(window,"__dev",Il);typeof window<"u"&&await Bi();if(typeof window<"u"){let e=await en();e!==null&&tl(e)}var Ui=qa({name:"video",host:"web",base:"/",scheme:"dark",root:"app-root",locale:"en",utilities:!0,theme:on(nn("night"))});var Nm=e=>{let t=Object.entries(e);if(!t.some(([,n])=>n.sync))return e;let s=Object.fromEntries(t.map(([n,i])=>[n,i.sync?{...i,attribute:!1}:i]));return!s.dataPending&&t.some(([,n])=>n.sync&&n.query)&&(s.dataPending=l.boolean({defaultValue:!1})),s},Al={name:"syncProps",props:Nm,test:({component:e})=>Object.values(e.properties||{}).some(t=>t.sync),events:{connected:({instance:e,component:t})=>{let s=e;e.$own(Object.entries(t.properties||{}).filter(([,n])=>n.sync).map(([n,i])=>Er({store:e.$state,key:n,prop:i,host:s}).unbind))}}};re.use(Al);var Vm=e=>typeof e=="function"&&e.prototype instanceof re,U=(e,t)=>{if(Vm(t)){re.register(e,t);return}re.define(t)};var Pl=j({tag:"carlos-sheet",style:!0,props:{open:!1,title:"",caption:"",grip:!1,closable:!1,closeLabel:"Close"},events:{close:l.object({})},connected(){let e=null,t=i=>{!(i.target instanceof Element)||i.target.closest("[part~=carlos-sheet-grip]")===null||(e={id:i.pointerId,y:i.clientY})},s=i=>{if(e===null||i.pointerId!==e.id)return;let o=i.clientY-e.y;e=null,o>24&&this._close()},n=i=>{i.key!=="Escape"||!this.open||(i.preventDefault(),this._close())};this.addEventListener("pointerdown",t),window.addEventListener("pointerup",s),window.addEventListener("pointercancel",s),document.addEventListener("keydown",n),this.$own(()=>{this.removeEventListener("pointerdown",t),window.removeEventListener("pointerup",s),window.removeEventListener("pointercancel",s),document.removeEventListener("keydown",n)})},_close(){this.open&&(this.open=!1,this.$emit("close",{}))},render(){return this.open?a`
      <div part="carlos-sheet-overlay">
        <div part="carlos-sheet-scrim" @click=${()=>this._close()}></div>
        <div class="on-layer" part="carlos-sheet-panel">
          ${this.grip===!0?a`<div part="carlos-sheet-grip"></div>`:D}
          ${this.closable===!0?a`<button type="button" part="carlos-sheet-close" aria-label=${this.closeLabel} @click=${()=>this._close()}><lc-icon name="os-x"></lc-icon></button>`:D}
          ${this.title?a`<div part="carlos-sheet-title">${this.title.split(/(?=”)/).map(e=>e)}</div>`:D}
          ${this.caption?a`<div part="carlos-sheet-caption">${this.caption}</div>`:D}
          <slot part="carlos-sheet-body"></slot>
          <slot name="actions" part="carlos-sheet-actions"></slot>
        </div>
      </div>
    `:D}});var jl=j({tag:"lc-badge",props:{variant:"default",size:"md",outline:l.boolean(),soft:l.boolean(),dot:l.boolean(),corner:l.boolean(),place:l.string({defaultValue:"",enum:["","top-right","bottom-right","bottom-left","top-left"]}),primary:l.boolean(),secondary:l.boolean(),success:l.boolean(),danger:l.boolean(),warning:l.boolean(),info:l.boolean()},style:!0});var Rl=j({tag:"lc-container",style:!0,props:{padding:l.string({defaultValue:"md",enum:["none","sm","md","lg"]}),overflow:l.string({enum:["visible","hidden","auto","scroll"]}),variant:l.string({enum:["default","filled","outlined","elevated"]})}});var fn=({handle:e,enabled:t,capture:s=!0,touchFallback:n=!1,mouse:i=!0,multiple:o=!1}={})=>pe({props:{_drag:l.object({reactive:!1,defaultValue:null}),_dragRaf:l.number({reactive:!1,defaultValue:0})},connected(){let r=this,c=v=>{if(!e)return!0;let g=v.composedPath(),_=g.indexOf(this);for(let R of _===-1?g:g.slice(0,_+1))if(R instanceof Element&&R.matches(e))return!0;return!1},d=new Map,u=new Set,p=()=>{let v=d.values().next();this._drag=v.done?null:v.value,v.done?this.removeAttribute("dragging"):this.setAttribute("dragging","")},w=v=>{if(!u.delete(v))return;let g=d.get(v);if(!g)return;let _={dx:g.dx,dy:g.dy,x:g.x,y:g.y,pointerId:v,time:g.time};r.onDragMove?.(_)},y=()=>{this._dragRaf=0;for(let v of u){let g=d.get(v);if(!g)continue;let _={dx:g.dx,dy:g.dy,x:g.x,y:g.y,pointerId:v,time:g.time};r.onDragMove?.(_)}u.clear()},$=(v,g,_,R)=>{let k={pointerId:v,startX:g,startY:_,x:g,y:_,dx:0,dy:0,time:R.timeStamp};d.set(v,k),p();let I={x:g,y:_,event:R,pointerId:v,time:R.timeStamp};r.onDragStart?.(I)},T=(v,g,_,R)=>{let k=d.get(v);k&&(k.x=g,k.y=_,k.dx=g-k.startX,k.dy=_-k.startY,k.time=R,u.add(v),!this._dragRaf&&(this._dragRaf=requestAnimationFrame(y)))},S=(v,g,_,R,k)=>{let I=d.get(v);if(!I)return;w(v),d.delete(v),u.size===0&&this._dragRaf&&(cancelAnimationFrame(this._dragRaf),this._dragRaf=0);let O=_??I.x,z=R??I.y,V=k??I.time;p();let H={dx:O-I.startX,dy:z-I.startY,x:O,y:z,cancelled:g,pointerId:v,time:V};r.onDragEnd?.(H)},M=null,m=()=>{M?.(),M=null},f=(v,g,_)=>{let R=d.get(v);return!!(R&&r.dragYields?.({dx:g-R.startX,dy:_-R.startY}))},h=(v=>{let g=v;if(d.has(g.pointerId)){if(f(g.pointerId,g.clientX,g.clientY)){S(g.pointerId,!0),d.size===0&&m();return}T(g.pointerId,g.clientX,g.clientY,g.timeStamp)}}),b=(v=>{let g=v;d.has(g.pointerId)&&(s&&this.hasPointerCapture(g.pointerId)&&this.releasePointerCapture(g.pointerId),S(g.pointerId,v.type==="pointercancel",g.clientX,g.clientY,g.timeStamp),d.size===0&&m())}),x=(v=>{let g=v;!o&&d.size>0||d.has(g.pointerId)||t&&!this[t]||n&&g.pointerType==="touch"||g.pointerType==="mouse"&&(!i||g.button!==0)||c(v)&&(v.preventDefault(),s?this.setPointerCapture(g.pointerId):M||(document.addEventListener("pointermove",h),document.addEventListener("pointerup",b),document.addEventListener("pointercancel",b),M=()=>{document.removeEventListener("pointermove",h),document.removeEventListener("pointerup",b),document.removeEventListener("pointercancel",b)}),$(g.pointerId,g.clientX,g.clientY,v))});if(this.addEventListener("pointerdown",x),this.$own(()=>this.removeEventListener("pointerdown",x)),s&&(this.addEventListener("pointermove",h),this.addEventListener("pointerup",b),this.addEventListener("pointercancel",b),this.$own(()=>{this.removeEventListener("pointermove",h),this.removeEventListener("pointerup",b),this.removeEventListener("pointercancel",b)})),n){let g=(k=>{let I=k;d.size||I.touches.length!==1||t&&!this[t]||c(k)&&$(-1,I.touches[0].clientX,I.touches[0].clientY,k)}),_=(k=>{let I=k;if(!d.has(-1))return;let{clientX:O,clientY:z}=I.touches[0];if(f(-1,O,z)){S(-1,!0);return}I.preventDefault(),T(-1,O,z,k.timeStamp)}),R=(k=>{let I=k;if(!d.has(-1))return;let O=I.changedTouches[0];O&&T(-1,O.clientX,O.clientY,k.timeStamp),S(-1,k.type==="touchcancel")});this.addEventListener("touchstart",g,{passive:!0}),this.addEventListener("touchmove",_,{passive:!1}),this.addEventListener("touchend",R),this.addEventListener("touchcancel",R),this.$own(()=>{this.removeEventListener("touchstart",g),this.removeEventListener("touchmove",_),this.removeEventListener("touchend",R),this.removeEventListener("touchcancel",R)})}this.$own(()=>{m(),this._dragRaf&&cancelAnimationFrame(this._dragRaf),this._dragRaf=0,d.clear(),u.clear(),this._drag=null})}});var Ol=j({mixins:[fn({enabled:"resizable"})],tag:"lc-divider",style:!0,props:{label:l.string(),vertical:l.boolean(),resizable:!1,key:l.string(),minPrev:0,minNext:0,maxPrev:0,maxNext:0,prevSize:l.number({sync:"local",scope:"key"}),nextSize:l.number({sync:"local",scope:"key"}),_prevElem:l.object({reactive:!1,defaultValue:null}),_nextElem:l.object({reactive:!1,defaultValue:null}),_start:l.object({reactive:!1,defaultValue:null})},firstUpdated(){this._restoreSizes()},_clamp(e,t,s){let n=Math.max(e,t||0);return s?Math.min(n,s):n},_restoreSizes(){if(!this.key)return;let e=this.previousElementSibling,t=this.nextElementSibling;e&&this.prevSize&&(e.style.flexBasis=`${this._clamp(this.prevSize,this.minPrev,this.maxPrev)}px`),t&&this.nextSize&&(t.style.flexBasis=`${this._clamp(this.nextSize,this.minNext,this.maxNext)}px`)},onDragStart(){let e=this.previousElementSibling,t=this.nextElementSibling;this._prevElem=e,this._nextElem=t,this._start={prevW:e?e.offsetWidth:0,nextW:t?t.offsetWidth:0,prevH:e?e.offsetHeight:0,nextH:t?t.offsetHeight:0}},onDragMove({dx:e,dy:t}){let s=this._start;if(!s||!this._prevElem||!this._nextElem)return;let n=this.vertical?e:t,i=(this.vertical?s.prevW:s.prevH)+(this.vertical?s.nextW:s.nextH),o=this._clamp((this.vertical?s.prevW:s.prevH)+n,this.minPrev,this.maxPrev),r=i-o;(r<(this.minNext||0)||this.maxNext&&r>this.maxNext)&&(r=this._clamp(r,this.minNext,this.maxNext),o=i-r),!(o<=0||r<=0)&&(this._prevElem.style.flexBasis=`${o}px`,this._nextElem.style.flexBasis=`${r}px`)},onDragEnd(){if(this.key){let e=this.vertical?"offsetWidth":"offsetHeight";this._prevElem&&(this.prevSize=this._prevElem[e]),this._nextElem&&(this.nextSize=this._nextElem[e])}this._start=null,this._prevElem=null,this._nextElem=null},render(){return this.label?a`<span>${this.label}</span>`:null}});var Dl=j({tag:"lc-draggable",style:!0,props:{"dragged-id":l.string(),handle:"",target:l.string(),onDragged:l.function(),_lastDownTarget:l.object({reactive:!1,defaultValue:null})},connected(){this.setAttribute("draggable","true");let e=(s=>this.handleDragStart(s)),t=(s=>this.handleDragEnd(s));if(this.addEventListener("dragstart",e),this.addEventListener("dragend",t),this.$own(()=>{this.removeEventListener("dragstart",e),this.removeEventListener("dragend",t)}),this.handle){let s=(n=>{this._lastDownTarget=n.target});this.addEventListener("mousedown",s,!0),this.$own(()=>this.removeEventListener("mousedown",s,!0))}},handleDragStart(e){if(this.handle){let t=this.querySelector(this.handle);if(!t||!this._lastDownTarget||!t.contains(this._lastDownTarget))return void e.preventDefault()}e.stopPropagation(),this.classList.add("dragging"),e.dataTransfer.setData("text/plain",this["dragged-id"]||""),e.dataTransfer.effectAllowed="move"},handleDragEnd(e){this.classList.remove("dragging"),this._lastDownTarget=null}});var Ll=j({tag:"lc-droparea",style:!0,props:{_dropIndex:l.number({reactive:!1,defaultValue:-1}),onDropped:l.function(),"droparea-id":l.string(),orderable:!1,direction:"vertical"},connected(){this._dropIndex=-1;let e=this.handleDragOver.bind(this),t=this.handleDrop.bind(this),s=this.handleDragEnter.bind(this),n=this.handleDragLeave.bind(this);this.addEventListener("dragover",e),this.addEventListener("drop",t),this.addEventListener("dragenter",s),this.addEventListener("dragleave",n),this.$own(()=>{this.removeEventListener("dragover",e),this.removeEventListener("drop",t),this.removeEventListener("dragenter",s),this.removeEventListener("dragleave",n)})},handleDragOver(e){e.preventDefault(),e.dataTransfer.dropEffect="move",this.classList.add("over"),this.orderable&&!e._handledByOrderable?(e._handledByOrderable=!0,this._updateDropIndex(this.direction==="horizontal"?e.clientX:e.clientY)):this.orderable&&this._hideIndicator()},handleDrop(e){e.preventDefault(),e.stopPropagation(),this.classList.remove("over"),this._hideIndicator();let t=e.dataTransfer.getData("text/plain"),s=this["droparea-id"],n={draggedId:t,targetId:s,event:e,droparea:this,...this.orderable?{index:this._dropIndex}:{}};this.onDropped&&this.onDropped(n),this._dropIndex=-1},handleDragEnter(e){e.preventDefault(),this.classList.add("over")},handleDragLeave(e){e.relatedTarget&&this.contains(e.relatedTarget)||(this.classList.remove("over"),this._hideIndicator())},_getOrderableChildren(){return[...this.children].filter(e=>e.tagName!=="STYLE"&&!e.classList.contains("drop-indicator-line"))},_updateDropIndex(e){let t=this._getOrderableChildren(),s=this.direction==="horizontal",n=t.length;for(let c=0;c<t.length;c++){let d=t[c].getBoundingClientRect();if(s){let u=d.left+d.width/2;if(e<u){n=c;break}}else{let u=d.top+d.height/2;if(e<u){n=c;break}}}this._dropIndex=n;let i=this.getBoundingClientRect(),o;if(t.length===0)o=4;else if(n<t.length){let c=t[n].getBoundingClientRect();o=s?c.left-i.left:c.top-i.top}else{let d=t[t.length-1].getBoundingClientRect();o=s?d.right-i.left:d.bottom-i.top}let r=s?"--drop-indicator-x":"--drop-indicator-y";this.style.setProperty(r,`${o}px`),this.setAttribute("data-dropping","")},_hideIndicator(){this.removeAttribute("data-dropping"),this.style.removeProperty("--drop-indicator-y"),this.style.removeProperty("--drop-indicator-x")}});var zl=j({tag:"lc-flex",style:!0,props:{direction:l.string({defaultValue:"row",enum:["row","column","row-reverse","column-reverse"]}),gap:l.string({enum:["none","xs","sm","md","lg","xl","2xl","3xl"]}),align:l.string({defaultValue:"stretch",enum:["start","center","end","stretch","baseline"]}),justify:l.string({defaultValue:"start",enum:["start","center","end","space-between","space-around","space-evenly"]}),wrap:l.string({defaultValue:"nowrap",enum:["wrap","nowrap","wrap-reverse"]})}});var Hi=/^[a-z][a-z0-9-]*$/,qm=/stroke-width="[\d.]+"/g;var Bm=({body:e,width:t,height:s},{solid:n=!1,bold:i=!1}={})=>{let o=e.replaceAll("currentColor","#000"),r=n?o.replaceAll('fill="none"','fill="#000"'):o,c=i?r.replace(qm,'stroke-width="2.5"'):r;return`data:image/svg+xml,${`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${t} ${s}">${c}</svg>`.replace(/\s+/g," ").replaceAll('"',"'").replaceAll("%","%25").replaceAll("#","%23").replaceAll("<","%3C").replaceAll(">","%3E")}`},Um=({body:e})=>e.includes('fill="none"'),Hm=({body:e})=>/stroke-width="[\d.]+"/.test(e),Fl=(e,t,{solid:s=!1,bold:n=!1}={})=>{if(!Hi.test(e)||s&&!Um(t)||n&&!Hm(t))return"";let i=`:where(.lc-icon,lc-icon)[name="${e}"]${s?"[solid]":""}${n?"[bold]":""}`,o=Bm(t,{solid:s,bold:n});return s||n?`${i}{--lc-icon-mask:url("${o}")}`:`${i}{--lc-icon-mask:url("${o}");--lc-icon-paint:currentColor}`};var Nl=e=>/^\d+$/.test(String(e))?`:where(.lc-icon,lc-icon)[size="${e}"]{--lc-icon-size:${e}px}`:"";var Wi=e=>typeof e=="string"&&Hi.test(e),Vl=new Map,Yi=new Set,ql=new Set,ls=null,hn="",Bl=e=>`@layer light-components {
${e}
}`,Ul=()=>{let e=globalThis.document;return ls||!e||typeof CSSStyleSheet>"u"||(ls=new CSSStyleSheet,e.adoptedStyleSheets=[...e.adoptedStyleSheets,ls]),ls};var Wm=e=>{if(ql.has(e))return;let t=Ul();t&&(ql.add(e),hn+=`${Nl(e)}
`,t.replaceSync(Bl(hn)))},Km=e=>{let t=Vl.get(e);return t||Vl.set(e,t=$t.load?$t.load(e):Promise.resolve(null)),t},Ki=new Set,Ym=(e,t)=>{let s=globalThis.document;if(Ki.has(t)||!s||typeof getComputedStyle!="function"||typeof requestAnimationFrame!="function")return;let n=()=>requestAnimationFrame(()=>{!e.isConnected||e.name!==t||Ki.has(t)||$t.load||getComputedStyle(e).getPropertyValue("--lc-icon-mask").trim()===""&&(Ki.add(t),console.warn(`lc-icon "${t}" has no mask: no stylesheet on the page draws it and no icon loader is configured. In an app, write the name as a literal or list it in a module-level \`icons: [...]\` so the generation adds it.`))});s.readyState==="complete"?n():globalThis.addEventListener("load",n,{once:!0})},Hl=(e,t)=>t?`${e}[${t}]`:e,Wl=(e,t)=>["",...e?["solid"]:[],...t?["bold"]:[]],Gm=async(e,t,s)=>{let n=await Km(e),i=Ul();if(!n||!i)return;let o="";for(let r of Wl(t,s)){let c=Hl(e,r);if(Yi.has(c))continue;Yi.add(c);let d=Fl(e,n,{solid:r==="solid",bold:r==="bold"});d&&(o+=`${d}
`)}o&&(hn+=o,i.replaceSync(Bl(hn)))},Kl=j({tag:"lc-icon",style:!0,props:{name:l.string(),solid:l.boolean(),bold:l.boolean(),size:l.string(),color:l.string({enum:["primary","secondary","success","danger","warning","info","inverse"]})},getIcon(e,t=!1,s=!1){if(Wi(e)&&!$t.load&&Ym(this,e),!(!Wi(e)||!$t.load||Wl(t,s).every(n=>Yi.has(Hl(e,n)))))return Sr(Gm(e,t,s),"icon").then(()=>{this.isConnected&&this.$requestUpdate()},n=>console.error(`Error drawing icon: ${e}`,n))},willUpdate({changedProps:e}){if(this.applyNumericSize(),e.has("name")||e.has("solid")||e.has("bold"))return this.getIcon(this.name,this.solid,this.bold)},connected(){return this.applyNumericSize(),this.getIcon(this.name,this.solid,this.bold)},applyNumericSize(){this.size&&/^\d+$/.test(this.size)&&Wm(this.size)},render(){return this.name&&!Wi(this.name)?this.name:null}});var Yl=j({tag:"carlos-command-bar",style:!0,props:{items:l.array({defaultValue:[]}),notice:l.string({defaultValue:""}),variant:l.string({defaultValue:"bar",enum:["bar","band"]})},events:{command:l.object({id:l.string()})},_pick(e){e.disabled!==!0&&this.$emit("command",{id:e.id})},render(){let e=this.items.filter(s=>s.hidden!==!0),t=this.notice;return a`
      <div part="carlos-command-bar-bar" class=${t.length>0?"with-notice":""} role="toolbar">
        ${t.length>0?a`<div part="carlos-command-bar-notice">${t}</div>`:D}
        ${e.map(s=>a`
          <button
            type="button"
            part="carlos-command-bar-item"
            class=${s.primary===!0?"primary":s.active===!0?"active":""}
            aria-label=${s.long}
            aria-pressed=${s.active===!0?"true":D}
            ?disabled=${s.disabled===!0}
            @click=${()=>this._pick(s)}
          >
            <span part="carlos-command-bar-ring"><lc-icon name=${s.icon}></lc-icon></span>
            <span part="carlos-command-bar-label" class="short">${s.short}</span>
            <span part="carlos-command-bar-label" class="long">${s.long}</span>
          </button>
        `)}
      </div>
    `}});var Gl=j({tag:"lc-card",extends:"lc-container",style:!0,props:{padding:l.string({defaultValue:"sm",enum:["none","xs","sm","md","lg"]}),borderWidth:l.string({defaultValue:"1",enum:["none","0","1","2","3"]}),borderStyle:l.string({defaultValue:"solid",enum:["solid","dashed","dotted"]}),shadow:l.string({defaultValue:"none",enum:["none","sm","md","lg"]}),hover:!1,gap:l.string({defaultValue:"md",enum:["none","xs","sm","md","lg","xl"]}),href:"",icon:l.string(),heading:l.string(),ariaLabel:l.string()},_click(e){if(!this.href)return;let t=e.composedPath(),s=this.querySelector(":scope > a[part~=lc-card-link]"),n=s?t.indexOf(s):-1;if(t.slice(0,n===-1?t.length:n).some(o=>o instanceof Element&&o.matches("button, a[href], lc-button, input, select, textarea, label, [role=button]")))return void e.preventDefault();Ee.click(e)},render(){let e=a`
      ${this.heading||this.icon?a`<div part="lc-card-header lc-card-header-row">
              ${this.icon?a`<span part="lc-card-icon"><lc-icon name=${this.icon} size="14"></lc-icon></span>`:D}
              ${this.heading?a`<span part="lc-card-heading">${this.heading}</span>`:D}
              <span part="lc-card-header-spacer"></span>
              <div part="lc-card-actions"><slot name="actions"></slot></div>
            </div>`:a`<slot name="header" part="lc-card-header"></slot>`}
      <slot part="lc-card-body"><slot></slot></slot>

      <slot part="lc-card-footer" name="footer"></slot>
    `;return this.href?a`<a part="lc-card-link" href=${Ee.href(this.href)} aria-label=${this.ariaLabel||D} @click=${t=>this._click(t)}>${e}</a>`:e}});var Xm=/^#?([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i,ye=e=>{let t=String(e??"").trim().match(Xm);if(!t)return{hex:"",alpha:null};let s=t[1].toLowerCase();s.length<=4&&(s=[...s].map(i=>i+i).join(""));let n=s.length===8?Math.round(parseInt(s.slice(6),16)/255*1e3)/1e3:null;return{hex:`#${s.slice(0,6)}`,alpha:n}},jt=(e,t,s)=>{let{hex:n}=ye(e);if(!n)return"";if(!s||t===null||t>=1)return n;let i=Math.max(0,Math.min(1,t));return`${n}${Math.round(i*255).toString(16).padStart(2,"0")}`},Xl=(e,t)=>{let s=ye(e),n=ye(t);return s.hex!==""&&s.hex===n.hex&&(s.alpha??1)===(n.alpha??1)};var Ql=j({mixins:[Me],tag:"lc-color-picker",style:!0,props:{value:"",alpha:!1,swatches:l.array({defaultValue:[]}),allowClear:!1,_draft:""},_commit(e,t){e!==this.value&&(this.value=e,this.$emit(t,{value:e}))},_locked(){return this.disabled||this.readonly},_onPicker(e){if(e.stopPropagation(),this._locked())return;let{alpha:t}=ye(this.value);this._commit(jt(e.target.value,t,this.alpha),e.type==="input"?"input":"change")},_onHexInput(e){if(e.stopPropagation(),this._locked())return;this._draft=e.target.value;let t=ye(this._draft);if(!t.hex)return;let{alpha:s}=ye(this.value);this._commit(jt(t.hex,t.alpha??s,this.alpha),"input")},_onHexDone(e){if(e instanceof KeyboardEvent&&e.key!=="Enter")return;e.stopPropagation();let t=ye(this._draft);if(t.hex){let{alpha:s}=ye(this.value);this._commit(jt(t.hex,t.alpha??s,this.alpha),"change")}this._draft=""},_onAlpha(e){if(e.stopPropagation(),this._locked())return;let{hex:t}=ye(this.value),s=Number(e.target.value);this._commit(jt(t||"#000000",s/100,!0),e.type==="input"?"input":"change")},_pickSwatch(e){if(this._locked())return;let t=ye(e);this._commit(jt(t.hex,t.alpha,this.alpha),"change")},_clear(){this._locked()||this._commit("","change")},render(){let{hex:e,alpha:t}=ye(this.value),s=Math.round((t??1)*100),n=this._draft||this.value,i=this._locked();return a`
      <div class="lc-color-picker-row">
        <span class="lc-color-picker-swatch" style="--lc-color-picker-value: ${e||"transparent"}; --lc-color-picker-opacity: ${t??1}">
          <input
            type="color"
            class="lc-color-picker-native"
            .value=${e||"#000000"}
            ?disabled=${i}
            aria-label=${G("lc-color-picker","pick")}
            @input=${this._onPicker}
            @change=${this._onPicker}
          />
        </span>
        <input
          type="text"
          class="lc-color-picker-hex"
          id=${this.getInputId()}
          name=${this.name||D}
          .value=${n}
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
              .value=${String(s)}
              ?disabled=${i}
              aria-label=${G("lc-color-picker","opacity")}
              @input=${this._onAlpha}
              @change=${this._onAlpha}
            />
            <span class="lc-color-picker-percent">${s}%</span>
          `:D}
        ${this.allowClear&&this.value?a`<button type="button" class="lc-color-picker-clear" aria-label=${G("lc-color-picker","clear")} ?disabled=${i} @click=${this._clear}><lc-icon name="x" size="12"></lc-icon></button>`:D}
      </div>
      ${this.swatches.length?a`
          <div class="lc-color-picker-swatches" role="listbox" aria-label=${G("lc-color-picker","swatches")}>
            ${this.swatches.map(o=>a`
              <button
                type="button"
                role="option"
                class="lc-color-picker-chip"
                aria-selected=${Xl(o,this.value)?"true":"false"}
                aria-label=${o}
                style="--lc-color-picker-value: ${ye(o).hex||"transparent"}; --lc-color-picker-opacity: ${ye(o).alpha??1}"
                ?disabled=${i}
                @click=${()=>this._pickSwatch(o)}
              ></button>
            `)}
          </div>
        `:D}
    `}});var gn=({events:e="click",capture:t=!0,defer:s=!0}={})=>pe({connected(){let n=Array.isArray(e)?e:[e],i=r=>{r.composedPath().includes(this)||this.onClickOutside?.(r)},o=()=>{if(!(typeof document>"u"))for(let r of n)document.addEventListener(r,i,{capture:t}),this.$own(()=>document.removeEventListener(r,i,{capture:t}))};if(s){let r=setTimeout(o,0);this.$own(()=>clearTimeout(r))}else o()}});var Qm=0,Jl=!1,Jm=e=>{if(e.key!=="Escape")return;let t=ve.stack.value.at(-1);t?.dismissible&&(e.preventDefault(),e.stopPropagation(),t.dismiss?.())},Zl=()=>{document.body.style.overflow=ve.stack.value.some(e=>e.lockScroll)?"hidden":""},ve={stack:ae([]),open(e,{dismiss:t,dismissible:s=!0,lockScroll:n=!1,restoreFocus:i=!0}={}){Jl||(document.addEventListener("keydown",Jm,!0),Jl=!0);let o=document.activeElement,r=i&&o instanceof HTMLElement?o:null,c=`ov${Qm+=1}`;return ve.stack.value=[...ve.stack.value,{id:c,host:e,dismiss:t,dismissible:s,lockScroll:n,opener:r}],Zl(),c},close(e){let t=ve.stack.value.find(s=>s.id===e);t&&(ve.stack.value=ve.stack.value.filter(s=>s.id!==e),Zl(),t.opener?.isConnected&&t.opener.focus())},isTop(e){return!!e&&ve.stack.value.at(-1)?.id===e},closeTop(){ve.close(ve.stack.value.at(-1)?.id??null)}};var bn=({prop:e="open",lockScroll:t=!1,restoreFocus:s=!0,dismissible:n}={})=>pe({props:{_overlayId:l.string({attribute:!1,defaultValue:null})},updated({changedProps:i}){if(!i.has(e))return;let o=this;this[e]&&!this._overlayId?this._overlayId=ve.open(this,{lockScroll:t,restoreFocus:s,dismissible:n??typeof o.onEscape=="function",dismiss:()=>o.onEscape?.()}):!this[e]&&this._overlayId&&(ve.close(this._overlayId),this._overlayId=null)},disconnected(){this._overlayId&&(ve.close(this._overlayId),this._overlayId=null)}});var Zm=["top","bottom","left","right"],yn=(e,t="center")=>{let[s,n]=String(e??"").split("-"),i=Zm.includes(s)?s:"bottom";return{side:i,align:n==="left"||n==="top"||n==="start"?"start":n==="right"||n==="bottom"||n==="end"?"end":i==="left"||i==="right"?"center":t}},ec=(e,t,s,n)=>{let i=e+t>s?s-t-n:e;return i<n?n:i},vn=({trigger:e,floating:t,side:s,align:n,offset:i=0,viewport:o,gutter:r=8})=>{let c=(p,w,y)=>n==="center"?p+w/2-y/2:n==="end"?p+w-y:p,d=0,u=0;return s==="top"||s==="bottom"?(d=s==="bottom"?e.bottom+i:e.top-t.height-i,u=c(e.left,e.width,t.width)):(u=s==="right"?e.right+i:e.left-t.width-i,d=c(e.top,e.height,t.height)),{left:ec(u,t.width,o.width,r),top:ec(d,t.height,o.height,r)}};var wn=pe({mixins:[gn(),bn()],props:{position:"bottom-left",open:!1,offset:4,_triggerElement:l.object({reactive:!1,defaultValue:null}),_reposition:l.object({reactive:!1,defaultValue:null})},connected(){this.open||(this.style.display="none"),this.$own(()=>this._stopPositionTracking())},_updatePosition(){let e=this._triggerElement;if(!e)return;let{side:t,align:s}=yn(this.position,"start"),{top:n,left:i}=vn({trigger:e.getBoundingClientRect(),floating:this.getBoundingClientRect(),side:t,align:s,offset:this.offset,viewport:{width:De.width,height:De.height}});this.style.top=`${n}px`,this.style.left=`${i}px`},_open(e){this.open||(this._triggerElement=e,this.open=!0,this.style.display="",this.setAttribute("data-open",""),this._startPositionTracking(),this.dispatchEvent(new CustomEvent("popover-open",{bubbles:!0})))},_close(){this.open&&(this.open=!1,this.style.display="none",this.removeAttribute("data-open"),this._stopPositionTracking(),this._triggerElement=null,this.dispatchEvent(new CustomEvent("popover-close",{bubbles:!0})))},close(){this._close()},toggle(e){this.open?this._close():this._open(e)},_startPositionTracking(){if(this._reposition)return;let e=()=>this._updatePosition(),t=De.subscribe(()=>this._updatePosition());this._updatePosition(),globalThis.addEventListener("scroll",e,!0),this._reposition=()=>{globalThis.removeEventListener("scroll",e,!0),t()}},_stopPositionTracking(){this._reposition?.(),this._reposition=null},onEscape(){this._close()},onClickOutside(e){this.open&&(this._triggerElement&&e.composedPath().includes(this._triggerElement)||this._close())}});var Rt=(e,t,s,{wrap:n=!1,orientation:i="vertical",homeEnd:o=!1}={})=>{if(s<=0)return null;if(o&&e==="Home")return t===0?null:0;if(o&&e==="End")return t===s-1?null:s-1;let r=i!=="horizontal",c=i!=="vertical",d=r&&e==="ArrowDown"||c&&e==="ArrowRight";if(!d&&!(r&&e==="ArrowUp"||c&&e==="ArrowLeft"))return null;if(t<0)return d?0:n?s-1:0;let p=d?1:-1,w=n?(t+p+s)%s:Math.min(s-1,Math.max(0,t+p));return w===t?null:w};var tc=j({mixins:[wn],style:!0,tag:"lc-dropdown",props:{autoClose:!0,items:l.array(),content:l.object({attribute:!1,defaultValue:null,hasChanged:()=>!1}),_slotContent:l.object({reactive:!1,defaultValue:null})},connected(){this.setAttribute("role","menu"),this._slotContent||(this._slotContent=[...this.childNodes]);let e=(i=>this._handleMenuClick(i)),t=(i=>this._handleKeydown(i)),s=()=>document.addEventListener("keydown",t,!0),n=()=>document.removeEventListener("keydown",t,!0);this.addEventListener("click",e),this.addEventListener("popover-open",s),this.addEventListener("popover-close",n),this.$own(()=>{this.removeEventListener("click",e),this.removeEventListener("popover-open",s),this.removeEventListener("popover-close",n),typeof document<"u"&&document.removeEventListener("keydown",t,!0)})},_rows(){return[...this.querySelectorAll("button.lc-dropdown-item:not([disabled]), [role=menuitem]:not([disabled])")]},_handleKeydown(e){if(!this.open||e.key!=="ArrowDown"&&e.key!=="ArrowUp")return;let t=this._rows();if(!t.length)return;e.preventDefault();let s=document.activeElement,n=s instanceof HTMLElement?t.indexOf(s):-1,i=Rt(e.key,n,t.length,{wrap:!0});i!==null&&t[i].focus()},_handleMenuClick(e){if(!this.autoClose||this.items?.length)return;let s=e.target.closest("a, button");s&&!s.closest("[popovertarget]")&&this._close()},_pickItem(e,t){t.stopPropagation(),!e.disabled&&(e.onClick?.(t),this.autoClose&&!e.keepOpen&&this._close())},render(){if(this.content)return a`${this.content()}`;if(!this.items?.length)return a`${this._slotContent}`;let e=this.items.some(t=>t.checked!==void 0);return a`
      ${this.items.map(t=>t.divider?a`<hr />`:t.header!=null?a`<div class="dropdown-header">${t.header}</div>`:a`
          <button type="button"
            class="lc-dropdown-item ${t.danger?"is-danger":""}"
            role="menuitem"
            ?disabled=${t.disabled}
            @click=${s=>this._pickItem(t,s)}
          >
            ${e?a`<span class="lc-dropdown-check">${t.checked?a`<lc-icon name="check" size="12"></lc-icon>`:""}</span>`:""}
            ${t.icon?a`<lc-icon name=${t.icon} size="13"></lc-icon>`:""}
            <span class="lc-dropdown-label">${t.label}</span>
          </button>
        `)}
    `}});var sc={sm:22,md:30,lg:40},nc=j({tag:"lc-empty-state",style:!0,props:{icon:"",title:"",description:"",size:l.string({defaultValue:"md",enum:["sm","md","lg"]})},render(){return a`
      <div part="lc-empty-state-root" class="empty-state empty-state-${this.size}">
        ${this.icon?a`<div part="lc-empty-state-icon" class="empty-state-icon"><lc-icon name=${this.icon} size=${sc[this.size]||sc.md}></lc-icon></div>`:D}
        ${this.title?a`<div part="lc-empty-state-title" class="empty-state-title">${this.title}</div>`:D}
        ${this.description?a`<div part="lc-empty-state-description" class="empty-state-description">${this.description}</div>`:D}
        <div part="lc-empty-state-actions" class="empty-state-actions"><slot></slot></div>
      </div>
    `}});var ic=j({tag:"lc-join",props:{orientation:l.string({defaultValue:"horizontal",enum:["horizontal","vertical"]})},style:!0});var oc=j({tag:"lc-label",props:{for:l.string(),text:l.string(),required:!1,inline:!1},style:!0,render(){return a`
      <label class="label" for=${this.for||""}>${this.text}${this.required?a`<span class="label-required">*</span>`:""}</label>
    `}});var xn=e=>String(e).replace(/\[(\d+)\]/g,".$1").split(".").filter(t=>t!=="").map(t=>/^\d+$/.test(t)?Number(t):t),Gi=(e,t)=>{let s=e;for(let n of xn(t)){if(s==null||typeof s!="object")return;s=s[n]}return s},rc=(e,t,s)=>{let n=xn(t);if(!n.length)return e;let i=e;for(let o=0;o<n.length-1;o++){let r=n[o],c=i[r];(c==null||typeof c!="object")&&(i[r]=typeof n[o+1]=="number"?[]:{}),i=i[r]}return i[n[n.length-1]]=s,e};var kn=e=>xn(e).join("."),Ot=new Map,ac={text:["lc-input"],number:["lc-input"],date:["lc-input"],"datetime-local":["lc-input"],time:["lc-input"],password:["lc-input"],tel:["lc-input"],email:["lc-input"],url:["lc-input"],color:["lc-color-picker"],"week-hours":["lc-week-hours"],textarea:["lc-textarea"],json:["lc-textarea"],select:["lc-select"],"multi-select":["lc-select"],checkbox:["lc-checkbox"],switch:["lc-checkbox"],file:["lc-file-upload"],files:["lc-file-upload"],object:["lc-accordion"],array:["lc-button"]},ne=(e,t)=>{Ot.set(e,t)},lc=e=>Ot.get(e);var cc=e=>{let t=new Set,s=n=>{let i=n.cmsType||n.type,o=ac[i]??(Ot.has(i)?[]:ac.text);for(let r of o)t.add(r);if(n.type==="object")for(let r of n.fields||[])s(r);if(n.type==="array"){n.itemField&&s(n.itemField);for(let r of n.itemFields||[])s(r)}};for(let n of e)s(n);return t},$n=(e,t,s=()=>{},n=a)=>(Ot.get(e.cmsType||e.type)||Ot.get("text"))(e,t,s,n),Te=e=>{let t=e.detail;if(t&&typeof t=="object"){if("checked"in t)return t.checked;if("value"in t)return t.value}let s=e.target;return s?.type==="checkbox"?!!s.checked:s?.value},Qi=e=>Array.isArray(e)?e.map(t=>({value:typeof t=="object"?t.value:t,label:typeof t=="object"?t.label:t,...typeof t=="object"&&typeof t.leading=="string"?{leading:t.leading}:{}})):[],ef=(e,t="")=>((s,n,i,o)=>o`
    <lc-input
      @input=${r=>i(Te(r))}
      @change=${r=>i(Te(r))}
      type=${e}
      name=${s.name}
      label=${s.label}
      value=${n??""}
      ?required=${s.required}
      ?disabled=${s.disabled}
      ?readonly=${s.readonly}
      placeholder=${s.placeholder||t}
      prefix=${s.prefix||""}
      inputmode=${s.inputmode||D}
      autocomplete=${s.autocomplete||D}
      autocapitalize=${s.autocapitalize||D}
      .min=${s.min??null}
      .max=${s.max??null}
      .step=${s.step??(e==="number"?"any":null)}
    ></lc-input>
  `);for(let[e,t]of[["text",""],["number",""],["date",""],["datetime-local",""],["time",""],["password",""],["tel",""],["email","email@example.com"],["url","https://"]])ne(e,ef(e,t));ne("color",(e,t,s,n)=>n`
  <lc-color-picker
    @input=${i=>s(Te(i))}
    @change=${i=>s(Te(i))}
    name=${e.name}
    value=${typeof t=="string"?t:""}
    ?required=${e.required}
    ?disabled=${e.disabled}
    ?readonly=${e.readonly}
    ?alpha=${!!e.alpha}
    ?allow-clear=${!e.required}
    .swatches=${Qi(e.options).map(i=>String(i.value))}
  ></lc-color-picker>
`);ne("week-hours",(e,t,s,n)=>n`
  <lc-week-hours
    @change=${i=>s(Te(i))}
    name=${e.name}
    label=${e.label}
    ?disabled=${e.disabled}
    .value=${Array.isArray(t)?t:[]}
  ></lc-week-hours>
`);ne("textarea",(e,t,s,n)=>n`
  <lc-textarea
    @input=${i=>s(Te(i))}
    @change=${i=>s(Te(i))}
    name=${e.name}
    label=${e.label}
    value=${t||""}
    ?required=${e.required}
    ?disabled=${e.disabled}
    ?readonly=${e.readonly}
    placeholder=${e.placeholder||""}
    rows=${e.rows||3}
  ></lc-textarea>
`);ne("select",(e,t,s,n)=>n`
  <lc-select
    @change=${i=>s(Te(i))}
    name=${e.name}
    label=${e.label}
    ?searchable=${!!e.searchable}
    ?required=${e.required}
    ?disabled=${e.disabled}
    value=${t||""}
    placeholder=${e.placeholder||G("lc-select","placeholder")}
    .options=${Qi(e.options)}
  ></lc-select>
`);ne("multi-select",(e,t,s,n)=>n`
  <lc-select
    @change=${i=>s(Te(i))}
    name=${e.name}
    label=${e.label}
    multiple
    searchable
    .max=${Number(e.max)||0}
    placeholder=${e.placeholder||""}
    ?required=${e.required}
    ?disabled=${e.disabled}
    .value=${Array.isArray(t)?t:[]}
    .options=${Qi(e.options)}
  ></lc-select>
`);var dc=((e,t,s,n)=>n`
  <lc-checkbox
    @change=${i=>s(Te(i))}
    name=${e.name}
    ?checked=${t===!0}
    ?disabled=${e.disabled}
    label=${e.checkboxLabel??`Enable ${e.label}`}
  ></lc-checkbox>
`);ne("checkbox",dc);ne("switch",dc);ne("file",(e,t,s,n)=>n`
  <lc-file-upload
    @change=${i=>s(i.detail?.value)}
    name=${e.name}
    accept=${e.accept||""}
    ?required=${e.required}
    ?disabled=${e.disabled}
    .maxSize=${e.maxSize??null}
    .value=${t??null}
  ></lc-file-upload>
`);ne("files",(e,t,s,n)=>n`
  <lc-file-upload
    @change=${i=>s(i.detail?.value)}
    name=${e.name}
    accept=${e.accept||""}
    multiple
    ?required=${e.required}
    ?disabled=${e.disabled}
    .maxSize=${e.maxSize??null}
    .value=${Array.isArray(t)?t:t==null?[]:[t]}
  ></lc-file-upload>
`);ne("json",(e,t,s,n)=>n`
  <lc-textarea
    @input=${i=>s(Te(i))}
    @change=${i=>s(Te(i))}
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
`);var Xi=(e,t,s,n,i)=>{let o=e.errors??{},r=o[kn(t.name)],c={...t,errors:o};return r?i`
    <div class="form-field has-error">
      ${$n(c,s,n,i)}
      <span class="form-error" role="alert">${r}</span>
    </div>
  `:$n(c,s,n,i)};ne("object",(e,t,s,n)=>{let i=(e.fields||[]).map(o=>Xi(e,{...o,name:`${e.name}.${o.name}`},Gi(t,o.name),r=>s({...t&&typeof t=="object"?t:{},[o.name]:r}),n));return e.collapsible?n`
      <lc-accordion variant="bordered" class="lc-form-group-accordion">
        <div slot="title">${e.label||e.name}</div>
        <div class="lc-form-group-body">${i}</div>
      </lc-accordion>
    `:n`
    <fieldset class="lc-form-group">
      ${e.label?n`<legend>${e.label}</legend>`:""}
      ${i}
    </fieldset>
  `});ne("array",(e,t,s,n)=>{let i=Array.isArray(t)?t:[],o=e.itemFields||[],r=!o.length&&e.itemField?e.itemField:null,c=()=>r?r.defaultValue??null:Object.fromEntries(o.map(y=>[y.name,y.defaultValue??null])),d=(y,$)=>s(i.map((T,S)=>S===y?$:T)),u=(y,$)=>{let T=y+$;if(T<0||T>=i.length)return;let S=[...i];[S[y],S[T]]=[S[T],S[y]],s(S)},p=e.max!=null&&i.length>=Number(e.max),w=e.emptyLabel??G("lc-field","nothingYet");return n`
    <fieldset class="lc-form-list">
      ${e.label?n`<legend>${e.label}</legend>`:""}
      ${i.length===0&&w?n`<p class="lc-form-list-empty">${w}</p>`:""}
      ${i.map((y,$)=>n`
        <div class="lc-form-list-item">
          <div class="lc-form-list-fields">
            ${r?Xi(e,{...r,name:`${e.name}[${$}]`,label:r.label||""},y,T=>s(i.map((S,M)=>M===$?T:S)),n):o.map(T=>Xi(e,{...T,name:`${e.name}[${$}].${T.name}`},Gi(y,T.name),S=>d($,{...y&&typeof y=="object"?y:{},[T.name]:S}),n))}
          </div>
          <div class="lc-form-list-actions">
            <lc-button size="xs" ghost icon="chevron-up" ?disabled=${$===0}
              @click=${()=>u($,-1)}></lc-button>
            <lc-button size="xs" ghost icon="chevron-down" ?disabled=${$===i.length-1}
              @click=${()=>u($,1)}></lc-button>
            <lc-button size="xs" ghost icon="x"
              @click=${()=>s(i.filter((T,S)=>S!==$))}></lc-button>
          </div>
        </div>
      `)}
      <div class="lc-form-list-add">
        <lc-button size="sm" ?disabled=${p||e.disabled}
          @click=${()=>s([...i,c()])}>${e.addLabel||`Add ${e.label||e.name}`}</lc-button>
        ${(e.actions||[]).map(y=>n`
          <lc-button size="sm" ghost icon=${y.icon||D} title=${y.title||y.label}
            ?disabled=${e.disabled}
            @click=${()=>y.onClick?.(i)}>${y.label}</lc-button>
        `)}
      </div>
    </fieldset>
  `});var tf=new Set(Ot.keys()),uc=e=>tf.has(e.cmsType||e.type);var mc=null,fc=e=>{mc=e},pc=new Map,hc=e=>{let t=mc,s=globalThis.customElements;if(t===null||s===void 0)return null;let n=e.filter(i=>s.get(i)===void 0);return n.length===0?null:Promise.all(n.map(i=>{let o=pc.get(i);if(o!==void 0)return o;let r=t(i);return pc.set(i,r),r})).then(()=>{})};var Ji="lc-form",gc="lc-input, lc-select, lc-textarea, lc-checkbox, lc-switch, lc-file-upload",cs=(e,t,s)=>{t.includes(".")||t.includes("[")?rc(e,t,s):e[t]=s},_n=e=>String(e).padStart(2,"0"),sf=/^\d{4}-\d{2}-\d{2}$/,nf=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/,bc=(e,t=!1)=>{if(typeof e=="string"){if(sf.test(e))return t?`${e}T00:00`:e;if(nf.test(e)&&!/[Zz]|[+-]\d{2}:?\d{2}$/.test(e))return t?e.slice(0,16):e.slice(0,10)}let s=new Date(e);if(Number.isNaN(s.getTime()))return e;let n=`${s.getFullYear()}-${_n(s.getMonth()+1)}-${_n(s.getDate())}`;return t?`${n}T${_n(s.getHours())}:${_n(s.getMinutes())}`:n},yc=j({tag:"lc-form",style:!0,props:{fields:l.array({defaultValue:[]}),data:l.object({defaultValue:{}}),loading:!1,typeHandlers:l.object({attribute:!1,defaultValue:{}}),errors:l.object({defaultValue:{}}),layout:l.string({defaultValue:"grid",enum:["grid","stacked"]}),_options:l.object({attribute:!1,defaultValue:()=>({})}),_loads:l.object({reactive:!1,defaultValue:()=>new Map}),_refusing:l.boolean({reactive:!1,defaultValue:!1}),_pendingControls:l.boolean({reactive:!1,defaultValue:!1}),_controlLoad:l.number({reactive:!1,defaultValue:0})},events:{"field-change":l.object({name:l.string(),value:l.any(),values:l.object()}),"form-invalid":l.object({errors:l.object()}),"form-submit":l.object()},connected(){for(let s of this.fields||[])s.loadOptions&&this.loadFieldOptions(s);let e=s=>this._onControlEdit(s),t=s=>this._onControlInvalid(s);this.addEventListener("input",e,!0),this.addEventListener("change",e,!0),this.addEventListener("invalid",t,!0),this.$own(()=>{this.removeEventListener("input",e,!0),this.removeEventListener("change",e,!0),this.removeEventListener("invalid",t,!0)}),this._syncControls()},updated({changedProps:e}={changedProps:new Map}){e.has("fields")&&this._syncControls()},async _syncControls(){let e=++this._controlLoad,t=hc([...cc(this.fields||[])]);if(t===null){this._pendingControls&&(this._pendingControls=!1,this.$requestUpdate());return}this._pendingControls||(this._pendingControls=!0,this.$requestUpdate()),await t.catch(()=>{}),this._controlLoad===e&&(this._pendingControls=!1,this.$requestUpdate())},_onControlInvalid(e){let t=e.target,s=t?.getAttribute?.("name")||t?.name;if(!s)return;let n=this.getFieldConfig(s);n.name&&(this.errors={...this.errors,[s]:t.validationMessage||G(Ji,"required",{label:n.label||s})},!this._refusing&&(this._refusing=!0,queueMicrotask(()=>{this._refusing=!1,this.$emit("form-invalid",{errors:this.errors})})))},setErrors(e){this.errors=e?{...e}:{}},clearErrors(){this.errors={}},validate(){let e=this.collectFormData(),t={};for(let s of this.visibleFields()){if(!s.required)continue;let n=e[s.name];(n==null||n===""||Array.isArray(n)&&n.length===0)&&(t[s.name]=G(Ji,"required",{label:s.label||s.name}))}return t},submit(){let e=this.querySelector("form");return e?(e.requestSubmit(),Object.keys(this.errors).length===0):!1},getFormControls(){return this.querySelectorAll(`${gc}, input, select, textarea`)},getFieldConfig(e){return this.fields.find(t=>t.name===e)||{}},isFieldVisible(e,t){let{visibleIf:s}=e;if(!s)return!0;let n=t??this.data;return typeof s=="function"?!!s(n):!!n[s]},visibleFields(){return(this.fields||[]).filter(e=>this.isFieldVisible(e))},_fieldChanged(e,t){this.data={...this.data,[e.name]:t},this.$emit("field-change",{name:e.name,value:t,values:this.data}),this._reloadDependents(e.name)},_reloadDependents(e){for(let t of this.fields||[]){let s=t.dependsOn;!s||!(Array.isArray(s)?s:[s]).includes(e)||(this.data[t.name]!==void 0&&this.data[t.name]!==""&&(this.data={...this.data,[t.name]:Array.isArray(this.data[t.name])?[]:""}),this.loadFieldOptions(t))}},async loadFieldOptions(e){if(!e.loadOptions)return;let t=(this._loads.get(e.name)??0)+1;this._loads.set(e.name,t);let s=this._options[e.name]?.options??[];this._options={...this._options,[e.name]:{loading:!0,options:s,error:""}};try{let n=await e.loadOptions(this.data);if(this._loads.get(e.name)!==t)return;this._options={...this._options,[e.name]:{loading:!1,options:n||[],error:""}}}catch(n){if(this._loads.get(e.name)!==t)return;this._options={...this._options,[e.name]:{loading:!1,options:[],error:n instanceof Error?n.message:G(Ji,"loadFailed")}}}},_withOptions(e,t){if(!e.loadOptions)return e;let s=this._options[e.name],n=s?.options??[],i=Array.isArray(t)?t:t===""||t==null?[]:[t],o=new Set(n.map(c=>typeof c=="object"?c.value:c)),r=i.filter(c=>!o.has(c)).map(c=>({value:c,label:String(c)}));return{...e,options:[...n,...r],disabled:e.disabled||!!s?.loading,...s?.error?{help:s.error}:{}}},collectFormData(){let e=this.getFormControls(),t={},s=new Set(this.visibleFields().map(n=>n.name));for(let n of this.fields||[])s.has(n.name)&&(n.cmsType||n.type==="object"||n.type==="array"||this.typeHandlers[n.type]?.render)&&this.data[n.name]!==void 0&&(t[n.name]=this.data[n.name]);return e.forEach(n=>{let i=n.closest(gc);if(i&&i!==n)return;let o=n.getAttribute("name")||n.name;if(!o||!s.has(o))return;let r=n.tagName.toLowerCase(),c=this.getFieldConfig(o);if(r==="lc-checkbox"||r==="lc-switch"||n.type==="checkbox"){cs(t,o,n.checked===!0);return}if(n.type==="number"||n.getAttribute("type")==="number"){let p=n.value;cs(t,o,p!==""&&p!==null&&p!==void 0?parseFloat(String(p)):null);return}if(r==="lc-file-upload"){cs(t,o,n.value??(c.type==="files"?[]:null));return}if(n.multiple||n.hasAttribute("multiple")||c.type==="multi-select"){let p=n.value;cs(t,o,Array.isArray(p)?p:p&&p!==""?[p]:[]);return}let u=n.value;cs(t,o,u===""||u===void 0?null:u)}),t},serialize(e){let t={...e};for(let s of this.fields||[]){let n=t[s.name];if(n!=null&&!(s.type==="file"||s.type==="files")){if(this.typeHandlers[s.type]){t[s.name]=this.typeHandlers[s.type].serialize?.(n,s)??n;continue}switch(s.type){case"json":if(typeof n=="string")try{t[s.name]=JSON.parse(n)}catch{}break;case"textarea":if(s.name.includes("json")||typeof s.defaultValue=="object")try{t[s.name]=JSON.parse(n)}catch{}break;case"number":typeof n=="string"&&(t[s.name]=n===""?null:parseFloat(n)||0);break;case"switch":case"checkbox":typeof n=="string"&&(t[s.name]=n==="true"||n==="1");break}}}return t},deserialize(e){let t={...e};for(let s of this.fields||[]){let n=t[s.name];if(n!==void 0){if(this.typeHandlers[s.type]){t[s.name]=this.typeHandlers[s.type].deserialize?.(n,s)??n;continue}switch(s.type){case"json":typeof n!="string"&&(t[s.name]=JSON.stringify(n,null,2));break;case"textarea":(Array.isArray(n)||typeof n=="object"&&n!==null)&&(t[s.name]=JSON.stringify(n,null,2));break;case"date":n&&(t[s.name]=bc(n));break;case"datetime-local":n&&(t[s.name]=bc(n,!0));break}}}return t},_onControlEdit(e){let t=e.target,s=t?.getAttribute?.("name")||t?.name;!s||!this.getFieldConfig(s).name||queueMicrotask(()=>this._announceEdit(s))},_announceEdit(e){if(!this.isConnected)return;let t=this.collectFormData()[e];t!==this.data[e]&&this._fieldChanged(this.getFieldConfig(e),t)},_handleSubmit(e){e.preventDefault(),e.stopPropagation();let t=this.validate();if(Object.keys(t).length){this.setErrors(t),this.$emit("form-invalid",{errors:t});return}this.errors={};let s=this.collectFormData(),n=this.serialize(s);this.$emit("form-submit",n)},renderField(e,t){let s=this.typeHandlers[e.type]?.render;if(s)return s(e,t,o=>this._fieldChanged(e,o));let i=e.type==="object"||e.type==="array"||!!(e.cmsType&&lc(e.cmsType))?o=>this._fieldChanged(e,o):()=>queueMicrotask(()=>this._announceEdit(e.name));return $n(e,t,i,a)},render(){let e=this.deserialize(this.data||{}),t=Object.fromEntries(Object.entries(this.errors).map(([s,n])=>[kn(s),String(n)]));return a`
      <form @submit=${this._handleSubmit}>
        ${this._pendingControls?"":this.visibleFields().map(s=>{let n=e[s.name],i={...this._withOptions(s,n),errors:t},o=t[kn(i.name)],r=i.help||i.description;return a`
            <div class="form-field ${i.class||""} ${o?"has-error":""}">
              ${i.label&&!uc(i)?a`<lc-label text=${i.label} ?required=${i.required}></lc-label>`:""}
              ${this.renderField(i,n)}
              ${r?a`<small class="form-hint">${r}</small>`:""}
              ${o?a`<span class="form-error" role="alert">${o}</span>`:""}
            </div>
          `})}
        <slot></slot>
      </form>
    `}});var vc=j({mixins:[Me],tag:"lc-input",props:{type:l.string({defaultValue:"text",enum:["text","email","tel","url","search","password","number","date","datetime-local","time","month","week","color"]}),inputmode:l.string(),min:l.any({defaultValue:null}),max:l.any({defaultValue:null}),step:l.any({defaultValue:null}),prefix:"",ariaLabel:l.string()},style:!0,handleInput(e){e.stopPropagation(),this.value=e.target.value,this.$emit("input",{value:this.value})},handleChange(e){e.stopPropagation(),this.value=e.target.value,this.$emit("change",{value:this.value})},render(){let e=this.getInputId(),t=a`<input
        id=${e}
        name=${this.name||this.id||D}
        class="input"
        type=${this.type}
        aria-label=${this.label?D:this.ariaLabel||D}
        inputmode=${this.inputmode||D}
        autocomplete=${this.autocomplete||D}
        autocapitalize=${this.autocapitalize||D}
        .value=${this.value??""}
        placeholder=${this.placeholder}
        min=${this.min??D}
        max=${this.max??D}
        step=${this.step??D}
        ?disabled=${this.disabled}
        ?readonly=${this.readonly}
        ?required=${this.required}
        @input=${this.handleInput.bind(this)}
        @change=${this.handleChange.bind(this)}
      />`;return a`
      ${this.label?a`<lc-label for=${e} text=${this.label} ?required=${this.required}></lc-label>`:""}
      ${this.prefix?a`<span class="input-affixed" style=${`--lc-input-prefix-chars:${[...this.prefix].length}`}><span class="input-prefix" aria-hidden="true">${this.prefix}</span>${t}</span>`:t}
    `}});var wc=j({tag:"lc-list-row",style:!0,props:{href:"",icon:"",iconSize:"18",label:"",hint:"",meta:"",chevron:!1,flat:!1,unread:!1,wrap:!1,size:l.string({defaultValue:"md",enum:["sm","md","lg"]}),disabled:!1,selected:l.boolean(),static:!1},events:{select:l.any()},_click(e){if(this.disabled)return void e.preventDefault();this.href&&Ee.click(e),this.$emit("select",{href:this.href})},render(){let e=a`
      <slot name="leading">
        ${this.icon?a`<span part="lc-list-row-badge"><lc-icon name=${this.icon} size=${this.iconSize}></lc-icon></span>`:""}
      </slot>
      <span part="lc-list-row-text">
        <slot name="label"><span part="lc-list-row-label">${this.label}</span></slot>
        ${this.hint?a`<span part="lc-list-row-hint">${this.hint}</span>`:""}
        ${this.wrap&&this.meta?a`<span part="lc-list-row-meta">${this.meta}</span>`:""}
      </span>
      <slot name="trailing">
        ${!this.wrap&&this.meta?a`<span part="lc-list-row-meta">${this.meta}</span>`:""}
        ${this.unread?a`<lc-badge part="lc-list-row-dot" dot></lc-badge>`:""}
        ${this.chevron?a`<lc-icon part="lc-list-row-chevron" name="chevron-right" size="17"></lc-icon>`:""}
      </slot>`;return this.static?a`<div part="lc-list-row-row" aria-current=${this.selected?"true":D}>${e}</div>`:this.href?a`<a part="lc-list-row-row" href=${Ee.href(this.href)} aria-current=${this.selected?"true":D} @click=${t=>this._click(t)}>${e}</a>`:a`<button part="lc-list-row-row" type="button" ?disabled=${this.disabled} aria-current=${this.selected?"true":D} @click=${t=>this._click(t)}>${e}</button>`}});var xc=j({tag:"lc-media-card",style:!0,props:{src:l.string(),alt:l.string(),aspect:"4/5",scrim:!0,closable:!1,_hasBody:l.boolean({attribute:!1})},events:{close:l.object({})},_onBodyChange(e){let t=e.target;this._hasBody=[...t.childNodes].some(s=>s.nodeType===Node.ELEMENT_NODE||(s.textContent??"").trim()!=="")},_close(e){e.stopPropagation(),this.$emit("close",{})},render(){return a`
      <div part="lc-media-card-media" class="media" style="aspect-ratio:${this.aspect}">
        ${this.src?a`<img part="lc-media-card-image" src=${this.src} alt=${this.alt||""} loading="lazy" />`:D}
        ${this.scrim?a`<div part="lc-media-card-scrim" class="scrim"></div>`:D}
        <div part="lc-media-card-top" class="top"><slot name="top"></slot></div>
        ${this.closable?a`<button
              type="button"
              part="lc-media-card-close"
              class="close"
              aria-label=${G("lc-media-card","close",{label:this.alt})}
              @click=${this._close}
            ><lc-icon name="x" size="xs"></lc-icon></button>`:D}
        <div part="lc-media-card-bottom" class="bottom"><slot name="bottom"></slot></div>
      </div>
      <div part="lc-media-card-body" class="body" ?hidden=${!this._hasBody}><slot @slotchange=${e=>this._onBodyChange(e)}></slot></div>
    `}});var $c=j({mixins:[bn({dismissible:!1,restoreFocus:!1})],tag:"lc-modal",props:{open:!1,closeOnEscape:!0,closeOnBackdropClick:!0,size:l.string({defaultValue:"md",enum:["sm","md","lg","xl"]}),variant:l.string({defaultValue:"default",enum:["default","media","sheet"]}),caption:"",dialog:l.object({reactive:!1,defaultValue:null})},style:!0,firstUpdated(){let e=this.querySelector("dialog");if(this.dialog=e,!!e){e.addEventListener("close",()=>{e.open||!this.open||(this.open=!1,this.$emit("modal-close",{returnValue:e.returnValue}))}),e.addEventListener("cancel",t=>{this.closeOnEscape?this.$emit("modal-cancel"):t.preventDefault()}),e.addEventListener("click",t=>{if(this.closeOnBackdropClick&&t.target===e){let s=e.getBoundingClientRect();s.top<=t.clientY&&t.clientY<=s.top+s.height&&s.left<=t.clientX&&t.clientX<=s.left+s.width||this.close()}});for(let t of this.querySelectorAll("[data-close]"))t.addEventListener("click",()=>this.close())}},updated({changedProps:e}){e.has("open")&&this.dialog&&(this.open&&!this.dialog.open?this.showModal():!this.open&&this.dialog.open&&this.dialog.close())},showModal(){this.dialog&&!this.dialog.open&&(this.dialog.showModal(),this.open=!0,this.$emit("modal-open"))},show(){this.dialog&&!this.dialog.open&&(this.dialog.show(),this.open=!0,this.$emit("modal-open"))},close(e){this.dialog?.open&&(this.dialog.close(e),this.open=!1,this.$emit("modal-close",{returnValue:this.dialog.returnValue}))},render(){return a`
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
    `}});var of=350,rf=45,kc=j({mixins:[Me],tag:"lc-number-input",props:{_holdTimer:l.object({reactive:!1,defaultValue:null}),value:l.number({defaultValue:null}),min:l.number({defaultValue:null}),max:l.number({defaultValue:null}),step:1,showButtons:!0,stepper:!1,unit:"",display:"",editing:!1},style:!0,handleInput(e){e.stopPropagation();let t=e.target.value;this.value=t===""?null:parseFloat(t),this.$emit("input",{value:this.value})},handleChange(e){e.stopPropagation();let t=e.target.value;this.value=t===""?null:parseFloat(t),this.$emit("change",{value:this.value})},nudge(e){if(this.disabled||this.readonly)return;let t=(this.value||0)+e;this.min!==null&&(t=Math.max(this.min,t)),this.max!==null&&(t=Math.min(this.max,t)),t=Number(t.toFixed(10)),t!==this.value&&(this.value=t,this.$emit("change",{value:this.value}))},increment(){this.nudge(this.step)},decrement(){this.nudge(-this.step)},_holdStart(e){if(this.disabled||this.readonly)return;let t=0,s=()=>{t+=1;let n=t<8?1:t<16?4:10;this.nudge(e*this.step*n),this._holdTimer=setTimeout(s,Math.max(rf,200-t*12))};this._holdTimer=setTimeout(s,of)},_holdStop(){this._holdTimer&&clearTimeout(this._holdTimer),this._holdTimer=null},disconnected(){this._holdStop()},_startEdit(){this.disabled||this.readonly||this.display||(this.editing=!0)},_commitEdit(e){this.editing=!1;let t=parseFloat(e);if(Number.isNaN(t))return;let s=t;this.min!==null&&(s=Math.max(this.min,s)),this.max!==null&&(s=Math.min(this.max,s)),s=Number(s.toFixed(10)),s!==this.value&&(this.value=s,this.$emit("change",{value:this.value}))},updated({changedProps:e}){if(e.has("editing")&&this.editing){let t=this.querySelector(".stepper-edit");t&&(t.focus(),t.select?.())}},_renderStepper(){let e=this.value??0,t=this.min!==null&&e<=this.min,s=this.max!==null&&e>=this.max;return a`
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
                  min=${this.min===null?D:this.min}
                  max=${this.max===null?D:this.max}
                  @keydown=${n=>{n.key==="Enter"&&n.target.blur()}}
                  @change=${n=>this._commitEdit(n.target.value)}
                  @blur=${n=>this._commitEdit(n.target.value)}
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
            ?disabled=${this.disabled||this.readonly||s}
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
    `},render(){let e=this.name?a`<input type="hidden" name=${this.name} .value=${this.value==null?"":String(this.value)} />`:D;return this.stepper?a`${this._renderStepper()}${e}`:a`
      <div class="number-input-wrapper">
        <input
          type="number"
          class="number-input"
          .value=${this.value==null?"":String(this.value)}
          placeholder=${this.placeholder}
          step=${this.step}
          min=${this.min===null?D:this.min}
          max=${this.max===null?D:this.max}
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
    `}});var _c=j({mixins:[wn],tag:"lc-popover",style:!0,props:{arrow:!0}});var Sc=j({tag:"lc-progress-bar",props:{value:0,max:100,variant:l.string({defaultValue:"default",enum:["default","success","danger","warning","info"]}),size:l.string({defaultValue:"md",enum:["sm","md","lg"]}),showLabel:!1,striped:!1,animated:!1},style:!0,getPercentage(){return Math.min(100,Math.max(0,this.value/this.max*100))},render(){let e=this.getPercentage();return a`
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
    `}});var Mc=j({tag:"lc-segmented",props:{options:l.array({defaultValue:[]}),value:"",values:l.array({defaultValue:[]}),multiple:!1,disabled:!1,size:l.string({defaultValue:"md",enum:["sm","md","lg"]}),block:!1,scrollable:!1,name:"",label:""},style:!0,events:{change:l.object({value:l.string(),values:l.array()})},_options(){return this.options.map(e=>typeof e=="object"?e:{value:e,label:e})},_isOn(e){return this.multiple?(this.values||[]).includes(e):e===this.value},_pick(e){if(!this.disabled){if(this.multiple)return this._toggle(e);e!==this.value&&(this.value=e,this.$emit("change",{value:e}))}},_toggle(e){let t=new Set(this.values||[]);t.has(e)?t.delete(e):t.add(e);let s=this._options().map(i=>i.value),n=[...s.filter(i=>t.has(i)),...[...t].filter(i=>!s.includes(i))];this.values=n,this.$emit("change",{value:e,values:n})},render(){let e=this._options(),t=this.multiple;return a`
      <div class="segmented-track" role=${t?"group":"radiogroup"} aria-label=${this.label||D} aria-disabled=${this.disabled?"true":"false"}>
        ${e.map(s=>{let n=this._isOn(s.value);return a`
          <button
            type="button"
            role=${t?D:"radio"}
            aria-checked=${t?D:n?"true":"false"}
            aria-pressed=${t?n?"true":"false":D}
            class="segmented-option${n?" is-selected":""}"
            ?disabled=${this.disabled}
            @click=${()=>this._pick(s.value)}
            aria-label=${s.icon?String(s.label??s.value):D}
            title=${s.icon?String(s.label??s.value):D}
          >${s.icon?a`<lc-icon name=${s.icon} size="14"></lc-icon>`:s.label??s.value}${s.count?a`<span class="segmented-count">${s.count}</span>`:D}</button>`})}
      </div>`}});var Tc=j({tag:"lc-sidebar-section",style:!0,props:{label:"",count:l.number({defaultValue:null}),collapsed:!1,fill:!1,static:l.boolean(),icon:"",size:l.string({defaultValue:"sm",enum:["sm","md"]})},events:{toggle:l.object({collapsed:l.boolean()})},render(){let e=this.size==="md"?"16":"11",t=a`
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
        <div part="lc-sidebar-section-actions" @click=${s=>s.stopPropagation()}>
          <slot name="actions"></slot>
        </div>
      </div>
      <div part="lc-sidebar-section-body" ?hidden=${this.collapsed&&!this.static}>
        <slot></slot>
      </div>
    `}});var Cc=j({mixins:[Me],tag:"lc-slider",props:{_dragging:l.boolean({reactive:!1,defaultValue:!1}),value:50,min:0,max:100,step:1,variant:l.string({defaultValue:"primary",enum:["primary","secondary","success","warning","error"]}),nofill:!1,steppers:!1},style:!0,willUpdate(){let e=Math.min(this.max,Math.max(this.min,this.value));e!==this.value&&(this.value=e)},firstUpdated(){this._syncInput(!0),this._syncFill()},updated(){this._syncInput(!1),this._syncFill()},_syncFill(){let e=this.max>this.min?(this.value-this.min)/(this.max-this.min)*100:0;this.style.setProperty("--lc-slider-fill",`${e}%`)},_syncInput(e){if(this._dragging&&!e)return;let t=this.querySelector("input.slider"),s=this.value.toString();t&&t.value!==s&&(t.value=s)},_endDrag(){this._dragging=!1,this._syncInput(!0)},_commit(e,t){e.stopPropagation(),this.value=parseFloat(e.target.value),this.$emit(t,{value:this.value})},_nudge(e){let t=(String(this.step).split(".")[1]??"").length,s=this.value+e*this.step,n=Math.min(this.max,Math.max(this.min,Number(s.toFixed(t))));n!==this.value&&(this.value=n,this.$emit("input",{value:this.value}),this.$emit("change",{value:this.value}))},_stepper(e,t,s){let n=e<0?this.value<=this.min:this.value>=this.max;return a`
      <button
        type="button"
        class="slider-step"
        aria-label=${t}
        ?disabled=${this.disabled||n}
        @click=${()=>this._nudge(e)}
      >${s}</button>`},render(){let e=a`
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
      </div>`:e}});var Ec=j({mixins:[fn({handle:"[part~=lc-split-pane-divider]",enabled:"resizable"})],tag:"lc-split-pane",props:{direction:"horizontal",initialSize:"50%",minSize:l.string(),maxSize:l.string(),minSecondary:"50px",primarySize:l.string({sync:"local",scope:"storageKey"}),dividerSize:2,storageKey:l.string(),resizable:!1,_primaryPanel:l.object({reactive:!1,defaultValue:null}),_secondaryPanel:l.object({reactive:!1,defaultValue:null}),_start:l.object({reactive:!1,defaultValue:null})},extends:"lc-flex",style:!0,connected(){this.primarySize||(this.primarySize=this.initialSize)},firstUpdated(){let e=this;this._primaryPanel=e.querySelector('[part="lc-split-pane-primary"]'),this._secondaryPanel=e.querySelector('[part="lc-split-pane-secondary"]')},_parseSize(e){if(!e)return null;let t=String(e).match(/^([\d.]+)(px|%)?$/);return t?{value:parseFloat(t[1]),unit:t[2]||"%"}:null},_toPixels(e,t){let s=this._parseSize(e);return s?s.unit==="px"?s.value:s.value/100*t:null},onDragStart(){let e=this.getBoundingClientRect(),t=this.direction==="horizontal"?e.width:e.height;this._start={containerSize:t,primaryPx:this._toPixels(this.primarySize,t)??0}},onDragMove({dx:e,dy:t}){let s=this._start;if(!s)return;let n=this.direction==="horizontal"?e:t,i=s.primaryPx+n,o=this._toPixels(this.minSize,s.containerSize),r=this._toPixels(this.maxSize,s.containerSize);o!==null&&(i=Math.max(o,i)),r!==null&&(i=Math.min(r,i)),i=Math.min(i,s.containerSize-(this._toPixels(this.minSecondary,s.containerSize)??50)),this._primaryPanel&&this._secondaryPanel&&(this._primaryPanel.style.flexBasis=`${i}px`,this._secondaryPanel.style.flexBasis=`${s.containerSize-i}px`),this.primarySize=`${i}px`},onDragEnd(){this._start=null},render(){let e=this._parseSize(this.primarySize),t=e?`flex-basis: ${e.value}${e.unit}`:"flex-basis: 50%";return a`<slot name="primary" part="lc-split-pane-primary" style="${t}"></slot>
      <div part="lc-split-pane-divider" style="--divider-size: ${this.dividerSize}px"></div>
      <slot part="lc-split-pane-secondary" name="secondary"></slot>`}});var Ic=["aria-label","aria-labelledby","aria-describedby"],Ac=j({tag:"lc-switch",props:{checked:!1,disabled:!1,name:"",value:"on",label:"",size:l.string({defaultValue:"md",enum:["xs","sm","md","lg","xl"]}),variant:l.string({defaultValue:"primary",enum:["primary","secondary","success","warning","error"]}),_ariaWatch:l.object({reactive:!1,attribute:!1,defaultValue:null})},style:!0,connected(){let e=new MutationObserver(()=>this._forwardAria());e.observe(this,{attributes:!0,attributeFilter:Ic}),this._ariaWatch=e,this.$own(()=>e.disconnect())},updated(){this._forwardAria()},_forwardAria(){let e=this.querySelector("input.switch-native");if(e instanceof HTMLElement)for(let t of Ic){let s=this.getAttribute(t);s===null?e.removeAttribute(t):e.setAttribute(t,s)}},handleChange(e){e.stopPropagation(),this.checked=e.target.checked,this.$emit("change",{checked:this.checked}),this.$emit("input",{checked:this.checked})},render(){return a`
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
    `}});var af="lc-tabs",Pc=j({tag:"lc-tabs",props:{_tabsBaseId:l.string({reactive:!1,defaultValue:""}),_raf:l.number({reactive:!1,defaultValue:0}),_suppressClick:l.boolean({attribute:!1,defaultValue:!1,reactive:!1}),activeTab:0,tabs:l.array({attribute:!1,defaultValue:[],itemType:{id:l.string(),label:l.string(),icon:l.string(),badge:l.string(),closable:l.boolean(),disabled:l.boolean()}}),variant:l.string({defaultValue:"default",enum:["default","pills","underline"]}),vertical:l.boolean(),responsive:l.boolean(),reorderable:!1,fullWidth:!1},events:{"tab-change":l.number(),"tab-close":l.object(),"tab-reorder":l.object()},style:!0,connected(){this.$own(()=>{this._raf&&cancelAnimationFrame(this._raf),this._raf=0})},updated({changedProps:e}){e.has("activeTab")&&this.updateActivePanels(),e.has("tabs")&&(this._listenTabSlot(),this.updateActivePanels(),this.equalizeTabWidths())},firstUpdated(){this.querySelector("slot[name=panel]")?.addEventListener("slotchange",()=>{this.updateActivePanels()}),this._listenTabSlot(),this.updateActivePanels(),this.equalizeTabWidths(),this.addEventListener("keydown",t=>{if(!(t instanceof KeyboardEvent))return;let s=this._tabEls();if(!s.length)return;let i=t.composedPath()[0].matches?.("input, textarea, select, [contenteditable]"),o=t.composedPath(),r=s.find(u=>o.includes(u));if(i||!r)return;let c=s.indexOf(r);if((t.key==="Delete"||t.key==="Backspace")&&this._isClosable(r)){t.preventDefault(),this._emitClose(c);return}if(this.reorderable&&t.altKey&&["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(t.key)){let u=this._reorderStep(t.key);if(u===0)return;let p=c+u;if(p<0||p>=s.length)return;t.preventDefault(),this._emitReorder(c,p);return}if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"].includes(t.key))return;t.preventDefault();let d=Rt(t.key,this.activeTab,s.length,{wrap:!0,homeEnd:!0,orientation:this.vertical?"vertical":"horizontal"});d!==null&&(this.activeTab=d,this.updateActivePanels(),s[d].focus(),this.$emit("tab-change",d))})},_listenTabSlot(){let e=this.querySelector("slot[name=tab]");!e||e.dataset.lcTabsWired||(e.dataset.lcTabsWired="1",e.addEventListener("slotchange",()=>{this.updateActivePanels(),this.equalizeTabWidths()}))},_tabEls(){if(this.tabs.length)return[...this.querySelectorAll("[data-lc-tab]")];let t=this.querySelector("slot[name=tab]");return t?[...t.children]:[]},_tabFromNode(e){if(!(e instanceof Element))return null;let t=e.closest("[part~=lc-tabs-item]");if(t)return t.querySelector("[data-lc-tab]");let s=e.closest("[data-lc-tab], [slot=tab]");return s instanceof HTMLElement?s:null},_indexFromPath(e,t){for(let s of e){let n=this._tabFromNode(s);if(n&&t.includes(n))return t.indexOf(n)}return-1},_isClosable(e){return e.hasAttribute("closable")},_tabId(e,t){return e.hasAttribute("data-lc-tab")?this.tabs[t]?.id??null:e.dataset.lcId||null},_emitClose(e){let t=this._tabEls()[e];t&&this.$emit("tab-close",{index:e,id:this._tabId(t,e)})},_emitReorder(e,t){let s=this._tabEls();!s[e]||!s[t]||this.$emit("tab-reorder",{from:e,to:t,fromId:this._tabId(s[e],e),toId:this._tabId(s[t],t)})},_reorderStep(e){return this.vertical?e==="ArrowUp"?-1:e==="ArrowDown"?1:0:e==="ArrowLeft"?-1:e==="ArrowRight"?1:0},equalizeTabWidths(){let e=this._tabEls();e.length&&(e.forEach(t=>{t.style.minWidth=""}),!this.fullWidth&&(this._raf&&cancelAnimationFrame(this._raf),this._raf=requestAnimationFrame(()=>{this._raf=0;let t=0;e.forEach(s=>{let n=s.getBoundingClientRect().width;n>t&&(t=n)}),!(t<=0)&&e.forEach(s=>{s.style.minWidth=`${t}px`})})))},updateActivePanels(){let e=this.querySelector("slot[name=panel]");if(!e)return;let t=[...e.children],s=this._tabEls();this._tabsBaseId||(this._tabsBaseId=this.id||Va("lc-tabs-"));let n=this._tabsBaseId;s.forEach((i,o)=>{let r=`${n}-tab-${o}`,c=`${n}-panel-${o}`;if(!i.hasAttribute("data-lc-tab")&&!i.dataset.lcId){let d=i.getAttribute("value")??i.getAttribute("data-id");d&&(i.dataset.lcId=d)}i.setAttribute("role","tab"),i.setAttribute("id",r),i.setAttribute("aria-selected",o===this.activeTab?"true":"false"),i.setAttribute("tabindex",o===this.activeTab?"0":"-1"),t[o]&&i.setAttribute("aria-controls",c),o===this.activeTab?i.setAttribute("active",""):i.removeAttribute("active")}),t.forEach((i,o)=>{let r=`${n}-panel-${o}`,c=`${n}-tab-${o}`;i.setAttribute("role","tabpanel"),i.setAttribute("id",r),s[o]&&i.setAttribute("aria-labelledby",c),t.length>1&&(o===this.activeTab?i.removeAttribute("hide"):i.setAttribute("hide",""))})},selectTab(e){let t=this._tabEls(),s=this._indexFromPath(e.composedPath(),t);if(s===-1)return;if(this._suppressClick){this._suppressClick=!1;return}let n=t[s];n.hasAttribute("disabled")||n.disabled||s!==this.activeTab&&(this.activeTab=s,this.updateActivePanels(),this.$emit("tab-change",s))},_onTabListClick(e){let t=e.composedPath().find(s=>s instanceof Element&&s.matches?.("[part~=lc-tabs-close]"));if(t){e.preventDefault(),e.stopPropagation();let s=this._tabEls(),n=t instanceof Element?this._tabFromNode(t):null,i=n?s.indexOf(n):-1;i!==-1&&this._emitClose(i);return}this.selectTab(e)},_onAuxClick(e){if(e.button!==1)return;let t=this._tabEls(),s=this._indexFromPath(e.composedPath(),t);s===-1||!this._isClosable(t[s])||(e.preventDefault(),this._emitClose(s))},_onPointerDown(e){if(!this.reorderable||e.button!==0)return;let t=e.composedPath();if(t.some(y=>y instanceof Element&&y.matches?.("[part~=lc-tabs-close]")))return;let s=this._tabEls(),n=this._indexFromPath(t,s);if(n===-1)return;let i=s[n],o=i.closest("[part~=lc-tabs-item]")??i,r=e.clientX,c=e.clientY,d=null,u=!1,p=y=>{let $=y.clientX-r,T=y.clientY-c;if(!u&&Math.hypot($,T)<6)return;u||(u=!0,o.setAttribute("dragging","")),o.style.transform=this.vertical?`translateY(${T}px)`:`translateX(${$}px)`;let S=document.elementFromPoint(y.clientX,y.clientY),M=this._tabFromNode(S),m=M&&s.includes(M)?M:null;d&&d!==m&&d.removeAttribute("drag-over"),m&&m!==i&&m.setAttribute("drag-over",""),d=m===i?null:m},w=()=>{if(window.removeEventListener("pointermove",p),window.removeEventListener("pointerup",w),window.removeEventListener("pointercancel",w),o.removeAttribute("dragging"),o.style.transform="",d?.removeAttribute("drag-over"),!u||(this._suppressClick=!0,setTimeout(()=>{this._suppressClick=!1},0),!d||d===i))return;let y=s.indexOf(d);y!==-1&&y!==n&&this._emitReorder(n,y)};window.addEventListener("pointermove",p),window.addEventListener("pointerup",w),window.addEventListener("pointercancel",w)},_renderDataTab(e){return a`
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
          aria-disabled=${e.disabled?"true":D}
        >
          ${e.icon?a`<lc-icon name=${e.icon} size="sm"></lc-icon>`:D}
          <span class="label">${e.label}</span>
          ${e.badge?a`<span part="lc-tabs-badge" class="badge">${e.badge}</span>`:D}
        </div>
        ${e.closable?a`
            <button
              type="button"
              tabindex="-1"
              part="lc-tabs-close"
              class="close"
              aria-label=${G(af,"close",{label:e.label})}
            >
              <lc-icon name="x" size="xs"></lc-icon>
            </button>
          `:D}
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

    `}});var jc=j({tag:"lc-tag",props:{variant:l.string({defaultValue:"default",enum:["default","primary","secondary","success","warning","error","info"]}),size:l.string({defaultValue:"md",enum:["xs","sm","md","lg"]}),count:l.number({defaultValue:null}),outlined:!1,rounded:!0,closable:!1,clickable:!1,selected:!1,disabled:!1},style:!0,handleClose(e){e.stopPropagation(),this.disabled||this.$emit("close")},handleClick(e){this.disabled||!this.clickable||(e.stopPropagation(),this.$emit("click",e))},render(){return a`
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
    `}});var Rc=j({mixins:[Me,gn()],tag:"lc-select",style:!0,props:{options:l.array({defaultValue:[]}),multiple:l.boolean(),searchable:l.boolean(),max:0,open:l.boolean({attribute:!1}),search:l.string({attribute:!1,defaultValue:""}),highlightIndex:l.number({attribute:!1,defaultValue:-1})},reportValidity(){let e=this.querySelector("select");if(!e)return!0;let t=e.reportValidity()!==!1;return e?.classList.toggle("input-error",!t),t},get selected(){return Array.isArray(this.value)?this.value:this.value===""||this.value==null?[]:[String(this.value)]},isSelected(e){return this.multiple?this.selected.includes(String(e)):e===this.value},_commit(e){this.value=e,this.$emit("input",{value:this.value}),this.$emit("change",{value:this.value})},updated({changedProps:e}){!e.has("open")||!this.open||this.querySelector(".select-dropdown")?.scrollIntoView?.({block:"nearest"})},_openList(){this.open=!0,this.search=""},_closeList(){this.open=!1,this.search="",this.highlightIndex=-1},onClickOutside(){this.open&&this._closeList()},get selectId(){return this.getInputId()},_getLabel(e){let t=e?.label??e;return t==null?"":String(t)},_getValue(e){return e?.value??e},_getLeading(e){let t=e&&typeof e=="object"?e.leading:"";return typeof t=="string"?t:""},_optionOf(e){return this.options.find(t=>String(this._getValue(t))===e)},_getSelectedLabel(){if(this.multiple)return this.selected.map(s=>{let n=this._optionOf(s);return n?this._getLabel(n):s}).join(", ");if(!this.value)return"";let e=this.options.find(s=>this._getValue(s)===this.value);if(!e)return this.value;let t=this._getLeading(e);return t?`${t} ${this._getLabel(e)}`:this._getLabel(e)},_getFilteredOptions(){if(!this.search)return this.options;let e=this.search.trim().toLowerCase();if(!e)return this.options;let t=[],s=[];for(let n of this.options){let i=this._getLabel(n).toLowerCase();i.startsWith(e)||i.split(/[\s(/-]+/).some(o=>o.startsWith(e))?t.push(n):i.includes(e)&&s.push(n)}return[...t,...s]},_full(){return this.multiple&&this.max>0&&this.selected.length>=this.max},_remove(e){this._commit(this.selected.filter(t=>t!==e))},_onSearchInput(e){e.stopPropagation(),this.search=e.target.value,this.highlightIndex=0,this.open||(this.open=!0),!this.search&&!this.value&&this._closeList()},_onSearchFocus(){this._openList()},_onSearchKeydown(e){let t=this._getFilteredOptions();if(e.key==="Backspace"&&this.multiple&&!this.search&&this.selected.length){e.preventDefault(),this._remove(this.selected[this.selected.length-1]);return}if(e.key==="ArrowDown"||e.key==="ArrowUp"){if(e.preventDefault(),!this.open){this._openList();return}let s=Rt(e.key,this.highlightIndex,t.length);s!==null&&(this.highlightIndex=s)}else e.key==="Enter"&&this.open&&this.highlightIndex>=0&&t[this.highlightIndex]?(e.preventDefault(),this._selectOption(t[this.highlightIndex])):e.key==="Escape"&&this._closeList()},_selectOption(e){let t=String(this._getValue(e));if(this.multiple){let s=this.selected;if(!s.includes(t)&&this._full())return;this._commit(s.includes(t)?s.filter(n=>n!==t):[...s,t]),this._closeList();return}this._closeList(),this._commit(this._getValue(e))},_readNative(e){let t=e.target;return this.multiple?[...t.selectedOptions].map(s=>s.value):t.value},_onInput(e){e.stopPropagation();let t=this._readNative(e);this.value=t,this.$emit("input",{value:this.value})},_onChange(e){e.stopPropagation();let t=this._readNative(e);this.value=t,this.$emit("change",{value:this.value})},_toggleDropdown(e){if(e.preventDefault(),e.stopPropagation(),this.open)this._closeList();else{this._openList();let t=this.querySelector(".select-search-input");t&&t.focus()}},_hiddenValues(){return this.name?(this.multiple?this.selected:[this.value??""]).map(t=>a`<input type="hidden" name=${this.name} .value=${String(t)} />`):D},renderTags(){let{disabled:e,required:t,placeholder:s,label:n}=this,i=this.selectId,o=this.selected,r=this._full(),c=this._getFilteredOptions();return a`
      ${n?a`<div class="select-label-row"><lc-label for=${i} text=${n} ?required=${t}></lc-label>${this.max>0?a`<span class="select-count">${G("lc-select","count",{count:o.length,max:this.max})}</span>`:""}</div>`:""}
      <div class="select-wrapper select-tags" @mousedown=${d=>{d.target===d.currentTarget&&(d.preventDefault(),this.querySelector(".select-tags-input")?.focus())}}>
        ${o.map(d=>{let u=this._optionOf(d),p=this._getLeading(u);return a`<lc-tag closable size="sm" class="select-tag" data-value=${d} ?disabled=${e}
            @close=${w=>{w.stopPropagation(),this._remove(d)}}>${p?a`<span slot="icon" class="select-leading">${p}</span>`:""}${u?this._getLabel(u):d}</lc-tag>`})}
        ${r?"":a`<input
          type="text"
          id=${i}
          .value=${this.search}
          ?disabled=${e}
          placeholder=${s||G("lc-select","add")}
          autocomplete="off"
          @focus=${this._onSearchFocus}
          @input=${this._onSearchInput}
          @change=${d=>d.stopPropagation()}
          @keydown=${this._onSearchKeydown}
          class="select-search-input select-tags-input"
        />`}
        ${this.open&&!r?a`
          <div class="select-dropdown" role="listbox">
            ${c.length===0?a`<div class="select-option select-no-results">${G("lc-select","noResults")}</div>`:c.map((d,u)=>{let p=this._getLeading(d);return a`<div
                  role="option"
                  data-value=${String(this._getValue(d))}
                  aria-selected=${this.isSelected(this._getValue(d))?"true":"false"}
                  class="select-option ${u===this.highlightIndex?"highlighted":""} ${this.isSelected(this._getValue(d))?"selected":""}"
                  @mousedown=${w=>{w.preventDefault(),this._selectOption(d)}}
                  @mouseenter=${()=>{this.highlightIndex=u}}
                >${p?a`<span class="select-leading">${p}</span>`:""}<span class="select-option-label">${this._getLabel(d)}</span>${this.isSelected(this._getValue(d))?a`<lc-icon name="check" size="14" class="select-check"></lc-icon>`:""}</div>`})}
          </div>`:D}
      </div>
      ${this._hiddenValues()}
    `},renderSearchable(){let{disabled:e,required:t,placeholder:s,label:n}=this,i=this.selectId,o=this._getFilteredOptions(),r=this.open?this.search:this._getSelectedLabel();return a`
      ${n?a`<lc-label for=${i} text=${n} ?required=${t}></lc-label>`:""}
      <div class="select-wrapper">
        <input
          type="text"
          id=${i}
          .value=${r}
          ?disabled=${e}
          placeholder=${s||G("lc-select","search")}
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
            ${o.length===0?a`<div class="select-option select-no-results">${G("lc-select","noResults")}</div>`:o.map((c,d)=>a`
                <div
                  class="select-option ${d===this.highlightIndex?"highlighted":""} ${this.isSelected(this._getValue(c))?"selected":""}"
                  @mousedown=${u=>{u.preventDefault(),this._selectOption(c)}}
                  @mouseenter=${()=>{this.highlightIndex=d}}
                >
                  ${this._getLeading(c)?a`<span class="select-leading">${this._getLeading(c)}</span>`:""}${this._getLabel(c)}
                </div>
              `)}
          </div>
        `:D}
      </div>
      ${this._hiddenValues()}
    `},render(){if(this.searchable&&this.multiple)return this.renderTags();if(this.searchable)return this.renderSearchable();let{value:e,disabled:t,required:s,placeholder:n,name:i,label:o,options:r}=this,c=this.selectId;return a`
        ${o?a`<lc-label for=${c} text=${o} ?required=${s}></lc-label>`:""}
        <div class="select-wrapper">
          <select
            id=${c}
            name=${i||D}
            value=${this.multiple?"":e||""}
            ?multiple=${this.multiple}
            ?disabled=${t}
            ?required=${s}
            @input=${this._onInput.bind(this)}
            @change=${this._onChange.bind(this)}
          >
            ${n&&!this.multiple&&!e&&!r.some(d=>String(this._getValue(d))==="")?a`<option value="" disabled selected hidden>
                  ${n}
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
    `}});var Oc=j({mixins:[Me],tag:"lc-textarea",props:{rows:4,cols:50,maxlength:l.number({defaultValue:null}),minlength:l.number({defaultValue:null}),resize:l.string({defaultValue:"vertical",enum:["none","both","horizontal","vertical"]})},style:!0,handleInput(e){e.stopPropagation(),this.value=e.target.value,this.$emit("input",{value:this.value})},handleChange(e){e.stopPropagation(),this.value=e.target.value,this.$emit("change",{value:this.value})},render(){let e=this.getInputId();return a`
      ${this.label?a`<lc-label for=${e} text=${this.label} ?required=${this.required}></lc-label>`:""}
      <textarea
        id=${e}
        class="textarea"
        name=${this.name}
        .value=${this.value??""}
        placeholder=${this.placeholder}
        rows=${this.rows}
        maxlength=${this.maxlength??D}
        minlength=${this.minlength??D}
        autocomplete=${this.autocomplete||D}
        autocapitalize=${this.autocapitalize||D}
        ?disabled=${this.disabled}
        ?readonly=${this.readonly}
        ?required=${this.required}
        @input=${this.handleInput.bind(this)}
        @change=${this.handleChange.bind(this)}
      ></textarea>
    `}});var lf=["1/1","9/16","16/9","4/5","auto"],Dc=j({tag:"lc-tile",style:!0,props:{src:"",alt:"",icon:"",label:"",meta:"",badge:"",aspect:l.string({defaultValue:"1/1",enum:lf}),size:l.string({defaultValue:"md",enum:["sm","md","lg","fill"]}),selected:!1,disabled:!1,loading:!1,interactive:!1,closable:!1},events:{select:l.object({}),close:l.object({})},connected(){this._reflectInteractive()},firstUpdated(){this.addEventListener("click",e=>this._activate(e)),this.addEventListener("keydown",e=>this._activate(e))},updated({changedProps:e}){(e.has("interactive")||e.has("disabled"))&&this._reflectInteractive()},_reflectInteractive(){this.interactive&&!this.disabled?(this.setAttribute("role","button"),this.setAttribute("tabindex","0")):(this.removeAttribute("role"),this.removeAttribute("tabindex"))},_activate(e){if(!this.interactive||this.disabled)return;let t=e.target instanceof Element?e.target.closest("button, a, input, textarea, select"):null;if(!(t&&this.contains(t))){if(e instanceof KeyboardEvent){if(e.key!=="Enter"&&e.key!==" ")return;e.preventDefault()}this.$emit("select",{})}},_close(e){e.stopPropagation(),this.$emit("close",{})},render(){let e=this.loading?a`<span part="lc-tile-shimmer" class="shimmer"></span>`:this.src?a`<img part="lc-tile-image" src=${this.src} alt=${this.alt} loading="lazy" />`:this.icon?a`<lc-icon part="lc-tile-icon" class="icon" name=${this.icon} size="lg"></lc-icon>`:D;return a`
      <div part="lc-tile-media" class="media" style="--lc-tile-aspect: ${this.aspect==="auto"?"auto":this.aspect.replace("/"," / ")}">
        <slot name="media">${e}</slot>
        <slot name="badge">${this.badge&&!this.loading?a`<span part="lc-tile-badge" class="badge">${this.badge}</span>`:D}</slot>
        <div part="lc-tile-actions" class="actions">
          ${this.closable?a`<button
                type="button"
                part="lc-tile-close"
                class="close"
                aria-label=${G("lc-tile","close",{label:this.label||this.alt})}
                @click=${this._close}
              ><lc-icon name="x" size="xs"></lc-icon></button>`:D}
          <slot name="actions"></slot>
        </div>
      </div>
      <slot name="footer">
        ${this.label||this.meta?a`<div part="lc-tile-footer" class="footer">${this.label?a`<span part="lc-tile-label" class="label">${this.label}</span>`:D}${this.meta?a`<span part="lc-tile-meta" class="meta">${this.meta}</span>`:D}</div>`:D}
      </slot>
    `}});var Lc=j({tag:"lc-toolbar",style:!0,props:{size:l.string({defaultValue:"sm",enum:["xs","sm","md"]}),variant:l.string({defaultValue:"default",enum:["default","floating","ghost"]}),align:l.string({defaultValue:"start",enum:["start","center","end","between"]}),vertical:!1,wrap:!1,scrollable:!1},connected(){this.setAttribute("role","toolbar"),this.setAttribute("aria-orientation",this.vertical?"vertical":"horizontal")},updated({changedProps:e}){e.has("vertical")&&this.setAttribute("aria-orientation",this.vertical?"vertical":"horizontal")}});var cf=6,zc=j({tag:"lc-tooltip",style:!0,props:{_parent:l.object({reactive:!1,defaultValue:null}),_showTimer:l.object({reactive:!1,defaultValue:null}),position:l.string({defaultValue:"top",enum:["top","bottom","left","right"]}),variant:l.string({defaultValue:"default",enum:["default","primary","secondary","success","warning","danger","info"]}),size:l.string({defaultValue:"md",enum:["sm","md","lg"]}),delay:100},positionAt(e){let{side:t,align:s}=yn(this.position),{top:n,left:i}=vn({trigger:e,floating:this.getBoundingClientRect(),side:t,align:s,offset:cf,viewport:{width:De.width,height:De.height}});this.style.top=`${n}px`,this.style.left=`${i}px`},show(){this._showTimer&&clearTimeout(this._showTimer),this._showTimer=setTimeout(()=>{if(this._parent){try{this.showPopover()}catch{}this.positionAt(this._parent.getBoundingClientRect())}},this.delay)},hide(){this._showTimer&&clearTimeout(this._showTimer),this._showTimer=null;try{this.hidePopover()}catch{}},connected(){this.setAttribute("popover","manual");let e=this.parentElement;if(!e)return;this._parent=e;let t=()=>this.show(),s=()=>this.hide();for(let n of["mouseenter","focusin"])e.addEventListener(n,t);for(let n of["mouseleave","focusout"])e.addEventListener(n,s);this.$own(()=>{this._showTimer&&clearTimeout(this._showTimer),this._showTimer=null;for(let n of["mouseenter","focusin"])e.removeEventListener(n,t);for(let n of["mouseleave","focusout"])e.removeEventListener(n,s);this._parent=null})}});var Fc=(e,t,s=!1)=>t?s||t==="/"?e===t:e===t||e.startsWith(`${t}/`):!1;var Nc=j({tag:"lc-link",style:!0,props:{content:l.object(),external:l.boolean(),skipRoute:l.boolean(),hideLabel:l.boolean(),disabled:l.boolean(),name:l.string(),alt:l.string(),label:l.string(),type:l.string(),href:l.string(),rel:l.string(),related:l.string(),ref:l.string(),icon:l.string(),iconSize:"md",tooltip:l.string(),tooltipPosition:l.string({defaultValue:"top",enum:["top","bottom","left","right"]}),active:l.boolean(),activeMatch:l.string(),exact:l.boolean(),confirmation:l.string(),popovertarget:l.string(),popovertargetaction:l.string(),tabindex:l.string(),ariaLabel:l.string(),ariaPressed:l.string()},_isActive(){return Fc(Ee.path(),this.activeMatch||this.href,this.exact)},connected(){this.addEventListener("click",this._forwardHostClick),this.$own(()=>this.removeEventListener("click",this._forwardHostClick));let e=!0;this.$own(Mr.subscribe(()=>{if(e){e=!1;return}(this.activeMatch||this.exact)&&(this.active=this._isActive()),this.$requestUpdate()})),!(!this.activeMatch&&!this.exact)&&(this.active=this._isActive(),this.$own(Ee.subscribe(()=>{this.active=this._isActive()})))},_forwardHostClick(e){if(e.target!==this)return;let t=this.querySelector(":scope > [part~=lc-link-anchor]");t&&t.dispatchEvent(new MouseEvent("click",{bubbles:!1,cancelable:!0,detail:1}))},_handlePopoverTarget(e){if(!this.popovertarget)return!1;let t=document.getElementById(this.popovertarget);if(!t||typeof t.toggle!="function")return!1;e.preventDefault(),e.stopPropagation();let s=this,n=this.popovertargetaction||"toggle";return n==="toggle"?t.toggle(s):n==="show"?t._open(s):n==="hide"&&t._close(),!0},_defaultOnClick(e){if(this.disabled){e.preventDefault(),e.stopImmediatePropagation();return}if(!this._handlePopoverTarget(e)){if(this.confirmation&&!globalThis.confirm(this.confirmation)){e.preventDefault(),e.stopPropagation();return}this.href&&!this.skipRoute&&Ee.click(e,{external:this.external})}},_getHref(){if(!this.href)return this.href;let e=this.href;if(this.external||(e=Ee.href(e)),this.ref){let t=e.includes("?")?"&":"?";e=`${e}${t}ref=${encodeURIComponent(this.ref)}`}return e},firstUpdated(){let e=this.querySelector(":scope > [part~=lc-link-anchor]");e&&e.addEventListener("click",this._defaultOnClick)},render(){let e=a`
      ${this.icon?a`<lc-icon name=${this.icon} size=${this.iconSize} part="lc-link-icon"></lc-icon>`:null}
      <slot></slot>
      ${this.hideLabel?null:this.label}
      ${this.tooltip?a`<lc-tooltip position=${this.tooltipPosition}>${this.tooltip}</lc-tooltip>`:null}
    `,t=!this.href,s=this.tabindex!=null?"-1":D,n=this.ariaLabel||this.alt||this.label||D;if(t)return a`
        <button
          part="lc-link-anchor"
          name=${this.name||this.label||this.alt}
          aria-label=${n}
          aria-pressed=${this.ariaPressed||D}
          aria-current=${this.active?"true":D}
          aria-disabled=${this.disabled?"true":"false"}
          ?disabled=${this.disabled}
          type=${this.type==="submit"||this.type==="reset"?this.type:"button"}
          tabindex=${s}
        >
          ${e}
        </button>
      `;let i=this._getHref();return a`
      <a
        part="lc-link-anchor"
        href=${this.disabled?D:i||"#"}
        target=${this.external?"_blank":D}
        rel=${this.rel||(this.external?"noopener":D)}
        related=${this.related}
        name=${this.name||this.label||this.alt}
        alt=${this.alt||this.label||this.name}
        aria-label=${n}
        aria-pressed=${this.ariaPressed||D}
        aria-current=${this.active?"page":D}
        aria-disabled=${this.disabled?"true":"false"}
        ?disabled=${this.disabled}
        tabindex=${s}
      >
        ${e}
      </a>
    `}});var Vc=j({tag:"lc-button",props:{variant:l.string(),primary:l.boolean(),secondary:l.boolean(),danger:l.boolean(),success:l.boolean(),ghost:l.boolean(),outline:l.boolean(),border:l.boolean(),flat:l.boolean(),size:l.string({defaultValue:"md",enum:["xs","sm","md","lg","xl"]}),wFull:!1,iconOnly:!1,selected:!1,glass:!1},extends:"lc-link",style:!0});var qc=j({tag:"lc-editable",props:{isEditing:!1,value:l.string(),editingValue:l.string(),onSave:l.function(),size:l.string({defaultValue:"lg",enum:["sm","md","lg"]})},_textClass(){return this.size==="sm"?"text-sm font-medium":this.size==="md"?"text-base font-semibold":"text-xl font-semibold"},connected(){this.editingValue=this.value},startEditing(){this.isEditing=!0},updated({changedProps:e}){e.has("isEditing")&&this.isEditing&&this.querySelector("input")?.focus()},cancelEditing(){this.editingValue=this.value,this.isEditing=!1},async save(){this.onSave&&typeof this.onSave=="function"&&await this.onSave(this.editingValue),this.value=this.editingValue,this.isEditing=!1},render(){return this.isEditing?a`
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
            `}});var Zi=e=>e.querySelector(":scope > [part~=lc-tree-item-item-content]"),df=e=>{for(let t=e.parentElement;t&&t.tagName==="LC-TREE-ITEM";t=t.parentElement)if(!t.hasAttribute("expanded"))return!1;return!0},Bc=j({tag:"lc-tree",style:!0,_items(){return[...this.querySelectorAll("lc-tree-item")].filter(df)},_keydown(e){let t=this._items(),s=t.findIndex(o=>o===e.target);if(s===-1)return;let n=t[s],i=null;if(e.key==="ArrowDown")i=t[s+1]??null;else if(e.key==="ArrowUp")i=t[s-1]??null;else if(e.key==="Home")i=t[0];else if(e.key==="End")i=t[t.length-1];else if(e.key==="ArrowRight")n._hasChildren()&&!n.expanded?Zi(n)?.click():i=t[s+1]??null;else if(e.key==="ArrowLeft")n._hasChildren()&&n.expanded?Zi(n)?.click():i=n.parentElement?.closest("lc-tree-item");else if(e.key==="Enter"||e.key===" ")Zi(n)?.click();else return;e.preventDefault(),i&&(n.setAttribute("tabindex","-1"),i.setAttribute("tabindex","0"),i.focus())},connected(){this.setAttribute("role","tree");let e=(t=>this._keydown(t));this.addEventListener("keydown",e),this.$own(()=>this.removeEventListener("keydown",e))},firstUpdated(){let e=this._items()[0];e&&!this.querySelector('lc-tree-item[tabindex="0"]')&&e.setAttribute("tabindex","0")}});var uf=e=>/[^\x00-\x7F]/.test(e),Uc=j({tag:"lc-tree-item",props:{label:"",icon:"",expanded:l.boolean(),active:!1,modified:!1},events:{toggle:l.object(),select:l.object()},icons:["folder","folder-open"],style:!0,_hasChildren(){let e=this.querySelector(":scope > [part~=lc-tree-item-children] > slot");return[...e?e.children:this.children].some(t=>t.tagName==="LC-TREE-ITEM")},_activate(e){e.target.closest("[slot=actions]")||(this._hasChildren()?(this.expanded=!this.expanded,this.$emit("toggle",{expanded:this.expanded})):this.$emit("select",{label:this.label}))},_reflect(){this.setAttribute("role","treeitem"),this._hasChildren()?this.setAttribute("aria-expanded",String(!!this.expanded)):this.removeAttribute("aria-expanded"),this.setAttribute("aria-selected",String(!!this.active)),this.hasAttribute("tabindex")||this.setAttribute("tabindex","-1")},firstUpdated(){this._reflect()},updated(){this._reflect()},render(){let e=this.icon||(this.expanded?"folder-open":"folder");return a`
      <div part="lc-tree-item-item-content" class="item-content" @click=${this._activate}>
        ${e?uf(e)?a`<span class="glyph">${e}</span>`:a`<lc-icon name="${e}"></lc-icon>`:""}
        <span class="label">${this.label}</span>
        ${this.modified?a`<span class="modified"></span>`:""}
        <span class="actions"><slot name="actions"></slot></span>
      </div>
      <div part="lc-tree-item-children" class="children">
        <slot></slot>
      </div>
    `}});var Sn=(e,t=2)=>String(e).padStart(t,"0"),Mn=(e,t)=>{let s=Math.floor(e/36e5),n=Math.floor(e%36e5/6e4),i=Math.floor(e%6e4/1e3);return`${Sn(s)}:${Sn(n)}:${Sn(i)}${t}${Sn(Math.floor(e%1e3),3)}`},Wc=e=>(e.words||[]).map(t=>t.text).join(" "),Kc=(e,t=0)=>(e||[]).map((s,n)=>`${n+1}
${Mn(t+s.start,",")} --> ${Mn(t+s.end,",")}
${Wc(s)}`).join(`

`)+`
`,Yc=(e,t=0)=>`WEBVTT

`+(e||[]).map(s=>`${Mn(t+s.start,".")} --> ${Mn(t+s.end,".")}
${Wc(s)}`).join(`

`)+`
`,pf=/(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})\s*-->\s*(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})/,Hc=(e,t,s,n)=>Number(e)*36e5+Number(t)*6e4+Number(s)*1e3+Number(String(n).padEnd(3,"0")),Gc=e=>{let t=[],s=String(e||"").replace(/\r\n/g,`
`).split(/\n{2,}/);for(let n of s){let i=n.split(`
`).map(c=>c.trim()).filter(Boolean);if(!i.length)continue;/^\d+$/.test(i[0])&&i.shift();let o=i[0]&&pf.exec(i[0]);if(!o)continue;let r=i.slice(1).join(" ").replace(/<[^>]+>/g,"").trim();r&&t.push({startMs:Hc(o[1],o[2],o[3],o[4]),endMs:Hc(o[5],o[6],o[7],o[8]),text:r})}return t.sort((n,i)=>n.startMs-i.startMs)};var mf=["#ffd60a","#7bf1a8","#7ab7ff","#ff725e"],ff=[{label:"S",value:.9},{label:"M",value:1.15},{label:"L",value:1.35}],eo=e=>{let t=Math.floor(e/6e4),s=Math.floor(e%6e4/1e3),n=Math.floor(e%1e3/100);return`${t}:${String(s).padStart(2,"0")}.${n}`},Xc=e=>(e.words||[]).map(t=>t.text).join(" "),Qc=j({tag:"studio-captions-panel",style:!0,props:{clip:l.object(),slug:"",playheadMs:l.number({defaultValue:0,sync:"studioDoc"}),expandedIdx:-1,selWordIdx:-1,editingIdx:-1,draftText:"",_lastScrolledIdx:l.number({reactive:!1,defaultValue:-1})},updated({changedProps:e}){if(!e.has("playheadMs"))return;let t=this._activeIdx();t>=0&&t!==this._lastScrolledIdx&&(this._lastScrolledIdx=t,this.querySelector(`[data-page-idx="${t}"]`)?.scrollIntoView({block:"nearest"}))},_pages(){return this.clip?.pages||[]},_localT(){return this.playheadMs-(this.clip?.start||0)},_activeIdx(){let e=this._localT();return this._pages().findIndex(t=>e>=t.start&&e<t.end)},_patchPages(e){let t=this.clip;t?.id&&P.setCaptionPages(t.id,e)},_patchPage(e,t){let s=this._pages().map((n,i)=>i===e?{...n,...t}:n);this._patchPages(s)},_patchWord(e,t,s){let n=this._pages()[e];if(!n)return;let i=n.words.map((c,d)=>{if(d!==t)return c;let u={...c,...s};return s.emph===null&&delete u.emph,u}),o=Math.min(...i.map(c=>c.start)),r=Math.max(...i.map(c=>c.end));this._patchPage(e,{words:i,start:Math.min(n.start,o),end:Math.max(n.end,r)})},_seekTo(e){P.scrub((this.clip?.start||0)+e)},_commitText(e){let t=this._pages()[e],s=this.draftText.trim().split(/\s+/).filter(Boolean);if(this.editingIdx=-1,!t||!s.length)return;let n=s.length===t.words.length?t.words.map((i,o)=>({...i,text:s[o]})):Ci(s,t.start,t.end);this._patchPage(e,{words:n})},_splitPage(e,t){let s=this._pages()[e];if(!s||t<=0||t>=s.words.length)return;let n=s.words.slice(0,t),i=s.words.slice(t),o=i[0].start,r=[...this._pages()];r.splice(e,1,{...s,words:n,end:o},{...s,words:i,start:o}),this._patchPages(r),this.selWordIdx=-1},_splitAtPlayhead(e){let t=this._pages()[e],s=this._localT();if(!t)return;let n=t.words.findIndex(i=>i.start>=s);this._splitPage(e,n)},_mergeWithNext(e){let t=this._pages(),s=t[e],n=t[e+1];if(!s||!n)return;let i={...s,words:[...s.words,...n.words],end:n.end},o=[...t];o.splice(e,2,i),this._patchPages(o)},_deletePage(e){this._patchPages(this._pages().filter((t,s)=>s!==e)),this.expandedIdx=-1},_addPageAtPlayhead(){let e=Math.max(0,this._localT()),t={start:e,end:e+1200,words:[{text:"word",start:e,end:e+800}]};this._patchPages([...this._pages(),t])},_exportSrt(){let e=this.clip;P.downloadBlob(new Blob([Kc(this._pages(),e?.start||0)],{type:"text/plain"}),`${this.slug||"captions"}.srt`)},_exportVtt(){let e=this.clip;P.downloadBlob(new Blob([Yc(this._pages(),e?.start||0)],{type:"text/vtt"}),`${this.slug||"captions"}.vtt`)},_importSrt(){let e=document.createElement("input");e.type="file",e.accept=".srt,.vtt,text/plain",e.onchange=async()=>{let t=e.files?.[0];if(!t)return;let s=this.clip,n=Gc(await t.text()),i=s?.start||0,o=n.map(r=>({start:r.startMs-i,end:r.endMs-i,text:r.text})).filter(r=>r.end>0).map(r=>{let c=Math.max(0,r.start);return{start:c,end:r.end,words:Ci(r.text.split(/\s+/).filter(Boolean),c,r.end)}});if(!o.length)return void se.notify({title:"Import failed",body:"No cues found in that file.",kind:"warning"});this._patchPages(o),se.notify({title:"Captions imported",body:`${o.length} pages loaded from ${t.name}.`,kind:"info"})},e.click()},_renderWordEditor(e,t,s){let n=(i,o)=>this._patchWord(e,s,{[i]:Math.max(0,(t[i]||0)+o)});return a`
      <div class="cp-word-editor">
        <div class="cp-we-row">
          <span class="cp-we-label">Start</span>
          <button class="cp-we-btn" @click=${()=>n("start",-100)}>−.1</button>
          <span class="cp-we-time">${eo(t.start)}</span>
          <button class="cp-we-btn" @click=${()=>n("start",100)}>+.1</button>
          <button class="cp-we-btn" title="Set start to playhead"
            @click=${()=>this._patchWord(e,s,{start:Math.max(0,this._localT())})}>
            <lc-icon name="locate-fixed" size="10"></lc-icon>
          </button>
          <span class="cp-we-label">End</span>
          <button class="cp-we-btn" @click=${()=>n("end",-100)}>−.1</button>
          <span class="cp-we-time">${eo(t.end)}</span>
          <button class="cp-we-btn" @click=${()=>n("end",100)}>+.1</button>
        </div>
        <div class="cp-we-row">
          <span class="cp-we-label">Emphasis</span>
          ${mf.map(i=>a`
            <button class="cp-emph-swatch ${t.emph?.color===i?"is-on":""}" style="background:${i}"
              @click=${()=>this._patchWord(e,s,{emph:{...t.emph||{},color:i}})}></button>
          `)}
          ${ff.map(i=>a`
            <button class="cp-we-btn ${t.emph?.scale===i.value?"is-on":""}"
              @click=${()=>this._patchWord(e,s,{emph:{...t.emph||{},scale:i.value}})}>${i.label}</button>
          `)}
          ${t.emph?a`
            <button class="cp-we-btn" title="Clear emphasis" @click=${()=>this._patchWord(e,s,{emph:null})}>
              <lc-icon name="x" size="10"></lc-icon>
            </button>
          `:""}
        </div>
      </div>
    `},_renderExpanded(e,t){let s=this._localT(),n=this.selWordIdx;return a`
      <div class="cp-expanded">
        <div class="cp-words">
          ${e.words.map((i,o)=>a`
            <button class="cp-word ${s>=i.start&&s<i.end?"is-live":""} ${n===o?"is-sel":""} ${i.emph?"has-emph":""}"
              style=${i.emph?.color?`border-bottom-color:${i.emph.color}`:""}
              @click=${()=>{this.selWordIdx=n===o?-1:o}}>${i.text}</button>
          `)}
        </div>
        ${n>=0&&e.words[n]?this._renderWordEditor(t,e.words[n],n):""}
        <div class="cp-page-actions">
          ${n>0?a`
            <button class="cp-action" @click=${()=>this._splitPage(t,n)}>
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
    `},render(){let e=this.clip;if(!e)return a``;let t=this._pages(),s=this._activeIdx();return a`
      <div class="cp-root">
        <div class="cp-toolbar">
          <button class="cp-action" @click=${()=>this._addPageAtPlayhead()} title="Add a caption page at the playhead">
            <lc-icon name="plus" size="11"></lc-icon> Add
          </button>
          ${e.source?.hash?a`
            <button class="cp-action" @click=${()=>P.regenerateCaptions(this.clip)} title="Rebuild all pages from the source transcript">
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
          ${t.map((n,i)=>a`
            <div class="cp-row ${i===s?"is-active":""}" data-page-idx=${i}>
              <button class="cp-time" title="Jump here" @click=${()=>this._seekTo(n.start)}>${eo(e.start+n.start)}</button>
              ${this.editingIdx===i?a`
                <input class="cp-text-input" .value=${this.draftText}
                  @input=${o=>this.draftText=o.target.value}
                  @keydown=${o=>{o.key==="Enter"&&this._commitText(i),o.key==="Escape"&&(this.editingIdx=-1)}}
                  @blur=${()=>this._commitText(i)} />
              `:a`
                <button class="cp-text" title="Click to edit"
                  @click=${()=>{this.editingIdx=i,this.draftText=Xc(n),this.expandedIdx=i,setTimeout(()=>this.querySelector(".cp-text-input")?.focus(),30)}}>
                  ${Xc(n)}
                </button>
              `}
              <button class="cp-chev" title=${this.expandedIdx===i?"Collapse":"Words & timing"}
                @click=${()=>{this.expandedIdx=this.expandedIdx===i?-1:i,this.selWordIdx=-1}}>
                <lc-icon name=${this.expandedIdx===i?"chevron-up":"chevron-down"} size="12"></lc-icon>
              </button>
            </div>
            ${this.expandedIdx===i?this._renderExpanded(n,i):""}
          `)}
        </div>
      </div>
    `}});var hf=e=>{try{return`${e.layers?.length||0}:${JSON.stringify(e.layers).length}:${e.meta?.background||""}`}catch{return Math.random().toString(36)}},Jc=j({tag:"studio-carousel-filmstrip",style:!0,props:{pages:[],activePage:0,slug:"",thumbs:l.object({defaultValue:{}}),dragFrom:-1,dragOver:-1},connected(){this._refreshThumbs()},updated(){return this._refreshThumbs()},async _refreshThumbs(){let e=this.pages||[],t=be(),s=!1,n={...this.thumbs};for(let i=0;i<e.length;i++){let o=`${i}:${hf(e[i])}`;if(n[`p${i}`]?.key!==o)try{let r=await _t(e[i],{format:"png",quality:.7,fs:t,slug:this.slug});r&&(n[`p${i}`]={key:o,url:URL.createObjectURL(r)},s=!0)}catch{}}for(let i of Object.keys(n))Number(i.slice(1))>=e.length&&(delete n[i],s=!0);s&&(this.thumbs=n)},_emit(e,t){this.$emit(e,t)},_onDragStart(e,t){this.dragFrom=t,e.dataTransfer.effectAllowed="move";try{e.dataTransfer.setData("text/plain",String(t))}catch{}},_onDragOver(e,t){e.preventDefault(),this.dragOver!==t&&(this.dragOver=t)},_onDrop(e,t){e.preventDefault();let s=this.dragFrom;this.dragFrom=-1,this.dragOver=-1,!(s<0||s===t)&&this._emit("move",{from:s,to:t})},_onDragEnd(){this.dragFrom=-1,this.dragOver=-1},render(){let e=this.pages||[];return a`
      <div class="cf-root">
        <div class="cf-strip">
          ${e.map((t,s)=>{let n=this.thumbs[`p${s}`],i=s===this.activePage;return a`
              <div class="cf-slide ${i?"is-active":""} ${this.dragOver===s?"is-dragover":""}"
                draggable="true"
                @click=${()=>this._emit("select",{idx:s})}
                @dragstart=${o=>this._onDragStart(o,s)}
                @dragover=${o=>this._onDragOver(o,s)}
                @drop=${o=>this._onDrop(o,s)}
                @dragend=${()=>this._onDragEnd()}>
                <div class="cf-thumb" style=${n?.url?`background-image:url(${n.url})`:""}></div>
                <span class="cf-index">${s===0?"Cover":s+1}</span>
                <div class="cf-slide-actions">
                  <button class="cf-mini" title="Design" @click=${o=>{o.stopPropagation(),this._emit("design",{idx:s})}}>
                    <lc-icon name="palette" size="11"></lc-icon>
                  </button>
                  <button class="cf-mini" title="Duplicate" @click=${o=>{o.stopPropagation(),this._emit("duplicate",{idx:s})}}>
                    <lc-icon name="copy" size="11"></lc-icon>
                  </button>
                  ${e.length>1?a`
                    <button class="cf-mini cf-danger" title="Remove" @click=${o=>{o.stopPropagation(),this._emit("remove",{idx:s})}}>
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
    `}});var to=e=>e.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/_/g," ").replace(/\b\w/g,t=>t.toUpperCase());var we=e=>e.id||e.key||"",ds=e=>e.defaultValue!==void 0?e.defaultValue:e.default,so=(e=[])=>{let t={};for(let s of e){let n=we(s);n&&(t[n]=ds(s))}return t},bf=e=>e.media?"media-uri":e.type==="longtext"?"textarea":e.type==="list"?"array":e.type==="boolean"?"checkbox":e.type||"text",yf=e=>e.map(t=>typeof t=="string"?t:{value:t.value,label:t.label??t.value}),Zc=(e,t)=>{let s=we(e),n={name:s,label:e.label||to(s),type:bf(e),required:!!e.required};if(e.placeholder&&(n.placeholder=e.placeholder),e.help&&(n.help=e.help),e.options&&(n.options=yf(e.options)),ds(e)!==void 0&&(n.defaultValue=ds(e)),e.min!==void 0&&(n.min=e.min),e.step!==void 0&&(n.step=e.step),e.media&&(n.accept=e.media),e.type!=="list")return e.max!==void 0&&(n.max=e.max),n;n.itemFields=(e.itemSchema??[]).filter(r=>we(r)).map(r=>Zc(r,t)),n.addLabel=t.addLabel??"Add",n.emptyLabel=t.emptyLabel??"No items yet. Click Add to begin.";let i=e.dataImporter,o=t.onImportClick;return i!==void 0&&i.length>0&&o!==void 0&&(n.actions=[{label:"Import",icon:"import",title:`Import data from ${i}`,onClick:()=>o(i)}]),n},Tn=(e=[],t={})=>e.filter(s=>we(s)).map(s=>Zc(s,t));ne("media-uri",(e,t,s,n)=>n`
  <library-uri-field
    name=${e.name}
    .value=${t??""}
    accept=${e.accept||""}
    placeholder=${e.placeholder||""}
    @change=${i=>s(i.detail?.value)}
  ></library-uri-field>
`);var us=e=>so(e),fe=(e,t,s,n={})=>a`
  <lc-form
    layout="stacked"
    .fields=${Tn(e,n)}
    .data=${t||{}}
    @field-change=${i=>s(i.detail.name,i.detail.value)}
  ></lc-form>
`;var ed=e=>/^\d{1,2}$/.test(String(e.text||"").trim()),td=e=>{let t=e.box;return typeof t?.h=="number"?t.h:0},sd=(e,t)=>{let s=e?.layers??[],n=null;for(let u of s)u.type==="text"&&!ed(u)&&(!n||(u.fontSize||0)>(n.fontSize||0))&&(n=u);let i=s.filter(u=>(u.type==="image"||u.type==="gif")&&u.src),r=s.find(u=>u.type==="shape"&&u.shape==="rect"&&td(u)>0&&td(u)<.013&&u.color&&u.color!=="#000000")?.color||"#FABD2F";if(t==="cta")return{text:n?.text||"Follow for more \u{1F30D}",accent:r,photoUri:i[0]?.src||""};let c={title:n?.text||"",accent:r,photoUri:i[0]?.src||"",photos:i.map(u=>u.src)};if(t!=="item")return c;let d=s.find(u=>u.type==="text"&&ed(u));return{...c,n:d?Number(d.text):1,detail:""}};var at=e=>!!e&&typeof e=="object"&&!Array.isArray(e),no=e=>at(e)&&typeof e.over=="string";var ro=e=>Rs(e)?.path.split("||").map(t=>t.trim())??[],io=e=>at(e)?Object.values(e).flatMap(t=>tt(t)):[],oo=e=>at(e)?Object.values(e).flatMap(t=>ro(typeof t=="string"?t:at(t)&&typeof t.path=="string"?t.path:"")):[],nd=e=>Array.isArray(e)?e.flatMap(t=>at(t)?[...ct(t.if),...io(t.set)]:[]):[],vf=e=>Array.isArray(e)?e.flatMap(t=>at(t)?[...typeof t.match=="string"?ro(t.match):[],...ct(t.if),...io(t.style),...io(t.set)]:[]):[],wf=e=>[...oo(e.bind),...nd(e.when),...e.type==="text"?[...tt(e.text),...(e.spans??[]).flatMap(t=>tt(t.text)),...vf(e.highlight)]:[]];var id=e=>{let t=new Set,s=(n,i)=>{for(let o of n.split("||")){let r=o.trim().split(".")[0];!r||r.startsWith("$")||t.add(i?.get(r)??r)}};for(let n of Object.values(e.outputs??{}))for(let i of n.pages??[]){if(ct(i.showIf).forEach(r=>s(r)),at(i.repeat)&&typeof i.repeat.over=="string"&&s(i.repeat.over),oo(i.meta?.bind).forEach(r=>s(r)),nd(i.meta?.when).forEach(r=>s(r)),at(i.template)&&!(i.layers??[]).length){let r=i.template;tt(r.id).forEach(c=>s(c)),typeof r.inputs=="string"?ro(r.inputs).forEach(c=>s(c)):oo(r.inputs).forEach(c=>s(c))}let o=new Map((i.layers??[]).map(r=>[r.id,r]));for(let r of i.layers??[]){let c=no(r.repeat)?r:r.parentId?o.get(r.parentId):null,d=c&&no(c.repeat)?c.repeat:null,u=d?new Map([[d.as||"item",d.over.split("||")[0].trim().split(".")[0]]]):void 0;no(r.repeat)&&r.repeat.over.split("||").forEach(p=>s(p)),ct(r.showIf).forEach(p=>s(p,u)),wf(r).forEach(p=>s(p,u))}}return t};var Cn=({build:e,delay:t=200})=>pe({props:{previews:l.object({attribute:!1,defaultValue:{}}),previewsPending:!1,_previewTimer:l.number({reactive:!1,defaultValue:0}),_previewKey:l.string({reactive:!1,defaultValue:""}),_previewSeq:l.number({reactive:!1,defaultValue:0})},disconnected(){clearTimeout(this._previewTimer),this._previewSeq+=1,this.revokePreviews()},schedulePreviews(){clearTimeout(this._previewTimer),this._previewTimer=window.setTimeout(()=>this.drawPreviews(),t)},async drawPreviews(){let s=await this[e]();if(!s||s.key===this._previewKey)return;let n=++this._previewSeq;this._previewKey=s.key,this.previewsPending=!0;let i={};for(let o of s.items)try{let r=await _t(o.scene,o.options);r&&(i[o.id]=URL.createObjectURL(r))}catch{}if(n!==this._previewSeq){for(let o of Object.values(i))URL.revokeObjectURL(o);return}this.revokePreviews(),this.previews=i,this.previewsPending=!1},revokePreviews(){for(let s of Object.values(this.previews||{}))try{URL.revokeObjectURL(s)}catch{}this.previews={}},resetPreviews(){this._previewKey="",this._previewSeq+=1,this.revokePreviews()}});var ao=e=>e.variables.filter(t=>t.type==="list"&&t.itemSchema?.length===1&&t.itemSchema[0].key==="uri").map(t=>String(t.key)),xf=(e,t)=>{let s={...e};for(let n of t)s[n]=(Array.isArray(e[n])?e[n]:[]).map(i=>typeof i=="string"?{uri:i}:i);return s},od=(e,t)=>{let s={...e};for(let n of t)s[n]=(Array.isArray(e[n])?e[n]:[]).map(i=>i&&typeof i=="object"?i.uri:i).filter(Boolean);return s},rd=j({tag:"studio-design-swap-modal",style:!0,mixins:[Cn({build:"_previewJob"})],props:{open:!1,slug:"",page:l.object({defaultValue:null}),pageIdx:0,values:l.object({defaultValue:{}}),selectedId:"",kindId:"",entries:l.array({defaultValue:[]}),_docsSeq:l.number({reactive:!1,defaultValue:0}),_docs:l.object({reactive:!1,defaultValue:null}),_loadSeq:l.number({reactive:!1,defaultValue:0})},events:{apply:l.object({idx:l.number(),templateId:l.string(),inputs:l.object()}),close:l.any()},willUpdate({changedProps:e}){if(e.has?.("open")&&this.open&&this.page)return this._load()},_pageKind(){let e=B.projectTemplateKind({templateId:this.page?.template?.id??null});return e?.id.startsWith("slide-")?e.id:this.pageIdx===0?"slide-cover":"slide-item"},async _load(){let e=++this._loadSeq,t=this.page,s=this._pageKind(),n=B.templateKind(s),i=await B.templateEntries({kind:s}),o=await Promise.all(i.map(async d=>[d.id,await B.loadTemplate(d.id).catch(()=>null)]));if(e!==this._loadSeq||!n)return;this._docs=new Map(o.filter(([,d])=>d)),this.kindId=s,this.entries=i;let r=t.template?.id;this.selectedId=r&&this._docs.has(r)?r:i[0]?.id||"";let c=s.slice(6);this.values=xf({...sd(t,c),...t.template?.inputs||{}},ao(n)),this._docsSeq+=1,this.resetPreviews(),queueMicrotask(()=>this.schedulePreviews())},_kind(){return this.kindId?B.templateKind(this.kindId):null},_fields(){let e=this._kind(),t=this._docs?.get(this.selectedId);if(!e||!t)return[];let s=id(t);for(let n of e.computed??[])if(s.has(String(n.key))&&Array.isArray(n.from))for(let i of n.from)s.add(String(i));return e.variables.filter(n=>s.has(String(n.key)))},_onChange(e,t){this.values={...this.values,[e]:t},this.schedulePreviews()},_previewJob(){let e=this._kind();if(!this.open||!e||!this._docs)return null;let t=od(this.values,ao(e)),s=oa(e,t),n=[];for(let i of this.entries){let o=this._docs.get(i.id),r=o?ea(o,s,{kind:e,outputs:["slide"]}).outputs.slide?.pages[0]:null;r&&n.push({id:i.id,scene:r,options:{format:"jpg",quality:.7,scale:.22,fs:be(),slug:this.slug}})}return{key:JSON.stringify([this.kindId,this._docsSeq,t]),items:n}},_close(){this.open=!1,this.$emit("close")},_apply(){let e=this._kind();!this.selectedId||!e||(this.$emit("apply",{idx:this.pageIdx,templateId:this.selectedId,inputs:od(this.values,ao(e))}),this._close())},async _edit(){let e=await B.customizeTemplate(this.selectedId);this._close(),e.outputs[0]&&await ge(e.outputs[0].uri)},async _reset(){let e=this.entries.find(t=>t.id===this.selectedId);!e?.edited||!e.builtin||await se.confirm(`Reset "${e.name}"?

Your changes to the design go; undo brings them back.`)&&(await B.resetTemplate(e.id),await this._load())},render(){if(!this.open||!this.page)return a``;let e=this.entries.find(t=>t.id===this.selectedId)??null;return a`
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
            ${fe(this._fields(),this.values,(t,s)=>this._onChange(t,s))}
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
    `}});var En=e=>pe({connected(){let t=s=>this[e](s);window.addEventListener("keydown",t),this.$own(()=>window.removeEventListener("keydown",t))}});var ad=e=>{let t=new Map;for(let s of Xr)t.set(s.id,{label:s.label,items:[]});for(let s of As()){if(s.appliesTo!=="any"&&e&&!s.appliesTo.includes(e))continue;let n=t.get(s.category);n&&n.items.push(s)}return[...t.values()].filter(s=>s.items.length>0)},ld=j({tag:"studio-filter-strip",mixins:[En("_onKey")],style:!0,props:{filters:l.array({defaultValue:[]}),clipType:"",mode:"add",focused:!1},events:{"filter-add":l.object({id:l.string()}),"filter-replace":l.object({id:l.string()})},_onKey(e){if(this.mode!=="cycle"||!this.focused)return;let t=e.target;if(t&&(t.tagName==="INPUT"||t.tagName==="TEXTAREA"||t.isContentEditable)||e.key!=="ArrowLeft"&&e.key!=="ArrowRight")return;e.preventDefault();let s=this._allFilterIds();if(!s.length)return;let n=this._activeFilterId(),i=n?s.indexOf(n):-1,o=e.key==="ArrowRight"?(i+1)%s.length:(i-1+s.length)%s.length;this._pick(s[o])},_allFilterIds(){return ad(this.clipType).flatMap(e=>e.items.map(t=>t.id))},_activeFilterId(){return this.filters.length&&this.filters[this.filters.length-1]?.id||null},_pick(e){this.mode==="cycle"?this.$emit("filter-replace",{id:e}):this.$emit("filter-add",{id:e})},render(){let e=ad(this.clipType),t=this.mode==="cycle"?this._activeFilterId():null;return a`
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
        ${e.map(s=>a`
          <div class="fs-group">
            <div class="fs-cat-label">${s.label}</div>
            <div class="fs-chips">
              ${s.items.map(n=>a`
                <button class="fs-chip ${t===n.id?"is-active":""}"
                  title=${n.name}
                  @click=${()=>this._pick(n.id)}>
                  <lc-icon name=${n.icon||"circle"} size="11"></lc-icon>
                  <span>${n.name}</span>
                </button>
              `)}
            </div>
          </div>
        `)}
      </div>
    `}});var lo=(e,t,s)=>{let n=t??e.default,i=`${Number(n).toFixed(e.step>=1?0:2)}${e.suffix||""}`;return a`
    <label class="filter-param">
      <span class="filter-param-label">${e.label} <span class="filter-param-value">${i}</span></span>
      <input type="range" class="filter-param-slider"
        min=${e.min} max=${e.max} step=${e.step}
        .value=${String(n)}
        @input=${o=>s(Number(o.target.value))} />
    </label>
  `},ps=({icon:e,name:t,unknown:s,onRemove:n,body:i})=>s?a`
    <div class="anim-item anim-unknown">
      ${s}
      <button class="anim-remove" @click=${n}><lc-icon name="x" size="11"></lc-icon></button>
    </div>
  `:a`
    <div class="anim-item">
      <div class="anim-item-header">
        <lc-icon name=${e||"circle"} size="12" class="text-primary"></lc-icon>
        <span class="anim-name">${t}</span>
        <button class="anim-remove" title="Remove" @click=${n}>
          <lc-icon name="x" size="11"></lc-icon>
        </button>
      </div>
      ${i??D}
    </div>
  `,cd=j({tag:"studio-filter-stack",style:!0,props:{filters:l.array({defaultValue:[]}),clipType:"any",emptyText:"No filters yet. Add a color tweak, look preset, or effect below."},events:{"filters-change":l.object({filters:l.array()})},_emitChange(e){this.$emit("filters-change",{filters:e})},_add(e){this._emitChange([...this.filters||[],{id:e,params:kt(e)}])},_replaceLast(e){let t=[...this.filters||[]],s={id:e,params:kt(e)};t.length===0?t.push(s):t[t.length-1]=s,this._emitChange(t)},_remove(e){let t=[...this.filters||[]];t.splice(e,1),this._emitChange(t)},_patchParams(e,t){this._emitChange((this.filters||[]).map((s,n)=>n===e?{...s,params:{...s.params||{},...t}}:s))},render(){let e=this.filters||[];return a`
      <div class="anim-section">
        ${e.length===0?a`<div class="anim-empty">${this.emptyText}</div>`:a`
            <div class="anim-list">
              ${e.map((t,s)=>{let n=ui(t.id);return ps({icon:n?.icon,name:n?.name,unknown:n?"":`Unknown filter: ${t.id}`,onRemove:()=>this._remove(s),body:n?a`
                    <div class="anim-item-fields anim-item-fields-col">
                      ${(n.params||[]).map(i=>lo(i,t.params?.[i.key],o=>this._patchParams(s,{[i.key]:o})))}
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
    `}});var $f=[{id:"all",label:"All"},{id:"sans-serif",label:"Sans"},{id:"serif",label:"Serif"},{id:"display",label:"Display"},{id:"handwriting",label:"Script"},{id:"monospace",label:"Mono"}],dd=j({tag:"studio-font-picker",style:!0,props:{value:"",open:!1,fonts:[],brandFonts:[],category:"all",search:""},events:{pick:l.object({family:l.string(),value:l.string()})},async connected(){this.fonts=await fa(),this.value&&Jt(this.value),this._loadBrand(),this.$own(Ie(pa,()=>this._loadBrand()))},async _loadBrand(){let e=await B.getBrandKit();this.brandFonts=Ns(e).fonts.filter(t=>t.family);for(let t of this.brandFonts)Jt(t.family,t.weights)},_filtered(){let e=this.fonts;if(this.category!=="all"&&(e=e.filter(t=>t.category===this.category)),this.search){let t=this.search.toLowerCase();e=e.filter(s=>s.family.toLowerCase().includes(t))}return e},_pick(e,t){Jt(e),this.value=e,this.open=!1,this.$emit("pick",{family:e,value:t?`token:font.${t}|${e}`:e})},_onItemHover(e){Jt(e)},render(){return a`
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
              ${$f.map(e=>a`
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
    `}});var co=[{id:"png",mime:"image/png",ext:"png",label:"PNG",supportsAlpha:!0,supportsQuality:!1},{id:"jpg",mime:"image/jpeg",ext:"jpg",label:"JPG",supportsAlpha:!1,supportsQuality:!0},{id:"webp",mime:"image/webp",ext:"webp",label:"WebP",supportsAlpha:!0,supportsQuality:!0}],ud=j({tag:"studio-image-export-modal",style:!0,props:{open:!1,meta:l.object(),format:"png",quality:.92,transparent:!1,scale:1},events:{close:l.any(),export:l.object({props:{format:l.string(),quality:l.number(),transparent:l.boolean(),scale:l.number()}})},_formatDef(){return co.find(e=>e.id===this.format)||co[0]},_close(){this.open=!1,this.$emit("close")},_submit(){let e=this._formatDef();this.$emit("export",{format:e.id,quality:e.supportsQuality?this.quality:1,transparent:e.supportsAlpha&&this.transparent,scale:this.scale||1}),this.open=!1},render(){if(!this.open)return a``;let e=this._formatDef(),t=this.meta?.width||0,s=this.meta?.height||0;return a`
      <lc-modal size="sm" ?open=${this.open}
        @modal-close=${()=>this._close()}>
        <div slot="header" class="flex items-center gap-2 text-sm font-semibold">
          <lc-icon name="image-down" size="16"></lc-icon> Export image
        </div>

        <div class="iexp-body">
          <div class="iexp-row">
            <div class="iexp-label">Format</div>
            <div class="iexp-format-row">
              ${co.map(n=>a`
                <button class="iexp-format ${this.format===n.id?"is-active":""}"
                  @click=${()=>this.format=n.id}>${n.label}</button>
              `)}
            </div>
          </div>

          <div class="iexp-row">
            <div class="iexp-label">Size</div>
            <div class="iexp-format-row">
              ${[.5,1,2].map(n=>a`
                <button class="iexp-format ${this.scale===n?"is-active":""}"
                  @click=${()=>this.scale=n}>${n}×</button>
              `)}
            </div>
          </div>

          ${e.supportsQuality?a`
            <div class="iexp-row">
              <div class="iexp-label">Quality · ${Math.round(this.quality*100)}%</div>
              <input type="range" class="iexp-slider"
                min="0.5" max="1" step="0.01"
                .value=${String(this.quality)}
                @input=${n=>this.quality=Number(n.target.value)} />
            </div>
          `:""}

          ${e.supportsAlpha?a`
            <label class="iexp-toggle">
              <input type="checkbox" .checked=${this.transparent}
                @change=${n=>this.transparent=n.target.checked} />
              Transparent background
            </label>
          `:""}

          <div class="iexp-info">
            <lc-icon name="image" size="11"></lc-icon> ${Math.round(Number(t)*(this.scale||1))}×${Math.round(Number(s)*(this.scale||1))} · ${e.label}
          </div>
        </div>

        <div slot="footer" class="flex items-center justify-end gap-2">
          <lc-button ghost size="sm" @click=${()=>this._close()}>Cancel</lc-button>
          <lc-button primary size="sm" @click=${()=>this._submit()}>
            <lc-icon name="download" size="13"></lc-icon> Export
          </lc-button>
        </div>
      </lc-modal>
    `}});var kf=oe(),pd=ae([]),Jk=kr(()=>Le.value),In=ae(0),_f=oe(),fd=ae([]),hd=oe(),uo=(e,t)=>{let s=e.peek();return e.subscribe(n=>{n!==s&&(s=n,t(n))})};var md=!1;zr.subscribe(e=>{md||e===null||(md=!0,_f.emit({newMode:null}))});uo(Lr.changed,()=>{pd.value=pd.peek().slice(),kf.emit({})});uo(Fr,()=>{In.value=In.peek()+1});uo(Nr,()=>{In.value=In.peek()+1});var An=(e,t,{loading:s,empty:n,error:i,ensure:o=!0}={})=>()=>{o&&Promise.resolve(e.ensure()).catch(()=>{});let r=e.value.value;if(r!=null)return n&&Array.isArray(r)&&r.length===0?n():t(r);let c=e.error.value;return c?i?i(c):a`<lc-flex justify="center" class="py-16"><lc-text size="sm" class="text-muted">${G("lc-async","failed")}</lc-text></lc-flex>`:(e.pending.value,s?s():a`<lc-flex justify="center" class="py-16"><lc-spinner></lc-spinner></lc-flex>`)};var Sf=320,po=new Map,mo=()=>({meta:{width:480,height:480,fps:30,duration:1e3,background:"#15152a"},layers:[{id:"bg",type:"color-bg",start:0,duration:1e3,gradient:{from:"#34346a",to:"#0e0e1c",angle:135}},{id:"green",type:"shape",shape:"rect",start:0,duration:1e3,x:.8,y:.8,width:200,height:200,color:"#22c55e",cornerRadius:16},{id:"circ",type:"shape",shape:"ellipse",start:0,duration:1e3,x:.34,y:.4,width:210,height:210,color:"#ff6b35"},{id:"rect",type:"shape",shape:"rect",start:0,duration:1e3,x:.62,y:.56,width:180,height:180,color:"#3b82f6",cornerRadius:28},{id:"txt",type:"text",start:0,duration:1e3,text:"Aa",x:.5,y:.48,fontFamily:"Anton",fontWeight:400,fontSize:150,color:"#ffffff",align:"center"}]}),fo=async(e,t)=>{try{let s=await _t(e,{format:"webp",quality:.82,scale:Sf/e.meta.width,t});return s?URL.createObjectURL(s):""}catch{return""}},ho=async(e,t)=>{if(po.has(e))return po.get(e);let s=await t();return po.set(e,s),s},gd=e=>ho(`fx:${e}`,()=>{let t=mo();return t.effects=[{id:e,params:Jr(e)}],fo(t,0)}),bd=e=>ho(`flt:${e}`,()=>{let t=mo();return t.filters=[{id:e,params:kt(e)}],fo(t,0)}),yd=e=>ho(`an:${e}`,()=>{let t=mo(),s=Gr(e)||{},n=s.duration||400,i=t.layers.find(o=>o.id==="txt");return i&&(i.animations=[{presetId:e,range:"in",params:s}]),fo(t,Math.round(n*.45))});var Mf=["youtube.com","youtu.be","instagram.com","tiktok.com","x.com","twitter.com","vimeo.com","facebook.com","fb.watch","reddit.com"],Tf=e=>{if(!/^https?:\/\//i.test(String(e||"")))return!1;try{let t=new URL(String(e)).hostname.toLowerCase();return Mf.some(s=>t===s||t.endsWith(`.${s}`))}catch{return!1}},Dt=e=>/^https?:\/\//i.test(String(e||"").trim()),vd=e=>{let t=String(e||"").trim();return t?Dt(t)?{kind:Tf(t)?"social-url":"url",url:t}:{kind:"query",text:t}:{kind:"empty"}};var Lt=e=>{let t=Array.isArray(e)?e:[e];return pe({props:{_thumbObserver:l.object({reactive:!1,defaultValue:null})},connected(){this.$own(()=>{this._thumbObserver?.disconnect(),this._thumbObserver=null})},updated(){queueMicrotask(()=>this._observeThumbs())},_observeThumbs(){if(this.isConnected){this._thumbObserver?.disconnect(),this._thumbObserver=new IntersectionObserver(s=>{for(let n of s){if(!n.isIntersecting)continue;let i=n.target,o=t.find(r=>i.matches(r.selector));o&&this[o.load](i.dataset[o.key]||"")}},{rootMargin:t[0]?.rootMargin||"200px"});for(let s of t)for(let n of this.querySelectorAll(s.selector))this._thumbObserver.observe(n)}}})},wd=e=>pe({connected(){let t=new IntersectionObserver(s=>{s.some(n=>n.isIntersecting)&&this[e]()},{rootMargin:"100px"});t.observe(this),this.$own(()=>t.disconnect())}});var Cf={"project.json":"clapperboard"},Ef={json:"braces",md:"file-text"},If=e=>{let t=e.split(".").pop()?.toLowerCase()||"";return Cf[e]||Ef[t]||qs(Zt(t))},go=Ur,xd=e=>e.replace(go,"").replace(/\/+$/,""),ms=e=>ge(Ze(xd(e))),Af=e=>{if(e.endsWith("/project.json"))return ms(e.replace(/project\.json$/,""))},Pf=e=>e.replace(/\/+$/,"").split("/").pop()||"",bo=(e,t)=>{let s=t.tree[e];if(!s)return"";let n=Pf(e),i=!!t.expanded[e];if(s.type==="file")return a`
      <lc-tree-item label=${n} icon=${If(n)}
        @click=${d=>{d.stopPropagation(),Af(e)}}>
      </lc-tree-item>
    `;let o=s.project,r=o&&o.name||n,c=o?o.kind==="image"?"image":"clapperboard":i?"folder-open":"folder";return a`
    <lc-tree-item label=${r} icon=${c} ?expanded=${i}
      @click=${d=>{d.stopPropagation(),t.on.toggle(e)}}>
      ${o?a`
        <button slot="actions" class="lp-mini-btn" title="Open project"
          @click=${d=>{d.stopPropagation(),ms(e)}}>
          <lc-icon name="arrow-up-right" size="11"></lc-icon>
        </button>
      `:""}
      ${i?(s.children||[]).map(d=>bo(d,t)):""}
    </lc-tree-item>
  `},jf=(e,t)=>{let s=t.tree[e],n=s?.project;if(!n)return"";let i=n.kind==="image"?"image":n.kind==="carousel"?"layers":"clapperboard";return a`
    <div class="cs-project-row">
      <button class="cs-project-main" @click=${()=>ms(e)}>
        <lc-icon name=${i} size="13" class="cs-project-icon"></lc-icon>
        <span class="cs-project-label">${n.name||xd(e)}</span>
      </button>
      <button class="cs-project-kebab" title="Project actions" @click=${o=>t.on.showProjectMenu(o,e)}>
        <lc-icon name="ellipsis-vertical" size="12"></lc-icon>
      </button>
    </div>
    ${t.expanded[e]?a`
      <div class="cs-project-files">
        <lc-tree>${(s.children||[]).map(o=>bo(o,t))}</lc-tree>
      </div>
    `:""}
  `},Rf=e=>{let s=(e.tree[go]?.children||[]).filter(o=>!o.replace(go,"").split("/")[0].startsWith("_"));if(!s.length)return a`
    <div class="px-3 py-5 text-center">
      <lc-icon name="clapperboard" size="32" class="text-primary opacity-35"></lc-icon>
      <div class="mt-2 text-xs font-semibold">No projects yet</div>
    </div>
  `;let n=s.filter(o=>e.tree[o]?.project),i=s.filter(o=>!e.tree[o]?.project);return a`
    <div class="px-1 py-1">
      ${n.map(o=>jf(o,e))}
      ${i.length?a`<lc-tree>${i.map(o=>bo(o,e))}</lc-tree>`:""}
    </div>
  `},$d=e=>a`
  <lc-sidebar-section label="Media" .count=${e.projectCount} ?collapsed=${e.collapsed}
    @toggle=${t=>e.on.toggleCollapsed(t.detail.collapsed)}>
    <lc-button slot="actions" size="xs" ghost @click=${t=>e.on.showNewProjectMenu(t)}>
      <lc-icon name="plus" size="11"></lc-icon> New
    </lc-button>
    ${An(e.projects,()=>Rf(e),{loading:()=>a`<div class="p-3 text-xs text-muted">Loading…</div>`})}
  </lc-sidebar-section>
`;var yo=null,Of=()=>{if(yo?.isConnected)return yo;let e=document.createElement("lc-context-menu");return document.body.appendChild(e),yo=e,e},je=(e,{items:t,target:s,point:n,anchor:i,position:o="bottom-left"})=>{let r=n??(e?{x:e.clientX,y:e.clientY}:{x:0,y:0}),c=Of(),d=i??(e?.currentTarget instanceof Element?e.currentTarget:null);d?c.openFor(d,{items:t,target:s,position:o}):c.openAt(r.x,r.y,{items:t,target:s})};var kd={renders:"render",needs:"project"},Df=e=>kd[e]?{source:kd[e]}:{kind:e},Lf=async e=>{if(!e)return{items:[],thumbs:{}};let t=await ca();return{items:t,thumbs:await va(t)}},zf=e=>({id:`asset:${e.uri}`,kind:"asset",label:e.name||e.title||"Asset",icon:qs(e.kind),category:e.kind||"other",meta:e.source==="render"?"Render":e.kind||"",asset:{uri:e.uri,kind:String(e.kind||""),ext:String(e.ext||"")}}),_d=j({tag:"studio-insert-browser",style:!0,mixins:[Lt({selector:"[data-insert]",key:"insert",load:"_ensureThumb"})],props:{mode:l.string({defaultValue:"insert",sync:"local"}),insertTab:l.string({defaultValue:"media",sync:"studioDoc"}),insertCategory:l.string({defaultValue:"all",sync:"studioDoc"}),recentInserts:l.array({defaultValue:[],sync:"studioDoc"}),project:l.object({defaultValue:null,sync:"studioDoc",key:"activeProject"}),selectedClip:l.object({defaultValue:null,sync:"studioDoc"}),query:"",importing:!1,library:l.array({defaultValue:[]}),thumbs:l.object({defaultValue:{}}),itemThumbs:l.object({defaultValue:{}}),tree:l.object({defaultValue:{}}),expanded:l.object({defaultValue:{}}),projectCount:0,_media:l.object({reactive:!1,defaultValue:null}),_projects:l.object({reactive:!1,defaultValue:null})},async connected(){this._media=hi(()=>Lf(be()),{name:"studio:insert-media",invalidateOn:hd}),this._projects=hi(()=>{let e=be();return e?Wr({fs:e}):{tree:{},projectCount:0}},{name:"studio:insert-projects"}),this.$own([this._media.subscribe(e=>{this.library=e?.items??[],this.thumbs=e?.thumbs??{}}),fd.subscribe(()=>this._media.invalidate()),Ie(Ls,()=>{this._media.invalidate(),this._projects.invalidate()}),Ie(Fs,()=>this._media.invalidate()),ma.on(()=>this._media.invalidate()),this._projects.subscribe(e=>{this.tree=e?.tree??{},this.projectCount=e?.projectCount??0}),this._media.dispose,this._projects.dispose]),await Promise.all([this._media.ensure(),this._projects.ensure()])},_kind(){return this.project?.kind||"video"},_category(){return Aa(this.insertTab,this.insertCategory,this._kind())},_assetItems(){let e=this._category(),t=this.insertTab==="audio"?"audio":e;return ya(this.library,Df(t)).filter(s=>!s.disabled&&s.uri&&(this.insertTab!=="media"||s.kind!=="audio")).map(zf)},_selectionItems(){let e=this._category();return e==="filters"?As().map(t=>({id:`filter:${t.id}`,kind:"filter",refId:t.id,label:t.name,icon:t.icon||"palette",category:e})):e==="effects"?Ps.map(t=>({id:`effect:${t.id}`,kind:"effect",refId:t.id,label:t.label,icon:t.icon||"wand-2",category:e})):e==="animations"?Is(this.selectedClip?.type||"text").map(t=>({id:`preset:${t.id}`,kind:"preset",refId:t.id,label:t.label,icon:t.icon||"sparkles",category:e})):[]},_items(){let e=this.insertTab,t=this._category(),s=Pa(e,{kind:this._kind(),snippets:na()});return e==="media"||e==="audio"?Ws([...Hs(s,t==="all"?"all":"capture"),...this._assetItems()],this.query):e==="effects"?Ws([...Hs(s,t),...this._selectionItems()],this.query):Ws(Hs(s,t),this.query)},async _ensureThumb(e){if(!e||this.itemThumbs[e]!==void 0)return;let[t,s]=[e.slice(0,e.indexOf(":")),e.slice(e.indexOf(":")+1)],n="";try{if(t==="snippet"){let i=dt(s);i&&i.build&&(n=await B.snippetPreview(i,us(i.inputs||[])))}else if(t==="filter")n=await bd(s);else if(t==="effect")n=await gd(s);else if(t==="preset")n=await yd(s);else return}catch{n=""}this.itemThumbs={...this.itemThumbs,[e]:n}},async _onSearchKey(e){if(e.key!=="Enter"||!Dt(this.query)||this.importing)return;let t=vd(this.query);if(!(t.kind!=="url"&&t.kind!=="social-url")){this.importing=!0;try{let s=await B.importFromUrl(t.url,{audioOnly:this.insertTab==="audio"});se.notify({title:"Added to the library",body:s.name,kind:"success"}),this.query=""}catch(s){se.notify({title:"Import failed",body:s instanceof Error?s.message:String(s),kind:"error"})}this.importing=!1}},_onDragStart(e,t){t.kind!=="asset"||!t.asset||!e.dataTransfer||ba(e.dataTransfer,t.asset)},_onContextMenu(e,t){let s=[{label:"Insert",icon:"plus",action:()=>P.insertItem(t)}];if(t.kind==="asset"&&t.asset&&s.push({label:"Remove from library",icon:"trash-2",action:()=>{la(t.asset.uri)}}),t.kind==="snippet"&&t.userDefined&&t.snippetId){let n=t.snippetId;s.push({label:"Delete snippet",icon:"trash-2",action:()=>sa(n)})}e.preventDefault(),je(null,{items:s,point:{x:e.clientX,y:e.clientY}})},_renderTile(e){let t=e.kind==="asset"&&e.asset?this.thumbs[String(e.asset.uri)]:this.itemThumbs[e.id];return a`
      <lc-tile size="sm" aspect="16/9" interactive data-insert=${e.id} title=${e.description||e.label}
        src=${t||""} icon=${t?"":e.icon} label=${e.label} meta=${e.meta||""} badge=${e.configurable?"Options":""}
        draggable=${e.kind==="asset"?"true":"false"}
        @dragstart=${s=>this._onDragStart(s,e)}
        @select=${()=>P.insertItem(e)}
        @contextmenu=${s=>this._onContextMenu(s,e)}></lc-tile>
    `},_renderInsert(){let e=P,t=this._kind(),s=this._category(),n=Dt(this.query)?[]:this._items(),i=this.recentInserts.map(r=>n.find(c=>c.id===r)).filter(r=>!!r).slice(0,4),o=this.insertTab==="effects"&&s!=="transition"&&!this.selectedClip;return a`
      <div class="ib-head">
        <lc-input size="sm" fullWidth icon=${this.importing?"loader":Dt(this.query)?"link":"search"} placeholder="Search or paste a URL" .value=${this.query}
          ?disabled=${this.importing}
          @input=${r=>{this.query=String(r.detail.value||"")}}
          @keydown=${r=>this._onSearchKey(r)}></lc-input>
        <div class="ib-tabs" role="tablist">
          ${Ea.map(r=>a`
            <button class="ib-tab ${this.insertTab===r.id?"is-active":""}" role="tab" data-insert-tab=${r.id}
              aria-selected=${this.insertTab===r.id?"true":"false"} @click=${()=>e.openInsertBrowser(r.id)}>
              <lc-icon name=${r.icon} size="15"></lc-icon>
              <span>${r.label}</span>
            </button>
          `)}
        </div>
        <div class="ib-chips">
          ${Ia(this.insertTab,t).map(r=>a`
            <lc-tag size="sm" clickable ?selected=${s===r.id} @click=${()=>{e.insertCategory=r.id}}>${r.label}</lc-tag>
          `)}
        </div>
      </div>
      <div class="ib-body">
        ${o?a`<div class="ib-hint">Select a clip to apply these to it.</div>`:""}
        ${i.length&&!this.query?a`
          <section>
            <div class="ib-section-title">Recent</div>
            <div class="ib-grid">${i.map(r=>this._renderTile(r))}</div>
          </section>
        `:""}
        <section>
          ${i.length&&!this.query?a`<div class="ib-section-title">All</div>`:""}
          ${this.insertTab==="media"||this.insertTab==="audio"?An(this._media,()=>this._renderGrid(n),{loading:()=>a`<div class="ib-hint">Loading…</div>`}):this._renderGrid(n)}
        </section>
      </div>
    `},_renderGrid(e){return e.length?a`<div class="ib-grid">${e.map(t=>this._renderTile(t))}</div>`:Dt(this.query)?a`<div class="ib-empty">Press Enter to import this link into the library.</div>`:this.query?a`<div class="ib-empty">Nothing matches "${this.query}".</div>`:this.insertTab==="media"||this.insertTab==="audio"?a`<div class="ib-empty">
          <lc-icon name="cloud-upload" size="22" class="opacity-50"></lc-icon>
          <div class="mt-1.5 font-semibold">No assets yet</div>
        </div>`:a`<div class="ib-empty">Nothing here for this project.</div>`},_renderProjects(){return $d({tree:this.tree,expanded:this.expanded,projectCount:this.projectCount,collapsed:!1,projects:this._projects,on:{toggleCollapsed:()=>{},showNewProjectMenu:()=>ge("templates://browse"),toggle:e=>{this.expanded={...this.expanded,[e]:!this.expanded[e]}},showProjectMenu:(e,t)=>{e.stopPropagation(),je(e,{items:[{label:"Open",icon:"arrow-up-right",action:()=>ms(t)}],anchor:e.currentTarget,position:"bottom-right"})}}})},render(){return a`
      <div class="ib-root">
        <div class="ib-mode">
          <lc-segmented size="sm" block .options=${[{value:"insert",label:"Insert"},{value:"projects",label:"Projects"}]} value=${this.mode}
            @change=${e=>{this.mode=e.detail.value}}></lc-segmented>
        </div>
        ${this.mode==="projects"?a`<div class="ib-body">${this._renderProjects()}</div>`:this._renderInsert()}
      </div>
    `}});var Sd=({event:e,stripCol:t,rowsEl:s,msPerPx:n=Ks})=>{if(!t||!s||!e)return null;let i=t.getBoundingClientRect(),o=s.getBoundingClientRect(),r=Math.max(0,e.clientX-i.left),c=Math.max(0,e.clientY-o.top),d=Math.max(0,Ys(r*n)),u=Math.max(0,Math.floor(c/mt));return{ms:d,displayIdx:u}},Pn=(e,t)=>{let s=new Set;if(!e)return s;if(s.add(e),(t||[]).find(i=>i.id===e)?.type==="group")for(let i of t)i.parentId===e&&s.add(i.id);return s},fs=({rows:e,displayIdx:t,allLayers:s,sourceSet:n})=>{let i=(s||[]).filter(r=>!n.has(r.id)),o=null;for(let r=t;r<(e||[]).length;r++){let c=e[r];if(c.depth===0&&!n.has(c.layer.id)){o=c.layer;break}}return o?i.findIndex(r=>r.id===o.id)+1:0},Md=({rows:e,displayIdx:t,allLayers:s})=>fs({rows:e,displayIdx:t,allLayers:s,sourceSet:new Set});var Ff={"color-bg":"square",image:"image",video:"film",text:"type",audio:"audio-lines",shape:"shapes",group:"folder"},Td=(e,t)=>a`
  <input type="text" class="lp-rename" data-rename=${e.id}
    .value=${e.name||""}
    @click=${s=>s.stopPropagation()}
    @blur=${s=>t.commitRename(e,s.target.value)}
    @keydown=${s=>{s.key==="Enter"?s.target.blur():s.key==="Escape"&&(t.cancelRename(),s.target.blur())}} />
`,Nf=(e,t)=>{let{selectedClipIds:s,renamingId:n,timeline:i,dragPrefix:o,on:r}=t,c=s?.includes(e.id),d=!!e.hidden,u=(i?.layers||[]).filter($=>$.parentId===e.id).length,p=e.name||"Group",w=n===e.id,y=!!e.locked;return a`
    <lc-draggable dragged-id="${o}${e.id}" handle=".cr-row-grip">
      <div class="lp-row lp-group-row ${c?"is-selected":""} ${d?"is-off":""} ${y?"is-locked":""}"
        title="${p} · ${u} child${u===1?"":"ren"}"
        @click=${$=>r.rowClick($,e)}>
        <div class="cr-row-grip" role="button" aria-label="Drag to reorder">
          <lc-icon name="grip-vertical" size="14"></lc-icon>
        </div>
        <button class="cr-row-eye ${d?"is-off":""}"
          title=${d?"Show group":"Hide group"}
          @click=${$=>r.toggleVisibility($,e)}>
          <lc-icon name=${d?"eye-off":"eye"} size="13"></lc-icon>
        </button>
        <button class="cr-row-lock ${y?"is-on":""}" data-lock
          title=${y?"Unlock group":"Lock group"}
          @click=${$=>r.toggleLock($,e)}>
          <lc-icon name=${y?"lock":"lock-open"} size="12"></lc-icon>
        </button>
        <button class="cr-row-caret"
          title=${e.collapsed?"Expand":"Collapse"}
          @click=${$=>{$.stopPropagation(),r.toggleGroupCollapse(e)}}>
          <lc-icon name=${e.collapsed?"chevron-right":"chevron-down"} size="11"></lc-icon>
        </button>
        <lc-icon name="folder" size="12" class="lp-type cr-group-icon"></lc-icon>
        ${w?Td(e,r):a`
          <span class="lp-name"
            @dblclick=${$=>{$.stopPropagation(),r.startRename(e)}}>${p}</span>
        `}
        <span class="lp-group-count">${u}</span>
        <button class="cr-row-kebab"
          title="More"
          @click=${$=>r.openMenu($,e)}>
          <lc-icon name="ellipsis-vertical" size="12"></lc-icon>
        </button>
      </div>
    </lc-draggable>
  `},Vf=(e,t,s)=>{let{selectedClipIds:n,renamingId:i,dragPrefix:o,on:r}=s,c=n?.includes(e.id),d=e.hidden,u=Ff[e.type]||"circle",p=me[e.type],w=et(e),y=ke(s.timeline.layers||[],e),$=`${p?.label||e.type}${d?" \xB7 hidden":""}${y?" \xB7 locked":""}`,T=i===e.id;return a`
    <lc-draggable dragged-id="${o}${e.id}" handle=".cr-row-grip">
      <div class="lp-row ${t?"lp-child-row":""} ${c?"is-selected":""} ${d?"is-off":""} ${y?"is-locked":""}"
        title=${$}
        style=${t?`padding-left:${t*16}px;`:""}
        @click=${S=>r.rowClick(S,e)}>
        <div class="cr-row-grip" role="button" aria-label="Drag to reorder">
          <lc-icon name="grip-vertical" size="14"></lc-icon>
        </div>
        <button class="cr-row-eye ${d?"is-off":""}"
          title=${d?"Show":"Hide"}
          @click=${S=>r.toggleVisibility(S,e)}>
          <lc-icon name=${d?"eye-off":"eye"} size="13"></lc-icon>
        </button>
        <button class="cr-row-lock ${y?"is-on":""}" data-lock
          title=${y?"Unlock":"Lock"}
          @click=${S=>r.toggleLock(S,e)}>
          <lc-icon name=${y?"lock":"lock-open"} size="12"></lc-icon>
        </button>
        <lc-icon name=${u} size="12" class="lp-type"></lc-icon>
        ${T?Td(e,r):a`
          <span class="lp-name"
            @dblclick=${S=>{S.stopPropagation(),r.startRename(e)}}>${w}</span>
        `}
        <button class="cr-row-kebab"
          title="More"
          @click=${S=>r.openMenu(S,e)}>
          <lc-icon name="ellipsis-vertical" size="12"></lc-icon>
        </button>
      </div>
    </lc-draggable>
  `},Cd=(e,t)=>e.isGroup?Nf(e.layer,t):Vf(e.layer,e.depth,t);var qf=new Map;var zt=(e,t)=>{let s=qf.get(e);if(s!==void 0)return s.run(t)};var vo=(e,t)=>{P.selectClip(e.id,"set"),setTimeout(()=>zt(t),0)},Bf=(e,{onRename:t}={})=>{let s=P;if(e.type==="group")return[{label:"Rename group",icon:"pencil",group:"1",action:()=>t?.(e)},{label:e.locked?"Unlock group":"Lock group",icon:e.locked?"lock-open":"lock",group:"1",action:()=>s.toggleLock(e.id)},{label:"Save as snippet\u2026",icon:"bookmark-plus",group:"1",action:()=>s.saveGroupAsSnippet(e.id)},{label:"Ungroup",icon:"ungroup",group:"1",action:()=>s.ungroup(e.id)},{label:"Delete group + children",icon:"trash-2",group:"9",action:()=>s.deleteGroupCascade(e.id)}];let n=[{label:"Rename",icon:"pencil",group:"1",action:()=>t?.(e)},{label:"Duplicate",icon:"copy",group:"1",action:()=>s.duplicateLayer(e.id)},{label:e.locked?"Unlock":"Lock",icon:e.locked?"lock-open":"lock",group:"1",action:()=>s.toggleLock(e.id)},{label:"Split at playhead",icon:"scissors",group:"1",action:()=>s.splitLayers([e.id])}];return e.parentId&&n.push({label:"Remove from group",icon:"folder-minus",group:"2",action:()=>s.removeFromGroup(e.id)}),n.push({label:"Bring to front",icon:"chevrons-up",group:"3",action:()=>s.layerFront(e.id)},{label:"Bring forward",icon:"chevron-up",group:"3",action:()=>s.layerUp(e.id)},{label:"Send backward",icon:"chevron-down",group:"3",action:()=>s.layerDown(e.id)},{label:"Send to back",icon:"chevrons-down",group:"3",action:()=>s.layerBack(e.id)}),e.type==="image"&&n.push({label:"Replace image",icon:"image",group:"4",action:()=>vo(e,"studio.image.replace")},{label:"Remove background",icon:"scissors",group:"4",action:()=>vo(e,"studio.image.removeBg")},{label:"Remove object",icon:"eraser",group:"4",action:()=>vo(e,"studio.image.erase")}),n.push({label:"Delete",icon:"trash-2",group:"9",action:()=>s.deleteClip(e.id)}),n},bt=(e,t,s)=>{je(null,{items:Bf(e,s),target:e,point:t})};var wo="studio-layer:",Ed=j({tag:"studio-layer-panel",style:!0,props:{timeline:l.object(),selectedClipIds:l.array({defaultValue:[]}),renamingId:""},_displayRows(){return Es(this.timeline?.layers||[])},_toggleGroupCollapse(e){P.updateClip(e.id,{collapsed:!e.collapsed})},_toggleVisibility(e,t){e.stopPropagation(),e.preventDefault(),P.updateClip(t.id,{hidden:!t.hidden})},_toggleLock(e,t){e.stopPropagation(),e.preventDefault(),P.toggleLock(t.id)},_onRowClick(e,t){if(this.renamingId===t.id)return;let s=e.shiftKey||e.metaKey||e.ctrlKey?"toggle":"set";P.selectClip(t.id,s)},_openRowMenu(e,t){e.stopPropagation(),P.selectClip(t.id,"set");let s=e.currentTarget.getBoundingClientRect();bt(t,{x:s.left,y:s.bottom+4},{onRename:n=>this._startRename(n)})},_startRename(e){this.renamingId=e.id,setTimeout(()=>{let t=this.querySelector(`input[data-rename="${e.id}"]`);t?.focus(),t?.select()},0)},_commitRename(e,t){this.renamingId="";let s=(t||"").trim();s!==(e.name||"")&&P.updateClip(e.id,{name:s||null})},_rowCtx(){return{timeline:this.timeline,selectedClipIds:this.selectedClipIds,renamingId:this.renamingId,dragPrefix:wo,on:{rowClick:(e,t)=>this._onRowClick(e,t),toggleVisibility:(e,t)=>this._toggleVisibility(e,t),toggleLock:(e,t)=>this._toggleLock(e,t),openMenu:(e,t)=>this._openRowMenu(e,t),startRename:e=>this._startRename(e),commitRename:(e,t)=>this._commitRename(e,t),cancelRename:()=>{this.renamingId=""},toggleGroupCollapse:e=>this._toggleGroupCollapse(e)}}},_onLayerDrop(e){let t=P;if(!e?.draggedId?.startsWith?.(wo))return;let s=e.draggedId.slice(wo.length),n=this.timeline?.layers||[];if(!n.find(r=>r.id===s))return;let i=Pn(s,n),o=fs({rows:this._displayRows(),displayIdx:e.index??0,allLayers:n,sourceSet:i});i.size>1?t.moveLayers([...i],o):t.moveLayer(s,o)},render(){if(!this.timeline)return a``;let e=this._displayRows(),t=this._rowCtx();return a`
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
            .onDropped=${s=>this._onLayerDrop(s)}>
            ${e.map(s=>Cd(s,t))}
          </lc-droparea>
        `}
      </div>
    `}});var Uf=[["year",31536e6],["month",2592e6],["week",6048e5],["day",864e5],["hour",36e5],["minute",6e4]],Id=(e,t="en",s=Date.now())=>{let n=Date.parse(e||"");if(Number.isNaN(n))return"";let i=n-s;try{let o=new Intl.RelativeTimeFormat(t,{numeric:"auto"});for(let[r,c]of Uf)if(Math.abs(i)>=c)return o.format(Math.round(i/c),r);return o.format(0,"second")}catch{return""}};var Hf=30*864e5,Wf=9,Kf=[{value:"",label:"All"},{value:"video",label:"Reel"},{value:"carousel",label:"Carousel"},{value:"image",label:"Image"},{value:"story",label:"Story"}],Yf={video:"clapperboard",image:"image",carousel:"layers",story:"smartphone"},Gf={video:"Reel",image:"Image",carousel:"Carousel",story:"Story"},Ad=e=>Le.value.includes(e),xo=e=>{let t=e.kind||"video",s=Number(e.width)||0,n=Number(e.height)||0;return t==="image"&&s&&n/s>1.7?"story":t},Xf=()=>document.documentElement.lang||navigator.language||"en",Pd=j({tag:"studio-projects-view",style:!0,mixins:[Lt([{selector:"[data-cover]",key:"cover",load:"_ensureCover"},{selector:"[data-template]",key:"template",load:"_ensureTemplateThumb"}])],props:{uri:l.string(),projects:l.array({defaultValue:[]}),rendered:l.object({attribute:!1,defaultValue:{}}),covers:l.object({attribute:!1,defaultValue:{}}),templates:l.array({defaultValue:[]}),templateTotal:0,templateThumbs:l.object({attribute:!1,defaultValue:{}}),kind:"",kinds:l.array({defaultValue:[]}),show:"progress",loaded:!1,unavailable:""},async connected(){let e=await St();if(!e.ready){this.unavailable=e.error,this.loaded=!0;return}let t=()=>(this.covers={},this._loadProjects());return this.$own([Ie(Ls,t),Ie(Fs,t),Ie(zs,()=>this._loadTemplates())]),Promise.all([this._loadProjects(),this._loadTemplates()])},async _loadProjects(){let e=Array.isArray(this.kinds)&&this.kinds.length?this.kinds:void 0,t=await B.listProjects({kinds:e}).catch(()=>[]),s=await Promise.all(t.map(n=>B.listRenders(n.slug).then(i=>i.length).catch(()=>0)));this.rendered=Object.fromEntries(t.map((n,i)=>[n.slug,s[i]])),this.projects=t,this.loaded=!0},async _loadTemplates(){let t=(await B.templateEntries().catch(()=>[])).filter(s=>B.templateKind(s.kind)?.creates);this.templateTotal=t.length,this.templates=t.slice(0,4)},async _ensureCover(e){if(!e||this.covers[e]!==void 0)return;let t=this.projects.find(n=>n.slug===e);if(!t)return;this.covers={...this.covers,[e]:""};let s=await B.projectCover(t);this.covers={...this.covers,[e]:s||""}},async _ensureTemplateThumb(e){if(!e||this.templateThumbs[e]!==void 0)return;this.templateThumbs={...this.templateThumbs,[e]:""};let t=await B.templatePreview(e,{width:160}).catch(()=>null);this.templateThumbs={...this.templateThumbs,[e]:t||""}},_fromIdea(){if(Ad("planning"))return ge("planning://ideas");zt("studio.newMedia",{kind:this.kind==="story"?"image":this.kind})},async _use(e){let t=B.templateKind(e.kind);if(t){if(t.manage?.use)return t.manage.use(e.id);await B.createFromTemplate({templateId:e.id,name:e.name,inputs:Os(t,{}),open:!0})}},_status(e){return this.rendered[e.slug]?{label:"Rendered",variant:"success"}:e.updatedAt&&e.updatedAt!==e.createdAt?{label:"Editing",variant:"warning"}:{label:"Draft",variant:"default"}},_kindLine(e){let t=xo(e),s=[Gf[t]||t];t==="video"&&e.durationMs&&s.push(`${Math.round(Number(e.durationMs)/1e3)}s`);let n=e.updatedAt?Id(e.updatedAt,Xf()):"";return n&&s.push(n),s.join(", ")},_visible(){let e=this.kind?this.projects.filter(n=>xo(n)===this.kind):this.projects;if(this.show==="all")return e;let t=Date.now()-Hf,s=e.filter(n=>(Date.parse(n.updatedAt||"")||0)>=t);return(s.length?s:e).slice(0,Wf)},_renderProject(e){let t=this._status(e),s=this.covers[e.slug],n=()=>ge(Ze(e.slug));return a`
      <lc-media-card class="pv-card" role="button" tabindex="0" aspect="4/5" .scrim=${!1} src=${s||""} alt=${e.name}
        data-cover=${e.slug} data-project=${e.slug}
        @click=${n} @keydown=${i=>{i.key==="Enter"&&n()}}>
        <lc-badge slot="top" soft dot size="sm" variant=${t.variant}>${t.label}</lc-badge>
        ${s?"":a`<lc-icon slot="bottom" class="pv-kind-icon" name=${Yf[xo(e)]||"clapperboard"} size="20"></lc-icon>`}
        <span class="pv-name">${e.name}</span>
        <span class="pv-meta">${this._kindLine(e)}</span>
      </lc-media-card>
    `},_renderGrid(){let e=this._visible();return a`
      <section class="pv-section">
        <div class="pv-head">
          <lc-segmented size="sm" .options=${[{value:"progress",label:"In progress"},{value:"all",label:`All ${this.projects.length} projects`}]} value=${this.show}
            @change=${t=>{this.show=t.detail.value}}></lc-segmented>
          <span class="pv-spacer"></span>
          <lc-segmented size="sm" .options=${Kf} value=${this.kind}
            @change=${t=>{this.kind=t.detail.value}}></lc-segmented>
        </div>
        <div class="pv-grid">
          ${e.map(t=>this._renderProject(t))}
          <lc-card class="pv-idea" border-style="dashed" hover role="button" tabindex="0" data-from-idea
            @click=${()=>this._fromIdea()} @keydown=${t=>{t.key==="Enter"&&this._fromIdea()}}>
            <lc-empty-state size="sm" icon="lightbulb" title="From an idea" description=${Ad("planning")?"Turn a scripted idea into a project.":"Start a new project."}></lc-empty-state>
          </lc-card>
        </div>
        ${this.loaded&&!e.length?a`<p class="pv-none">No projects of this kind yet.</p>`:""}
      </section>
    `},_renderTemplates(){return this.templates.length?a`
      <lc-card class="pv-templates" icon="layout-template" heading="Start from a template" padding="none">
        <lc-button slot="actions" size="xs" ghost @click=${()=>ge("studio://templates")}>Browse all ${this.templateTotal}</lc-button>
        ${this.templates.map(e=>{let t=B.templateKind(e.kind),s=this.templateThumbs[e.id];return a`
            <lc-list-row flat class="pv-template" data-template-row=${e.id} label=${e.name} hint=${e.description||t?.description||""}
              @select=${()=>this._use(e)}>
              <lc-tile slot="leading" size="sm" aspect="4/5" data-template=${e.id} src=${s||""} icon=${s?"":t?.icon||"layout-template"}></lc-tile>
              <lc-button slot="trailing" size="sm" @click=${n=>{n.stopPropagation(),this._use(e)}}>Use</lc-button>
            </lc-list-row>
          `})}
      </lc-card>
    `:""},render(){return this.unavailable?a`
        <div class="pv-root">
          <div class="pv-inner">
            <lc-empty-state icon="folder" title="Studio is unavailable" description=${this.unavailable}></lc-empty-state>
          </div>
        </div>
      `:a`
      <div class="pv-root">
        <div class="pv-inner">
          ${this._renderGrid()}
          ${this._renderTemplates()}
        </div>
      </div>
    `}});var Qf=e=>typeof e=="string"&&e.startsWith("token:color."),Jf=e=>typeof e=="string"&&e.startsWith("token:font."),Zf=e=>String(e).replace(/^token:color\./,"").split("|")[0],eh=e=>String(e).replace(/^token:font\./,"").split("|")[0],$o=e=>e.brandKit??null,th=[300,400,500,600,700,800],sh=(e,t,s)=>{let n=e.brandColors||[];return n.length?s`
    <div class="brand-swatches">
      ${n.map(i=>s`
        <button class="brand-swatch" title=${`${i.name||i.value}${i.role?` (${i.role}, brand-linked)`:""}`}
          style="background:${i.value}"
          @click=${()=>t(i.role?`token:color.${i.role}|${i.value}`:i.value)}></button>
      `)}
    </div>
  `:""},jd=(e,t,s)=>s`
  <span class="field-input flex items-center gap-1.5 text-xs">
    <lc-icon name="palette" size="12" class="text-primary"></lc-icon> Brand · ${e}
    <button class="ml-auto opacity-60 hover:opacity-100" title="Unlink from brand" @click=${t}>
      <lc-icon name="x" size="11"></lc-icon>
    </button>
  </span>
`;ne("clip-color",(e,t,s,n)=>{let i=Qf(t),o=i?Vs(t,$o(e))||"#000000":t||"#000000";return n`
    <div class="flex gap-1.5 items-center">
      <input type="color" class="color-swatch" .value=${o} @input=${r=>s(r.target.value)} />
      ${i?jd(Zf(t),()=>s(o),n):n`<input type="text" class="field-input flex-1 font-mono" .value=${t??""}
            @input=${r=>s(r.target.value)} />`}
    </div>
    ${sh(e,s,n)}
  `});ne("clip-gradient",(e,t,s,n)=>{let i=t||{};return n`
    <div class="flex gap-1.5 items-center">
      <input type="color" class="color-swatch" .value=${i.from||"#000000"}
        @input=${o=>s({...i,from:o.target.value})} />
      <span class="text-muted">→</span>
      <input type="color" class="color-swatch" .value=${i.to||"#000000"}
        @input=${o=>s({...i,to:o.target.value})} />
      <input type="number" placeholder="angle" class="field-input w-16 flex-none" .value=${String(i.angle??180)}
        @input=${o=>s({...i,angle:Number(o.target.value)})} />
    </div>
  `});ne("clip-pan",(e,t,s,n)=>{let i=t||{scale:1,x:0,y:0};return n`
    <div class="grid grid-cols-3 gap-1.5">
      <input type="number" step="0.01" placeholder="scale" class="field-input" .value=${String(i.scale??1)}
        @input=${o=>s({...i,scale:Number(o.target.value)})} />
      <input type="number" step="5" placeholder="x" class="field-input" .value=${String(i.x??0)}
        @input=${o=>s({...i,x:Number(o.target.value)})} />
      <input type="number" step="5" placeholder="y" class="field-input" .value=${String(i.y??0)}
        @input=${o=>s({...i,y:Number(o.target.value)})} />
    </div>
  `});ne("clip-font",(e,t,s,n)=>{let i=Jf(t),o=i?Vs(t,$o(e))||"":t||"";return n`
    ${i?n`<div class="mb-1">${jd(eh(t),()=>s(o),n)}</div>`:""}
    <studio-font-picker .value=${o}
      @pick=${r=>s(r.detail.value??r.detail.family)}></studio-font-picker>
  `});ne("clip-weight",(e,t,s,n)=>{let i=Vs(e.fontFamily,$o(e)),o=(i?ha(i)?.variants:null)||th,r=Number(t)||400;return n`
    <div class="weight-row">
      ${o.map(c=>n`
        <button class="weight-chip ${r===c?"is-active":""}"
          @click=${()=>s(c)}>${c}</button>
      `)}
    </div>
  `});ne("clip-icon",(e,t,s,n)=>n`
  <div class="flex gap-1.5 items-center">
    <input type="text" class="field-input flex-1 font-mono" placeholder="e.g. star, heart, zap"
      .value=${t??""} @input=${i=>s(i.target.value)} />
  </div>
`);ne("clip-markup",(e,t,s,n)=>{let i=e.spans,o=Array.isArray(i)&&i.length>0&&!Qs(i),r=!o&&Qs(i)?Na(i):t??"";return n`
    <textarea rows="3" class="field-input field-textarea" .value=${r} ?disabled=${o}
      @input=${c=>s(c.target.value)}></textarea>
    ${o?n`<span class="text-xs text-muted">Styled text: edit via the slide's design form.</span>`:""}
    ${!o&&Qs(i)?n`<span class="text-xs text-muted">==word== renders in the accent color.</span>`:""}
  `});ne("clip-file",(e,t,s,n)=>{let i=typeof t=="string"?t:"",{thumbUrl:o,onUpload:r,onReplace:c,onRemoveBg:d,onErase:u}=e,p=(e.accept||"image/*").includes("image");return n`
    <div class="flex gap-2 items-start">
      <div class="file-thumb" style=${o?`background-image:url(${o});`:""}>
        ${o?"":n`<lc-icon name="image" size="16" class="text-muted"></lc-icon>`}
      </div>
      <div class="flex-1 flex flex-col gap-1">
        <input type="text" class="field-input font-mono" placeholder="assets/your-image.png" .value=${i}
          @input=${w=>s(w.target.value)} />
        <div class="flex gap-1">
          <label class="file-upload-label">
            Upload
            <input type="file" accept=${e.accept||"image/*"}
              @change=${w=>{let y=w.target.files?.[0];y&&r(y),w.target.value=""}} />
          </label>
          ${i?n`<button class="file-clear-button" @click=${()=>s("")}>Clear</button>`:""}
          ${i&&p?n`
            ${c?n`<button class="file-clear-button" @click=${c}><lc-icon name="image" size="11"></lc-icon> Replace</button>`:""}
            ${d?n`<button class="file-clear-button" @click=${()=>d(i)}><lc-icon name="scissors" size="11"></lc-icon> Remove BG</button>`:""}
            ${u?n`<button class="file-clear-button" @click=${()=>u(i)}><lc-icon name="eraser" size="11"></lc-icon> Erase</button>`:""}
          `:""}
        </div>
      </div>
    </div>
  `});var Rd=new Set(["box.x","box.y","rotation","opacity"]),nh=new Set(["color","gradient","pan","font","weight","icon"]),ih=(e,t)=>{let s={name:e.key,label:e.label,type:"text"};return e.help&&(s.help=e.help),e.options&&(s.options=e.options),e.min!=null&&(s.min=e.min),e.max!=null&&(s.max=e.max),e.step!=null&&(s.step=e.step),e.type==="longtext"?e.key==="text"&&t?.type==="text"?{...s,cmsType:"clip-markup"}:{...s,type:"textarea",rows:3}:e.type==="boolean"?{...s,type:"checkbox",checkboxLabel:e.label}:e.type==="file"?{...s,cmsType:"clip-file",accept:e.accept||"image/*"}:nh.has(e.type)?{...s,cmsType:`clip-${e.type}`}:e.type==="select"||e.type==="number"?{...s,type:e.type}:s},jn=(e,t)=>e.filter(s=>!Rd.has(s.key)).map(s=>ih(s,t)),Rn=(e,t)=>e?.type==="number"?t===""||t==null?null:Number(t):e?.type==="checkbox"?!!t:t,Od=(e,t)=>{if(!e.length)return[];let[s,...n]=e.map(i=>t(i));return s.filter(i=>!Rd.has(i.key)&&i.type!=="file"&&n.every(o=>o.some(r=>r.key===i.key&&r.type===i.type)))},Dd=(e,t)=>{let s={};for(let n of t){let i=e.map(o=>o[n.key]);i.every(o=>o===i[0])&&(s[n.key]=i[0])}return s};var oh=[{value:"normal",label:"Normal"},{value:"multiply",label:"Multiply"},{value:"screen",label:"Screen"},{value:"overlay",label:"Overlay"},{value:"darken",label:"Darken"},{value:"lighten",label:"Lighten"},{value:"color-dodge",label:"Color dodge"},{value:"color-burn",label:"Color burn"},{value:"hard-light",label:"Hard light"},{value:"soft-light",label:"Soft light"},{value:"difference",label:"Difference"},{value:"exclusion",label:"Exclusion"},{value:"hue",label:"Hue"},{value:"saturation",label:"Saturation"},{value:"color",label:"Color"},{value:"luminosity",label:"Luminosity"}],rh=[{value:"alpha",label:"Alpha (transparency)"},{value:"luma",label:"Luma (brightness)"}],Ld=({clip:e,on:t})=>{let s=P;return!e.type||e.type==="audio"||e.type==="color-bg"?"":a`
      <studio-filter-stack
        .filters=${e.filters||[]}
        .clipType=${e.type}
        @filters-change=${n=>s.updateClip(e.id,{filters:n.detail.filters})}>
      </studio-filter-stack>
      <button class="text-xs px-2 py-1 rounded border border-primary text-primary self-start flex items-center gap-1 hover:bg-default-hover"
        @click=${()=>t.openGallery("filters")}>
        <lc-icon name="grid-2x2" size="11"></lc-icon> Browse filters…
      </button>
    `},zd=({clip:e,layers:t,on:s})=>{let n=P;if(e.type==="audio"||e.type==="color-bg")return"";let i=e.effects||[],o=e.blend||"normal",r=e.mask||null,c=(t||[]).filter(d=>d.id&&d.id!==e.id&&d.type!=="group"&&d.type!=="audio");return a`
      <div class="anim-section flex flex-col gap-3">
        <label class="filter-param">
          <span class="filter-param-label">Blend mode</span>
          <select class="field-input" @change=${d=>n.updateClip(e.id,{blend:d.target.value})}>
            ${oh.map(d=>a`<option value=${d.value} ?selected=${d.value===o}>${d.label}</option>`)}
          </select>
        </label>

        <div class="flex flex-col gap-1">
          <span class="filter-param-label">Mask (track matte)</span>
          <select class="field-input" @change=${d=>{let u=d.target.value;n.updateClip(e.id,{mask:u?{type:r?.type||"alpha",source:u,invert:r?.invert||!1}:null})}}>
            <option value="" ?selected=${!r?.source}>None</option>
            ${c.map(d=>a`<option value=${d.id} ?selected=${r?.source===d.id}>${d.name||d.type} (${d.id})</option>`)}
          </select>
          ${r?.source?a`
            <div class="flex gap-2 items-center">
              <select class="field-input flex-1" @change=${d=>n.updateClip(e.id,{mask:{...r,type:d.target.value}})}>
                ${rh.map(d=>a`<option value=${d.value} ?selected=${(r.type||"alpha")===d.value}>${d.label}</option>`)}
              </select>
              <label class="flex gap-1 items-center text-xs text-muted">
                <input type="checkbox" ?checked=${!!r.invert} @change=${d=>n.updateClip(e.id,{mask:{...r,invert:d.target.checked}})} /> Invert
              </label>
            </div>`:D}
        </div>

        <div class="flex flex-col gap-1">
          <span class="filter-param-label">GPU effects</span>
          ${i.length===0?a`<div class="anim-empty">No effects. Add a color grade, chroma key, or look below.</div>`:a`<div class="anim-list">
              ${i.map((d,u)=>{let p=Qr(d.id);return ps({icon:p?.icon||"sparkles",name:p?.label,unknown:p?"":`Unknown effect: ${d.id}`,onRemove:()=>n.removeFromClipList(e.id,"effects",u),body:p?a`
                    <div class="anim-item-fields anim-item-fields-col">
                      ${(p.params||[]).map(w=>lo(w,d.params?.[w.key],y=>n.patchClipListParams(e.id,"effects",u,{[w.key]:y})))}
                    </div>
                  `:null})})}
            </div>`}
          <div class="flex flex-wrap gap-1 mt-1">
            <button class="text-xs px-2 py-1 rounded border border-primary text-primary flex items-center gap-1 hover:bg-default-hover"
              @click=${()=>s.openGallery("effects")}>
              <lc-icon name="grid-2x2" size="11"></lc-icon> Browse…
            </button>
            ${Ps.map(d=>a`
              <button class="text-xs px-2 py-1 rounded border border-default flex items-center gap-1 hover:bg-default-hover"
                title=${d.label} @click=${()=>n.addEffect(e.id,d.id)}>
                <lc-icon name=${d.icon||"sparkles"} size="11"></lc-icon> ${d.label}
              </button>`)}
          </div>
        </div>
      </div>
    `};var ah=[{value:"in",label:"Intro (in)"},{value:"out",label:"Outro (out)"},{value:"ambient",label:"Ambient (full)"}],lh=["linear","easeIn","easeOut","easeInOut","easeOutBack","easeInOutBack","easeOutBounce","easeOutElastic"],Fd=({clip:e})=>{let t=P;if(e.type==="audio"||e.type==="color-bg")return"";let s=e.keyframes||[],n=new Set(s.map(o=>o.prop)),i=Ti.filter(o=>!n.has(o.value)&&(o.value!=="textReveal"||e.type==="text"));return a`
      <div class="anim-section flex flex-col gap-3">
        ${s.length===0?a`<div class="anim-empty">No keyframes. Add a property track below to animate it over time (t in ms from clip start).</div>`:D}
        ${s.map((o,r)=>{let c=Ti.find(d=>d.value===o.prop);return a`
            <div class="anim-item flex flex-col gap-1">
              <div class="anim-item-header">
                <lc-icon name="spline" size="12" class="text-primary"></lc-icon>
                <span class="anim-name">${c?.label||o.prop}</span>
                <button class="anim-remove" title="Remove track" @click=${()=>t.removeKeyframeChannel(e.id,r)}><lc-icon name="x" size="11"></lc-icon></button>
              </div>
              <div class="flex flex-col gap-1">
                ${o.channel.map((d,u)=>a`
                  <div class="flex gap-1 items-center text-xs">
                    <input type="number" class="field-input" style="width:4.5rem" .value=${String(d.t??0)} step="50" title="Time (ms)"
                      @change=${p=>t.patchKeyframe(e.id,r,u,{t:Number(p.target.value)})} />
                    <input type="number" class="field-input" style="width:4.5rem" .value=${String(d.value??0)} step=${c?.step||.05} title="Value"
                      @change=${p=>t.patchKeyframe(e.id,r,u,{value:Number(p.target.value)})} />
                    <select class="field-input flex-1" title="Easing into next key" @change=${p=>t.patchKeyframe(e.id,r,u,{easing:p.target.value})}>
                      ${lh.map(p=>a`<option value=${p} ?selected=${(d.easing||"linear")===p}>${p}</option>`)}
                    </select>
                    <button class="anim-remove" title="Remove key" @click=${()=>t.removeKeyframe(e.id,r,u)}><lc-icon name="x" size="10"></lc-icon></button>
                  </div>`)}
                <button class="text-xs px-2 py-1 rounded border border-default self-start flex items-center gap-1 hover:bg-default-hover" @click=${()=>t.addKeyframe(e.id,r)}>
                  <lc-icon name="plus" size="11"></lc-icon> Add key
                </button>
              </div>
            </div>`})}
        ${i.length?a`
          <div class="flex flex-col gap-1">
            <span class="filter-param-label">Animate a property</span>
            <div class="flex flex-wrap gap-1">
              ${i.map(o=>a`
                <button class="text-xs px-2 py-1 rounded border border-default flex items-center gap-1 hover:bg-default-hover" @click=${()=>t.addKeyframeChannel(e.id,o.value)}>
                  <lc-icon name="plus" size="11"></lc-icon> ${o.label}
                </button>`)}
            </div>
          </div>`:D}
      </div>
    `},Nd=({clip:e,addAnimOpen:t,on:s})=>{let n=P;if(e.type==="audio")return"";let i=e.animations||[];return a`
      <div class="anim-section">

        ${i.length===0?a`<div class="anim-empty">No animations yet. Add one below to make this clip move.</div>`:a`
            <div class="anim-list">
              ${i.map((o,r)=>{let c=Yr(o.presetId),d=o.params?.duration??c?.defaultParams.duration??400;return ps({icon:c?.icon,name:c?.label,unknown:c?"":`Unknown preset: ${o.presetId}`,onRemove:()=>n.removeFromClipList(e.id,"animations",r),body:c?a`
                    <div class="anim-item-fields">
                      <select class="anim-input" .value=${o.range||"in"}
                        @change=${u=>n.patchClipListItem(e.id,"animations",r,{range:u.target.value})}>
                        ${ah.map(u=>a`<option value=${u.value}>${u.label}</option>`)}
                      </select>
                      <input type="number" class="anim-input" min="0" step="50" placeholder="ms" .value=${String(d)}
                        @input=${u=>n.patchClipListParams(e.id,"animations",r,{duration:Number(u.target.value)})} />
                    </div>
                  `:null})})}
            </div>
          `}

        <div class="anim-add-wrap flex items-center gap-1">
          <button class="anim-add-trigger" @click=${()=>s.toggleAddAnimation()}>
            <lc-icon name="plus" size="11"></lc-icon> Add animation
          </button>
          <button class="anim-add-trigger" @click=${()=>s.openGallery("presets")}>
            <lc-icon name="grid-2x2" size="11"></lc-icon> Browse…
          </button>
          ${t?a`
            <div class="anim-add-menu">
              ${["in","out","ambient"].map(o=>{let r=Is(e.type,o);return r.length?a`
                  <div class="anim-cat-label">${o}</div>
                  ${r.map(c=>a`
                    <button class="anim-cat-item" @click=${()=>{n.addAnimation(e.id,c.id,o),s.toggleAddAnimation()}}>
                      <lc-icon name=${c.icon||"circle"} size="11" class="text-primary"></lc-icon> ${c.label}
                    </button>
                  `)}
                `:""})}
            </div>
          `:""}
        </div>
      </div>
    `};var ko=new Set(["text","image","video","shape","gif","lottie","scene","captions"]),ch=new Set(["shape","gif","lottie","scene"]),dh=[{axis:"x",value:0,icon:"align-start-vertical",title:"Align left"},{axis:"x",value:.5,icon:"align-center-vertical",title:"Align center horizontally"},{axis:"x",value:1,icon:"align-end-vertical",title:"Align right"},{axis:"y",value:0,icon:"align-start-horizontal",title:"Align top"},{axis:"y",value:.5,icon:"align-center-horizontal",title:"Align middle vertically"},{axis:"y",value:1,icon:"align-end-horizontal",title:"Align bottom"}],Vd=({clip:e})=>{let t=P;if(!ko.has(e.type))return"";let s=e.box||{},n=s.x??.5,i=s.y??.5,o=e.rotation||0,r=e.opacity!=null?e.opacity:1,c=ch.has(e.type);return a`
      <div class="layout-section">

        <div class="layout-subgroup">
          <div class="layout-sublabel">Alignment</div>
          <div class="align-row">
            ${dh.map(d=>a`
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
              <input type="number" step="0.01" class="field-input" .value=${String(n)}
                @input=${d=>t.setClipField(e.id,"box.x",d.target.value===""?null:Number(d.target.value))} />
            </label>
            <label class="xy-input">
              <span>Y</span>
              <input type="number" step="0.01" class="field-input" .value=${String(i)}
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
                <input type="number" min="0.01" max="1" step="0.01" class="field-input" .value=${String(s.w??"")}
                  @input=${d=>t.setClipField(e.id,"box.w",d.target.value===""?null:Number(d.target.value))} />
              </label>
              <label class="xy-input">
                <span>H</span>
                <input type="number" min="0.01" max="1" step="0.01" class="field-input" .value=${String(s.h??"")}
                  @input=${d=>t.setClipField(e.id,"box.h",d.target.value===""?null:Number(d.target.value))} />
              </label>
            </div>
          </div>
        `:""}

        <div class="layout-subgroup">
          <div class="layout-sublabel">Rotation</div>
          <div class="rot-row">
            <input type="number" step="1" class="field-input flex-1" .value=${String(o)}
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
    `};var uh=()=>P.takePendingTextFocus(),ph=e=>Ns(e).colors.filter(t=>t.value),mh={effects:"effects",filters:"filters",presets:"animations"},qd=e=>da.items.value.find(t=>t.id===e)??null,fh=e=>({uri:e,hash:"",ext:"",size:0,mimeType:"",kind:"image",companions:{},tags:[],derivedFrom:[]}),Bd=j({tag:"studio-props-editor",style:!0,props:{clip:l.object(),fields:l.array({defaultValue:[]}),slug:"",thumbs:l.object({defaultValue:{}}),addAnimOpen:!1,section:"fields",brandKit:l.object({defaultValue:null,sync:"studioDoc"}),layers:[]},connected(){this._maybeFocusText()},updated(){this._maybeFocusText()},_maybeFocusText(){if(this.clip?.type!=="text")return;let e=uh();e&&e===this.clip.id&&this._focusTextField()},_focusTextField(e=0){let t=this.querySelector("textarea.field-textarea");if(t){t.focus(),t.select?.();return}e<8&&requestAnimationFrame(()=>this._focusTextField(e+1))},async willUpdate({changedProps:e}){if(this.section!=="fields"||!e.has("clip")&&!e.has("slug")||!this.clip||!this.slug)return;let t=(this.fields||[]).filter(i=>i.type==="file");if(t.length===0)return;let s={...this.thumbs},n=!1;for(let i of t){let o=this.clip[i.key],r=`${i.key}:${o}`;if(!o||s[r])continue;let c=await ga(Xt(this.slug,o));c&&(s[r]=c,n=!0)}n&&(this.thumbs=s)},async _onUpload(e,t){if(!t||!this.slug)return;let s=await aa(t);P.updateClip(this.clip.id,{[e]:s})},async _runGenerate(e,t,s){if(!s||!this.slug)return;let n=await e.run(fh(Xt(this.slug,s)));typeof n=="string"&&n&&P.updateClip(this.clip.id,{[t]:n})},_formFields(){let e=this.clip,t=i=>Le.value.includes(i),s=qd("bg-removal"),n=qd("inpaint");return jn(this.fields||[],e).map(i=>i.cmsType==="clip-file"?{...i,thumbUrl:this.thumbs[`${i.name}:${this.clip?.[i.name]}`],onUpload:o=>this._onUpload(i.name,o),...t("library")?{onReplace:()=>zt("studio.image.replace")}:{},...s?{onRemoveBg:o=>this._runGenerate(s,i.name,o)}:{},...n?{onErase:o=>this._runGenerate(n,i.name,o)}:{}}:i.cmsType==="clip-markup"?{...i,spans:e?.type==="text"?e.spans:null}:i.cmsType?.startsWith("clip-")?{...i,brandKit:this.brandKit,brandColors:ph(this.brandKit),fontFamily:this.clip?.fontFamily}:i)},render(){if(!this.clip)return a`<p class="text-xs text-muted">No clip selected.</p>`;let e={clip:this.clip,layers:this.layers||[],addAnimOpen:this.addAnimOpen,on:{openGallery:s=>P.openInsertBrowser("effects",mh[s]||"effects"),toggleAddAnimation:()=>{this.addAnimOpen=!this.addAnimOpen}}};if(this.section==="layout")return a`<div class="props-root flex flex-col gap-2.5">${Vd(e)}</div>`;if(this.section==="style")return a`<div class="props-root flex flex-col gap-2.5">${Ld(e)}${zd(e)}</div>`;if(this.section==="motion")return a`<div class="props-root flex flex-col gap-2.5">${Nd(e)}${Fd(e)}</div>`;let t=this._formFields();return a`
      <div class="props-root flex flex-col gap-2.5">
        <lc-form layout="stacked" .fields=${t} .data=${this.clip}
          @field-change=${s=>P.setClipField(this.clip.id,s.detail.name,Rn(t.find(n=>n.name===s.detail.name),s.detail.value))}>
        </lc-form>
      </div>
    `}});var Ud=j({tag:"studio-save-snippet-modal",props:{open:!1,groupId:"",timeline:l.object(),slug:"",name:"",description:"",saving:!1,error:""},events:{saved:l.object({id:l.string()}),close:l.any()},willUpdate({changedProps:e}){if(e.has?.("open")&&this.open){let t=(this.timeline?.layers||[]).find(s=>s.id===this.groupId);this.name=t?.name||"Untitled snippet",this.description="",this.error=""}},async _save(){let e=(this.name||"").trim();if(!e){this.error="Name is required.";return}if(!this.groupId||!this.timeline){this.error="No group selected.";return}this.saving=!0,this.error="";try{let t=await ta({timeline:this.timeline,groupId:this.groupId,name:e,description:this.description,slug:this.slug});if(!t?.id)throw new Error("Failed to save snippet.");se.notify({title:"Snippet saved",body:`"${e}" added to your snippets.`,kind:"success"}),this.$emit("saved",{id:t.id}),this._close()}catch(t){this.error=t instanceof Error?t.message:String(t)}this.saving=!1},_close(){this.open=!1,this.groupId="",this.$emit("close")},render(){return this.open?a`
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
    `:a``}});var hh=[{mime:"video/mp4;codecs=avc1.42E01E,mp4a.40.2",ext:"mp4"},{mime:"video/webm;codecs=vp9,opus",ext:"webm"},{mime:"video/webm;codecs=vp8,opus",ext:"webm"},{mime:"video/webm",ext:"webm"}],gh=()=>{if(typeof MediaRecorder>"u")return null;for(let e of hh)if(MediaRecorder.isTypeSupported(e.mime))return e;return{mime:"",ext:"webm"}},bh=e=>{let t=Math.floor(e/1e3);return`${Math.floor(t/60)}:${String(t%60).padStart(2,"0")}`},Hd=j({tag:"studio-screen-recorder",style:!0,props:{open:!1,audio:!0,recording:!1,elapsedMs:0,error:"",_chunks:l.array({reactive:!1,defaultValue:[]}),_startAt:l.number({reactive:!1,defaultValue:0}),_tick:l.number({reactive:!1,defaultValue:0}),_recorder:l.object({reactive:!1,defaultValue:null}),_stream:l.object({reactive:!1,defaultValue:null}),_mime:l.string({reactive:!1,defaultValue:""}),_ext:l.string({reactive:!1,defaultValue:""})},events:{close:l.any(),recorded:l.object({blob:l.any(),durationMs:l.number(),ext:l.string()})},disconnected(){this._cleanup()},updated({changedProps:e}){e.has("open")&&(this.open?this._reset():this._cleanup())},_reset(){this.recording=!1,this.elapsedMs=0,this.error="",this._chunks=[],this._startAt=0,this._tick=0},_cleanup(){this._tick&&(clearInterval(this._tick),this._tick=0);try{this._recorder?.state==="recording"&&this._recorder.stop()}catch{}try{this._stream?.getTracks?.().forEach(t=>t.stop())}catch{}this._recorder=null,this._stream=null;let e=this._previewEl();e&&(e.srcObject=null)},_previewEl(){return this.querySelector?.("video.preview")},async _start(){if(this.error="",!navigator.mediaDevices?.getDisplayMedia){this.error="Screen capture not supported in this browser.";return}let e=gh();if(!e){this.error="MediaRecorder unsupported.";return}let t;try{t=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:30},audio:this.audio})}catch(i){i instanceof Error&&i.name==="NotAllowedError"?this.error="Screen-capture permission denied.":this.error=`Could not start capture: ${i instanceof Error?i.message:i}`;return}this._stream=t,this._chunks=[],this._mime=e.mime,this._ext=e.ext;let s=this._previewEl();s&&(s.srcObject=t,s.muted=!0,await s.play().catch(()=>{})),t.getVideoTracks()[0]?.addEventListener("ended",()=>{this.recording&&this._stop()});let n=new MediaRecorder(t,e.mime?{mimeType:e.mime}:void 0);n.ondataavailable=i=>{i.data?.size&&this._chunks.push(i.data)},n.onstop=()=>this._onStopped(),n.start(250),this._recorder=n,this._startAt=performance.now(),this.recording=!0,this._tick=window.setInterval(()=>{this.elapsedMs=performance.now()-this._startAt},100)},_stop(){if(this._recorder)try{this._recorder.state==="recording"&&this._recorder.stop()}catch{}},_onStopped(){this._tick&&(clearInterval(this._tick),this._tick=0);let e=new Blob(this._chunks,{type:this._mime||"video/webm"}),t=performance.now()-this._startAt;try{this._stream?.getTracks?.().forEach(s=>s.stop())}catch{}this._stream=null,this.recording=!1,this.$emit("recorded",{blob:e,durationMs:t,ext:this._ext||"webm"}),this.open=!1,this.$emit("close")},_cancel(){this._cleanup(),this.open=!1,this.$emit("close")},render(){return this.open?a`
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
              ${this.recording?a`<span class="rec-dot">●</span> Recording · <strong>${bh(this.elapsedMs)}</strong>`:a`<span class="text-muted">Idle</span>`}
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
    `:a``}});var yh=150,Wd=j({tag:"studio-snippet-fill-modal",style:!0,props:{open:!1,snippetId:"",values:l.object({defaultValue:{}}),previewUrl:"",rendering:!1,_previewTimer:l.number({reactive:!1,defaultValue:0})},events:{insert:l.object({snippetId:l.string(),inputs:l.any()}),close:l.any()},willUpdate({changedProps:e}){if(e.has?.("open")&&this.open){let t=dt(this.snippetId);this.values=us(t?.inputs||[]),this.previewUrl="",queueMicrotask(()=>this._schedulePreview())}if(e.has?.("snippetId")&&this.open){let t=dt(this.snippetId);this.values=us(t?.inputs||[]),this.previewUrl="",this._schedulePreview()}},disconnected(){this._previewTimer&&(clearTimeout(this._previewTimer),this._previewTimer=0)},_onChange(e,t){this.values={...this.values,[e]:t},this._schedulePreview()},_schedulePreview(){this._previewTimer&&clearTimeout(this._previewTimer),this._previewTimer=window.setTimeout(()=>this._renderPreview(),yh)},async _renderPreview(){let e=dt(this.snippetId);if(typeof e?.build=="function"){this.rendering=!0;try{let t=await B.snippetPreview(e,this.values);this.previewUrl=t}catch(t){console.warn("[studio/snippet-preview] failed:",t instanceof Error?t.message:t)}this.rendering=!1}},_close(){this.open=!1,this.$emit("close")},_insert(){this.snippetId&&(this.$emit("insert",{snippetId:this.snippetId,inputs:this.values}),this._close())},render(){if(!this.open)return a``;let e=dt(this.snippetId);return e?a`
      <lc-modal size="lg" ?open=${this.open} @modal-close=${()=>this._close()}>
        <div slot="header" class="flex items-center gap-2 text-sm font-semibold">
          <lc-icon name=${e.icon||"sparkles"} size="16"></lc-icon>
          ${e.name}
        </div>
        <div class="sf-grid">
          <div class="sf-form">
            ${e.description?a`<div class="sf-desc">${e.description}</div>`:""}
            ${fe(e.inputs||[],this.values,(t,s)=>this._onChange(t,s))}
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
    `:a``}});var Kd=j({tag:"studio-template-fill-strip",style:!0,props:{templateId:"",output:"",lengths:l.object({attribute:!1,defaultValue:null}),savedAt:0,_thumbs:l.array({defaultValue:[]}),_warnings:l.array({defaultValue:[]}),_pending:!1,_seq:l.number({reactive:!1,defaultValue:0})},updated({changedProps:e}){if(["templateId","output","lengths","savedAt"].some(t=>e.has(t)))return this._load()},async _load(){let e=++this._seq;if(!this.templateId||!this.output)return;this._pending=!0;let t=this.lengths??{},s=await B.loadTemplate(this.templateId).catch(()=>null),n=s?B.templateKind(s.manifest.kind):null,i=n?await B.fillTemplate({templateId:this.templateId,inputs:ra(n,t),outputs:[this.output]}).catch(()=>null):null;if(e!==this._seq)return;let o=i?.outputs[this.output]?.pages??[];this._warnings=i?.warnings??[];let r=await Promise.all(o.map((c,d)=>B.templatePreview(this.templateId,{output:this.output,page:d,lengths:t,width:120})));e===this._seq&&(this._thumbs=r,this._pending=!1)},render(){let e=this._thumbs.length;return a`
      <div class="tfs-head">
        <span>The sample fills ${e} ${e===1?"page":"pages"}</span>
        ${this._pending?a`<lc-icon name="loader-circle" size="11" class="animate-spin"></lc-icon>`:""}
      </div>
      <div class="tfs-pages">
        ${this._thumbs.map((t,s)=>t?a`<img class="tfs-page" src=${t} alt=${`Page ${s+1}`} title=${`Page ${s+1}`}>`:a`<div class="tfs-page tfs-empty">${s+1}</div>`)}
      </div>
      ${this._warnings.map(t=>a`<div class="tfs-warning">${t}</div>`)}
    `}});var On=({id:e,icon:t,title:s,badge:n=null,actions:i="",collapsed:o,onToggle:r,onClose:c=null,body:d})=>a`
  <section class="insp-panel ${o?"is-collapsed":""}" data-panel=${e}>
    <header class="insp-panel-header" @click=${r}>
      <lc-icon name=${o?"chevron-right":"chevron-down"} size="11" class="insp-panel-chevron"></lc-icon>
      <lc-icon name=${t} size="12"></lc-icon>
      <span class="insp-panel-title">${s}</span>
      ${n!=null&&n>0?a`<span class="insp-panel-badge">${n}</span>`:""}
      <div class="insp-panel-actions" @click=${u=>u.stopPropagation()}>${i}</div>
      ${c?a`
        <button class="insp-panel-close" title="Close panel" @click=${u=>{u.stopPropagation(),c()}}>
          <lc-icon name="x" size="12"></lc-icon>
        </button>
      `:""}
    </header>
    ${o?"":a`<div class="insp-panel-body">${d}</div>`}
  </section>
`,Yd=({context:e="",items:t})=>a`
  <div class="insp-topbar">
    <span class="insp-topbar-title">Inspector</span>
    ${e?a`<span class="insp-topbar-context">${e}</span>`:""}
    <div class="insp-topbar-spacer"></div>
    <button class="insp-topbar-btn" title="Panels"
      @click=${s=>s.currentTarget.nextElementSibling?.toggle(s.currentTarget)}>
      <lc-icon name="sliders-horizontal" size="14"></lc-icon>
    </button>
    <lc-dropdown position="bottom-right" .items=${t}></lc-dropdown>
  </div>
`;var Gd=(e,{timeline:t})=>{let s=P,n=(t?.layers||[]).filter(i=>i.parentId===e.id).length;return a`
    <div class="flex flex-col gap-2">
      <label class="text-[10px] uppercase tracking-wider text-muted font-semibold">Group name</label>
      <lc-input type="text" size="sm" fullWidth placeholder="Group"
        .value=${e.name||""}
        @input=${i=>s.updateClip(e.id,{name:(i.detail.value||"").trim()||null})}></lc-input>
      <div class="text-[11px] text-muted">${n} child${n===1?"":"ren"} · click an item in the layer list (or double-click on canvas) to edit individually.</div>
      <label class="flex items-center gap-1.5 mt-2 text-xs text-muted cursor-pointer">
        <input type="checkbox" .checked=${!!e.hidden}
          @change=${i=>s.updateClip(e.id,{hidden:i.target.checked})} />
        Hide group (cascades to all children)
      </label>
    </div>
  `},Xd=(e,{clip:t,slug:s,timeline:n})=>{if(e==="captions")return a`<studio-captions-panel .clip=${t} .slug=${s}></studio-captions-panel>`;let i=t?.type?me[t.type]:null,o=e==="properties"?"fields":e;return a`<studio-props-editor .clip=${t} .fields=${i?.fields||[]} .layers=${n?.layers||[]} .slug=${s} section=${o}></studio-props-editor>`};var vh=e=>`${Math.max(0,Math.round((e||0)/100)/10).toFixed(1)}s`,wh=({w:e,h:t})=>{let s=e>=t?34:Math.round(34*e/t),n=e>=t?Math.round(34*t/e):34;return a`<div slot="media" class="insp-format-box" style="width:${s}px;height:${n}px;"></div>`},Qd=({project:e,meta:t,timeline:s})=>{let n=P;if(!t)return a`<div class="text-xs text-muted">No timeline loaded.</div>`;let i=e?.kind||"video",o=i==="video";return a`
    <div class="insp-row">
      <span class="insp-row-label">Name</span>
      <lc-input size="sm" fullWidth .value=${e?.name||""}
        @change=${r=>{let c=String(r.detail.value||"").trim();c&&c!==e?.name&&n.renameProject(c)}}></lc-input>
    </div>
    <div class="insp-format-tiles">
      ${ka(e?.kind).map(r=>a`
        <lc-tile size="sm" aspect="auto" interactive label=${r.label} meta=${`${r.w}\xD7${r.h} \xB7 ${r.hint}`}
          ?selected=${t.width===r.w&&t.height===r.h}
          @select=${()=>n.patchMeta({width:r.w,height:r.h})}>
          ${wh(r)}
        </lc-tile>
      `)}
    </div>
    <div class="insp-row">
      <span class="insp-row-label">Size</span>
      <lc-number-input .showButtons=${!1} min="16" step="1" .value=${t.width}
        @change=${r=>{let c=Math.max(16,Math.round(Number(r.detail.value)||0));c&&n.patchMeta({width:c})}}></lc-number-input>
      <span class="insp-unit">×</span>
      <lc-number-input .showButtons=${!1} min="16" step="1" unit="px" .value=${t.height}
        @change=${r=>{let c=Math.max(16,Math.round(Number(r.detail.value)||0));c&&n.patchMeta({height:c})}}></lc-number-input>
    </div>
    ${o?a`
      <div class="insp-row">
        <span class="insp-row-label">FPS</span>
        <lc-number-input .showButtons=${!1} min="1" max="60" step="1" .value=${t.fps}
          @change=${r=>{let c=Math.min(60,Math.max(1,Math.round(Number(r.detail.value)||0)));c&&n.patchMeta({fps:c})}}></lc-number-input>
      </div>
      <div class="insp-row">
        <span class="insp-row-label">Duration</span>
        <lc-number-input .showButtons=${!1} min="1" step="0.1" unit="s" .value=${Math.round(t.duration/100)/10}
          @change=${r=>{let c=Number(r.detail.value);Number.isFinite(c)&&c>=1&&n.patchMeta({duration:Math.round(c*1e3)})}}></lc-number-input>
        <lc-button ghost size="sm" icon="fold-horizontal" tooltip="Trim duration to the end of the last media clip" @click=${()=>n.fitToContent()}>Fit</lc-button>
      </div>
    `:""}
    <div class="insp-row">
      <span class="insp-row-label">Background</span>
      <lc-color-picker .value=${t.background||"#0a0a0a"}
        @change=${r=>n.patchMeta({background:r.detail.value})}></lc-color-picker>
    </div>
    ${o?a`
      <div class="insp-row">
        <span class="insp-row-label">Cover</span>
        <span class="text-xs ${e?.coverMs!=null?"text-default":"text-muted"} flex-1">
          ${e?.coverMs!=null?`at ${vh(e.coverMs)}`:"not set"}
        </span>
        <lc-button ghost size="sm" icon="camera" tooltip="Use the current playhead frame as the render cover" @click=${()=>n.setCover()}>Use current frame</lc-button>
      </div>
    `:""}
    ${i==="carousel"?a`
      <div class="insp-row">
        <span class="insp-row-label">Motion</span>
        ${Ma(s)?a`
          <lc-button border size="xs" @click=${()=>n.togglePlay()}>
            <lc-icon name=${n.playing?"pause":"play"} size="12"></lc-icon> ${n.playing?"Pause":"Play"}
          </lc-button>
          ${Ta(s)?"":a`<lc-button border size="xs" @click=${()=>n.removeSlideMotion()}><lc-icon name="image" size="12"></lc-icon> Static</lc-button>`}
        `:Ca(s)?a`
          <lc-button border size="xs" @click=${()=>n.addSlideMotion()}><lc-icon name="scan-search" size="12"></lc-icon> Add motion</lc-button>
        `:a`<span class="text-xs text-muted">Add a photo to animate the slide.</span>`}
      </div>
      <div class="insp-row" style="align-items:flex-start">
        <span class="insp-row-label">Recurring</span>
        <div class="flex flex-1 flex-col gap-2">
          <label class="flex items-center justify-between gap-2 text-xs text-default">Title reminder
            <lc-switch ?checked=${e?.elementToggles?.["title-reminder"]!==!1}
              @change=${r=>n.toggleElement("title-reminder",!!r.target.checked)}></lc-switch></label>
          <label class="flex items-center justify-between gap-2 text-xs text-default">Branding (@handle)
            <lc-switch ?checked=${e?.elementToggles?.branding!==!1}
              @change=${r=>n.toggleElement("branding",!!r.target.checked)}></lc-switch></label>
        </div>
      </div>
    `:""}
  `},Jd=({project:e})=>{let t=P,s=$a(e?.objective),n=t.objectiveChecklist();return a`
    <div class="obj-chips">
      <lc-tag size="sm" clickable ?selected=${!s} @click=${()=>t.setObjective(null)}>None</lc-tag>
      ${xa.map(i=>a`
        <lc-tag size="sm" clickable ?selected=${s?.id===i.id} title=${i.description} @click=${()=>t.setObjective(i.id)}>
          <lc-icon name=${i.icon} size="12"></lc-icon> ${i.label}
        </lc-tag>
      `)}
    </div>
    ${s?a`
      <div class="obj-desc">${s.description}</div>
      <ul class="obj-tips">
        ${s.tips.map(i=>a`<li>${i}</li>`)}
      </ul>
      <div class="obj-checklist">
        ${n.map(i=>a`
          <div class="obj-check ${i.done?"is-done":""}">
            <lc-icon name=${i.done?"circle-check":"circle"} size="14"></lc-icon>
            <span>${i.label}</span>
          </div>
        `)}
      </div>
    `:a`<div class="text-xs text-muted">Pick what this content is optimized for.</div>`}
  `},Zd=({timeline:e})=>a`
  <studio-filter-stack
    .filters=${e?.filters||[]}
    clipType="any"
    emptyText="Apply a filter to the whole composition; stacks with per-clip filters."
    @filters-change=${t=>P.updateScene({filters:t.detail.filters})}>
  </studio-filter-stack>
`,eu=({caption:e,perSlideCaptions:t,slideCaptions:s,activePage:n,pageCount:i})=>{let o=P,r=t?s[n]||"":e;return a`
    <div class="flex items-center justify-between gap-2 mb-1.5">
      <span class="text-xs text-muted">${t?`Slide ${n+1} of ${i}`:"Whole post"}</span>
      <div class="flex items-center gap-2">
        <lc-switch size="sm" label="Per-slide" ?checked=${t}
          @change=${c=>o.togglePerSlideCaptions(!!c.detail.checked)}></lc-switch>
        <lc-button ghost size="sm" icon="copy" tooltip="Copy the main caption and every per-slide caption as one block"
          @click=${()=>o.copyCaptions()}>Copy all</lc-button>
      </div>
    </div>
    <lc-textarea rows="3" fullWidth resize="vertical"
      placeholder=${t?`Caption for slide ${n+1}\u2026`:"One caption for the whole post\u2026"}
      .value=${r}
      @input=${c=>o.setActiveCaption(c.detail.value)}></lc-textarea>
    ${t?a`<div class="text-2xs text-muted mt-1">Select a slide to caption it. Empty slides fall back to the main caption.</div>`:""}
  `};var xh=["opacity","box.x","box.y","rotation"],$h=["$n","$page","$pages","$rest","$total"],So=e=>e.label||we(e),Dn=e=>e.variables.filter(t=>t.type==="list"),Mo=e=>Array.isArray(e)?e.join(" & "):typeof e=="string"?e:"",To=e=>{let t=String(e??"").split("&").map(s=>s.trim()).filter(Boolean);return t.length?t.length===1?t[0]:t:null},kh=e=>navigator.clipboard?.writeText(e).catch(()=>{}),_o=e=>a`<lc-tag size="xs" clickable title="Copy {${e}}" @click=${()=>kh(`{${e}}`)}>{${e}}</lc-tag>`,_h=e=>a`
  <div class="insp-template-chips">
    ${e.variables.filter(t=>t.type!=="list").map(t=>_o(we(t)))}
    ${$h.map(_o)}
  </div>
  ${Dn(e).map(t=>a`
    <div class="insp-template-list">
      <span class="text-[10px] uppercase tracking-wider text-muted font-semibold">In a repeat over ${we(t)}</span>
      <div class="insp-template-chips">${(t.itemSchema??[]).map(s=>_o(we(s)))}</div>
    </div>
  `)}
`,tu=(e,{template:t,timeline:s})=>{let n=t?B.templateKind(t.kind):null;if(!n)return[];let i=mi(n),r=((e.parentId?s?.layers.find(p=>p.id===e.parentId):null)??e).repeat,c=r?.over?{as:r.as||"item",list:i.get(r.over.split(".")[0])??null}:null,d=Object.values(e.bind??{}).flatMap(p=>Rs(typeof p=="string"?p:p.path??"")?.path.split("||").map(w=>w.trim())??[]),u=e.type==="text"?[...tt(e.text),...(e.spans??[]).flatMap(p=>tt(p.text))]:[];return[...new Set([...ct(e.showIf),...d,...u])].filter(p=>!fi(i,p,c))},su=e=>e.length?a`<div class="insp-template-warn">Not in this template's data: ${e.join(", ")}</div>`:"",nu=({template:e})=>{if(!e)return"";let t=P,s=Dn(e),n=e.outputs.find(i=>i.name===e.output);return a`
    <div class="insp-template">
      <div class="text-xs text-muted">${e.kindName} template · ${n?.label??e.output}</div>
      <lc-switch size="sm" label="Preview with sample data" ?checked=${t.templatePreviewOn}
        @change=${i=>t.setTemplatePreview(i.detail.checked)}></lc-switch>
      ${!t.templatePageShown&&t.templatePreviewOn?a`<div class="insp-template-warn">This page does not show for the sample.</div>`:""}
      ${s.length?fe(s.map(i=>({key:we(i),label:`${So(i)} in the sample`,type:"number",min:0,max:60})),t.templateLengths,(i,o)=>t.setTemplateLength(i,Number(o))):""}
      <span class="text-[10px] uppercase tracking-wider text-muted font-semibold">Data, click to copy</span>
      ${_h(e)}
      <studio-template-fill-strip .templateId=${e.id} .output=${e.output}
        .lengths=${t.templateLengths} .savedAt=${t.savedAt}></studio-template-fill-strip>
    </div>
  `},iu=({template:e,timeline:t})=>{if(!e||!t)return"";let s=P,n=t,i={over:n.repeat?.over??"",per:n.repeat?.per??1,balance:n.repeat?.balance!==!1,showIf:Mo(n.showIf)},o=[{key:"over",label:"Repeat this page over",type:"select",options:[{label:"No repeat",value:""},...Dn(e).map(r=>({label:So(r),value:we(r)}))]},...i.over?[{key:"per",label:"Items per page",type:"number",min:1,max:30},{key:"balance",label:"Balance the pages",type:"boolean"}]:[],{key:"showIf",label:"Show this page when",type:"text",placeholder:"$multi",help:"Terms joined by &, such as items & !photo."}];return fe(o,i,(r,c)=>{if(r==="showIf")return s.patchPageTemplate({showIf:To(c)});let d={...i,[r]:c};s.patchPageTemplate({repeat:d.over?{over:d.over,per:Math.max(1,Math.floor(Number(d.per)||1)),balance:!!d.balance}:null})})},Sh=e=>{let t=me[e.type]?.fields??[];return[...t.map(n=>n.key),...xh].filter((n,i,o)=>o.indexOf(n)===i&&n!=="start"&&n!=="duration").map(n=>({label:t.find(i=>i.key===n)?.label??n,value:n}))},ou=e=>{let{clip:t}=e;if(!e.template||!t)return"";let s=P,n=t.bind??{},i=Object.entries(n).map(([r,c])=>({prop:r,from:typeof c=="string"?c:c.path??""})),o=[{key:"showIf",label:"Show when",type:"text",placeholder:"photo",help:"Terms joined by &: a path, !path, path=value."},{key:"bind",label:"Take props from the data",type:"list",itemSchema:[{key:"prop",label:"Prop",type:"select",options:Sh(t)},{key:"from",label:"From",type:"text",placeholder:"item.color||accent"}]}];return a`
    ${fe(o,{showIf:Mo(t.showIf),bind:i},(r,c)=>{if(r==="showIf")return s.updateClip(t.id,{showIf:To(c)??void 0});let d=Object.fromEntries((c??[]).filter(u=>u.prop&&u.from).map(u=>{let p=n[u.prop];return[u.prop,p&&typeof p=="object"?{...p,path:u.from}:u.from]}));s.updateClip(t.id,{bind:Object.keys(d).length?d:void 0})},{addLabel:"Add a bind"})}
    ${su(tu(t,e))}
  `},ru=(e,t)=>{if(!t.template)return"";let s=P,n=e.repeat,i=n?.place?.step??{},o={over:n?.over??"",as:n?.as??"",max:n?.max??"",columns:n?.place?.columns??"",stepX:i.x??0,stepY:i.y??0,showIf:Mo(e.showIf),keep:!!e.keep},r=[{key:"over",label:"Repeat over",type:"select",options:[{label:"No repeat",value:""},...Dn(t.template).map(c=>({label:So(c),value:we(c)}))]},...o.over?[{key:"as",label:"Item name",type:"text",placeholder:"item"},{key:"max",label:"At most",type:"number",min:0,help:"The rest count as {$rest}."},{key:"columns",label:"Columns",type:"number",min:0},{key:"stepX",label:"Step across",type:"number",step:.005},{key:"stepY",label:"Step down",type:"number",step:.005}]:[],{key:"showIf",label:"Show when",type:"text",placeholder:"items"},{key:"keep",label:"Keep as a group in the post",type:"boolean"}];return a`
    ${fe(r,o,async(c,d)=>{if(c==="showIf")return s.updateClip(e.id,{showIf:To(d)??void 0});if(c==="keep")return s.updateClip(e.id,{keep:d?!0:void 0});let u={...o,[c]:d},p=y=>y===""||y==null?void 0:Math.max(0,Math.floor(Number(y)||0)),w=u.over?{over:String(u.over),...u.as?{as:String(u.as)}:{},...p(u.max)!==void 0?{max:p(u.max)}:{},place:{step:{x:Number(u.stepX)||0,y:Number(u.stepY)||0},...p(u.columns)?{columns:p(u.columns)}:{}}}:void 0;await s.updateClip(e.id,{repeat:w}),w&&!n&&await s.fitRepeatStep(e.id)})}
    ${n?a`<lc-button size="xs" ghost icon="ruler" @click=${()=>s.fitRepeatStep(e.id)}>Fit the step to the row</lc-button>`:""}
    ${su(tu(e,t))}
  `},au=({project:e})=>{if(!e?.templateId)return"";let t=P,s=e.templateKind?B.templateKind(e.templateKind):null;return s?a`
    <div class="insp-template">
      <div class="text-xs text-muted">Made from the ${s.name} template <strong>${e.templateId}</strong>.</div>
      <lc-button size="sm" border icon="layout-template" data-change-template @click=${()=>t.openModal("template-swap")}>Change template or inputs…</lc-button>
      <div class="flex gap-1">
        <lc-button size="xs" ghost icon="refresh-cw" @click=${()=>t.refillFromTemplate()}>Refill</lc-button>
        <lc-button size="xs" ghost icon="pencil" @click=${()=>t.editProjectTemplate()}>Edit the template</lc-button>
      </div>
    </div>
  `:a`<div class="insp-template-warn">Made from ${e.templateId}, a ${e.templateKind} template this app does not have.</div>`};var Ln=[{id:"data",scope:"element",icon:"braces",title:"Data",applies:e=>!!e.template&&!!e.clip,badge:e=>Object.keys(e.clip?.bind??{}).length+(e.clip?.showIf?1:0)},{id:"properties",scope:"element",icon:"settings-2",title:"Properties",applies:e=>!!e.clip},{id:"captions",scope:"element",icon:"captions",title:"Captions",applies:e=>e.clip?.type==="captions",badge:e=>e.clip?.pages?.length||0},{id:"layout",scope:"element",icon:"layout",title:"Layout",applies:e=>!!e.clip&&ko.has(e.clip.type)},{id:"motion",scope:"element",icon:"sparkles",title:"Motion",applies:e=>e.clip&&e.clip.type!=="audio",badge:e=>(e.clip?.animations?.length||0)+(e.clip?.type==="color-bg"?0:e.clip?.keyframes?.length||0)},{id:"repeat",scope:"group",icon:"repeat",title:"Repeat",applies:e=>!!e.template},{id:"style",scope:"element",icon:"palette",title:"Style",applies:e=>e.clip&&e.clip.type!=="audio"&&e.clip.type!=="color-bg",badge:e=>(e.clip?.filters?.length||0)+(e.clip?.effects?.length||0)+(e.clip?.mask?1:0)+(e.clip?.blend&&e.clip.blend!=="normal"?1:0)},{id:"template",scope:"project",icon:"layout-template",title:"Template",applies:e=>!!e.template},{id:"page",scope:"project",icon:"file",title:"Page",applies:e=>!!e.template&&e.project?.kind==="carousel"},{id:"instance",scope:"project",icon:"layout-template",title:"Template",applies:e=>!e.template&&!!e.project?.templateId&&!!e.project?.templateKind},{id:"project",scope:"project",icon:"clapperboard",title:"Project"},{id:"objective",scope:"project",icon:"target",title:"Objective",applies:e=>!e.template},{id:"scene-filters",scope:"project",icon:"palette",title:"Scene filters",badge:e=>e.timeline?.filters?.length||0},{id:"caption",scope:"project",icon:"captions",title:"Caption",applies:e=>e.project?.kind==="carousel"&&!e.template}],Mh=(e,t)=>e==="template"?nu(t):e==="instance"?au(t):e==="page"?iu(t):e==="data"?ou(t):e==="repeat"?t.selectedClip?ru(t.selectedClip,t):"":e==="project"?Qd(t):e==="objective"?Jd(t):e==="scene-filters"?Zd(t):e==="caption"?eu(t):Xd(e,t),zn=(e,t)=>{let s=P;return Ln.filter(n=>n.scope===e&&!s.isPanelClosed(n.id)&&(!n.applies||n.applies(t))).map(n=>{let i=s.isPanelCollapsed(n);return On({id:n.id,icon:n.icon,title:n.title,badge:n.badge?n.badge(t):null,collapsed:i,onToggle:()=>s.togglePanel(n),onClose:()=>s.togglePanelClosed(n.id),body:i?"":Mh(n.id,t)})})},lu=e=>{let t=P,s=i=>({label:i.title,icon:i.icon,checked:!t.isPanelClosed(i.id),keepOpen:!0,onClick:()=>t.togglePanelClosed(i.id)}),n=[];return e.selectedClips.length>1?n.push({header:"Selection"},{label:`${e.selectedClips.length} clips selected`,icon:"layers",checked:!0,disabled:!0}):e.selectedClip?.type==="group"?n.push({header:"Selection"},{label:"Group",icon:"folder",checked:!0,disabled:!0},...Ln.filter(i=>i.scope==="group"&&(!i.applies||i.applies(e))).map(s)):e.clip&&n.push({header:"Selection"},...Ln.filter(i=>i.scope==="element"&&(!i.applies||i.applies(e))).map(s)),n.push({header:"Project"},...Ln.filter(i=>i.scope==="project"&&(!i.applies||i.applies(e))).map(s)),n},cu=e=>{if(e.selectedClips.length>1)return`${e.selectedClips.length} selected`;let t=e.selectedClip;return t?.type==="group"?t.name||"Group":e.clip?me[e.clip.type]?.label||e.clip.type:e.project?.name||""},Th=e=>{let t=P,s=e.selectedClips.filter(r=>r.type!=="group"),n=Od(s,r=>me[r.type]?.fields||[]);if(!n.length)return a`<div class="text-xs text-muted">These clips share no editable property. Select one clip to edit it.</div>`;let i=jn(n,null).filter(r=>!r.cmsType||r.cmsType==="clip-color"),o=s.map(r=>r.id);return a`
    <div class="insp-multi">
      <lc-form layout="stacked" .fields=${i} .data=${Dd(s,n)}
        @field-change=${r=>t.updateClips(o,{[r.detail.name]:Rn(i.find(c=>c.name===r.detail.name),r.detail.value)})}>
      </lc-form>
    </div>
  `},du=e=>{let t=P,s=e.selectedClip;if(s?.type==="group")return a`${On({id:"_group",icon:"folder",title:"Group",collapsed:!1,onToggle:()=>{},onClose:null,actions:a`
        <button class="icon-button" title="Ungroup (Cmd+Shift+G)" @click=${()=>t.ungroup(s.id)}>
          <lc-icon name="ungroup" size="12"></lc-icon>
        </button>
        <button class="icon-button danger" title="Delete group + children" @click=${()=>t.deleteGroupCascade(s.id)}>
          <lc-icon name="trash-2" size="12"></lc-icon>
        </button>
      `,body:Gd(s,e)})}${zn("group",e)}`;if(e.selectedClips.length>1)return On({id:"_multi",icon:"layers",title:`${e.selectedClips.length} clips selected`,collapsed:!1,onToggle:()=>{},onClose:null,actions:a`
        <button class="icon-button" title="Group selected (Cmd+G)" @click=${()=>t.groupSelection()}>
          <lc-icon name="folder-plus" size="12"></lc-icon>
        </button>
        <button class="icon-button danger" title="Delete all selected" @click=${()=>t.deleteSelection()}>
          <lc-icon name="trash-2" size="12"></lc-icon>
        </button>
      `,body:Th(e)});let n=e.clip;if(!n)return"";let i=me[n.type],o=(n.type==="video"||n.type==="audio")&&!!n.src;return a`
    <div class="insp-selection-strip">
      <lc-icon name=${i?.icon||"circle"} size="13" class="text-primary"></lc-icon>
      <span class="insp-selection-type">${i?.label||n.type}</span>
      <div class="insp-selection-actions">
        ${o?a`
          <button class="icon-button" title="Generate captions from the transcript" ?disabled=${e.captionsBusy}
            @click=${()=>t.generateCaptions(n)}>
            <lc-icon name=${e.captionsBusy?"loader":"captions"} size="12"></lc-icon>
          </button>
        `:""}
        ${n.type==="video"&&n.src?a`
          <button class="icon-button" title="Detach audio (extract to library + aligned track)" ?disabled=${e.detachingAudio}
            @click=${()=>t.detachAudio(n)}>
            <lc-icon name=${e.detachingAudio?"loader":"audio-lines"} size="12"></lc-icon>
          </button>
        `:""}
        ${n.parentId?a`
          <button class="icon-button" title="Remove from group" @click=${()=>t.removeFromGroup(n.id)}>
            <lc-icon name="folder-minus" size="12"></lc-icon>
          </button>
        `:""}
        <button class="icon-button danger" title="Delete clip" @click=${()=>t.deleteSelection()}>
          <lc-icon name="trash-2" size="12"></lc-icon>
        </button>
      </div>
    </div>
    ${zn("element",e)}
  `};var Ch=80,uu=j({tag:"studio-inspector",style:!0,props:{activeSlug:l.string({defaultValue:"",sync:"studioDoc"}),activeTimeline:l.object({defaultValue:null,sync:"studioDoc"}),project:l.object({defaultValue:null,sync:"studioDoc",key:"activeProject"}),selectedClip:l.object({defaultValue:null,sync:"studioDoc"}),selectedClips:l.array({defaultValue:[],sync:"studioDoc"}),panelScrollRequest:l.object({defaultValue:null,sync:"studioDoc"}),detachingAudio:l.boolean({defaultValue:!1,sync:"studioDoc"}),captionsBusy:l.boolean({defaultValue:!1,sync:"studioDoc"}),caption:l.string({defaultValue:"",sync:"studioDoc"}),perSlideCaptions:l.boolean({defaultValue:!1,sync:"studioDoc"}),slideCaptions:l.array({defaultValue:[],sync:"studioDoc"}),activePage:l.number({defaultValue:0,sync:"studioDoc"}),pages:l.array({defaultValue:[],sync:"studioDoc"}),inspectorPanelsState:l.object({defaultValue:{closed:{},collapsed:{}},sync:"studioDoc"}),sessionExpanded:l.array({defaultValue:[],sync:"studioDoc"}),templateInfo:l.object({defaultValue:null,sync:"studioDoc"}),templatePreviewOn:l.boolean({defaultValue:!0,sync:"studioDoc"}),templateLengths:l.object({defaultValue:{},sync:"studioDoc"}),savedAt:l.number({defaultValue:0,sync:"studioDoc"}),_scrollTimer:l.number({reactive:!1,defaultValue:0})},connected(){this.$own(()=>clearTimeout(this._scrollTimer))},updated({changedProps:e}){e.has("panelScrollRequest")&&this.panelScrollRequest&&this._scrollToPanel(this.panelScrollRequest.id)},_scrollToPanel(e){clearTimeout(this._scrollTimer),this._scrollTimer=window.setTimeout(()=>{this.querySelector(`[data-panel="${e}"]`)?.scrollIntoView({behavior:"smooth",block:"nearest"})},Ch)},render(){let e=this.selectedClip,t={clip:e&&e.type!=="group"&&this.selectedClips.length<=1?e:null,selectedClip:e,selectedClips:this.selectedClips,timeline:this.activeTimeline,meta:this.activeTimeline?.meta??null,project:this.project,slug:this.activeSlug,hasSelection:P.hasSelection(),captionsBusy:this.captionsBusy,detachingAudio:this.detachingAudio,caption:this.caption,perSlideCaptions:this.perSlideCaptions,slideCaptions:this.slideCaptions,activePage:this.activePage,pageCount:this.pages.length,template:this.templateInfo};return a`
      <div class="rs-root text-default bg-surface">
        ${this.activeSlug?a`
            ${Yd({context:cu(t),items:lu(t)})}
            ${du(t)}
            ${zn("project",t)}
          `:a`
            <div class="rs-card">
              <div class="text-center py-3.5 px-1 text-muted">
                <lc-icon name="clapperboard" size="28" class="opacity-35"></lc-icon>
                <div class="mt-2">No project open.</div>
              </div>
            </div>
          `}
      </div>
    `}});var pu=j({tag:"studio-template-swap-modal",style:!0,mixins:[Cn({build:"_previewJob",delay:250})],props:{open:!1,slug:"",project:l.object({attribute:!1,defaultValue:null}),selectedId:"",values:l.object({attribute:!1,defaultValue:{}}),entries:l.array({defaultValue:[]}),applying:!1},events:{close:l.any()},willUpdate({changedProps:e}){if(e.has("open")&&this.open&&this.project)return this._start()},async _start(){let e=this.project;this.selectedId=e.templateId??"",this.values=structuredClone(e.templateInputs??{}),this.entries=await B.templateEntries({kind:e.templateKind}),this.resetPreviews(),this.schedulePreviews()},_kind(){return this.project?.templateKind?B.templateKind(this.project.templateKind):null},async _previewJob(){let e=this._kind();if(!this.open||!e||!this.project)return null;let t=this.project.templateOutput&&e.outputs[this.project.templateOutput]?this.project.templateOutput:Object.keys(e.outputs)[0],s=await B.templateData(e.id,this.values),n=await B.brandKit(),i=[];for(let o of this.entries){let c=(await B.fillTemplate({templateId:o.id,data:s,outputs:[t]}).catch(()=>null))?.outputs[t]?.pages[0];c&&i.push({id:o.id,scene:c,options:{format:"webp",quality:.8,scale:240/c.meta.width,fs:be(),brand:n}})}return{key:JSON.stringify([t,this.values,this.entries.map(o=>`${o.id}:${o.updatedAt??""}`)]),items:i}},_onChange(e,t){this.values={...this.values,[e]:t},this.schedulePreviews()},_close(){this.open=!1,this.$emit("close")},async _apply(){let e=this.project,t=this._kind();if(!(!this.selectedId||!e||!t||!await se.confirm(`Refill this project from the template?

Edits made by hand to its layers are replaced; undo brings them back.`))){this.applying=!0;try{t.manage?.change?await B.changeTemplate(this.slug,this.selectedId):await B.refillTemplate(this.slug,{templateId:this.selectedId,inputs:this.values}),this._close()}finally{this.applying=!1}}},render(){let e=this._kind();if(!this.open||!this.project||!e)return a``;let t=this.project.templateId;return a`
      <lc-modal size="xl" ?open=${this.open} @modal-close=${()=>this._close()}>
        <div slot="header" class="flex items-center gap-2 text-sm font-semibold">
          <lc-icon name="layout-template" size="16"></lc-icon>
          ${e.name} template
          ${this.previewsPending?a`<span class="ts-rendering">drawing…</span>`:""}
        </div>
        <div class="ts-grid ${e.manage?.change?"is-managed":""}">
          <div class="ts-cards">
            ${this.entries.map(s=>a`
              <lc-tile size="fill" aspect="4/5" interactive data-template-card=${s.id}
                ?selected=${s.id===this.selectedId} src=${this.previews[s.id]||""} icon=${this.previews[s.id]?"":"layout-template"}
                label=${s.name} meta=${s.id===t?"Current":s.edited?"Edited":""}
                @select=${()=>{this.selectedId=s.id}}></lc-tile>
            `)}
          </div>
          ${e.manage?.change?"":a`
            <div class="ts-form">
              ${fe(e.variables,this.values,(s,n)=>this._onChange(s,n))}
            </div>
          `}
        </div>
        <div slot="footer" class="flex items-center justify-end gap-2">
          <lc-button size="sm" ghost @click=${()=>this._close()}>Cancel</lc-button>
          <lc-button size="sm" primary icon="check" data-template-apply ?disabled=${!this.selectedId||this.applying} @click=${()=>this._apply()}>Apply</lc-button>
        </div>
      </lc-modal>
    `}});var Fn=[{id:"all",label:"All"},{id:"reels",label:"Reels"},{id:"carousels",label:"Carousels"},{id:"stories",label:"Stories"},{id:"series",label:"Series"},{id:"yours",label:"Yours"}],Eh={video:"Reel",carousel:"Carousel",image:"Image"},Ih=["coverTitle","title","headline","heading","placeName","hook","quote"],mu=e=>/[?&]kind=([^&]+)/.exec(e||"")?.[1]??"",Ah=e=>Le.value.includes(e),hu=e=>{let t=Object.values(e.outputs)[0]?.meta;return e.id.includes("story")||!!t?.width&&!!t.height&&Math.abs(t.width/t.height-.5625)<.02&&e.creates!=="video"},Co=e=>!!e.creates&&e.variables.some(t=>t.type==="list"),Ph=e=>hu(e)?"Story":Eh[e.creates||""]||"Building block",jh=e=>{let t=Ih.map(s=>e.sample?.[s]).find(s=>typeof s=="string"&&s.trim());return typeof t=="string"?t.replace(/\s+/g," ").trim():""},fu=(e,t,s)=>e==="reels"?s.creates==="video":e==="carousels"?s.creates==="carousel":e==="stories"?hu(s):e==="series"?Co(s):e==="yours"?t.source==="workspace":!0,gu=j({tag:"studio-templates-view",style:!0,mixins:[Lt({selector:"[data-template]",key:"template",load:"_ensureThumb"})],props:{uri:"",entries:l.array({defaultValue:[]}),defaults:l.object({attribute:!1,defaultValue:{}}),thumbs:l.object({attribute:!1,defaultValue:{}}),filter:"",tab:l.string({defaultValue:"all",enum:Fn.map(e=>e.id)}),creates:l.array({defaultValue:[]}),myLook:!0,usage:l.object({attribute:!1,defaultValue:{}}),using:l.object({attribute:!1,defaultValue:null}),creating:l.object({attribute:!1,defaultValue:null}),busy:!1,_pending:l.object({reactive:!1,defaultValue:null})},async connected(){if(this._pending=new Set,!(await St()).ready)return;this.filter=mu(this.uri);let e=()=>(this._pending.clear(),this.thumbs={},this._load());this.$own(Ie(zs,e)),this.$own(Le.subscribe(e));let t=B.social();if(t){let s=()=>this._loadUsage();this.$own(t.$state.subscribe("posts",s)),this.$own(t.$state.subscribe("scope",s)),this._loadUsage()}return this._load()},willUpdate({changedProps:e}){e.has("uri")&&(this.filter=mu(this.uri))},async _load(){this.entries=await B.templateEntries();let e={};for(let t of B.templateKinds())e[t.id]=await B.defaultTemplateId(t.id)??"";this.defaults=e},_loadUsage(){let e=B.social();if(!e)return;let t=e.scopedPosts(),s=e.kpis(t).avgViews,n=e.buildCuts(t),i={};for(let o of n.byTemplate)i[String(o.key)]={n:o.n,ratio:s&&o.avgViews?Math.round(o.avgViews/s*10)/10:null};this.usage=i},async _ensureThumb(e){if(!e||this.thumbs[e]||this._pending.has(e))return;this._pending.add(e);let t=this.myLook,s=await B.templatePreview(e,{width:360,brand:t});s&&t===this.myLook&&(this.thumbs={...this.thumbs,[e]:s})},_setMyLook(e){e!==this.myLook&&(this.myLook=e,this._pending.clear(),this.thumbs={})},_startSeries(e){return ge(`series://new?templateId=${encodeURIComponent(e.id)}`)},async _use(e){let t=B.templateKind(e.kind);if(t){if(t.manage?.use)return t.manage.use(e.id);this.using={entry:e,name:e.name,values:Os(t,{})}}},async _createFromUse(){let e=this.using;if(!(!e||!e.name.trim())){this.busy=!0;try{await B.createFromTemplate({templateId:e.entry.id,name:e.name.trim(),inputs:e.values,open:!0}),this.using=null}finally{this.busy=!1}}},async _edit(e){let t=await B.customizeTemplate(e.id);t.outputs[0]&&await ge(t.outputs[0].uri)},_menu(e,t){e.stopPropagation();let s=[{label:"Edit",icon:"pencil",action:()=>this._edit(t)},{label:"Duplicate",icon:"copy",action:()=>B.duplicateTemplate(t.id)},{label:"Rename",icon:"text-cursor-input",action:async()=>{let n=await se.prompt("Rename template",{value:t.name});n?.trim()&&await B.renameTemplate(t.id,n.trim())}},{label:"Use for every new one",icon:"star",disabled:this.defaults[t.kind]===t.id,action:()=>B.setDefaultTemplate(t.kind,t.id)},...this._canStartSeries(t)?[{label:"Start a series",icon:"repeat",action:()=>this._startSeries(t)}]:[],{separator:!0},t.builtin?{label:"Reset to the built-in",icon:"rotate-ccw",disabled:!t.edited,action:async()=>{await se.confirm(`Reset "${t.name}"?

Your changes to it go; undo brings them back.`)&&await B.resetTemplate(t.id)}}:{label:"Delete",icon:"trash-2",group:"danger",action:async()=>{await se.confirm(`Delete "${t.name}"?

Projects made from it keep their pages.`)&&await B.deleteTemplate(t.id)}}];je(e,{items:s,anchor:e.currentTarget,position:"bottom-right"})},_startNew(){let e=B.templateKinds(),t=this.filter&&e.some(s=>s.id===this.filter)?this.filter:e[0]?.id??"";this.creating={kind:t,name:""}},async _createNew(){let e=this.creating;if(!(!e?.kind||!e.name.trim())){this.busy=!0;try{let t=await B.createTemplate({kind:e.kind,name:e.name.trim()});this.creating=null,t.outputs[0]&&await ge(t.outputs[0].uri)}finally{this.busy=!1}}},_canStartSeries(e){let t=B.templateKind(e.kind);return!!t&&Co(t)&&Ah("series")},_usageLine(e,t){let s=this.usage[e.id];return[Ph(t),s?.n?`used ${s.n} ${s.n===1?"time":"times"}`:"",s?.ratio?`${s.ratio}x`:""].filter(Boolean).join(", ")},_renderCard(e,t){let s=jh(t),n=this.thumbs[e.id]||"",i=this.defaults[t.id]===e.id;return a`
      <div class="tv-card" data-kind=${t.id}>
        <lc-media-card aspect="4/5" data-template=${e.id} src=${n} alt=${e.name} .scrim=${!!s}
          @click=${()=>this._use(e)}>
          ${n?"":a`<span slot="top" class="tv-card-placeholder"><lc-icon name=${t.icon||"layout-template"} size="16"></lc-icon></span>`}
          ${Co(t)?a`<lc-tag slot="top" size="sm" data-series-tag>Series</lc-tag>`:""}
          ${i?a`<lc-tag slot="top" size="sm" variant="primary">Default</lc-tag>`:""}
          ${s?a`<strong slot="bottom" class="tv-card-sample">${s}</strong>`:""}
          <div class="tv-card-body">
            <div class="tv-card-text">
              <span class="tv-card-name">${e.name}</span>
              <span class="tv-card-meta">${e.name===t.name?this._usageLine(e,t):`${t.name}. ${this._usageLine(e,t)}`}</span>
            </div>
            <div class="tv-card-actions">
              ${this._canStartSeries(e)?a`<lc-button size="xs" iconOnly icon="repeat" tooltip="Start a series" data-template-series=${e.id}
                @click=${o=>{o.stopPropagation(),this._startSeries(e)}}></lc-button>`:""}
              <lc-button size="xs" iconOnly icon="pencil" tooltip="Edit" data-template-edit=${e.id}
                @click=${o=>{o.stopPropagation(),this._edit(e)}}></lc-button>
              <lc-button size="xs" iconOnly icon="ellipsis-vertical" tooltip="More" data-template-menu=${e.id}
                @click=${o=>this._menu(o,e)}></lc-button>
            </div>
          </div>
        </lc-media-card>
      </div>
    `},_pairs(){let e=new Map(B.templateKinds().map(s=>[s.id,s])),t=Array.isArray(this.creates)&&this.creates.length?this.creates:null;return this.entries.filter(s=>!this.filter||s.kind===this.filter).map(s=>({entry:s,kind:e.get(s.kind)})).filter(s=>{if(!s.kind)return!1;if(!t)return!0;let n=s.kind.creates;return!!n&&t.includes(n)}).map(s=>s)},_renderUse(){let e=this.using;if(!e)return"";let t=B.templateKind(e.entry.kind);if(!t)return"";let s=t.variables.filter(o=>!o.advanced),n=t.variables.filter(o=>o.advanced),i=(o,r)=>{this.using={...e,values:{...e.values,[o]:r}}};return a`
      <lc-modal size="lg" open @modal-close=${()=>{this.using=null}}>
        <div slot="header" class="text-sm font-semibold">New from ${e.entry.name}</div>
        <div class="tv-use">
          ${fe([{key:"name",label:"Project name",type:"text",required:!0}],{name:e.name},(o,r)=>{this.using={...e,name:String(r??"")}})}
          ${fe(s,e.values,i)}
          ${n.length?a`
            <details class="tv-advanced">
              <summary>More settings</summary>
              ${fe(n,e.values,i)}
            </details>
          `:""}
        </div>
        <div slot="footer" class="flex items-center justify-end gap-2">
          <lc-button size="sm" ghost @click=${()=>{this.using=null}}>Cancel</lc-button>
          <lc-button size="sm" primary icon="plus" data-template-create ?disabled=${this.busy||!e.name.trim()} @click=${()=>this._createFromUse()}>Create</lc-button>
        </div>
      </lc-modal>
    `},_renderNew(){let e=this.creating;if(!e)return"";let s=[{key:"kind",label:"Kind",type:"select",options:B.templateKinds().map(n=>({label:n.name,value:n.id}))},{key:"name",label:"Name",type:"text",required:!0}];return a`
      <lc-modal size="md" open @modal-close=${()=>{this.creating=null}}>
        <div slot="header" class="text-sm font-semibold">New template</div>
        ${fe(s,e,(n,i)=>{this.creating={...e,[n]:String(i??"")}})}
        <p class="tv-kind-desc">It starts blank at the kind's sizes and opens in the editor.</p>
        <div slot="footer" class="flex items-center justify-end gap-2">
          <lc-button size="sm" ghost @click=${()=>{this.creating=null}}>Cancel</lc-button>
          <lc-button size="sm" primary icon="plus" ?disabled=${this.busy||!e.name.trim()||!e.kind} @click=${()=>this._createNew()}>Create</lc-button>
        </div>
      </lc-modal>
    `},render(){let e=B.templateKinds(),t=this._pairs(),s=t.filter(({entry:r,kind:c})=>fu(this.tab,r,c)),n=this.filter?e.find(r=>r.id===this.filter):null,i=Math.max(0,Fn.findIndex(r=>r.id===this.tab)),o=!(Array.isArray(this.creates)&&this.creates.length===1);return a`
      <div class="tv-root">
        <header class="tv-head">
          ${o?a`
            <lc-tabs class="tv-tabs" variant="underline" .activeTab=${i}
              @tab-change=${r=>{this.tab=Fn[r.detail]?.id??"all"}}>
              ${Fn.map(r=>a`<button slot="tab" data-tab=${r.id}>${r.label} <span class="tv-tab-count">${t.filter(({entry:c,kind:d})=>fu(r.id,c,d)).length}</span></button>`)}
              <div slot="panel"></div>
            </lc-tabs>
          `:a`<span class="tv-note">${this.creates[0]==="video"?"Reels":this.creates[0]==="carousel"?"Carousels":"Templates"}</span>`}
          <div class="tv-head-actions">
            <lc-switch size="sm" label="My look" ?checked=${this.myLook} data-my-look
              @change=${r=>this._setMyLook(r.detail.checked)}></lc-switch>
            <lc-button size="sm" primary icon="plus" ?disabled=${!e.length} @click=${()=>this._startNew()}>New template</lc-button>
          </div>
        </header>
        ${n?a`
          <div class="tv-filter">
            <lc-tag clickable selected data-kind-filter @click=${()=>{this.filter=""}}>${n.name} <lc-icon name="x" size="12"></lc-icon></lc-tag>
            ${n.description?a`<span class="tv-note">${n.description}</span>`:""}
          </div>
        `:""}
        ${o&&this.tab==="series"?a`<p class="tv-note">Series templates take a list or a data source and fill themselves.</p>`:""}
        ${e.length?s.length?a`<div class="tv-cards">${s.map(({entry:r,kind:c})=>this._renderCard(r,c))}</div>`:a`<lc-empty-state icon="layout-template" description=${this.tab==="yours"?"Templates you make or edit show here.":"No templates here yet."}></lc-empty-state>`:a`<lc-empty-state icon="layout-template" description="No template kinds are installed here."></lc-empty-state>`}
        ${this._renderUse()}
        ${this._renderNew()}
      </div>
    `}});var bu=e=>pe({connected(){let t=new ResizeObserver(()=>this[e]());t.observe(this),this.$own(()=>t.disconnect()),this[e]()}});var Eo=(e,t=12)=>{let s=Math.max(0,Number(e)||0),n=Math.max(1,Math.floor(t));return Array.from({length:n},(i,o)=>Math.round((o+.5)*s/n))},yu=(e,t,s=12)=>{let n=Math.max(1,Number(t)||0),i=Math.max(1,Math.floor(s)),o=Math.max(0,Number(e)||0);return Math.min(i-1,Math.max(0,Math.floor(o/n*i)))};var Rh=12,Oh=4,vu=1500,yt=new Map,Io=0,wu=[],Dh=()=>new Promise(e=>{let t=()=>{Io++,e(void 0)};Io<Oh?t():wu.push(t)}),Lh=()=>{Io--,wu.shift()?.()},xu=(e,t)=>Promise.race([e,new Promise((s,n)=>setTimeout(()=>n(new Error("filmstrip: first frame over budget")),t))]),Ao=(e,t,s)=>{let n=36/Math.max(1,s),i=document.createElement("canvas");return i.width=Math.max(1,Math.round(t*n)),i.height=36,i.getContext("2d")?.drawImage(e,0,0,i.width,i.height),i},zh=async e=>{let{createDecodedVideoSource:t}=await import("./decoded-video-WORS2HW2.js"),s=await t(e);if(!s)return null;try{let n=Math.round(s.duration*1e3),i=Eo(n),o=await xu(s.frameAt("filmstrip",i[0]),vu);if(!o)return null;let r=s.width||o.width,c=s.height||o.height,d=[Ao(o,r,c)];for(let u of i.slice(1)){let p=await s.frameAt("filmstrip",u);d.push(Ao(p||o,r,c))}return{frames:d,durationMs:n,width:d[0].width,height:36}}finally{s.dispose()}},Fh=async e=>{let{createVideoSource:t,awaitFrameAt:s,disposeVideoSource:n}=await import("./video-sources-PI5YFGEM.js"),i=await xu(t(e),vu);try{let o=Math.round((i.duration||0)*1e3),r=[];for(let c of Eo(o))await s(i,c),r.push(Ao(i.videoEl,i.width,i.height));return{frames:r,durationMs:o,width:r[0]?.width||0,height:36}}finally{n(i)}},Nh=async(e,t,s)=>{let n=await ia(s)??await e?.readFileAsBlob?.(Xt(t,s));if(!n)return null;await Dh();try{return await zh(n)??await Fh(n)}catch(i){return console.warn("[studio] filmstrip unavailable:",i instanceof Error?i.message:i),null}finally{Lh()}},$u=(e,t,s)=>{let n=`${t}:${s}`,i=yt.get(n);if(i)return yt.delete(n),yt.set(n,i),i;let o=Nh(e,t,s);for(yt.set(n,o);yt.size>Rh;){let r=yt.keys().next().value;if(r===void 0)break;yt.delete(r)}return o};var ku=j({tag:"studio-tl-filmstrip",mixins:[bu("_draw"),wd("_reveal")],props:{src:"",slug:"",inMs:0,spanMs:0,_visible:l.boolean({reactive:!1,defaultValue:!1}),_strip:l.object({reactive:!1,defaultValue:null})},updated({changedProps:e}){if((e.has("src")||e.has("slug"))&&(this._strip=null),e.has("src")||e.has("slug")||e.has("inMs")||e.has("spanMs"))return this._draw()},_reveal(){this._visible||(this._visible=!0,this._draw())},async _draw(){if(!this._visible||!this.src||!this.slug)return;let e=be();if(!e)return;this._strip||(this._strip=await $u(e,this.slug,this.src));let t=this._strip,s=this.querySelector("canvas");if(!t||!t.frames.length||!s||!s.clientWidth)return;let n=s.clientWidth,i=s.clientHeight||t.height;s.width=n,s.height=i;let o=s.getContext("2d");if(!o)return;let r=Math.max(8,Math.round(t.width/Math.max(1,t.height)*i)),c=this.spanMs||t.durationMs||1;for(let d=0;d<n;d+=r){let u=(this.inMs||0)+(d+r/2)/n*c,p=t.frames[yu(u,t.durationMs,t.frames.length)];p&&o.drawImage(p,d,0,r,i)}},render(){return a`<canvas style="width:100%;height:100%;display:block;"></canvas>`}});var Po=[{id:"text",label:"Text",icon:me.text?.icon||"type",types:["text"]},{id:"overlay",label:"Overlay",icon:"layers",types:["shape","scene","editor-ui"]},{id:"scenes",label:"Scenes",icon:"folder",types:["group"]},{id:"video",label:"Video",icon:me.video?.icon||"film",types:["video","image"]},{id:"audio",label:"Audio",icon:me.audio?.icon||"audio-lines",types:["audio"]},{id:"background",label:"Background",icon:me["color-bg"]?.icon||"square",types:["color-bg"]}],Vh=e=>Po.find(t=>t.types.includes(e))?.id||"overlay",qh=e=>e.type==="audio"?Math.max(0,(Number(e.out)||0)-(Number(e.in)||0)):Number(e.duration)||0,Bh=e=>{let t=[...e].sort((n,i)=>n.startMs-i.startMs),s=[];for(let n of t){let i=s.findIndex(o=>o<=n.startMs);i===-1&&(i=s.length,s.push(0)),n.subRow=i,s[i]=n.startMs+n.durationMs}return{items:t,subRowCount:Math.max(1,s.length)}},_u=e=>{let t=e?.layers||[],s=Object.fromEntries(Po.map(i=>[i.id,[]]));for(let i of t){if(i.parentId)continue;if(i.type==="group"){let r=Cs(e,i.id);s.scenes.push({clip:i,isGroup:!0,startMs:r.start,durationMs:Math.max(0,r.end-r.start),subRow:0});continue}let o=Vh(i.type);s[o].push({clip:i,startMs:Number(i.start)||0,durationMs:qh(i),subRow:0})}let n=[];for(let i of Po){let o=s[i.id];if(!o.length)continue;let r=Bh(o);n.push({id:i.id,label:i.label,icon:i.icon,items:r.items,subRowCount:r.subRowCount})}return n},Su=e=>e.items.length>0&&e.items.every(t=>e.id==="audio"?!!t.clip.muted:!!t.clip.hidden),Mu=e=>e.items.length>0&&e.items.every(t=>!!t.clip.locked);var hs=[{major:100,minor:50},{major:250,minor:50},{major:500,minor:100},{major:1e3,minor:250},{major:2e3,minor:500},{major:5e3,minor:1e3},{major:1e4,minor:2e3},{major:15e3,minor:5e3},{major:3e4,minor:1e4},{major:6e4,minor:15e3},{major:12e4,minor:3e4},{major:3e5,minor:6e4}],Uh=2e3,Vn=e=>{let t=Math.max(0,Number(e)||0);if(t>=6e4){let s=Math.floor(t/6e4),n=Math.round(t%6e4/1e3);return`${s}:${String(n).padStart(2,"0")}`}return`${(t/1e3).toFixed(2).replace(/\.?0+$/,"")}s`},Tu=({durationMs:e,msPerPx:t,minLabelPx:s=56})=>{let n=Math.max(Number(t)||0,.001),i=Math.max(0,Number(e)||0),o=hs.findIndex(u=>u.major/n>=s);for(o<0&&(o=hs.length-1);o<hs.length-1&&i/hs[o].minor>Uh;)o++;let r=hs[o],c=[],d=[];for(let u=0;u<=i;u+=r.minor){let p=u/n;u%r.major===0?c.push({ms:u,px:p,label:Vn(u)}):d.push({ms:u,px:p})}return{step:r.major,minorStep:r.minor,major:c,minor:d}};var Cu=({getTimeline:e,getRows:t,getSelectedIds:s,getRowsEl:n,getMode:i,getMsPerPx:o,$requestUpdate:r,setCursor:c,getPlayheadMs:d,onSnapGuide:u})=>{let p=()=>i?.()==="tracks",w=()=>o?.()??Ks,y=null,$=null,T=null,S=k=>{k!==T&&(T=k,u?.(k))},M=k=>{let I=e(),O=new Set([0]);I?.meta?.duration&&O.add(I.meta.duration);let z=d?.();typeof z=="number"&&Number.isFinite(z)&&O.add(z);for(let V of I?.layers||[]){if(!V||k.has(V.id)||V.type==="group"||V.hidden)continue;let H=V.start||0,W=V.type==="audio"?Math.max(0,(V.out??0)-(V.in??0)):V.duration||0;O.add(H),W&&O.add(H+W)}return[...O]},m=k=>{if(!y?.snapEdges)return null;let I=null;for(let O of k)for(let z of y.snapEdges){let V=Math.abs(z-O);V<=10*w()&&(!I||V<I.dist)&&(I={dist:V,edge:z,shift:z-O})}return I};return{beginDrag:(k,I,O)=>{if(k.button!==0)return;if(k.preventDefault(),k.stopPropagation(),ke(e()?.layers||[],I)){P.selectClip(I.id,k.shiftKey||k.metaKey||k.ctrlKey?"toggle":"set");return}let z=O;if(z==="pending"&&I.type!=="group"){let q=k.currentTarget.getBoundingClientRect(),C=k.clientX-q.left;C<Tt?z="resize-left":C>q.width-Tt&&(z="resize-right")}let H=t().findIndex(q=>q.layer.id===I.id);if(y={type:z,clipId:I.id,clipType:I.type,startX:k.clientX,startY:k.clientY,origStart:I.start,origDuration:I.duration,sourceDisplayIdx:H,targetDisplayIdx:H,moved:!1,modKey:k.shiftKey||k.metaKey||k.ctrlKey,batchOpen:!1},I.type==="group"){let C=(e()?.layers||[]).filter(L=>L.parentId===I.id);y.origChildStarts=Object.fromEntries(C.map(L=>[L.id,Number(L.start)||0]))}let W=new Set([I.id]);if(y.origChildStarts)for(let q of Object.keys(y.origChildStarts))W.add(q);y.snapEdges=M(W),z==="vertical-locked"&&(c("grabbing"),P.beginUndoBatch("Reorder layer"),y.batchOpen=!0,r())},beginMarquee:k=>{if(k.button!==0)return;let O=k.target?.classList;if(!O?.contains?.("tl-strip-col")&&!O?.contains?.("tl-rows"))return;let z=n();if(!z)return;let V=z.getBoundingClientRect();k.preventDefault(),$={startX:k.clientX-V.left,startY:k.clientY-V.top,endX:k.clientX-V.left,endY:k.clientY-V.top,modKey:k.shiftKey||k.metaKey||k.ctrlKey,moved:!1},r()},onMove:k=>{let I=P;if($){let W=n();if(!W)return;let q=W.getBoundingClientRect();$={...$,endX:k.clientX-q.left,endY:k.clientY-q.top,moved:!0},r();return}if(!y)return;let O=k.clientX-y.startX,z=k.clientY-y.startY;if(!y.moved){if(Math.abs(O)<vi&&Math.abs(z)<vi)return;if(y.moved=!0,y.type==="pending"){p()||Math.abs(O)>=Math.abs(z)?y.type="horizontal":(y.type="vertical",c("grabbing"));let W=y.type==="horizontal"?"Time-shift clip":"Reorder layer";I.beginUndoBatch(W),y.batchOpen=!0,r()}else!y.batchOpen&&(y.type==="resize-left"||y.type==="resize-right")&&(I.beginUndoBatch("Resize clip"),y.batchOpen=!0)}let V=O*w(),H=Ys(V);if(y.type==="horizontal"){if(y.clipType==="group"&&y.origChildStarts){let F=Math.min(...Object.values(y.origChildStarts)),Y=Math.max(H,-F);I.timeShiftGroupSet(y.clipId,Y,y.origChildStarts);return}let W=y.origStart+V,q=y.origDuration||0,C=m([W,W+q]),L=Math.max(0,C?W+C.shift:y.origStart+H);S(C?C.edge:null),I.updateClip(y.clipId,{start:L});return}if(y.type==="resize-right"){let W=y.origStart+y.origDuration+V,q=m([W]),C=q?q.edge:y.origStart+y.origDuration+H;S(q?q.edge:null),I.updateClip(y.clipId,{duration:Math.max(100,C-y.origStart)});return}if(y.type==="resize-left"){let W=y.origStart+V,q=m([W]),C=Math.max(0,q?q.edge:y.origStart+H);S(q?q.edge:null);let L=C-y.origStart,F=Math.max(100,y.origDuration-L);I.updateClip(y.clipId,{start:C,duration:F});return}if(y.type==="vertical"||y.type==="vertical-locked"){let W=n();if(!W)return;let q=W.getBoundingClientRect(),C=t(),L=k.clientY-q.top,F=Math.max(0,Math.min(C.length,Math.round(L/mt)));F!==y.targetDisplayIdx&&(y.targetDisplayIdx=F,r())}},onUp:()=>{let k=P;if($){let O=$;if($=null,!O.moved){O.modKey||k.selectClips([],"set"),r();return}let z=Da(O,t(),w());k.selectClips(z,O.modKey?"append":"set"),r();return}if(!y)return;let I=y;if(y=null,S(null),c(""),!I.moved){I.batchOpen&&k.commitUndoBatch(),k.selectClip(I.clipId,I.modKey?"toggle":"set"),r();return}if(I.type==="vertical"||I.type==="vertical-locked"){let O=e()?.layers||[],z=t(),V=s(),H=V.includes(I.clipId)&&V.length>1?V.slice():[I.clipId],W=Pn(I.clipId,O);for(let C of H)W.add(C);let q=fs({rows:z,displayIdx:I.targetDisplayIdx,allLayers:O,sourceSet:W});W.size>1?k.moveLayers([...W],q):k.moveLayer(I.clipId,q)}I.batchOpen&&k.commitUndoBatch(),r()},cancel:()=>{y=null,$=null,S(null),c("")},dragInfo:()=>y,marqueeState:()=>$,marqueeRect:()=>{if(!$?.moved)return null;let k=Math.min($.startX,$.endX),I=Math.min($.startY,$.endY),O=Math.abs($.endX-$.startX),z=Math.abs($.endY-$.startY);return{x:k,y:I,w:O,h:z}}}};var Hh={"color-bg":"bg",image:"image",video:"video",text:"text",audio:"audio",shape:"shape",group:"group",captions:"text",gif:"image"},Eu={"color-bg":"square",image:"image",video:"film",text:"type",audio:"audio-lines",shape:"shapes",group:"folder",captions:"captions",gif:"sticker"},Iu=e=>e.type==="audio"?(e.out??0)-(e.in??0):e.duration,Au=(e,t)=>a`
  <input type="text" class="tl-rename" data-rename=${e.id}
    .value=${e.name||""}
    @blur=${s=>t.commitRename(e,s.target.value)}
    @keydown=${s=>{s.key==="Enter"?s.target.blur():s.key==="Escape"&&(t.cancelRename(),s.target.blur())}} />
`,jo=(e,{width:t,style:s,classes:n,tooltip:i,resizable:o,locked:r,filmstrip:c,fs:d,on:u})=>{let p=Hh[e.type]||"other",w=Eu[e.type]||"circle",y=e.type==="audio",$=!!c&&e.type==="video"&&!!e.src&&t>40,T=e.type==="group"?e.name||"Group":et(e),S=e.animations||[],M=S.some(f=>f.range==="in"),m=S.some(f=>f.range==="out");return a`
    <div class="tl-clip tl-clip-${p} ${n} ${r?"is-locked":""} ${$?"has-strip":""}" style=${s} title=${r?`${i} \xB7 locked`:i} data-clip=${e.id}
      @mousedown=${f=>u.clipDown(f,e)}
      @contextmenu=${f=>u.clipContextMenu(f,e)}>
      ${$?a`
        <studio-tl-filmstrip class="tl-filmstrip" .src=${e.src} .slug=${c.slug} .inMs=${e.in||0} .spanMs=${Iu(e)}></studio-tl-filmstrip>
      `:""}
      ${y&&e.src&&t>24?a`
        <asset-wave class="tl-wave" .fs=${d} .src=${e.src} .inMs=${e.in||0} .outMs=${e.out??0}></asset-wave>
      `:""}
      ${o&&!r?a`<div class="tl-resize tl-resize-left" style="width:${Tt}px;"></div>`:""}
      ${r&&t>20?a`<lc-icon name="lock" size="10" class="tl-clip-lock"></lc-icon>`:""}
      ${t>28?a`<lc-icon name=${w} size="11" class="tl-clip-icon"></lc-icon>`:""}
      ${t>48?a`<span class="tl-clip-label">${T}</span>`:""}
      ${M?a`<div class="tl-anim-marker tl-anim-in" title="Has intro animation"></div>`:""}
      ${m?a`<div class="tl-anim-marker tl-anim-out" title="Has outro animation"></div>`:""}
      ${o&&!r?a`<div class="tl-resize tl-resize-right" style="width:${Tt}px;"></div>`:""}
    </div>
  `},Wh=(e,t)=>{let{msPerPx:s,timelineWidth:n,selectedClipIds:i,renamingId:o,isVerticalDrag:r,dragInfo:c,timeline:d,on:u}=t,p=i?.includes(e.id),w=!!e.hidden,y=Cs(d,e.id),$=Math.max(0,y.end-y.start),T=y.start/Math.max(s,.001),S=Math.max(4,$/Math.max(s,.001)),M=(d?.layers||[]).filter(x=>x.parentId===e.id).length,m=e.name||"Group",f=o===e.id,h=r&&c?.clipId===e.id,b=!!e.locked;return a`
    <div class="tl-row tl-group-row ${h?"is-dragging":""}"
      style="height:${Mt}px;margin-bottom:${pt}px;">
      <div class="tl-label" style="width:${le}px;flex:0 0 ${le}px;">
        <div class="cr-row-grip" role="button" aria-label="Drag to reorder group"
          title="Drag up or down to reorder this group"
          @mousedown=${x=>u.gripDown(x,e)}>
          <lc-icon name="grip-vertical" size="14"></lc-icon>
        </div>
        <button class="cr-row-eye ${w?"is-off":""}"
          title=${w?"Show group":"Hide group"}
          @click=${x=>u.toggleVisibility(x,e)}>
          <lc-icon name=${w?"eye-off":"eye"} size="12"></lc-icon>
        </button>
        <button class="cr-row-lock ${b?"is-on":""}" data-lock
          title=${b?"Unlock group":"Lock group"}
          @click=${x=>u.toggleLock(x,e)}>
          <lc-icon name=${b?"lock":"lock-open"} size="11"></lc-icon>
        </button>
        <button class="cr-row-caret" title=${e.collapsed?"Expand":"Collapse"}
          @click=${()=>u.toggleGroupCollapse(e)}>
          <lc-icon name=${e.collapsed?"chevron-right":"chevron-down"} size="11"></lc-icon>
        </button>
        <lc-icon name="folder" size="11" class="tl-row-type cr-group-icon"></lc-icon>
        ${f?Au(e,u):a`
          <span class="tl-name" title=${m}
            @dblclick=${()=>u.startRename(e)}>${m}</span>
        `}
        <span class="tl-group-count">${M}</span>
        <button class="cr-row-kebab tl-kebab" title="More"
          @click=${x=>u.openMenu(x,e)}>
          <lc-icon name="ellipsis-vertical" size="11"></lc-icon>
        </button>
      </div>
      <div class="tl-strip-col" style="width:${n}px;flex:0 0 ${n}px;">
        ${M>0?jo(e,{width:S,style:`left:${T}px;width:${S}px;`,classes:`${p?"is-selected":""} ${w?"is-off":""}`,tooltip:`${m} \xB7 ${M} child${M===1?"":"ren"}`,resizable:!1,locked:b,filmstrip:null,fs:t.fs,on:u}):""}
      </div>
    </div>
  `},Kh=(e,t,s)=>{let{msPerPx:n,timelineWidth:i,selectedClipIds:o,renamingId:r,isVerticalDrag:c,dragInfo:d,on:u}=s,p=o?.includes(e.id),w=Eu[e.type]||"circle",y=me[e.type],$=e.type==="audio",T=$?e.muted:e.hidden,S=$?T?"volume-x":"volume-2":T?"eye-off":"eye",M=et(e),m=e.start/Math.max(n,.001),f=Math.max(4,Iu(e)/Math.max(n,.001)),h=e.animations||[],b=`${y?.label||e.type}${h.length?" \xB7 "+h.map(_=>_.presetId).join(", "):""}${T?$?" \xB7 muted":" \xB7 hidden":""}`,x=r===e.id,v=ke(s.timeline.layers||[],e),g=c&&d&&(d.clipId===e.id||o.length>1&&o.includes(d.clipId)&&o.includes(e.id));return a`
    <div class="tl-row ${t?"tl-child-row":""} ${g?"is-dragging":""}"
      style="height:${Mt}px;margin-bottom:${pt}px;">
      <div class="tl-label" style="width:${le}px;flex:0 0 ${le}px;padding-left:${t*Ra}px;">
        <div class="cr-row-grip" role="button" aria-label="Drag up or down to reorder"
          title="Drag up or down to reorder this layer"
          @mousedown=${_=>u.gripDown(_,e)}>
          <lc-icon name="grip-vertical" size="14"></lc-icon>
        </div>
        <button class="cr-row-eye ${T?"is-off":""}"
          title=${$?T?"Unmute":"Mute":T?"Show":"Hide"}
          @click=${_=>u.toggleVisibility(_,e)}>
          <lc-icon name=${S} size="12"></lc-icon>
        </button>
        <button class="cr-row-lock ${v?"is-on":""}" data-lock
          title=${v?"Unlock":"Lock"}
          @click=${_=>u.toggleLock(_,e)}>
          <lc-icon name=${v?"lock":"lock-open"} size="11"></lc-icon>
        </button>
        <lc-icon name=${w} size="11" class="tl-row-type"></lc-icon>
        ${x?Au(e,u):a`
          <span class="tl-name" title=${M}
            @dblclick=${()=>u.startRename(e)}>${M}</span>
        `}
        <button class="cr-row-kebab tl-kebab" title="More"
          @click=${_=>u.openMenu(_,e)}>
          <lc-icon name="ellipsis-vertical" size="11"></lc-icon>
        </button>
      </div>
      <div class="tl-strip-col" style="width:${i}px;flex:0 0 ${i}px;">
        ${jo(e,{width:f,style:`left:${m}px;width:${f}px;`,classes:`${p?"is-selected":""} ${T?"is-off":""}`,tooltip:b,resizable:!0,locked:v,filmstrip:s.filmstrips?{slug:s.slug}:null,fs:s.fs,on:u})}
      </div>
    </div>
  `},Pu=(e,t)=>e.isGroup?Wh(e.layer,t):Kh(e.layer,e.depth,t),Yh=(e,t)=>{let{msPerPx:s,selectedClipIds:n,on:i,timeline:o}=t,r=e.clip,c=n?.includes(r.id),d=e.startMs/Math.max(s,.001),u=Math.max(6,e.durationMs/Math.max(s,.001)),p=e.subRow*(Mt+2),w=r.type==="audio",y=e.isGroup?!!r.hidden:w?r.muted:r.hidden,$=e.isGroup?(o?.layers||[]).filter(M=>M.parentId===r.id).length:0,T=e.isGroup?r.name||"Group":et(r),S=ke(o.layers||[],r);return jo(r,{width:u,style:`left:${d}px;width:${u}px;top:${p}px;height:${Mt}px;`,classes:`tl-lane-clip ${c?"is-selected":""} ${y?"is-off":""}`,tooltip:e.isGroup?`${T} \xB7 ${$} child${$===1?"":"ren"}`:T,resizable:!e.isGroup,locked:S,filmstrip:t.filmstrips&&!e.isGroup?{slug:t.slug}:null,fs:t.fs,on:i})},ju=(e,t)=>{let{timelineWidth:s,on:n}=t,i=e.subRowCount*(Mt+2)+pt,o=Su(e),r=e.id==="audio",c=r?o?"volume-x":"volume-2":o?"eye-off":"eye",d=r?o?"Unmute lane":"Mute lane":o?"Show lane":"Hide lane",u=Mu(e);return a`
    <div class="tl-lane" data-lane=${e.id} style="height:${i}px;">
      <div class="tl-lane-label" style="width:${le}px;flex:0 0 ${le}px;">
        <button class="cr-row-eye ${o?"is-off":""}" data-lane-toggle title=${d}
          @click=${p=>n.toggleLane(p,e)}>
          <lc-icon name=${c} size="12"></lc-icon>
        </button>
        <button class="cr-row-lock ${u?"is-on":""}" data-lane-lock title=${u?"Unlock lane":"Lock lane"}
          @click=${p=>n.toggleLaneLock(p,e)}>
          <lc-icon name=${u?"lock":"lock-open"} size="11"></lc-icon>
        </button>
        <lc-icon name=${e.icon} size="12"></lc-icon>
        <span class="tl-lane-name">${e.label}</span>
        <span class="tl-lane-count">${e.items.length}</span>
      </div>
      <div class="tl-strip-col" style="width:${s}px;flex:0 0 ${s}px;">
        ${e.items.map(p=>Yh(p,t))}
      </div>
    </div>
  `};var Gh=[{value:"layers",label:"Layers"},{value:"tracks",label:"Tracks"}],Ru=({timelineStyle:e,zoom:t,hasSelection:s,canSplit:n,filmstrips:i,on:o})=>{let r=P;return a`
    <lc-toolbar size="xs" variant="ghost" class="tl-toolbar" data-timeline-toolbar>
      <lc-segmented size="sm" .options=${Gh} value=${e} data-timeline-mode
        @change=${c=>{r.timelineStyle=c.detail.value}}></lc-segmented>
      <lc-divider vertical></lc-divider>
      <lc-button ghost size="sm" iconOnly icon="scissors" tooltip="Split at playhead (Ctrl+B)" data-split ?disabled=${!n}
        @click=${()=>r.splitAtPlayhead()}></lc-button>
      <lc-button ghost size="sm" iconOnly icon="flag" tooltip="Add marker (M)" data-marker-add
        @click=${()=>r.addMarkerAtPlayhead()}></lc-button>
      <lc-button ghost size="sm" iconOnly icon="trash-2" tooltip="Delete selection" ?disabled=${!s}
        @click=${()=>r.deleteSelection()}></lc-button>
      <div class="tl-toolbar-spacer"></div>
      <lc-button ghost size="sm" iconOnly icon="film" tooltip=${i?"Hide filmstrips":"Show filmstrips"} data-filmstrips
        aria-pressed=${i?"true":"false"} @click=${()=>{r.timelineFilmstrips=!i}}></lc-button>
      <lc-divider vertical></lc-divider>
      <lc-button ghost size="sm" iconOnly icon="zoom-out" tooltip="Zoom out" data-zoom-out ?disabled=${t<=bi}
        @click=${()=>r.zoomTimeline(-1)}></lc-button>
      <lc-slider class="tl-zoom" min=${Math.log2(bi)} max=${Math.log2(yi)} step="0.05" .value=${Math.log2(t)}
        @input=${c=>r.setTimelineZoom(2**c.detail.value)}></lc-slider>
      <lc-button ghost size="sm" iconOnly icon="zoom-in" tooltip="Zoom in" data-zoom-in ?disabled=${t>=yi}
        @click=${()=>r.zoomTimeline(1)}></lc-button>
      <lc-button ghost size="sm" tooltip="Fit the whole timeline" data-zoom-fit @click=${()=>o.fit()}>Fit</lc-button>
    </lc-toolbar>
  `};var Xh=16,Ro=(e,t)=>e/Math.max(t,.001),Ou=j({tag:"studio-timeline-view",style:!0,props:{timeline:l.object(),selectedClipIds:l.array({defaultValue:[]}),playheadMs:0,renamingId:"",dropPreview:l.object(),timelineStyle:l.string({defaultValue:"layers",sync:"studioDoc"}),timelineZoom:l.number({defaultValue:1,sync:"studioDoc"}),timelineFilmstrips:l.boolean({defaultValue:!0,sync:"studioDoc"}),slug:l.string({defaultValue:"",sync:"studioDoc",key:"activeSlug"}),snapGuideMs:-1,_dragCtl:l.object({reactive:!1,defaultValue:null}),_scrubRect:l.object({reactive:!1,defaultValue:null})},connected(){this._dragCtl=Cu({getTimeline:()=>this.timeline,getRows:()=>this._displayRows(),getSelectedIds:()=>this.selectedClipIds||[],getRowsEl:()=>this.querySelector(".tl-rows"),getMode:()=>this.timelineStyle,getMsPerPx:()=>this._msPerPx(),$requestUpdate:()=>this.$requestUpdate(),setCursor:s=>{document.body.style.cursor=s},getPlayheadMs:()=>this.playheadMs,onSnapGuide:s=>{this.snapGuideMs=s??-1}});let e=s=>{this._scrubRect?this._scrubTo(s.clientX):this._dragCtl.onMove(s)},t=()=>{this._scrubRect=null,this._dragCtl.onUp()};window.addEventListener("mousemove",e),window.addEventListener("mouseup",t),this.$own([()=>window.removeEventListener("mousemove",e),()=>window.removeEventListener("mouseup",t)])},disconnected(){document.body.style.cursor="",this._dragCtl?.cancel?.()},_msPerPx(){return Oa(this.timelineZoom)},_timelineWidth(){return(this.timeline?.meta?.duration||1e3)/this._msPerPx()},_displayRows(){return Es(this.timeline?.layers||[])},_fit(){let t=(this.querySelector(".tl-scroll")?.clientWidth||this.clientWidth)-le-Xh;P.fitTimeline(t)},_onWheel(e){(e.ctrlKey||e.metaKey)&&(e.preventDefault(),P.zoomTimeline(e.deltaY<0?1:-1))},_onClipDown(e,t){this._dragCtl.beginDrag(e,t,"pending")},_onGripDown(e,t){this._dragCtl.beginDrag(e,t,"vertical-locked")},_onRowsDown(e){this._dragCtl.beginMarquee(e)},_onClipContextMenu(e,t){e.preventDefault(),e.stopPropagation();let s=P;this.selectedClipIds.includes(t.id)||s.selectClip(t.id,"set"),bt(t,{x:e.clientX,y:e.clientY},{onRename:n=>this._startRename(n)})},_openRowMenu(e,t){e.stopPropagation(),P.selectClip(t.id,"set");let s=e.currentTarget.getBoundingClientRect();bt(t,{x:s.left,y:s.bottom+4},{onRename:n=>this._startRename(n)})},_dropContext(e){return Sd({event:e,stripCol:this.querySelector(".tl-strip-col"),rowsEl:this.querySelector(".tl-rows"),msPerPx:this._msPerPx()})},_onAssetDragOver(e){let t=e.dataTransfer;if(!t||!Bs(t))return;e.preventDefault(),t.dropEffect="copy";let s=this._dropContext(e);s&&(this.dropPreview=s)},_onAssetDragLeave(e){let t=e.relatedTarget;t&&this.contains(t)||(this.dropPreview=null)},_onAssetDrop(e){let t=Us(e.dataTransfer);if(!t)return;e.preventDefault(),e.stopPropagation(),e.stopImmediatePropagation?.();let s=this._dropContext(e)||{ms:0,displayIdx:0};this.dropPreview=null;let n=Md({rows:this._displayRows(),displayIdx:s.displayIdx,allLayers:this.timeline?.layers||[]});P.addClipsAt(t,s.ms,n)},_onScaleDown(e){e.button===0&&(e.preventDefault(),this._scrubRect=e.currentTarget.getBoundingClientRect(),this._scrubTo(e.clientX))},_onMarkerContextMenu(e,t){e.preventDefault(),e.stopPropagation(),je(null,{items:[{label:"Remove marker",icon:"trash-2",action:()=>P.removeMarker(t.id)}],point:{x:e.clientX,y:e.clientY}})},_scrubTo(e){let t=this._scrubRect;if(!t)return;let s=this.timeline?.meta?.duration||0,n=Math.max(0,Math.min(s,Math.round((e-t.left)*this._msPerPx())));P.scrub(n)},_toggleVisibility(e,t){let s=P;e.stopPropagation(),e.preventDefault(),t.type==="audio"?s.updateClip(t.id,{muted:!t.muted}):s.updateClip(t.id,{hidden:!t.hidden})},_toggleLock(e,t){e.stopPropagation(),e.preventDefault(),P.toggleLock(t.id)},_toggleLaneLock(e,t){e.stopPropagation(),P.setLaneLocked(t.items.map(s=>s.clip.id),!t.items.every(s=>s.clip.locked))},_toggleLane(e,t){let s=P;e.stopPropagation();let n=t.items.map(i=>i.clip.id);t.id==="audio"?s.setLaneMuted(n,!t.items.every(i=>i.clip.muted)):s.setLaneVisibility(n,t.items.every(i=>i.clip.hidden))},_startRename(e){this.renamingId=e.id,setTimeout(()=>{let t=this.querySelector(`input[data-rename="${e.id}"]`);t?.focus(),t?.select()},0)},_commitRename(e,t){this.renamingId="";let s=(t||"").trim();s!==(e.name||"")&&P.updateClip(e.id,{name:s||null})},_toggleGroupCollapse(e){e.type==="group"&&P.updateClip(e.id,{collapsed:!e.collapsed})},_rowCtx(e){return{...e,timeline:this.timeline,selectedClipIds:this.selectedClipIds,renamingId:this.renamingId,filmstrips:this.timelineFilmstrips,slug:this.slug,fs:be(),on:{gripDown:(t,s)=>this._onGripDown(t,s),clipDown:(t,s)=>this._onClipDown(t,s),clipContextMenu:(t,s)=>this._onClipContextMenu(t,s),toggleVisibility:(t,s)=>this._toggleVisibility(t,s),toggleLock:(t,s)=>this._toggleLock(t,s),openMenu:(t,s)=>this._openRowMenu(t,s),startRename:t=>this._startRename(t),commitRename:(t,s)=>this._commitRename(t,s),cancelRename:()=>{this.renamingId=""},toggleGroupCollapse:t=>this._toggleGroupCollapse(t)}}},_renderRuler({ticks:e,msPerPx:t,timelineWidth:s,playPx:n}){return a`
      <div class="tl-scale-row" style="height:${ja}px;">
        <div class="tl-label-gutter" style="width:${le}px;flex:0 0 ${le}px;"></div>
        <div class="tl-scale" data-ruler style="width:${s}px;flex:0 0 ${s}px;"
          @mousedown=${i=>this._onScaleDown(i)}>
          ${e.minor.map(i=>a`<div class="tl-tick is-minor" style="left:${i.px}px;"></div>`)}
          ${e.major.map(i=>a`
            <div class="tl-tick" style="left:${i.px}px;"></div>
            <span class="tl-tick-label" style="left:${i.px+3}px;">${i.label}</span>
          `)}
          ${(this.timeline.markers||[]).map(i=>a`
            <button class="tl-marker" data-marker=${i.id} style="left:${i.ms/t}px;"
              title=${i.label?`${i.label} \xB7 ${Vn(i.ms)}`:Vn(i.ms)}
              @mousedown=${o=>o.stopPropagation()}
              @click=${()=>P.scrub(i.ms)}
              @contextmenu=${o=>this._onMarkerContextMenu(o,i)}>
              <lc-icon name="flag" size="10"></lc-icon>
            </button>
          `)}
          <div class="tl-playhead" style="left:${n}px;"></div>
          ${this.snapGuideMs>=0?a`<div class="tl-snap-guide" style="left:${this.snapGuideMs/t}px;"></div>`:""}
        </div>
      </div>
    `},_renderEditMarks(e){let t=dn.value;if(!t||!Array.isArray(t.ranges)||t.ranges.length===0)return"";let s=Ro(t.ranges[0].startMs,e);return a`
      <div class="tl-edit-marks" style="left:${le}px;">
        ${t.ranges.map(n=>{let i=Ro(n.startMs,e),o=Math.max(2,Ro(n.endMs-n.startMs,e));return a`<div class="tl-edit-mark" style="transform:translateX(${i}px);width:${o}px;"></div>`})}
        ${t.by==="carlos"?a`<span class="tl-edit-mark-tag" style="transform:translateX(${s}px) translateY(-100%);">Carlos</span>`:""}
      </div>
    `},_renderTracks({ticks:e,msPerPx:t,timelineWidth:s}){let n=this.playheadMs/t,i=le+s,o=_u(this.timeline),r={msPerPx:t,timelineWidth:s,selectedClipIds:this.selectedClipIds,filmstrips:this.timelineFilmstrips,slug:this.slug,fs:be(),timeline:this.timeline,on:{clipDown:(c,d)=>this._onClipDown(c,d),clipContextMenu:(c,d)=>this._onClipContextMenu(c,d),toggleLane:(c,d)=>this._toggleLane(c,d),toggleLaneLock:(c,d)=>this._toggleLaneLock(c,d)}};return a`
      <div class="tl-root tl-root-tracks" style="min-width:${i}px;"
        @dragover=${c=>this._onAssetDragOver(c)}
        @dragleave=${c=>this._onAssetDragLeave(c)}
        @drop=${c=>this._onAssetDrop(c)}>
        ${this._renderRuler({ticks:e,msPerPx:t,timelineWidth:s,playPx:n})}
        <div class="tl-rows tl-lanes" style="min-width:${i}px;">
          ${o.length===0?a`<div class="tl-empty">No layers yet.</div>`:""}
          ${o.map(c=>ju(c,r))}
          ${this._renderEditMarks(t)}
          <div class="tl-row-playhead" style="left:${le+n}px;"></div>
          ${this.snapGuideMs>=0?a`<div class="tl-snap-guide" style="left:${le+this.snapGuideMs/t}px;"></div>`:""}
        </div>
      </div>
    `},_renderLayers({ticks:e,msPerPx:t,timelineWidth:s}){let n=this._displayRows(),i=this.playheadMs/t,o=le+s,r=this._dragCtl?.dragInfo?.(),c=!!(r?.moved&&(r.type==="vertical"||r.type==="vertical-locked")),d=c?r:null,u=c?r.targetDisplayIdx*mt-Math.floor(pt/2)-1:null,p=this.dropPreview,w=p?le+p.ms/t:null,y=p?p.displayIdx*mt-Math.floor(pt/2)-1:0,$=this._rowCtx({msPerPx:t,timelineWidth:s,isVerticalDrag:c,dragInfo:d}),T=this._dragCtl?.marqueeRect?.();return a`
      <div class="tl-root" style="min-width:${o}px;"
        @dragover=${S=>this._onAssetDragOver(S)}
        @dragleave=${S=>this._onAssetDragLeave(S)}
        @drop=${S=>this._onAssetDrop(S)}>
        ${this._renderRuler({ticks:e,msPerPx:t,timelineWidth:s,playPx:i})}
        <div class="tl-rows" style="min-width:${o}px;" @mousedown=${S=>this._onRowsDown(S)}>
          ${n.length===0?a`<div class="tl-empty">No layers yet.</div>`:""}
          ${n.map(S=>Pu(S,$))}
          ${this._renderEditMarks(t)}
          ${u!=null?a`<div class="tl-drop-indicator" style="top:${u}px;"></div>`:""}
          ${T?a`<div class="tl-marquee" style="left:${T.x}px;top:${T.y}px;width:${T.w}px;height:${T.h}px;"></div>`:""}
          <div class="tl-row-playhead" style="left:${le+i}px;"></div>
          ${this.snapGuideMs>=0?a`<div class="tl-snap-guide" style="left:${le+this.snapGuideMs/t}px;"></div>`:""}
          ${w!=null?a`
            <div class="tl-drop-time" style="left:${w}px;"></div>
            <div class="tl-drop-row" style="top:${Math.max(0,y??0)}px;"></div>
          `:""}
        </div>
      </div>
    `},render(){if(!this.timeline)return a``;let e=this.timeline.meta,t=this._msPerPx(),s=this._timelineWidth(),i={ticks:Tu({durationMs:e.duration,msPerPx:t}),msPerPx:t,timelineWidth:s};return a`
      ${Ru({timelineStyle:this.timelineStyle,zoom:this.timelineZoom,hasSelection:this.selectedClipIds.length>0,canSplit:this.selectedClipIds.some(o=>P.canSplitLayer(o,this.playheadMs)),filmstrips:this.timelineFilmstrips,on:{fit:()=>this._fit()}})}
      <div class="tl-scroll" @wheel=${o=>this._onWheel(o)}>
        ${this.timelineStyle==="tracks"?this._renderTracks(i):this._renderLayers(i)}
      </div>
    `}});var Oo=({timeline:e,tool:t,safeGuide:s,selectedClipIds:n,drillInId:i,playheadMs:o,canvas:r,assets:c,marquee:d,guides:u,on:p})=>{let w=()=>{let M=e?.meta;if(!s||!M?.width||!M?.height)return"";let m=M.height/M.width,f,h;if(m>=.99&&m<=1.4){let b=(1-M.width/M.height)/2*100;f={top:b,bottom:b,left:6,right:6},h="square-safe"}else if(m>1.6)f={top:7,bottom:20,left:5,right:12},h="reels-safe";else return"";return a`
      <div class="safe-overlay" style="top:${f.top}%;bottom:${f.bottom}%;left:${f.left}%;right:${f.right}%;">
        <span class="safe-label">${h}</span>
      </div>
    `},y=()=>{let M=d;if(!M||!e)return"";let m=e.meta,f=Math.min(M.startX,M.endX),h=Math.min(M.startY,M.endY),b=Math.abs(M.endX-M.startX),x=Math.abs(M.endY-M.startY);return a`
      <div class="marquee" style="left:${f/m.width*100}%;top:${h/m.height*100}%;width:${b/m.width*100}%;height:${x/m.height*100}%;"></div>
    `},$=()=>{if(!u?.length||!e)return"";let M=e.meta;return a`
      <div class="sel-overlay">
        ${u.map(m=>m.axis==="x"?a`<div class="align-guide align-guide-v" style="left:${m.pos/M.width*100}%;"></div>`:a`<div class="align-guide align-guide-h" style="top:${m.pos/M.height*100}%;"></div>`)}
      </div>
    `},T=()=>{if(t!=="select"||!e)return"";let M=e.meta,m=r?.getContext?.("2d"),f=new Set(n||[]),h=[];for(let b of e.layers||[]){if(!b||b.hidden||f.has(b.id)||b.type==="audio"||b.type==="color-bg"||b.type==="group"||o<(b.start||0)||o>=(b.start||0)+(b.duration||0))continue;let x=lt(b,M,m||null,c);if(!x)continue;(x.x+x.w<0||x.x>M.width||x.y+x.h<0||x.y>M.height)&&h.push({...x,id:b.id})}return h.length?a`
      <div class="sel-overlay">
        ${h.map(b=>a`
          <div class="offcanvas-box"
            style="left:${b.x/M.width*100}%;top:${b.y/M.height*100}%;width:${b.w/M.width*100}%;height:${b.h/M.height*100}%;"
            title="Off-canvas clip, drag it back"
            @mousedown=${x=>p.bodyDown(x,b.id)}></div>
        `)}
      </div>
    `:""},S=()=>{if(!n.length||!e)return"";let M=e.meta,m=r?.getContext?.("2d"),f=n.find(x=>di(e,x)?.type==="group");if(f&&!i){let v=(e.layers||[]).filter(O=>O.parentId===f).filter(O=>o>=(O.start||0)&&o<(O.start||0)+(O.duration||0)),g=Qt(v,M,m||null,c);if(!g)return"";let _=`${g.x/M.width*100}%`,R=`${g.y/M.height*100}%`,k=`${g.w/M.width*100}%`,I=`${g.h/M.height*100}%`;return a`
        <div class="sel-overlay">
          <div class="sel-box sel-box-group"
            style="left:${_};top:${R};width:${k};height:${I};"
            title="Drag to move the group. Click a layer inside it to select that layer.">
            <div class="sel-badge">Group · ${v.length}</div>
          </div>
        </div>
      `}let h=[];for(let x of n){let v=di(e,x);if(!v||v.type==="audio"||v.type==="color-bg"||v.type==="group"||o<v.start||o>=v.start+v.duration)continue;let g=lt(v,M,m,c);g&&h.push({...g,id:x,locked:ke(e.layers||[],v)})}if(!h.length)return"";let b=h.length===1;return a`
      <div class="sel-overlay">
        ${h.map(x=>{let v=`${x.x/M.width*100}%`,g=`${x.y/M.height*100}%`,_=`${x.w/M.width*100}%`,R=`${x.h/M.height*100}%`,k=x.rotation?`transform:rotate(${x.rotation}deg);`:"";return a`
            <div class="sel-box ${x.locked?"is-locked":""}" style="left:${v};top:${g};width:${_};height:${R};${k}"
              @mousedown=${I=>p.bodyDown(I,x.id)}>
              <div class="sel-badge">${Math.round(x.w)}×${Math.round(x.h)}${x.locked?" \xB7 Locked":""}</div>
              ${b&&!x.locked?a`
                <div class="sel-handle sel-handle-tl" @mousedown=${I=>p.handleDown(I,"tl",x.id)}></div>
                <div class="sel-handle sel-handle-tr" @mousedown=${I=>p.handleDown(I,"tr",x.id)}></div>
                <div class="sel-handle sel-handle-bl" @mousedown=${I=>p.handleDown(I,"bl",x.id)}></div>
                <div class="sel-handle sel-handle-br" @mousedown=${I=>p.handleDown(I,"br",x.id)}></div>
                <div class="sel-rot" @mousedown=${I=>p.handleDown(I,"rotate",x.id)}>
                  <lc-icon name="rotate-cw" size="10"></lc-icon>
                </div>
              `:""}
            </div>
          `})}
      </div>
    `};return[w(),S(),T(),y(),$()]};var Qh=new Set(["done","error","cancelled"]),Du=e=>e?e.stage==="decode"?`Decoding (${(e.index??0)+1}/${e.total??0})`:e.stage==="frame"?`Encoding frame ${(e.index??0)+1}/${e.total??0}`:e.stage==="mux"?"Muxing MP4\u2026":e.stage==="transcode"?`Transcoding audio to AAC (${e.index??0}%)\u2026`:e.stage==="done"?"Done":e.stage==="cancelled"?"Cancelled":e.stage==="error"?`Failed: ${e.error||"unknown"}`:e.stage==="init"?"Starting\u2026":e.stage:"Idle",Lu=e=>!e||e.total==null||e.index==null?null:Math.round(e.index/e.total*100),zu=e=>!!e&&!Qh.has(e.stage);var Jh=[{value:"normal",label:"Normal \xB7 2\xD7"},{value:"fast",label:"Fast \xB7 1\xD7"},{value:"quality",label:"Quality \xB7 4\xD7"},{value:"max",label:"Maximum \xB7 8\xD7"}],Do=(e,t)=>a`
  <div class="export-section">
    <div class="export-title">${e}</div>
    ${t}
  </div>
`,Ft=(e,t,s)=>a`
  <button class="export-action" @click=${s}>
    <lc-icon name=${e} size="13"></lc-icon>
    <span>${t}</span>
  </button>
`,Lo=e=>e.map(t=>({value:t.id,label:t.label})),Zh=({meta:e,renderProgress:t,renderScaleId:s,renderFps:n,renderSpeed:i,renderNoAudio:o})=>{let r=P,c=Lu(t);return a`
    <div class="export-grid">
      <label>Size</label>
      <lc-select .options=${Lo(gi(e||void 0))} .value=${s}
        @change=${d=>{r.renderScaleId=String(d.detail.value)}}></lc-select>
      <label>Frame rate</label>
      <lc-select .options=${Lo(_a(e||void 0))} .value=${n}
        @change=${d=>{r.renderFps=String(d.detail.value)}}></lc-select>
      <label>Speed</label>
      <lc-select .options=${Jh} .value=${i}
        @change=${d=>{r.renderSpeed=String(d.detail.value)}}></lc-select>
      <label>Audio</label>
      <lc-switch size="sm" label="Strip audio" ?checked=${o}
        @change=${d=>{r.renderNoAudio=!!d.detail.checked}}></lc-switch>
    </div>
    ${zu(t)?a`<lc-button danger size="sm" class="w-full mt-2" icon="x" @click=${()=>r.cancelRender()}>Cancel</lc-button>`:a`<lc-button primary size="sm" class="w-full mt-2" icon="clapperboard" data-render @click=${()=>r.requestRender()}>Render video</lc-button>`}
    <div class="export-status">${Du(t)}</div>
    ${c!=null?a`<lc-progress-bar size="sm" value=${c} max="100"></lc-progress-bar>`:""}
  `},eg=({project:e,pages:t,exportScaleId:s})=>{let n=P,i=e?.kind||"video";return i==="carousel"?a`
      <div class="export-grid">
        <label>Resolution</label>
        <lc-select .options=${Lo(gi(t[0]?.meta))} .value=${s}
          @change=${o=>{n.exportScaleId=String(o.detail.value)}}></lc-select>
      </div>
      ${Ft("download","Download slides",()=>n.downloadEachCarousel())}
      ${Ft("file-archive","Download .zip",()=>n.downloadCarousel())}
    `:i==="image"?Ft("image-down","Export image\u2026",()=>n.openModal("image-export")):a`
    ${Ft("image-down","Export frame (PNG)",()=>n.exportPng())}
    ${Ft("file-output","Export .otio",()=>n.exportOtio())}
    ${Ft("monitor-dot","Record screen\u2026",()=>n.openModal("recorder"))}
  `},tg=({slug:e,renders:t,renderThumbs:s})=>{let n=P;return t.length===0?a`<div class="text-muted">No renders yet.</div>`:a`
    <div class="flex flex-col gap-1.5">
      ${t.map(i=>a`
        <div class="render-row">
          <div class="render-thumb ${i.kind==="png"?"is-png":"is-mp4"}"
            style=${s[i.id]?`background-image:url(${s[i.id]});background-size:cover;background-position:center;`:""}>
            ${s[i.id]?"":a`<lc-icon name=${i.kind==="png"?"image":"film"} size="16"></lc-icon>`}
          </div>
          <div class="flex-1 min-w-0">
            <div class="font-semibold">${i.kind==="png"?"PNG":"MP4"} · ${i.width}×${i.height}</div>
            <div class="text-muted font-mono text-2xs truncate">${i.id}</div>
          </div>
          <div class="flex-none text-right">
            <div class="text-2xs text-muted">${Math.round((i.size||0)/1024)} KB</div>
            <div class="flex gap-0.5 mt-0.5">
              <button class="row-action" title="Create post from this render" @click=${()=>n.createPostFromRender(i)}>
                <lc-icon name="send" size="11"></lc-icon>
              </button>
              <button class="row-action" title="Download" @click=${()=>n.downloadRender(i)}>
                <lc-icon name="download" size="11"></lc-icon>
              </button>
              ${i.hasCover?a`
                <button class="row-action" title="Download cover.jpg (upload as the IG cover)"
                  @click=${()=>n.downloadUri(Kr(e,i.id,"cover.jpg"),`${e}-${i.id}-cover.jpg`)}>
                  <lc-icon name="camera" size="11"></lc-icon>
                </button>
              `:""}
              <button class="row-action" title="Delete render" @click=${()=>n.deleteRender(i.id)}>
                <lc-icon name="trash-2" size="11"></lc-icon>
              </button>
            </div>
          </div>
        </div>
      `)}
    </div>
  `},Fu=e=>{let t=e.project?.kind||"video";return a`
    <lc-popover id="pv-export-panel" class="export-panel" position="bottom-right" .arrow=${!1}
      style="--lc-popover-min-width: 320px; --lc-popover-max-width: 360px; --lc-popover-padding: 0;">
      <div class="export-body" data-export-panel>
        ${t==="video"?Do("Render",Zh(e)):""}
        ${Do(t==="video"?"More":"Export",eg(e))}
        ${Do(e.renders.length?`History \xB7 ${e.renders.length}`:"History",tg(e))}
      </div>
    </lc-popover>
  `};var Nu=({canUndo:e,canRedo:t,undoLabel:s,redoLabel:n})=>{let i=P;return a`
    <lc-button ghost size="sm" iconOnly icon="undo-2" data-undo ?disabled=${!e} tooltip=${e?`Undo ${s}`:"Undo"} tooltipPosition="bottom" @click=${()=>i.undo()}></lc-button>
    <lc-button ghost size="sm" iconOnly icon="redo-2" data-redo ?disabled=${!t} tooltip=${t?`Redo ${n}`:"Redo"} tooltipPosition="bottom" @click=${()=>i.redo()}></lc-button>
  `},sg=e=>{let t=P,{template:s,saveLabel:n}=e;return a`
    <header class="project-header is-template" data-template-header>
      <lc-button ghost size="sm" iconOnly icon="arrow-left" tooltip="Back" tooltipPosition="bottom" @click=${()=>t.leaveEditor()}></lc-button>
      <div class="project-name">
        <lc-editable size="md" .value=${s.name} .onSave=${i=>t.renameTemplateDoc(i)}></lc-editable>
      </div>
      <lc-tag size="xs" variant="primary">${s.kindName} template</lc-tag>
      <div class="save-state" data-save-state>${n?a`<span class="save-dot ${n.startsWith("Saved")?"is-saved":""}"></span>${n}`:""}</div>
      <div class="flex-1 min-w-0"></div>
      ${s.outputs.length>1?a`
        <lc-segmented size="sm" data-template-outputs .options=${s.outputs.map(i=>({value:i.name,label:i.label}))} value=${s.output}
          @change=${i=>t.openTemplateOutput(i.detail.value)}></lc-segmented>
      `:""}
      <lc-switch size="sm" label="Sample" data-template-preview ?checked=${e.templatePreviewOn}
        @change=${i=>t.setTemplatePreview(i.detail.checked)}></lc-switch>
      <div class="header-divider"></div>
      ${Nu(e)}
    </header>
  `},zo=e=>{let{project:t,slug:s,template:n,saveLabel:i,canUndo:o,canRedo:r,undoLabel:c,redoLabel:d,exporting:u,exportIndex:p,exportTotal:w,exportPct:y,exportPanel:$,on:T}=e;if(n)return sg({...e,template:n});let S=P,M=[{label:"Rename",icon:"pencil",onClick:()=>T.query("lc-editable")?.startEditing?.()},{label:"Duplicate",icon:"copy",onClick:()=>S.duplicateProject()},...B.social()?[{label:"Create trial variants\u2026",icon:"flask-conical",onClick:()=>S.openModal("trial")}]:[],{label:"Project settings",icon:"settings-2",onClick:()=>S.openProjectSettings()},{divider:!0},{label:"Delete project",icon:"trash-2",danger:!0,onClick:()=>S.deleteProject()}],m=u?a`<div class="save-state" data-save-state role="status" aria-live="polite"><lc-icon name="loader-circle" size="13" class="animate-spin"></lc-icon> Rendering slide ${p}/${w}${y?` \xB7 ${y}%`:""}</div>`:a`<div class="save-state" data-save-state>${i?a`<span class="save-dot ${i.startsWith("Saved")?"is-saved":""}"></span>${i}`:""}</div>`;return a`
    <header class="project-header">
      <lc-button ghost size="sm" iconOnly icon="arrow-left" tooltip="Back" tooltipPosition="bottom" @click=${()=>S.leaveEditor()}></lc-button>
      <div class="project-name">
        <lc-editable size="md" .value=${t?.name||s} .onSave=${f=>S.commitRename(f)}></lc-editable>
      </div>
      ${m}
      <div class="flex-1 min-w-0"></div>
      ${Nu({canUndo:o,canRedo:r,undoLabel:c,redoLabel:d})}
      <div class="header-divider"></div>
      <lc-button border size="sm" icon="share-2" @click=${()=>S.share()}>Share</lc-button>
      <div class="overflow-wrap">
        <lc-button primary size="sm" icon="chevron-down" data-export @click=${f=>T.query("#pv-export-panel")?.toggle(f.currentTarget)}>Export</lc-button>
        ${Fu($)}
      </div>
      <div class="overflow-wrap">
        <lc-button ghost size="sm" iconOnly icon="ellipsis-vertical" tooltip="More" tooltipPosition="bottom"
          @click=${f=>T.query("#pv-overflow-menu")?.toggle(f.currentTarget)}></lc-button>
        <lc-dropdown id="pv-overflow-menu" position="bottom-right" .items=${M}></lc-dropdown>
      </div>
    </header>
  `};var Vu=({tool:e,browserCollapsed:t,selectionLabel:s})=>{let n=P;return a`
    <div class="toolbar">
      <button class="tool-button" data-browser-toggle
        title=${t?"Show browser":"Hide browser"}
        @click=${()=>{n.browserCollapsed=!t}}>
        <lc-icon name=${t?"panel-left-open":"panel-left-close"} size="15"></lc-icon>
      </button>
      <div class="toolbar-divider"></div>
      <button class="tool-button ${e==="select"?"is-active":""}" title="Select" @click=${()=>{n.tool="select"}}>
        <lc-icon name="mouse-pointer-2" size="15"></lc-icon>
      </button>
      <button class="tool-button" title="Insert" data-insert-open @click=${()=>n.openInsertBrowser(n.insertTab)}>
        <lc-icon name="plus" size="15"></lc-icon>
      </button>
      <div class="toolbar-spacer"></div>
      ${s?a`<span class="toolbar-selection">${s}</span>`:""}
    </div>
  `};var Fo=e=>{let{meta:t,project:s,playing:n,loop:i,playheadMs:o,editingDuration:r,zoomLabel:c,safeGuide:d,phone:u=!1,canUndo:p=!1,canRedo:w=!1,on:y}=e,$=P,T=(s?.kind||"video")==="video",S=a`
    <span class="timecode">
      <span class="text-primary">${Ds(o)}</span><span class="text-muted"> / </span>${r?a`
        <input type="number" min="1" step="0.1"
          class="w-[64px] bg-surface-darker border border-dim rounded px-1 py-0.5 text-xs text-default"
          .value=${(t.duration/1e3).toFixed(1)}
          @keydown=${M=>{M.key==="Enter"&&$.commitDuration(M.target.value),M.key==="Escape"&&($.editingDuration=!1)}}
          @blur=${M=>$.commitDuration(M.target.value)} />
      `:a`
        <span class="text-muted cursor-pointer hover:text-default" title="Click to edit project duration"
          @click=${()=>$.editingDuration=!0}>${Ds(t.duration)}</span>
      `}
    </span>`;if(u){let M=[...T?[{label:i?"Loop off":"Loop on",icon:"repeat",onClick:()=>{$.loop=!i}},{label:"Fit duration to content",icon:"fold-horizontal",onClick:()=>$.fitToContent()},{label:s?.coverMs!=null?"Cover frame set":"Set cover frame",icon:"camera",onClick:()=>$.setCover()},{divider:!0}]:[],{label:"Zoom out",icon:"minus",onClick:()=>y.zoomOut()},{label:`Fit (${c})`,onClick:()=>y.zoomFit()},{label:"Zoom in",icon:"plus",onClick:()=>y.zoomIn()},{label:d?"Hide safe-zone guide":"Show safe-zone guide",icon:"scan",checked:d,onClick:()=>{$.safeGuide=!d}}];return a`
      <div class="transport is-phone" data-phone-transport>
        ${T?a`
          <button class="play-button ${n?"is-playing":""}"
            title=${n?"Pause (Space)":"Play (Space)"}
            @click=${()=>$.togglePlay()}>
            <lc-icon name=${n?"pause":"play"} size="16"></lc-icon>
          </button>
          ${S}
        `:""}
        <div class="transport-spacer"></div>
        <button class="loop-button compact-undo" title="Undo" aria-label="Undo" data-transport-undo
          ?disabled=${!p} @click=${()=>$.undo()}>
          <lc-icon name="undo-2" size="16"></lc-icon>
        </button>
        <button class="loop-button compact-redo" title="Redo" aria-label="Redo" data-transport-redo
          ?disabled=${!w} @click=${()=>$.redo()}>
          <lc-icon name="redo-2" size="16"></lc-icon>
        </button>
        <button class="loop-button" title="More" data-transport-more
          @click=${m=>m.currentTarget?.parentElement?.querySelector("#pv-transport-more")?.toggle(m.currentTarget)}>
          <lc-icon name="ellipsis-vertical" size="16"></lc-icon>
        </button>
        <lc-dropdown id="pv-transport-more" position="top-right" .items=${M}></lc-dropdown>
      </div>
    `}return a`
    <div class="transport">
      ${T?a`
        <button class="play-button ${n?"is-playing":""}"
          title=${n?"Pause (Space)":"Play (Space)"}
          @click=${()=>$.togglePlay()}>
          <lc-icon name=${n?"pause":"play"} size="16"></lc-icon>
        </button>
        <button class="loop-button ${i?"is-on":""}"
          title=${i?"Loop on":"Loop off"}
          @click=${()=>$.loop=!i}>
          <lc-icon name="repeat" size="14"></lc-icon>
        </button>
        ${S}
        <button class="loop-button" title="Fit duration to content (end of last clip)"
          @click=${()=>$.fitToContent()}>
          <lc-icon name="fold-horizontal" size="14"></lc-icon>
        </button>
        <button class="loop-button ${s?.coverMs!=null?"is-on":""}"
          title=${s?.coverMs!=null?`Cover frame: ${Ds(s.coverMs)}. Click to set to current frame.`:"Set current frame as the reel cover"}
          @click=${()=>$.setCover()}>
          <lc-icon name="camera" size="14"></lc-icon>
        </button>
      `:""}
      <div class="transport-spacer"></div>
      <div class="transport-zoom">
        <button class="loop-button" title="Zoom out" @click=${()=>y.zoomOut()}>
          <lc-icon name="minus" size="14"></lc-icon>
        </button>
        <button class="loop-button zoom-fit" title="Fit" @click=${()=>y.zoomFit()}>
          <span class="zoom-label">${c}</span>
        </button>
        <button class="loop-button" title="Zoom in" @click=${()=>y.zoomIn()}>
          <lc-icon name="plus" size="14"></lc-icon>
        </button>
        <button class="loop-button ${d?"is-on":""}" title="Safe-zone guide"
          @click=${()=>{$.safeGuide=!d}}>
          <lc-icon name="scan" size="14"></lc-icon>
        </button>
      </div>
    </div>
  `};var qu="(max-width: 599px)",Nt=()=>typeof globalThis.matchMedia=="function"&&globalThis.matchMedia(qu).matches?!0:De.width<600,No=ae(Nt()),Bu=e=>{let t=()=>{let i=Nt();No.value!==i&&(No.value=i),e()},s=typeof globalThis.matchMedia=="function"?globalThis.matchMedia(qu):null,n=De.subscribe(t);return s?.addEventListener?.("change",t),No.value=Nt(),()=>{n(),s?.removeEventListener?.("change",t)}};var Vo=({saving:e,dirty:t,savedAt:s,now:n=Date.now()})=>{if(e)return"Saving\u2026";if(t)return"Unsaved changes";if(!s)return"";let i=Math.max(0,n-s);return i<1e4?"Saved just now":i<6e4?`Saved ${Math.floor(i/1e3)} s ago`:i<36e5?`Saved ${Math.floor(i/6e4)} min ago`:i<864e5?`Saved ${Math.floor(i/36e5)} h ago`:"Saved earlier"};var Uu=({getTimeline:e,getAssets:t,getPlayheadMs:s,getSelectedIds:n,getTool:i,getDrillInId:o,getCanvas:r,$requestUpdate:c})=>{let d=null,u=null,p=[],w=()=>u,y=()=>p,$=(v,g,_,R,k,I)=>{let O=_.width,z=_.height,V=[v.x,v.x+v.w/2,v.x+v.w],H=[v.y,v.y+v.h/2,v.y+v.h],W=[0,O/2,O],q=[0,z/2,z],C=s();for(let ie of g.layers||[]){if(!ie||k.has(ie.id)||ie.hidden||ie.type==="color-bg"||ie.type==="audio"||ie.type==="group"||C<(ie.start||0)||C>=(ie.start||0)+(ie.duration||0))continue;let ce=lt(ie,_,R,t());ce&&(W.push(ce.x,ce.x+ce.w/2,ce.x+ce.w),q.push(ce.y,ce.y+ce.h/2,ce.y+ce.h))}let L=(ie,ce)=>{let Xe=null;for(let $e of ie)for(let He of ce){let Wt=Math.abs($e-He);Wt<=I&&(!Xe||Wt<Xe.d)&&(Xe={d:Wt,delta:He-$e,pos:He})}return Xe},F=L(V,W),Y=L(H,q),J=[];return F&&J.push({axis:"x",pos:F.pos}),Y&&J.push({axis:"y",pos:Y.pos}),{dx:F?F.delta:0,dy:Y?Y.delta:0,guides:J}},T=v=>{let g=P,_=e();if(i()!=="select"||!_)return;let R=r();if(!R)return;let k=R.getBoundingClientRect();if(k.width===0||k.height===0)return;let I=_.meta,O={x:(v.clientX-k.left)*(I.width/k.width),y:(v.clientY-k.top)*(I.height/k.height)},z=R.getContext("2d"),V=s(),H=js(_,z,t(),O,V),W=v.shiftKey||v.metaKey||v.ctrlKey,q=n(),C=W?null:q.find(L=>st(_,L)?.type==="group"&&S(_,L,O,z));if(C){M(v,C,H?.parentId===C?H.id:"");return}if(H){if(W){g.selectClip(H.id,"toggle");return}let L=H.parentId&&q.includes(H.parentId);if(H.parentId&&!L){g.selectClip(H.parentId),M(v,H.parentId,"");return}g.setDrillInId(""),g.selectClip(H.id),M(v,H.id,"");return}u={startX:O.x,startY:O.y,endX:O.x,endY:O.y,modKey:v.shiftKey||v.metaKey||v.ctrlKey},c()},S=(v,g,_,R)=>{let k=s(),I=(v.layers||[]).filter(z=>z.parentId===g&&!z.hidden&&k>=(z.start||0)&&k<(z.start||0)+(z.duration||0)),O=Qt(I,v.meta,R,t());return!!O&&_.x>=O.x&&_.x<=O.x+O.w&&_.y>=O.y&&_.y<=O.y+O.h},M=(v,g,_)=>{let R=P,k=e();if(i()!=="select"||!k)return;v.preventDefault(),v.stopPropagation();let I=k.layers||[],O=n().slice();O.includes(g)||(R.selectClip(g),O=[g]),O=R.expandedSelectionIds(O,I).filter(V=>!ke(I,st(k,V)));let z=O.map(V=>{let H=st(k,V);return H?.box?{id:V,box:{...H.box}}:null}).filter(Boolean);!z.length&&!_||(R.beginUndoBatch("Move on canvas"),d={type:"body",startX:v.clientX,startY:v.clientY,snapshot:z,drillTo:_,moved:!1})};return{onCanvasDown:T,onBodyDown:(v,g)=>M(v,g,""),onHandleDown:(v,g,_)=>{let R=e();if(R&&ke(R.layers||[],st(R,_))||!R)return;v.preventDefault(),v.stopPropagation();let k=st(R,_);if(!k)return;let O=r()?.getContext?.("2d"),z=lt(k,R.meta,O,t());z&&(P.beginUndoBatch(g==="rotate"?"Rotate on canvas":"Resize on canvas"),d={type:g==="rotate"?"rotate":"scale",handle:g,clipId:_,startX:v.clientX,startY:v.clientY,centerX:z.x+z.w/2,centerY:z.y+z.h/2,origRotation:k.rotation||0,origScale:typeof k.scale=="number"?k.scale:1,origBox:{...k.box||{}},origFontSize:Number(k.fontSize)||64,origDiag:Math.max(20,Math.hypot(z.w,z.h))})},onMove:v=>{let g=P,_=e();if(!_)return;let R=r();if(!R)return;let k=R.getBoundingClientRect();if(k.width===0)return;let I=_.meta,O=I.width/k.width,z=I.height/k.height;if(u){u={...u,endX:(v.clientX-k.left)*O,endY:(v.clientY-k.top)*z},c();return}if(d){if(d.type==="body"){if(!d.moved&&Math.hypot(v.clientX-d.startX,v.clientY-d.startY)<3)return;d.moved=!0;let V=(v.clientX-d.startX)*O,H=(v.clientY-d.startY)*z,W=0,q=0;if(p=[],d.snapshot.length&&!v.altKey){let C=R.getContext("2d"),L=d.snapshot.flatMap(Y=>{let J=st(_,Y.id);if(!J?.box)return[];let ie=Y.box.x,ce=Y.box.y;return[{...J,box:{...Y.box,x:(ie??.5)+V/I.width,y:(ce??.5)+H/I.height}}]}),F=Qt(L,I,C,t());if(F){let Y=$(F,_,I,C,new Set(d.snapshot.map(J=>J.id)),6*O);W=Y.dx,q=Y.dy,p=Y.guides}}for(let C of d.snapshot){let L=C.box.x,F=C.box.y,Y=(L??.5)+(V+W)/I.width,J=(F??.5)+(H+q)/I.height;g.updateClip(C.id,{box:{...C.box,x:Y,y:J}})}c();return}if(d.type==="scale"){let V=(v.clientX-k.left)*O,H=(v.clientY-k.top)*z,W=Math.hypot(V-d.centerX,H-d.centerY)*2,q=Math.max(.05,W/d.origDiag),C=st(_,d.clipId);if(!C)return;if(C.type==="shape"){let L=d.origBox.w,F=d.origBox.h,Y=Math.max(10/I.width,(L??.2)*q),J=Math.max(10/I.height,(F??.2)*q);g.updateClip(C.id,{box:{...d.origBox,w:Y,h:J}})}else if(C.type==="image"||C.type==="video"){let L=Math.max(.1,d.origScale*q);g.updateClip(C.id,{scale:L})}else if(C.type==="text"||C.type==="captions"){let L=Math.max(8,Math.round(d.origFontSize*q));g.updateClip(C.id,{fontSize:L})}else{let L=Math.max(.1,d.origScale*q);g.updateClip(C.id,{scale:L})}c();return}if(d.type==="rotate"){let V=(v.clientX-k.left)*O,H=(v.clientY-k.top)*z,W=(d.startX-k.left)*O,q=(d.startY-k.top)*z,C=Math.atan2(q-d.centerY,W-d.centerX),L=Math.atan2(H-d.centerY,V-d.centerX),F=d.origRotation+(L-C)*180/Math.PI;v.shiftKey&&(F=Math.round(F/15)*15),F=F%360,F>180&&(F-=360),F<-180&&(F+=360),g.updateClip(d.clipId,{rotation:Math.round(F)}),c()}}},onUp:()=>{let v=P;if(d){let g=d.type==="body"&&!d.moved?d.drillTo:"";d=null,p=[],v.scheduleSave(),v.commitUndoBatch(),g&&(v.setDrillInId(g),v.selectClip(g)),c();return}if(u){let g=u;u=null;let _=Math.min(g.startX,g.endX),R=Math.min(g.startY,g.endY),k=Math.max(g.startX,g.endX),I=Math.max(g.startY,g.endY),O=k-_,z=I-R;if(O<4&&z<4){g.modKey||v.selectClip(""),c();return}let V=e(),W=r()?.getContext?.("2d"),q=V.meta,C=s(),L=[];for(let F of V.layers||[]){if(F.hidden||ke(V.layers||[],F)||F.type==="color-bg"||F.type==="audio"||F.type==="group"||C<F.start||C>=F.start+F.duration)continue;let Y=lt(F,q,W,t());Y&&Y.x<k&&Y.x+Y.w>_&&Y.y<I&&Y.y+Y.h>R&&L.push(F.id)}v.selectClips(L,g.modKey?"append":"set"),c()}},cancel:()=>{d=null,u=null,p=[]},marqueeState:w,alignGuides:y}};var Hu=j({tag:"studio-project-view",mixins:[En("_onKey")],style:!0,props:{uri:"",slug:"",activeSlug:l.string({defaultValue:"",sync:"studioDoc",key:"activeSlug"}),project:l.object({defaultValue:null,sync:"studioDoc",key:"activeProject"}),timeline:l.object({defaultValue:null,sync:"studioDoc",key:"activeTimeline"}),loading:l.boolean({defaultValue:!1,sync:"studioDoc"}),playheadMs:l.number({defaultValue:0,sync:"studioDoc"}),assetsReady:l.boolean({defaultValue:!1,sync:"studioDoc"}),assets:l.object({defaultValue:null,sync:"studioDoc"}),selectedClipIds:l.array({defaultValue:[],sync:"studioDoc"}),selectedClip:l.object({defaultValue:null,sync:"studioDoc"}),playing:l.boolean({defaultValue:!1,sync:"studioDoc"}),loop:l.boolean({defaultValue:!0,sync:"studioDoc"}),drillInId:l.string({defaultValue:"",sync:"studioDoc"}),pages:l.array({defaultValue:[],sync:"studioDoc"}),activePage:l.number({defaultValue:0,sync:"studioDoc"}),exporting:l.boolean({defaultValue:!1,sync:"studioDoc"}),exportIndex:l.number({defaultValue:0,sync:"studioDoc"}),exportTotal:l.number({defaultValue:0,sync:"studioDoc"}),exportPct:l.number({defaultValue:0,sync:"studioDoc"}),exportScaleId:l.string({defaultValue:"2k",sync:"studioDoc"}),exportOpenRequest:l.number({defaultValue:0,sync:"studioDoc"}),renderProgress:l.object({defaultValue:null,sync:"studioDoc"}),renders:l.array({defaultValue:[],sync:"studioDoc"}),renderThumbs:l.object({defaultValue:{},sync:"studioDoc"}),renderScaleId:l.string({defaultValue:"project",sync:"studioDoc"}),renderFps:l.string({defaultValue:"project",sync:"studioDoc"}),renderSpeed:l.string({defaultValue:"quality",sync:"studioDoc"}),renderNoAudio:l.boolean({defaultValue:!1,sync:"studioDoc"}),editingName:l.boolean({defaultValue:!1,sync:"studioDoc"}),editingDuration:l.boolean({defaultValue:!1,sync:"studioDoc"}),modal:l.string({defaultValue:"",sync:"studioDoc"}),modalPayload:l.object({defaultValue:{},sync:"studioDoc"}),tool:l.string({defaultValue:"select",sync:"studioDoc"}),zoom:l.number({defaultValue:0,sync:"studioDoc"}),safeGuide:l.boolean({defaultValue:!0,sync:"studioDoc"}),browserCollapsed:l.boolean({defaultValue:!1,sync:"studioDoc"}),saving:l.boolean({defaultValue:!1,sync:"studioDoc"}),dirty:l.boolean({defaultValue:!1,sync:"studioDoc"}),savedAt:l.number({defaultValue:0,sync:"studioDoc"}),canUndo:l.boolean({defaultValue:!1,sync:"studioDoc"}),canRedo:l.boolean({defaultValue:!1,sync:"studioDoc"}),undoLabel:l.string({defaultValue:"",sync:"studioDoc"}),redoLabel:l.string({defaultValue:"",sync:"studioDoc"}),templateInfo:l.object({defaultValue:null,sync:"studioDoc"}),templatePreviewOn:l.boolean({defaultValue:!0,sync:"studioDoc"}),phone:l.boolean({defaultValue:!1}),compact:l.boolean({defaultValue:!1}),compactPivot:l.string({defaultValue:"words"}),compactMediaOpen:l.boolean({defaultValue:!1}),now:0,_clock:l.number({reactive:!1,defaultValue:0}),_canvasCtl:l.object({reactive:!1,defaultValue:null}),_io:l.object({reactive:!1,defaultValue:null})},async connected(){let e=P;this._canvasCtl=Uu({getTimeline:()=>this.timeline,getAssets:()=>e.assets,getPlayheadMs:()=>e.playheadNow(),getSelectedIds:()=>this.selectedClipIds,getTool:()=>this.tool,getDrillInId:()=>this.drillInId,getCanvas:()=>this.querySelector("canvas"),$requestUpdate:()=>this.$requestUpdate()});let t=n=>this._canvasCtl.onMove(n),s=()=>this._canvasCtl.onUp();if(window.addEventListener("mousemove",t),window.addEventListener("mouseup",s),this.$own([()=>window.removeEventListener("mousemove",t),()=>window.removeEventListener("mouseup",s)]),this._io=new IntersectionObserver(n=>{n[0]?.isIntersecting&&this._projectUri()&&e.open(this._projectUri())}),this._io.observe(this),this.now=Date.now(),this._clock=window.setInterval(()=>{this.now=Date.now()},3e4),this.compact=Nt(),this.phone=this.compact,this._syncSizeClass(),this.$own([()=>this._io.disconnect(),()=>clearInterval(this._clock),e.onFrame(()=>this._drawPreview()),Bu(()=>{this.compact=Nt(),this.phone=this.compact,this._syncSizeClass()})]),!!(await St()).ready)return e.open(this._projectUri())},_projectUri(){if(this.uri)return this.uri;let e=this._slug();return e?Ze(e):""},_slug(){return this.slug||this.activeSlug},_togglePhonePanel(e,t){let s=e.currentTarget.closest(".project-view-root");if(s===null)return;let n=`phone-${t}`,i=s.classList.contains(n);s.classList.toggle(n,!i)},_syncSizeClass(){if(typeof document>"u")return;let e=this.compact?"compact":"expanded";document.documentElement.dataset.size!==e&&(document.documentElement.dataset.size=e)},_setCompactPivot(e){this.compactPivot=e},_onCompactCommand(e){let t=e.detail?.id;if(t==="split")P.splitAtPlayhead();else if(t==="trim"){let s=e.currentTarget instanceof Element?e.currentTarget:this.querySelector(".compact-command-bar");je(null,{anchor:s,items:[{label:"Trim start to playhead",icon:"arrow-right",action:()=>P.trimSelectionToPlayhead("start")},{label:"Trim end to playhead",icon:"arrow-left",action:()=>P.trimSelectionToPlayhead("end")}]})}else t==="move"?P.moveSelectionToPlayhead():t==="delete"&&P.deleteSelection()},_openExportPanel(){let e=this.querySelector("#pv-export-panel"),t=this.querySelector("[data-export]");e&&t&&!e.open&&e.toggle?.(t)},disconnected(){return P.close(this._projectUri())},async willUpdate({changedProps:e}){(e.has("uri")||e.has("slug"))&&this._projectUri()&&await P.open(this._projectUri())},updated({changedProps:e}){["assetsReady","assets","timeline","pages","templatePreviewOn"].some(t=>e.has(t))&&this._drawPreview(),e.has("exportOpenRequest")&&this.exportOpenRequest>0&&this._openExportPanel(),this._syncSizeClass()},_drawPreview(){let e=P;if(!this.timeline||!this.assetsReady)return;let t=this.querySelector("canvas"),s=e.resolvedTimeline();!t||!s||(t.width=s.meta.width,t.height=s.meta.height,Zr(t.getContext("2d"),s,e.playheadNow(),e.assets))},_onAssetDragOver(e){Bs(e.dataTransfer)&&(e.preventDefault(),e.dataTransfer&&(e.dataTransfer.dropEffect="copy"))},_onAssetDrop(e){let t=Us(e.dataTransfer);t&&(e.preventDefault(),P.dropAssets(t))},_onRecorded(e){return P.addRecording(e.detail||{})},_onImageExport(e){return P.exportImage(e.detail||{})},_onKey(e){let t=P,s=e.target;if(s&&(s.tagName==="INPUT"||s.tagName==="TEXTAREA"||s.isContentEditable)||!this.isConnected)return;if(e.code==="Space"){e.preventDefault(),t.togglePlay();return}if((e.code==="Delete"||e.code==="Backspace")&&this.selectedClipIds.length){e.preventDefault(),t.deleteClips(this.selectedClipIds.slice());return}if(e.code==="Escape"&&this.drillInId){e.preventDefault(),this.drillInId="";return}if(e.code==="Escape"&&this.selectedClipIds.length){e.preventDefault(),t.selectClips([],"set");return}if(this.selectedClipIds.length&&(e.code==="ArrowLeft"||e.code==="ArrowRight"||e.code==="ArrowUp"||e.code==="ArrowDown")){e.preventDefault(),t.nudgeSelection(e.code,e.shiftKey?10:1);return}let n=e.metaKey||e.ctrlKey;if(n&&e.code==="KeyG"){e.preventDefault(),e.shiftKey?t.ungroupSelection():t.groupSelection();return}if(n&&e.code==="KeyB"){e.preventDefault(),t.splitAtPlayhead();return}!n&&!e.altKey&&e.code==="KeyM"&&(e.preventDefault(),t.addMarkerAtPlayhead())},_zoomFit(){this.zoom=0},_zoomIn(){let e=this.zoom||this._fitZoom();this.zoom=Math.min(4,Math.round((e+.25)*100)/100)},_zoomOut(){let e=this.zoom||this._fitZoom(),t=Math.max(.1,Math.round((e-.25)*100)/100);this.zoom=t},_zoomSet(e){this.zoom=e},_fitZoom(){let e=this.querySelector?.(".canvas-stage"),t=this.timeline?.meta;if(!e||!t)return 1;let s=48,n=Math.max(0,e.clientWidth-s),i=Math.max(0,e.clientHeight-s);return n===0||i===0?1:Math.min(n/t.width,i/t.height)},_zoomLabel(){return this.zoom?`${Math.round(this.zoom*100)}%`:"Fit"},_onBodyDown(e,t){this._canvasCtl.onBodyDown(e,t)},_onHandleDown(e,t,s){this._canvasCtl.onHandleDown(e,t,s)},_onCanvasDown(e){this._canvasCtl.onCanvasDown(e)},_onCanvasContextMenu(e){let t=P,s=this.timeline,n=this.querySelector("canvas");if(!s||!n)return;let i=n.getBoundingClientRect();if(!i.width||!i.height)return;let o=s.meta,r={x:(e.clientX-i.left)*(o.width/i.width),y:(e.clientY-i.top)*(o.height/i.height)},c=js(s,n.getContext("2d"),t.assets,r,t.playheadNow());c&&(e.preventDefault(),t.selectClip(c.id),bt(c,{x:e.clientX,y:e.clientY},{onRename:async d=>{let u=await se.prompt("Rename layer",{value:d.name||""});u!=null&&t.updateClip(d.id,{name:u.trim()||null})}}))},_compactCaptionsClip(e){return e.layers.find(s=>s.type==="captions")||{id:"",type:"captions",start:0,duration:0,pages:[]}},_renderCompact(e,t,s){let n=P,i=this.project?.kind||"video",o=i==="carousel",r=i==="image",c=["words","timeline","layers"],d=c.includes(this.compactPivot)?this.compactPivot:"words",u=this.selectedClipIds.length>0,p=[{id:"split",icon:"split",short:"Split",long:"Split"},{id:"trim",icon:"scissors",short:"Trim",long:"Trim"},{id:"move",icon:"move",short:"Move",long:"Move"},{id:"delete",icon:"trash-2",short:"Delete",long:"Delete"}];return a`
      <div class="project-view-root is-compact flex flex-col h-full text-default" data-compact-editor>
        ${zo({project:this.project,slug:this._slug(),template:this.templateInfo,templatePreviewOn:this.templatePreviewOn,saveLabel:Vo({saving:this.saving,dirty:this.dirty,savedAt:this.savedAt,now:this.now||Date.now()}),canUndo:this.canUndo,canRedo:this.canRedo,undoLabel:this.undoLabel,redoLabel:this.redoLabel,exporting:this.exporting,exportIndex:this.exportIndex,exportTotal:this.exportTotal,exportPct:this.exportPct,exportPanel:{project:this.project,meta:t,slug:this._slug(),pages:this.pages,exportScaleId:this.exportScaleId,renderProgress:this.renderProgress,renders:this.renders,renderThumbs:this.renderThumbs,renderScaleId:this.renderScaleId,renderFps:this.renderFps,renderSpeed:this.renderSpeed,renderNoAudio:this.renderNoAudio},on:{query:w=>this.querySelector(w)}})}
        <div class="canvas-stage compact-stage"
          @mousedown=${w=>this._onCanvasDown(w)}
          @contextmenu=${w=>this._onCanvasContextMenu(w)}
          @dragover=${w=>this._onAssetDragOver(w)}
          @drop=${w=>this._onAssetDrop(w)}>
          <div class="canvas-frame" style=${`aspect-ratio:${t.width}/${t.height};`}>
            <canvas style="background:${t.background||"#000"};max-width:100%;"></canvas>
            ${Oo({timeline:e,tool:this.tool,safeGuide:this.safeGuide,selectedClipIds:this.selectedClipIds,drillInId:this.drillInId,playheadMs:this.playheadMs,canvas:this.querySelector("canvas"),assets:n.assets,marquee:this._canvasCtl?.marqueeState?.(),guides:this._canvasCtl?.alignGuides?.(),on:{bodyDown:(w,y)=>this._onBodyDown(w,y),handleDown:(w,y,$)=>this._onHandleDown(w,y,$)}})}
            <div class="canvas-badge">
              <span class="text-primary">●</span> ${t.width}×${t.height} · ${s} · ${this._zoomLabel()}
            </div>
          </div>
        </div>
        ${Fo({meta:t,project:this.project,playing:this.playing,loop:this.loop,playheadMs:this.playheadMs,editingDuration:this.editingDuration,zoomLabel:this._zoomLabel(),safeGuide:this.safeGuide,phone:!0,canUndo:this.canUndo,canRedo:this.canRedo,on:{zoomIn:()=>this._zoomIn(),zoomOut:()=>this._zoomOut(),zoomFit:()=>this._zoomFit()}})}
        <div class="compact-pivots" role="tablist">
          ${c.map(w=>a`
            <button type="button" role="tab" class="compact-pivot ${d===w?"is-active":""}"
              aria-selected=${d===w?"true":"false"} data-compact-pivot=${w}
              @click=${()=>this._setCompactPivot(w)}>${w}</button>
          `)}
        </div>
        <div class="compact-pivot-panel ${u?"has-selection":""}" data-compact-panel=${d}>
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
        ${u?a`
          <carlos-command-bar class="compact-command-bar" .items=${p} @command=${w=>this._onCompactCommand(w)}></carlos-command-bar>
        `:""}
        <carlos-sheet class="compact-media-sheet" ?open=${this.compactMediaOpen} ?grip=${!0} title="Add media"
          @close=${()=>{this.compactMediaOpen=!1}}>
          <studio-insert-browser class="compact-insert-browser"></studio-insert-browser>
        </carlos-sheet>

        ${r?"":a`
          <studio-screen-recorder
            ?open=${this.modal==="recorder"}
            @recorded=${w=>this._onRecorded(w)}
            @close=${()=>n.closeModal()}>
          </studio-screen-recorder>
        `}
        ${r?a`
          <studio-image-export-modal
            ?open=${this.modal==="image-export"}
            .meta=${t}
            @export=${w=>this._onImageExport(w)}
            @close=${()=>n.closeModal()}>
          </studio-image-export-modal>
        `:""}
        <studio-snippet-fill-modal
          ?open=${this.modal==="snippet-fill"}
          .snippetId=${String(this.modalPayload.snippetId||"")}
          @insert=${w=>{n.applySnippet(w.detail.snippetId,void 0,w.detail.inputs)}}
          @close=${()=>n.closeModal()}>
        </studio-snippet-fill-modal>
        <studio-save-snippet-modal
          ?open=${this.modal==="save-snippet"}
          .groupId=${String(this.modalPayload.groupId||"")}
          .timeline=${this.timeline}
          .slug=${this._slug()}
          @close=${()=>n.closeModal()}>
        </studio-save-snippet-modal>
        ${this.project?.templateKind?a`
          <studio-template-swap-modal
            ?open=${this.modal==="template-swap"}
            .slug=${this._slug()}
            .project=${this.project}
            @close=${()=>n.closeModal()}>
          </studio-template-swap-modal>
        `:""}
        ${o?a`
          <studio-design-swap-modal
            ?open=${this.modal==="design-swap"}
            .slug=${this._slug()}
            .page=${this.pages[Number(this.modalPayload.idx)||0]||null}
            .pageIdx=${Number(this.modalPayload.idx)||0}
            @apply=${w=>n.applyPageDesign(w.detail.idx,w.detail.templateId,w.detail.inputs)}
            @close=${()=>n.closeModal()}>
          </studio-design-swap-modal>
        `:""}
      </div>
    `},render(){let e=P;if(this.loading)return a`<div class="px-5 py-4 text-muted">Loading…</div>`;if(!this.timeline)return a`<div class="px-5 py-4 text-muted">No scene in this project.</div>`;let t=this.timeline,{meta:s}=t,n=Sa(s.width,s.height),i=this.project?.kind||"video",o=i==="carousel",r=i==="image",c=r||o,d=this.zoom>0,u=d?`width:${s.width*this.zoom}px;height:${s.height*this.zoom}px;`:`aspect-ratio:${s.width}/${s.height};`;return this.compact?this._renderCompact(t,s,n):a`
      <div class="project-view-root flex flex-col h-full text-default">
        <div class="phone-panels">
          <button type="button" class="phone-panel-button" @click=${p=>this._togglePhonePanel(p,"browser")}>
            <lc-icon name="panel-left-close"></lc-icon><span>Media</span>
          </button>
          <button type="button" class="phone-panel-button" @click=${p=>this._togglePhonePanel(p,"inspector")}>
            <lc-icon name="sliders-horizontal"></lc-icon><span>Inspector</span>
          </button>
        </div>
        ${zo({project:this.project,slug:this._slug(),template:this.templateInfo,templatePreviewOn:this.templatePreviewOn,saveLabel:Vo({saving:this.saving,dirty:this.dirty,savedAt:this.savedAt,now:this.now||Date.now()}),canUndo:this.canUndo,canRedo:this.canRedo,undoLabel:this.undoLabel,redoLabel:this.redoLabel,exporting:this.exporting,exportIndex:this.exportIndex,exportTotal:this.exportTotal,exportPct:this.exportPct,exportPanel:{project:this.project,meta:s,slug:this._slug(),pages:this.pages,exportScaleId:this.exportScaleId,renderProgress:this.renderProgress,renders:this.renders,renderThumbs:this.renderThumbs,renderScaleId:this.renderScaleId,renderFps:this.renderFps,renderSpeed:this.renderSpeed,renderNoAudio:this.renderNoAudio},on:{query:p=>this.querySelector(p)}})}
        <lc-split-pane direction="vertical" resizable storageKey="studio-editor" initialSize="64%" minSize="240px" minSecondary="140px" class="editor-split">
          <div slot="primary" class="editor-row ${this.browserCollapsed?"browser-collapsed":""}">
            <studio-insert-browser class="editor-browser"></studio-insert-browser>
            <div class="editor-stage">
              ${Vu({tool:this.tool,browserCollapsed:this.browserCollapsed,selectionLabel:this.selectedClip&&this.selectedClipIds.length<=1?et(this.selectedClip):this.selectedClipIds.length>1?`${this.selectedClipIds.length} selected`:""})}
              <div class="canvas-stage ${d?"is-zoomed":""}"
                @mousedown=${p=>this._onCanvasDown(p)}
                @contextmenu=${p=>this._onCanvasContextMenu(p)}
                @dragover=${p=>this._onAssetDragOver(p)}
                @drop=${p=>this._onAssetDrop(p)}>
                <div class="canvas-frame" style=${u}>
                  <canvas style="background:${s.background||"#000"};"></canvas>
                  ${Oo({timeline:t,tool:this.tool,safeGuide:this.safeGuide,selectedClipIds:this.selectedClipIds,drillInId:this.drillInId,playheadMs:this.playheadMs,canvas:this.querySelector("canvas"),assets:e.assets,marquee:this._canvasCtl?.marqueeState?.(),guides:this._canvasCtl?.alignGuides?.(),on:{bodyDown:(p,w)=>this._onBodyDown(p,w),handleDown:(p,w,y)=>this._onHandleDown(p,w,y)}})}
                  <div class="canvas-badge">
                    <span class="text-primary">●</span> ${s.width}×${s.height} · ${n} · ${this._zoomLabel()}
                  </div>
                </div>
              </div>
              ${o?a`
                <studio-carousel-filmstrip
                  .pages=${this.pages}
                  .activePage=${this.activePage}
                  .slug=${this._slug()}
                  @select=${p=>e.selectPage(p.detail.idx)}
                  @add=${()=>e.carouselPageOp({type:"add"})}
                  @duplicate=${p=>e.carouselPageOp({type:"duplicate",idx:p.detail.idx})}
                  @remove=${p=>e.carouselPageOp({type:"remove",idx:p.detail.idx})}
                  @move=${p=>e.carouselPageOp({type:"move",from:p.detail.from,to:p.detail.to})}
                  @design=${p=>e.openDesignSwap(p.detail.idx)}>
                </studio-carousel-filmstrip>
              `:""}
              ${Fo({meta:s,project:this.project,playing:this.playing,loop:this.loop,playheadMs:this.playheadMs,editingDuration:this.editingDuration,zoomLabel:this._zoomLabel(),safeGuide:this.safeGuide,phone:this.phone,on:{zoomIn:()=>this._zoomIn(),zoomOut:()=>this._zoomOut(),zoomFit:()=>this._zoomFit()}})}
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
            @recorded=${p=>this._onRecorded(p)}
            @close=${()=>e.closeModal()}>
          </studio-screen-recorder>
        `}

        ${r?a`
          <studio-image-export-modal
            ?open=${this.modal==="image-export"}
            .meta=${s}
            @export=${p=>this._onImageExport(p)}
            @close=${()=>e.closeModal()}>
          </studio-image-export-modal>
        `:""}

        <studio-snippet-fill-modal
          ?open=${this.modal==="snippet-fill"}
          .snippetId=${String(this.modalPayload.snippetId||"")}
          @insert=${p=>{e.applySnippet(p.detail.snippetId,void 0,p.detail.inputs)}}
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

        ${o?a`
          <studio-design-swap-modal
            ?open=${this.modal==="design-swap"}
            .slug=${this._slug()}
            .page=${this.pages[Number(this.modalPayload.idx)||0]||null}
            .pageIdx=${Number(this.modalPayload.idx)||0}
            @apply=${p=>e.applyPageDesign(p.detail.idx,p.detail.templateId,p.detail.inputs)}
            @close=${()=>e.closeModal()}>
          </studio-design-swap-modal>
        `:""}
      </div>
    `}});U("carlos-sheet",Pl);U("lc-badge",jl);U("lc-container",Rl);U("lc-divider",Ol);U("lc-draggable",Dl);U("lc-droparea",Ll);U("lc-flex",zl);U("lc-icon",Kl);U("carlos-command-bar",Yl);U("lc-card",Gl);U("lc-color-picker",Ql);U("lc-dropdown",tc);U("lc-empty-state",nc);U("lc-join",ic);U("lc-label",oc);U("lc-form",yc);U("lc-input",vc);U("lc-list-row",wc);U("lc-media-card",xc);U("lc-modal",$c);U("lc-number-input",kc);U("lc-popover",_c);U("lc-progress-bar",Sc);U("lc-segmented",Mc);U("lc-sidebar-section",Tc);U("lc-slider",Cc);U("lc-split-pane",Ec);U("lc-switch",Ac);U("lc-tabs",Pc);U("lc-tag",jc);U("lc-select",Rc);U("lc-textarea",Oc);U("lc-tile",Dc);U("lc-toolbar",Lc);U("lc-tooltip",zc);U("lc-link",Nc);U("lc-button",Vc);U("lc-editable",qc);U("lc-tree",Bc);U("lc-tree-item",Uc);U("studio-captions-panel",Qc);U("studio-carousel-filmstrip",Jc);U("studio-design-swap-modal",rd);U("studio-filter-strip",ld);U("studio-filter-stack",cd);U("studio-font-picker",dd);U("studio-image-export-modal",ud);U("studio-insert-browser",_d);U("studio-layer-panel",Ed);U("studio-projects-view",Pd);U("studio-props-editor",Bd);U("studio-save-snippet-modal",Ud);U("studio-screen-recorder",Hd);U("studio-snippet-fill-modal",Wd);U("studio-template-fill-strip",Kd);U("studio-inspector",uu);U("studio-template-swap-modal",pu);U("studio-templates-view",gu);U("studio-tl-filmstrip",ku);U("studio-timeline-view",Ou);U("studio-project-view",Hu);fc(e=>e==="lc-accordion"?import("./accordion-6WOJZDPE.js").then(t=>U("lc-accordion",t.default)):e==="lc-checkbox"?import("./checkbox-RJ5JXMQI.js").then(t=>U("lc-checkbox",t.default)):e==="lc-file-upload"?import("./file-upload-5S7AOSDF.js").then(t=>U("lc-file-upload",t.default)):e==="lc-week-hours"?import("./week-hours-UGO2PRDE.js").then(t=>U("lc-week-hours",t.default)):Promise.resolve());var Ku=Symbol("light.jsonSchema"),ng=new Set(["string","number","integer","boolean","array","object","null"]),ig=new Set(["$schema","$id","$comment","title","description","default","examples","format"]),og=new Set([...ig,"type","enum","const","minLength","maxLength","pattern","minimum","maximum","exclusiveMinimum","exclusiveMaximum","multipleOf","properties","required","additionalProperties","items","minItems","maxItems","anyOf","oneOf","allOf","nullable"]),Re=e=>e!==null&&typeof e=="object"&&!Array.isArray(e),qn=(e,t)=>Object.prototype.hasOwnProperty.call(e,t),rg=(e,t)=>{switch(t){case"null":return e===null;case"object":return Re(e);case"array":return Array.isArray(e);case"string":return typeof e=="string";case"number":return typeof e=="number"&&Number.isFinite(e);case"integer":return typeof e=="number"&&Number.isFinite(e)&&Number.isInteger(e);case"boolean":return typeof e=="boolean";default:return!1}},Bn=(e,t)=>e?`${e}.${t}`:t,ag=(e,t)=>`${e}[${t}]`,he=(e,t,s)=>({code:t,message:e?`${e}: ${s}`:s}),Un=(e,t)=>{if(e===t||typeof e=="number"&&typeof t=="number"&&Number.isNaN(e)&&Number.isNaN(t))return!0;if(e===null||t===null||typeof e!="object"||typeof t!="object")return!1;if(Array.isArray(e)||Array.isArray(t))return!Array.isArray(e)||!Array.isArray(t)||e.length!==t.length?!1:e.every((o,r)=>Un(o,t[r]));let s=e,n=t,i=Object.keys(s);return i.length!==Object.keys(n).length?!1:i.every(o=>qn(n,o)&&Un(s[o],n[o]))},Wu=e=>{let t=JSON.stringify(e);return t===void 0?String(e):t},lg=e=>{if(e.length===1){let t=e[0];return t==="null"?"null":t==="integer"?"an integer":t==="object"?"an object":t==="array"?"an array":`a ${t}`}return`one of: ${e.join(", ")}`},cg=e=>{switch(e){case"string":return l.string();case"number":case"integer":return l.number();case"boolean":return l.boolean();case"array":return l.array();case"object":return l.object();default:return l.any()}},gs=(e,t)=>{if(!Re(e))return{problem:`schema must be an object at ${t}`};let s=e;for(let C of Object.keys(s))if(!og.has(C))return{problem:`unsupported keyword ${C} at ${t}`};for(let C of["minimum","maximum","exclusiveMinimum","exclusiveMaximum","multipleOf"]){let L=s[C];if(L!==void 0&&!(typeof L=="number"&&Number.isFinite(L)))return{problem:`malformed ${C} at ${t}`}}if(typeof s.multipleOf=="number"&&s.multipleOf<=0)return{problem:`malformed multipleOf at ${t}`};for(let C of["minLength","maxLength","minItems","maxItems"]){let L=s[C];if(L!==void 0&&!(typeof L=="number"&&Number.isInteger(L)&&L>=0))return{problem:`malformed ${C} at ${t}`}}let n=null;if(s.pattern!==void 0){if(typeof s.pattern!="string")return{problem:`malformed pattern at ${t}`};try{n=new RegExp(s.pattern)}catch(C){let L=C instanceof Error?C.message:String(C);return{problem:`pattern at ${t} does not compile: ${L}`}}}let i=null;if(s.type!==void 0){if(typeof s.type=="string")i=[s.type];else if(Array.isArray(s.type)){let C=s.type;if(!C.every(L=>typeof L=="string"))return{problem:`malformed type at ${t}`};i=C}else return{problem:`malformed type at ${t}`};if(i.length===0)return{problem:`malformed type at ${t}`};for(let C of i)if(!ng.has(C))return{problem:`unsupported type "${C}" at ${t}`}}let o=!1;if(s.nullable!==void 0){if(typeof s.nullable!="boolean")return{problem:`malformed nullable at ${t}`};o=s.nullable}let r=o||i!==null&&i.includes("null"),c=null,d;if(s.properties!==void 0){if(!Re(s.properties))return{problem:`malformed properties at ${t}`};c=[],d={};for(let[C,L]of Object.entries(s.properties)){let F=gs(L,`${t}.properties.${C}`);if("problem"in F)return F;c.push([C,F]),d[C]=F.descriptor}}let u=null;if(s.required!==void 0){if(!Array.isArray(s.required))return{problem:`malformed required at ${t}`};let C=s.required;if(!C.every(L=>typeof L=="string"))return{problem:`malformed required at ${t}`};u=C}let p=null;if(s.enum!==void 0){if(!Array.isArray(s.enum))return{problem:`malformed enum at ${t}`};p=s.enum}let w=qn(s,"const"),y=s.const,$=null;if(s.items!==void 0){if(Array.isArray(s.items))return{problem:`unsupported keyword items at ${t} (tuple form)`};if(!Re(s.items))return{problem:`malformed items at ${t}`};let C=gs(s.items,`${t}.items`);if("problem"in C)return C;$=C}let T=null;if(s.additionalProperties!==void 0)if(typeof s.additionalProperties=="boolean")T=s.additionalProperties;else if(Re(s.additionalProperties)){let C=gs(s.additionalProperties,`${t}.additionalProperties`);if("problem"in C)return C;T=C}else return{problem:`malformed additionalProperties at ${t}`};let S=C=>{let L=s[C];if(L===void 0)return{nodes:null,problem:null};if(!Array.isArray(L))return{nodes:null,problem:`malformed ${C} at ${t}`};let F=L,Y=[];for(let J=0;J<F.length;J+=1){let ie=gs(F[J],`${t}.${C}[${J}]`);if("problem"in ie)return{nodes:null,problem:ie.problem};Y.push(ie)}return{nodes:Y,problem:null}},M=S("anyOf");if(M.problem)return{problem:M.problem};let m=S("oneOf");if(m.problem)return{problem:m.problem};let f=S("allOf");if(f.problem)return{problem:f.problem};let h=s.minimum,b=s.maximum,x=s.exclusiveMinimum,v=s.exclusiveMaximum,g=s.multipleOf,_=s.minLength,R=s.maxLength,k=s.minItems,I=s.maxItems,O=new Set(c?c.map(([C])=>C):[]),z=(C,L)=>{if(i!==null&&!i.some(F=>rg(C,F))&&!(o&&C===null))return he(L,"type",`must be ${lg(i)}`);if(w&&!Un(C,y))return he(L,"const",`must equal ${Wu(y)}`);if(p!==null&&!p.some(F=>Un(C,F)))return he(L,"enum",`must be one of ${Wu(p)}`);if(typeof C=="string"){let F=[...C].length;if(_!==void 0&&F<_)return he(L,"minLength",`must be at least ${_} characters`);if(R!==void 0&&F>R)return he(L,"maxLength",`must be at most ${R} characters`);if(n!==null&&!n.test(C))return he(L,"pattern",`must match ${n}`)}if(typeof C=="number"&&Number.isFinite(C)){if(h!==void 0&&C<h)return he(L,"minimum",`must be at least ${h}`);if(b!==void 0&&C>b)return he(L,"maximum",`must be at most ${b}`);if(x!==void 0&&C<=x)return he(L,"exclusiveMinimum",`must be greater than ${x}`);if(v!==void 0&&C>=v)return he(L,"exclusiveMaximum",`must be less than ${v}`);if(g!==void 0){let F=C/g;if(Math.abs(F-Math.round(F))>1e-9)return he(L,"multipleOf",`must be a multiple of ${g}`)}}if(Array.isArray(C)){if(k!==void 0&&C.length<k)return he(L,"minItems",`must have at least ${k} items`);if(I!==void 0&&C.length>I)return he(L,"maxItems",`must have at most ${I} items`);if($!==null)for(let F=0;F<C.length;F+=1){let Y=$.check(C[F],ag(L,F));if(Y)return Y}}if(Re(C)){if(u!==null){for(let F of u)if(!qn(C,F))return he(Bn(L,F),"required","required")}if(c!==null){for(let[F,Y]of c)if(qn(C,F)){let J=Y.check(C[F],Bn(L,F));if(J)return J}}if(T!==null&&T!==!0){for(let F of Object.keys(C))if(!O.has(F)){if(T===!1)return{code:"additionalProperties",message:L?`${L}: extra key: ${F}`:`extra key: ${F}`};let Y=T.check(C[F],Bn(L,F));if(Y)return Y}}}if(M.nodes!==null&&!M.nodes.some(Y=>Y.check(C,L)===null))return he(L,"anyOf","must match at least one schema in anyOf");if(m.nodes!==null){let F=m.nodes.filter(Y=>Y.check(C,L)===null).length;if(F!==1)return he(L,"oneOf",`must match exactly one schema in oneOf (matched ${F})`)}if(f.nodes!==null)for(let F of f.nodes){let Y=F.check(C,L);if(Y)return Y}return null},H={nullable:r,customValidator:C=>{let L=z(C,"");return L?[L.code,L.message]:[null,C]}},W=i===null?null:i.filter(C=>C!=="null"),q;if(W===null||W.length===0)q=l.any(H);else if(W.length===1){let C=W[0];switch(C){case"string":q=l.string(H);break;case"number":case"integer":q=l.number({...H,...h!==void 0?{min:h}:{},...b!==void 0?{max:b}:{},...C==="integer"?{integer:!0}:{}});break;case"boolean":q=l.boolean(H);break;case"array":q=l.array({...H,...$!==null?{itemType:$.descriptor}:{}});break;case"object":q=l.object({...H,...d!==void 0?{props:d}:{}});break;default:q=l.any(H)}}else q=l.union({...H,types:W.map(C=>cg(C))});return{descriptor:dg(q,s),check:z}},dg=(e,t)=>{let s=t;try{s=structuredClone(t)}catch{s=t}return Object.defineProperty(e,Ku,{value:s,enumerable:!0,configurable:!0}),e},qo=e=>{let t=gs(e,"$");return"problem"in t?{problem:t.problem}:{type:t.descriptor}},Yu=(e,t)=>{let s=qo(e);if("problem"in s)return{ok:!1,problem:s.problem};let n=s.type.validate(t);return n.valid?{ok:!0,value:n.value}:{ok:!1,problem:typeof n.details=="string"?n.details:n.error??"invalid"}},Bo=e=>Re(e)&&"$type"in e,Vt=e=>Re(e)&&typeof e.problem=="string"&&Object.keys(e).length===1,ug=e=>{try{return structuredClone(e)}catch{return e}},pg=(e,t)=>{let s={...e};return typeof t.title=="string"&&(s.title=t.title),typeof t.description=="string"&&(s.description=t.description),s},mg=e=>typeof e.type=="string"?e.type==="null"?e:{...e,type:[e.type,"null"]}:Array.isArray(e.type)?e.type.includes("null")?e:{...e,type:[...e.type,"null"]}:Array.isArray(e.anyOf)?{...e,anyOf:[...e.anyOf,{type:"null"}]}:e,Uo=(e,t)=>{let s={},n=[];for(let[i,o]of Object.entries(e)){let r=$r(o),c=Hn(r,Bn(t,i));if(Vt(c))return{problem:c.problem};s[i]=c,r.required===!0&&n.push(i)}return{properties:s,required:n}},fg=(e,t)=>{if(Bo(e))return Hn(e,t);if(Re(e)){let s=Uo(e,t);return Vt(s)?s:{type:"object",properties:s.properties,...s.required.length>0?{required:s.required}:{}}}return{problem:`malformed itemType at ${t}`}},Hn=(e,t)=>{if(!Bo(e))return{problem:`descriptor must be an object at ${t}`};let s=e,n=s[Ku];if(n!==void 0)return ug(n);if(s.relationship!==void 0)return{problem:`relationship cannot be expressed in JSON Schema at ${t}`};if(s.timestamp===!0)return{problem:`timestamp cannot be expressed in JSON Schema at ${t}`};if(s.fieldType==="file"||s.fieldType==="files")return{problem:`file cannot be expressed in JSON Schema at ${t}`};if(typeof s.customValidator=="function")return{problem:`customValidator cannot be expressed in JSON Schema at ${t}`};let i;switch(s.$type){case"any":i={};break;case"string":i={type:"string"},Array.isArray(s.enum)&&(i.enum=[...s.enum]);break;case"number":i={type:s.integer===!0?"integer":"number"},typeof s.min=="number"&&(i.minimum=s.min),typeof s.max=="number"&&(i.maximum=s.max);break;case"boolean":i={type:"boolean"};break;case"array":{if(i={type:"array"},s.itemType!==void 0){let r=fg(s.itemType,`${t}.items`);if(Vt(r))return r;i.items=r}typeof s.minItems=="number"&&(i.minItems=s.minItems),typeof s.maxItems=="number"&&(i.maxItems=s.maxItems);break}case"object":{if(i={type:"object"},s.props!==void 0){if(!Re(s.props))return{problem:`malformed props at ${t}`};let r=Uo(s.props,`${t}.properties`);if(Vt(r))return r;i.properties=r.properties,r.required.length>0&&(i.required=r.required)}break}case"union":{let r=Array.isArray(s.types)?s.types:[],c=[];for(let d=0;d<r.length;d+=1){let u=Hn(r[d],`${t}.anyOf[${d}]`);if(Vt(u))return u;c.push(u)}i={anyOf:c};break}default:return{problem:`unsupported type "${String(s.$type)}" at ${t}`}}let o=pg(i,s);return s.nullable===!0?mg(o):o},Gu=e=>{if(Bo(e))return Hn(e,"$");if(Re(e)){let t=Uo(e,"$.properties");return Vt(t)?t:{type:"object",properties:t.properties,...t.required.length>0?{required:t.required}:{},additionalProperties:!1}}return{problem:"toJsonSchema needs a T descriptor or a fields record at $"}};var hg=/^[A-Za-z0-9_.-]{1,128}$/,gg=new Set(["$schema","$id","$comment","$ref","type","enum","const","title","description","default","examples","format","nullable","oneOf","anyOf","allOf","not","if","then","else","properties","patternProperties","additionalProperties","required","dependentRequired","items","minItems","maxItems","minLength","maxLength","pattern","minimum","maximum","exclusiveMinimum","exclusiveMaximum","multipleOf"]),Zu=globalThis,qt=e=>e!==null&&typeof e=="object"&&!Array.isArray(e),Xu=e=>qt(e)&&typeof e.$type=="string",ep=e=>qt(e)&&typeof e.registerTool=="function",tp=e=>qt(e)&&typeof e.problem=="string"&&Object.keys(e).length===1,bg=()=>{let e=Zu.document;if(!qt(e))return null;let t=e.modelContext;return ep(t)?t:null},yg=()=>{let e=Zu.window;if(!qt(e))return null;let t=e.toolManager;return ep(t)?t:null},vg=()=>{let e=yg();if(e!==null)return{kind:"v2",registerTool:(s,n)=>e.registerTool(s,n)};let t=bg();return t!==null?{kind:"v1",registerTool:(s,n)=>t.registerTool(s,n)}:null};var Qu=(e,t,s)=>{let n=Gu(e);if(tp(n))throw new Error(`webmcp: tool "${t}" has ${s} JSON Schema cannot express: ${n.problem}`);return n},Ju=(e,t,s)=>{if(qt(e)&&!Xu(e)){let n=Object.keys(e),i=Object.values(e);if(!(i.some(Xu)||i.length>0&&!n.some(r=>gg.has(r)))){let r=qo(e);if(tp(r))throw new Error(`webmcp: tool "${t}" has ${s} schema that cannot be checked: ${r.problem}`);return Qu(r.type,t,s)}}return Qu(e,t,s)},wg=e=>{if(e===void 0)return;let t={};return e.readOnly!==void 0&&(t.readOnlyHint=e.readOnly),e.consequential!==void 0&&(t.consequentialHint=e.consequential),e.untrustedContent!==void 0&&(t.untrustedContentHint=e.untrustedContent),Object.keys(t).length>0?t:void 0},xg=e=>{if(typeof e.name!="string"||!hg.test(e.name))throw new Error(`webmcp: tool name "${String(e.name)}" must be 1-128 characters of A-Z a-z 0-9 _ - .`);if(typeof e.description!="string"||e.description==="")throw new Error(`webmcp: tool "${e.name}" needs a description`);let t=Ju(e.input,e.name,"an input"),s=e.output===void 0?void 0:Ju(e.output,e.name,"an output"),n=wg(e.annotations),i=async(c,d)=>{let u=Yu(t,c);if(!u.ok)throw new Error(`webmcp: tool "${e.name}" got invalid input: ${u.problem}`);return await e.execute(c,{signal:d?.signal??new AbortController().signal})},o={name:e.name,description:e.description,inputSchema:t,execute:i};e.title!==void 0&&(o.title=e.title),s!==void 0&&(o.outputSchema=s),n!==void 0&&(o.annotations=n);let r={description:e.description,inputSchema:t,outputSchema:s??{}};return e.title!==void 0&&(r.title=e.title),n!==void 0&&(r.annotations=n),{v1:o,v2:{name:e.name,naturalLanguageProperties:r,execute:i}}},sp=(e,t={})=>{let s=vg();if(s===null)return()=>{};let n=e.map(r=>xg(r)),i=n.map(()=>new AbortController),o=()=>{for(let r of i)r.abort()};t.signal?.aborted?o():t.signal?.addEventListener("abort",o,{once:!0});for(let r=0;r<n.length;r+=1){let c=i[r],d=s.kind==="v2"?n[r].v2:n[r].v1;c.signal.aborted||s.registerTool(d,{signal:c.signal})}return o};var $g=async e=>P.activeSlug!==e?!1:(await P.reloadFromDisk(),!0),np=Br({name:"tools",connected(){this.$own(sp(wl(B,{reload:$g})))}});var ip={"/":{name:"video-projects",title:"Video",view:"video-projects-page"},"/project/:slug":{name:"video-project",title:"Video",view:"video-project-page"},"/templates":{name:"video-templates",title:"Video",view:"video-templates-page"}};var kg=()=>{let e=document.getElementById("video-dialogs");return e===null&&(e=document.createElement("div"),e.id="video-dialogs",document.body.append(e)),e},op=()=>{let e=ci.value,t=kg();if(e===null){t.replaceChildren();return}let s=e.kind==="confirm";t.innerHTML=`
    <lc-modal variant="sheet" size="sm">
      <h2 slot="header" class="video-dialog-title">${s?"Confirm":"Enter a value"}</h2>
      <p class="video-dialog-text"></p>
      ${s?"":'<input class="video-dialog-input" type="text" />'}
      <div slot="footer" class="video-dialog-actions">
        <lc-button class="video-dialog-cancel">Cancel</lc-button>
        <lc-button class="video-dialog-confirm" variant="${s&&e.danger?"danger":"primary"}">${s?e.confirmLabel:"OK"}</lc-button>
      </div>
    </lc-modal>`;let n=t.querySelector(".video-dialog-text");n!==null&&(n.textContent=e.text);let i=t.querySelector(".video-dialog-input");i!==null&&e.kind==="prompt"&&(i.value=e.value,i.placeholder=e.placeholder);let o=t.querySelector("lc-modal");o!==null&&(o.open=!0);let r=()=>{s?se.settle(!0):se.settle(i===null?e.value:i.value)},c=()=>se.settle(s?!1:null);t.querySelector(".video-dialog-cancel")?.addEventListener("click",c),t.querySelector(".video-dialog-confirm")?.addEventListener("click",r),t.querySelector("lc-modal")?.addEventListener("modal-close",c),i!==null&&i.addEventListener("keydown",d=>{d.key==="Enter"&&r()}),i?.focus()},rp=!1,ap=()=>{rp||(rp=!0,ci.subscribe(op),op())};ap();var Ho=class extends re{render(){let t=Ir.value,s=t?.name==="video-project",n=t?.name==="video-templates";return a`
      <main class="video-app ${s?"editing":"browsing"}">
        <header class="video-bar">
          <button class="video-title" aria-label="Projects" @click=${()=>xs("/")}>Video</button>
          <span class="video-spacer"></span>
          ${s?a`<button class="video-link" @click=${()=>this._pick()}>Pick media</button>`:""}
          <button class="video-link ${n?"on":""}" @click=${()=>xs("/templates")}>Templates</button>
          <button class="video-link ${_g(t)?"on":""}" @click=${()=>xs("/")}>Projects</button>
        </header>
        <section class="video-body"><app-container></app-container></section>
        <video-screen-recorder></video-screen-recorder>
      </main>
    `}async _pick(){let t=await El();if(t.length===0){se.message("No media picked.",{kind:"info"});return}for(let s of t)await P.insertItem({id:`asset:${s.uri}`,kind:"asset",label:s.name,icon:"image",category:s.kind,asset:{uri:s.uri,kind:s.kind,ext:s.ext}})}};function _g(e){return e?.name==="video-projects"}re.register("app-root",Ho);var Wo=class extends re.props({slug:l.string({defaultValue:""})}){render(){return a`<div class="video-page editor"><studio-project-view .slug=${this.slug}></studio-project-view></div>`}};re.register("video-project-page",Wo);var Ko=class extends re{render(){return a`<div class="video-page"><studio-projects-view .kinds=${["video"]}></studio-projects-view></div>`}};re.register("video-projects-page",Ko);var Sg=[{value:"none",label:"No sound"},{value:"mic",label:"Microphone"},{value:"system",label:"System"}],Mg=e=>{let t=Math.max(0,Math.floor(e));return`${Math.floor(t/60)}:${String(t%60).padStart(2,"0")}`},Yo=class extends re{render(){if(!X.open.value)return a``;let t=X.state.value,s=t?.state==="recording",n=X.unavailable.value,i=X.error.value,o=X.busy.value,r=t?.seconds??0;return a`
      <lc-modal size="md" ?open=${!0}
        .closeOnBackdropClick=${!s}
        .closeOnEscape=${!s}
        @modal-close=${()=>{s||qi()}}>
        <div slot="header" class="video-recorder-title">
          <lc-icon name="monitor-dot" size="16"></lc-icon> Record screen
        </div>

        <div class="video-recorder-body">
          ${n!==""?a`<p class="video-recorder-note">${n}</p>`:a`
              <lc-segmented size="sm" .options=${Sg} .value=${X.audio.value} ?disabled=${s||o}
                @change=${c=>{X.audio.value=c.detail.value}}></lc-segmented>
              <p class="video-recorder-elapsed">${s?`Recording \xB7 ${Mg(r)}`:"Ready"}</p>
            `}
          ${i!==""?a`<p class="video-recorder-error">${i}</p>`:""}
        </div>

        <div slot="footer" class="video-recorder-actions">
          ${s?a`
              <lc-button class="video-recorder-stop" danger size="sm" ?disabled=${o}
                @click=${()=>Cl()}>
                <lc-icon name="square" size="13" solid></lc-icon> Stop
              </lc-button>
            `:a`
              <lc-button class="video-recorder-cancel" ghost size="sm" @click=${()=>qi()}>Cancel</lc-button>
              <lc-button class="video-recorder-start" primary size="sm" ?disabled=${n!==""||o}
                @click=${()=>Tl()}>
                <lc-icon name="monitor-up" size="14"></lc-icon> Start
              </lc-button>
            `}
        </div>
      </lc-modal>
    `}};re.register("video-screen-recorder",Yo);var Go=class extends re{render(){return a`<div class="video-page"><studio-templates-view></studio-templates-view></div>`}};re.register("video-templates-page",Go);Ui.base="/apps/video";var Tg={app:Ui,models:[],seeds:[],controllers:[{name:"studio-doc",controller:P},{name:"studio",controller:B},{name:"tools",controller:np}],routes:ip,views:["app-root","dialogs","project-page","projects-page","screen-recorder","templates-page"]},lp=Tg;var Xo="MODEL:GET",Qo="MODEL:QUERY",Jo="MODEL:COUNT",Zo="MODEL:EXISTS",er="MODEL:FACETS",tr="MODEL:ADD",sr="MODEL:ADD_MANY",nr="MODEL:EDIT",ir="MODEL:REMOVE",or="MODEL:REMOVE_MANY";var Cg="abcdefghijklmnopqrstuvwxyz0123456789",cp=()=>{let e="";for(let t=0;t<15;t++)e+=Cg[Math.floor(Math.random()*36)];return e},dp=async(e,t)=>{throw new Error(`Model "${t}": ${e} has no request to go through; call configureModel({ request })`)},Eg=dp,up=cp,rr=(e={})=>{Eg=e.request??dp,up=e.makeId??cp};var ar=()=>up();var xe=e=>{let t={};for(let[s,n]of e)t[s]=n;return t},Wn=(e,t)=>{let s=new Map;return Ss(e,(n,i)=>{i.relationship&&s.set(n,i)}),s.size===0?t:xe(Object.entries(t).flatMap(([n,i])=>{let o=s.get(n);return o===void 0?[[n,i]]:o.belongs?i===void 0?[[n,i]]:[[n,o.relationship==="belongs_many"&&Array.isArray(i)?i.map(Je):Je(i)]]:[]}))},Ig=(e,t)=>{let s=[];return Ss(e,(n,i)=>{if(t[n]!==void 0||i.defaultValue===void 0||i.relationship&&!i.belongs)return;let o=i.defaultValue;s.push([n,typeof o=="function"?o():o&&typeof o=="object"?structuredClone(o):o])}),s.length===0?t:xe([...Object.entries(t),...s])},pp=(e,t)=>{let s=new Set;return Ss(e,(n,i)=>{i.immutable&&n!=="id"&&s.add(n)}),s.size===0?t:xe(Object.entries(t).filter(([n])=>!s.has(n)))},Ag=e=>(e?_s(e,"id"):void 0)?.$type==="number",mp=(e,t,s=null)=>t.id!==void 0&&t.id!==null?t:s!==null?xe([...Object.entries(t),["id",s()]]):Ag(e)?t:xe([...Object.entries(t),["id",ar()]]),fp=(e,t,s)=>{let n=t in e?e[t]:void 0,i=Ig(n,Wn(n,s)),{valid:o,errors:r}=Ts(e,t,i,{operation:"add"});if(!o)throw new Ms(t,r);return i},hp=(e,t,s,n,i)=>{let o=t in e?e[t]:void 0,r=Wn(o,xe([...Object.entries(s),...Object.entries(n),["id",i]])),{valid:c,errors:d}=Ts(e,t,r,{operation:"edit"});if(!c)throw new Ms(t,d);return r};var gp=null;var Pg=e=>typeof e=="string"&&e.startsWith("data:"),jg=e=>{let[t="",s=""]=e.split(","),n=t.match(/:(.*?);/)?.[1]||"application/octet-stream",i=atob(s),o=new Uint8Array(i.length);for(let r=0;r<i.length;r++)o[r]=i.charCodeAt(r);return new Blob([o],{type:n})},bp=async(e,t,s)=>{let n=Pg(t)?jg(t):t;return n instanceof Blob?(await e.upload(n,s)).url:t},Rg=(e,t,s)=>new Promise((n,i)=>{let o=[...t],r=t.length;r===0&&n(o),t.forEach((c,d)=>{bp(e,c,s).then(u=>{o[d]=u,r-=1,r===0&&n(o)},i)})}),lr=async(e,t,s)=>{if(!gp||!e)return s;let n=gp,i=[];for(let o of Object.keys(e)){if(o.startsWith("$"))continue;let r=_s(e,o).fieldType,c=s[o];r==="file"?i.push([o,await bp(n,c,{field:o,model:t})]):r==="files"&&Array.isArray(c)&&i.push([o,await Rg(n,c,{field:o,model:t})])}return xe([...Object.entries(s),...i])};async function cr(e,t,s,n,i){if(i.length===0)return n;let o=ze(t,s);if(!o)return Qe.emit({type:"model_not_found",model:s}),n;let r=[];for(let c of i){let d=ri(o,c);if(!d){Qe.emit({type:"relationship_not_found",model:s,relationship:c});continue}if(!d.relationship){Qe.emit({type:"not_a_relationship",model:s,field:c});continue}try{r.push([c,await Dg(e,t,s,n,c,d)])}catch(u){ks.emit({type:"relationship_load_failed",model:s,relationship:c,error:u}),r.push([c,d.many?[]:null])}}return xe([...Object.entries(n),...r])}async function yp(e,t,s,n,i){if(!i||i.length===0||!n||n.length===0)return n;let o=ze(t,s);if(!o)return n;let r=[],c=[];for(let u of i){let p=ri(o,u);p?.polymorphic&&p?.relationship==="belongs"?r.push(u):c.push(u)}let d=n.map(u=>xe(Object.entries(u)));if(c.length>0){let u=[];for(let p of d)u.push(cr(e,t,s,p,c));d=await Promise.all(u)}for(let u of r){let p=`${u}Type`,w=[];for(let $=0;$<d.length;$++)w.push(null);let y=new Map;for(let $=0;$<d.length;$++){let T=d[$],S=T[p],M=Je(T[u]);if(!S||!M||!ze(t,S))continue;let m=y.get(S);m===void 0&&(m=new Map,y.set(S,m));let f=String(M),h=m.get(f);h===void 0?m.set(f,[$]):h.push($)}await Promise.all([...y.entries()].map(async([$,T])=>{let S=await e.getAll($,{where:{id:{in:[...T.keys()]}}});for(let M of S)for(let m of T.get(String(M.id))??[])w[m]=M})),d=d.map(($,T)=>{let S=[u,w[T]];return xe([...Object.entries($),S])})}return d}async function Dg(e,t,s,n,i,o){let{relationship:r,targetModel:c,many:d,polymorphic:u}=o;if(r==="belongs"&&u){let y=Je(n[i]);if(!y)return null;let $=`${i}Type`,T=n[$];return T?ze(t,T)?e.get(T,y):(Qe.emit({type:"polymorphic_model_not_found",model:s,field:i,targetModel:T}),null):(Qe.emit({type:"polymorphic_type_missing",model:s,field:i,typeField:$}),null)}let p=c;if(r==="belongs"){let y=Je(n[i]);return y?e.get(p,y):null}if(r==="belongs_many"){let y=n[i];return!Array.isArray(y)||y.length===0?[]:e.getAll(p,{where:{id:{in:y.map(Je)}}})}return r==="many"?e.getAll(p,{where:ai(s,n,o)}):r==="one"?(await e.getAll(p,{where:ai(s,n,o),limit:1}))[0]??null:(Qe.emit({type:"unknown_relationship_type",relationship:o.relationship}),d?[]:null)}var Kn=e=>e===void 0?{}:e,Yn=e=>e,vp=e=>({[Xo]:async({model:t,id:s,opts:n})=>{let i=Kn(n);return await e().get(t,s??i.where??null,i)},[Qo]:async({model:t,opts:s})=>await e().query(t,Kn(s)),[Jo]:async({model:t,opts:s})=>await e().count(t,Kn(s)),[Zo]:async({model:t,where:s})=>await e().exists(t,s),[er]:async({model:t,fields:s,opts:n})=>await e().facets(t,s,Kn(n)),[tr]:async({model:t,row:s,opts:n})=>await e().add(t,s,Yn(n)),[sr]:async({model:t,rows:s,opts:n})=>await e().addMany(t,s,Yn(n)),[nr]:async({model:t,id:s,patch:n,opts:i})=>await e().edit(t,s,n,Yn(i)),[ir]:async({model:t,id:s,opts:n})=>await e().remove(t,s,Yn(n)),[or]:async({model:t,where:s})=>await e().removeAll(t,s)}),dr=e=>{let t=vp(()=>e);return(s,n,i={})=>{let{id:o,opts:r,where:c,fields:d,row:u,rows:p,patch:w}=i;return t[s]({model:n,id:o,opts:r,where:c,fields:d,row:u,rows:p,patch:w})}};var Lg=e=>typeof e=="string"||typeof e=="number",wp=e=>Object.fromEntries(Object.entries(e)),ur=(e,t,s,n)=>{if(typeof t!="function")throw new TypeError(`$hooks.${e} is not a function`);return t(s,n)},xp=(e,t)=>{let s=e instanceof Error?e:new Error(String(e));return Reflect.set(s,"index",t),s},$p=(e,t)=>Object.fromEntries(Object.entries(e).filter(([s])=>s!==t)),Gn=e=>e===void 0?{}:e,Xn=e=>e===void 0?{}:e,zg=(...e)=>xe(e.flatMap(t=>Object.entries(t)));function kp({models:e,databases:t={},defaultAdapter:s="indexeddb",changed:n=i=>$s.emit(i)}){let i=n??(()=>{}),o=new Map,r=new Map,c=()=>{r.clear();for(let[h,b]of Object.entries(e)){if(h.startsWith("$"))continue;let x=b.$extension?`ext:${b.$extension}`:b.$store||s,v=ze(t,x);v||console.warn(`[store] no "${x}" database for model "${h}"; using "${s}"`),o.set(h,v?x:s)}},d=h=>{let b=o.get(h),x=b?ze(t,b):void 0;if(!x)throw new Error(`Model "${h}" is not mapped to any database. Registered models: ${[...o.keys()].join(", ")}`);return x},u=h=>{let b=w(h)?.$shadow;return b?ze(t,b)??null:null},p=h=>{let b=r.get(h);if(b)return b;let x=w(h),v=d(h);for(let g of Ar(x))v=g(v,{model:h,schema:x,store:f,shadow:u(h),changed:i});return r.set(h,v),v},w=h=>ze(e,h),y=(h,b)=>w(h)?.$hooks?.[b],$=(h,b,x)=>{i({model:h,action:b,row:x})},T=(h,b,x={})=>({model:h,store:f,operation:b,...x}),S=async(h,b,x,v)=>{let g=y(h,b);if(!g)return x;let _=await ur(b,g,x,v);return _??x},M=async(h,b,x,v)=>{let g=y(h,b);g&&await ur(b,g,x,v)},m=async(h,b,x)=>{let v=w(h),g=await S(h,"beforeAdd",wp(b),T(h,"add",{importing:!!x.importing})),_=p(h),R=_.nextId,k=mp(v,g,typeof R=="function"?()=>R.call(_,h,g):null);return lr(v,h,fp(e,h,k))},f={models:e,databases:t,defaultAdapter:s,adapterFor:p,baseAdapterFor:d,shadowFor:u,addDatabase(h,b){t[h]=b,c()},addModels(h){for(let b of Object.keys(h))b in e||(e[b]=h[b]);c()},supportsOperator(h,b){let x=p(h),v=x.supportsOperator;return typeof v=="function"?v.call(x,b):!1},async get(h,b,x){let v=x===void 0?{}:x,g=p(h),_=null,R=v.locale?{locale:v.locale}:{};if(Lg(b))_=await g.get(h,b,R);else if(b&&typeof b=="object"){let I={where:b,order:v.order,limit:1,total:!1};v.locale&&(I.locale=v.locale);let{rows:O}=await g.query(h,I),z=O[0]??null;_=z;let V=w(h)?.$heavy??[];z&&V.some(H=>!(H in z))&&(_=await g.get(h,z.id,R)??z)}if(!_)return null;let k=v.includes??[];return k.length&&(_=await cr(f,e,h,_,k)),v.fields?.length?jr([_],[...v.fields,...k])[0]:_},async query(h,b){let x=Gn(b);Pr(x);let{includes:v}=x,g=$p(x,"includes"),{rows:_,total:R}=await p(h).query(h,g);return{rows:v?.length?await yp(f,e,h,_,v):_,total:R}},async getAll(h,b){let x=wp(Gn(b));return x.total=!1,(await f.query(h,x)).rows},async count(h,b){let x=Gn(b);return x.locale===void 0?p(h).count(h,x.where):p(h).count(h,x.where,{locale:x.locale})},async exists(h,b){let x=p(h),v=x.exists;return typeof v=="function"?v.call(x,h,b):await x.count(h,b)>0},async facets(h,b,x){let v=p(h),g=v.facets;return typeof g=="function"?g.call(v,h,b,Gn(x)):{}},async add(h,b,x){let v=Xn(x),g=await m(h,b,v),_=await p(h).insert(h,g,v);return $(h,"add",_),await M(h,"afterAdd",_,T(h,"add",{importing:!!v.importing})),_},async addMany(h,b,x){let v=Xn(x),g=p(h),_=[];for(let[O,z]of b.entries())try{_.push(await m(h,z,v))}catch(V){throw xp(V,O)}let R=[],k=g.insertMany;if(typeof k=="function")R=await k.call(g,h,_,v);else for(let[O,z]of _.entries())try{R.push(await g.insert(h,z,v))}catch(V){throw xp(V,O)}let I=T(h,"add",{importing:!!v.importing});for(let O of R)$(h,"add",O);for(let O of R)await M(h,"afterAdd",O,I);return R},async edit(h,b,x,v){let g=Xn(v),_=w(h),R=p(h),k=T(h,"edit",{id:b}),I=await S(h,"beforeEdit",zg(Wn(_,pp(_,x)),{id:b}),k),O=await R.get(h,b);if(!O)throw new Error(`Record ${b} not found in model "${h}"`);let z=await lr(_,h,hp(e,h,O,I,b)),V=$p(I,"id"),H;g.importing!==void 0?H=g.direct!==void 0?{importing:g.importing,direct:g.direct,patch:V}:{importing:g.importing,patch:V}:H=g.direct!==void 0?{direct:g.direct,patch:V}:{patch:V};let W=await R.update(h,z,H);return $(h,"edit",W),await M(h,"afterEdit",W,k),W},async remove(h,b,x){let v=Xn(x),g=p(h),_=T(h,"remove",{id:b}),R=y(h,"beforeRemove"),k=R||y(h,"afterRemove")?await g.get(h,b):null;return R&&await ur("beforeRemove",R,k,_)===!1?!1:(await g.delete(h,b,v),$(h,"remove",k??{id:b}),await M(h,"afterRemove",k,_),!0)},async removeAll(h,b){let x=await f.getAll(h,{where:b,fields:["id"]}),v=0;for(let g of x)await f.remove(h,g.id)&&(v+=1);return v},async truncate(h){let b=p(h),x=b.truncate;typeof x=="function"&&await x.call(b,h)},async runAfterAdd(h,b){await M(h,"afterAdd",b,T(h,"add"))},async exportData(){let h={};for(let b of o.keys())h[b]=(await d(b).query(b,{})).rows;return h},async importData(h){for(let[b,x]of Object.entries(h)){if(!o.has(b)){console.warn(`[store] import skips "${b}": no such model`);continue}Array.isArray(x)&&x.length&&await f.addMany(b,x,{importing:!0})}},async close(){for(let h of Object.values(t))await h.close()}};return c(),f}var _p=async(e,t,s=!1)=>{let n=Rr(e),i={};for(let r of Or(e,t,s))i[r.store]=await r.type.open(e.app,r.store,r.at,n,r.store==="main");let o=kp({models:n,databases:i,defaultAdapter:"main"});return rr({request:dr(o)}),o};var Qn=class{open(t,s,n){return _p(t,s,n)}};var Sp=(e,t)=>{let s=[],n=0,i=0;for(let o=0;o<e.length;o++){let r=e[o];r==="["||r==="("?n++:r==="]"||r===")"?n--:r===t&&n===0&&(s.push(e.slice(i,o)),i=o+1)}return s.push(e.slice(i)),s},pr=e=>{if(typeof e!="string"||!e)return null;let t=Sp(e,":"),s=[];for(let p of t){let w=s[s.length-1];w!==void 0&&w.includes("[")&&!Fg(w)?s[s.length-1]=`${w}:${p}`:s.push(p)}let n=s.pop(),i=s;if(n===void 0||n==="")return null;let o=!1;n.startsWith("!")?(o=!0,n=n.slice(1)):n.endsWith("!")&&(o=!0,n=n.slice(0,-1));let r=!1;n.startsWith("-")&&n.length>1&&!n.startsWith("-[")&&(r=!0,n=n.slice(1));let c=n,d=null,u=Sp(n,"/");if(u.length>1){let p=u[u.length-1];(/^\d+(?:\.\d+)?$/.test(p)||/^\[.*\]$/.test(p))&&(d=p.startsWith("[")?p.slice(1,-1):p,c=u.slice(0,-1).join("/"))}return{raw:e,variants:i,important:o,negative:r,base:n,stem:c,modifier:d}},Fg=e=>{let t=0;for(let s of e)s==="["?t++:s==="]"&&t--;return t<=0},Bt=e=>{let t="",s=0;for(let n=0;n<e.length;n++){let i=e[n];e.slice(n,n+4).toLowerCase()==="url("&&s++,s>0&&i===")"&&s--,i==="\\"&&e[n+1]==="_"?(t+="_",n++):i==="_"&&s===0?t+=" ":t+=i}return Ng(t)},Ng=e=>/(?:calc|min|max|clamp)\(/i.test(e)?e.replace(/(?:calc|min|max|clamp)\([^()]*(?:\([^()]*\)[^()]*)*\)/gi,t=>t.replace(/(?<=[\d%)])\+(?=[\d.(])/g," + ").replace(/(?<=[\d%)])-(?=[\d.(])/g," - ").replace(/(?<=[\d%)])([*/])(?=[\d.(])/g," $1 ")):e,Q=e=>{if(!e.startsWith("[")||!e.endsWith("]"))return null;let t=e.slice(1,-1);if(!t)return null;let s=/^([a-z-]+):(.+)$/.exec(t);return s&&!s[1].startsWith("--")&&Vg.has(s[1])?{type:s[1],value:Bt(s[2])}:{type:null,value:Bt(t)}},Vg=new Set(["length","color","size","number","angle","percentage","url","image","position","family-name","generic-name","line-width","absolute-size","relative-size","shadow"]);var Cp=/^(?:#[0-9a-f]{3,8}$|rgba?\(|hsla?\(|oklch\(|oklab\(|lab\(|lch\(|hwb\(|color-mix\(|color\(|var\()/i,qg=new Set(["transparent","currentColor","inherit"]),Bg=e=>Cp.test(e)||qg.has(e),Ug=e=>Cp.test(e),Ut=e=>/^-?(?:\d+(?:\.\d+)?|\.\d+)(?:px|rem|em|vh|vw|dvh|svh|lvh|dvw|svw|lvw|vmin|vmax|ch|ex|cm|mm|in|pt|pc|%)?$/.test(e)||/^calc\(|^min\(|^max\(|^clamp\(/.test(e)||e==="0",Hg=e=>{if(!/^\d+(?:\.\d+)?$/.test(e))return null;let t=Number(e);return t===0?"0px":`${t*.25}rem`},Wg=e=>{let t=/^(\d+)\/(\d+)$/.exec(e);if(!t)return null;let s=Number(t[1])/Number(t[2])*100;return`${Number(s.toFixed(6))}%`};function Ye(e,t={},s={}){let{keywords:n={},fractions:i=!0,arbitraryTypes:o=["length","size","percentage"]}=s;if(n[e]!==void 0)return n[e];if(t[e]!==void 0)return t[e];let r=Hg(e);if(r!==null)return r;if(i){let d=Wg(e);if(d!==null)return d}let c=Q(e);return c&&(c.type===null||o.includes(c.type))?c.type===null&&Ug(c.value)&&!c.value.startsWith("var(")?null:c.value:null}var bs=(e,t,s)=>{let n=t===void 0?{}:t;if(n[e]!==void 0)return n[e];let i=Q(e);return i?s!==null?s(i.value,i.type):i.value:null},Mp=e=>{if(typeof e=="string")return e;let t=e.DEFAULT;return typeof t=="string"?t:null},Tp=(e,t)=>{if(e[t]!==void 0)return Mp(e[t]);let s=t.split("-");for(let n=s.length-1;n>0;n--){let i=s.slice(0,n).join("-"),o=s.slice(n).join("-"),r=e[i];if(r&&typeof r=="object"&&r[o]!==void 0)return Mp(r[o])}return null},mr=(e,t)=>{if(t==null)return e;let s=/^\d+(?:\.\d+)?$/.test(t)?`${t}%`:t;return`color-mix(in srgb, ${e} ${s}, transparent)`},Jn=(e,t,s,n={})=>{let i=Tp(n,e),o=i!==null?i:Tp(s,e);if(o!==null)return mr(o,t);let r=Q(e);return r&&(r.type==="color"||r.type===null&&Bg(r.value))?mr(r.value,t):null},Ht=(e,t={})=>{let s=t.max===void 0?100:t.max;if(/^\d+(?:\.\d+)?$/.test(e)){let i=Number(e);if(i<=s*2)return String(i/100)}let n=Q(e);return n&&(n.type===null||n.type==="number"||n.type==="percentage")?n.value:null};function Ce(e,t={}){let s=t.keywords===void 0?{}:t.keywords;if(s[e]!==void 0)return s[e];if(/^\d+$/.test(e))return e;let n=Q(e);return n&&(n.type===null||n.type==="number")?n.value:null}var Ue=e=>/^-?\d/.test(e)?e.startsWith("-")?e.slice(1):`-${e}`:`calc(${e} * -1)`,Kg={block:"display:block","inline-block":"display:inline-block",inline:"display:inline",flex:"display:flex","inline-flex":"display:inline-flex",grid:"display:grid","inline-grid":"display:inline-grid",table:"display:table","inline-table":"display:inline-table","table-caption":"display:table-caption","table-cell":"display:table-cell","table-column":"display:table-column","table-column-group":"display:table-column-group","table-footer-group":"display:table-footer-group","table-header-group":"display:table-header-group","table-row-group":"display:table-row-group","table-row":"display:table-row","flow-root":"display:flow-root",contents:"display:contents","list-item":"display:list-item",hidden:"display:none",visible:"visibility:visible",invisible:"visibility:hidden",collapse:"visibility:collapse",static:"position:static",fixed:"position:fixed",absolute:"position:absolute",relative:"position:relative",sticky:"position:sticky",isolate:"isolation:isolate","isolation-auto":"isolation:auto","float-left":"float:left","float-right":"float:right","float-none":"float:none","float-start":"float:inline-start","float-end":"float:inline-end","clear-left":"clear:left","clear-right":"clear:right","clear-both":"clear:both","clear-none":"clear:none","box-border":"box-sizing:border-box","box-content":"box-sizing:content-box","sr-only":"position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0, 0, 0, 0);white-space:nowrap;border-width:0","not-sr-only":"position:static;width:auto;height:auto;padding:0;margin:0;overflow:visible;clip:auto;white-space:normal","flex-row":"flex-direction:row","flex-row-reverse":"flex-direction:row-reverse","flex-col":"flex-direction:column","flex-col-reverse":"flex-direction:column-reverse","flex-wrap":"flex-wrap:wrap","flex-wrap-reverse":"flex-wrap:wrap-reverse","flex-nowrap":"flex-wrap:nowrap","flex-1":"flex:1 1 0%","flex-auto":"flex:1 1 auto","flex-initial":"flex:0 1 auto","flex-none":"flex:none",grow:"flex-grow:1","grow-0":"flex-grow:0",shrink:"flex-shrink:1","shrink-0":"flex-shrink:0","flex-grow":"flex-grow:1","flex-grow-0":"flex-grow:0","flex-shrink":"flex-shrink:1","flex-shrink-0":"flex-shrink:0","grid-flow-row":"grid-auto-flow:row","grid-flow-col":"grid-auto-flow:column","grid-flow-dense":"grid-auto-flow:dense","grid-flow-row-dense":"grid-auto-flow:row dense","grid-flow-col-dense":"grid-auto-flow:column dense","auto-cols-auto":"grid-auto-columns:auto","auto-cols-min":"grid-auto-columns:min-content","auto-cols-max":"grid-auto-columns:max-content","auto-cols-fr":"grid-auto-columns:minmax(0, 1fr)","auto-rows-auto":"grid-auto-rows:auto","auto-rows-min":"grid-auto-rows:min-content","auto-rows-max":"grid-auto-rows:max-content","auto-rows-fr":"grid-auto-rows:minmax(0, 1fr)","justify-normal":"justify-content:normal","justify-start":"justify-content:flex-start","justify-end":"justify-content:flex-end","justify-center":"justify-content:center","justify-between":"justify-content:space-between","justify-around":"justify-content:space-around","justify-evenly":"justify-content:space-evenly","justify-stretch":"justify-content:stretch","justify-items-start":"justify-items:start","justify-items-end":"justify-items:end","justify-items-center":"justify-items:center","justify-items-stretch":"justify-items:stretch","justify-self-auto":"justify-self:auto","justify-self-start":"justify-self:start","justify-self-end":"justify-self:end","justify-self-center":"justify-self:center","justify-self-stretch":"justify-self:stretch","content-normal":"align-content:normal","content-center":"align-content:center","content-start":"align-content:flex-start","content-end":"align-content:flex-end","content-between":"align-content:space-between","content-around":"align-content:space-around","content-evenly":"align-content:space-evenly","content-baseline":"align-content:baseline","content-stretch":"align-content:stretch","items-start":"align-items:flex-start","items-end":"align-items:flex-end","items-center":"align-items:center","items-baseline":"align-items:baseline","items-stretch":"align-items:stretch","self-auto":"align-self:auto","self-start":"align-self:flex-start","self-end":"align-self:flex-end","self-center":"align-self:center","self-stretch":"align-self:stretch","self-baseline":"align-self:baseline","place-content-center":"place-content:center","place-content-start":"place-content:start","place-content-end":"place-content:end","place-content-between":"place-content:space-between","place-content-around":"place-content:space-around","place-content-evenly":"place-content:space-evenly","place-content-baseline":"place-content:baseline","place-content-stretch":"place-content:stretch","place-items-start":"place-items:start","place-items-end":"place-items:end","place-items-center":"place-items:center","place-items-baseline":"place-items:baseline","place-items-stretch":"place-items:stretch","place-self-auto":"place-self:auto","place-self-start":"place-self:start","place-self-end":"place-self:end","place-self-center":"place-self:center","place-self-stretch":"place-self:stretch","overflow-auto":"overflow:auto","overflow-hidden":"overflow:hidden","overflow-clip":"overflow:clip","overflow-visible":"overflow:visible","overflow-scroll":"overflow:scroll","overflow-x-auto":"overflow-x:auto","overflow-y-auto":"overflow-y:auto","overflow-x-hidden":"overflow-x:hidden","overflow-y-hidden":"overflow-y:hidden","overflow-x-clip":"overflow-x:clip","overflow-y-clip":"overflow-y:clip","overflow-x-visible":"overflow-x:visible","overflow-y-visible":"overflow-y:visible","overflow-x-scroll":"overflow-x:scroll","overflow-y-scroll":"overflow-y:scroll","overscroll-auto":"overscroll-behavior:auto","overscroll-contain":"overscroll-behavior:contain","overscroll-none":"overscroll-behavior:none","overscroll-x-auto":"overscroll-behavior-x:auto","overscroll-x-contain":"overscroll-behavior-x:contain","overscroll-x-none":"overscroll-behavior-x:none","overscroll-y-auto":"overscroll-behavior-y:auto","overscroll-y-contain":"overscroll-behavior-y:contain","overscroll-y-none":"overscroll-behavior-y:none","scroll-auto":"scroll-behavior:auto","scroll-smooth":"scroll-behavior:smooth",truncate:"overflow:hidden;text-overflow:ellipsis;white-space:nowrap","text-ellipsis":"text-overflow:ellipsis","text-clip":"text-overflow:clip","text-left":"text-align:left","text-center":"text-align:center","text-right":"text-align:right","text-justify":"text-align:justify","text-start":"text-align:start","text-end":"text-align:end","text-wrap":"text-wrap:wrap","text-nowrap":"text-wrap:nowrap","text-balance":"text-wrap:balance","text-pretty":"text-wrap:pretty",uppercase:"text-transform:uppercase",lowercase:"text-transform:lowercase",capitalize:"text-transform:capitalize","normal-case":"text-transform:none",italic:"font-style:italic","not-italic":"font-style:normal",underline:"text-decoration-line:underline",overline:"text-decoration-line:overline","line-through":"text-decoration-line:line-through","no-underline":"text-decoration-line:none","decoration-solid":"text-decoration-style:solid","decoration-double":"text-decoration-style:double","decoration-dotted":"text-decoration-style:dotted","decoration-dashed":"text-decoration-style:dashed","decoration-wavy":"text-decoration-style:wavy","underline-offset-auto":"text-underline-offset:auto",antialiased:"-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale","subpixel-antialiased":"-webkit-font-smoothing:auto;-moz-osx-font-smoothing:auto","normal-nums":"font-variant-numeric:normal",ordinal:"font-variant-numeric:ordinal","slashed-zero":"font-variant-numeric:slashed-zero","lining-nums":"font-variant-numeric:lining-nums","oldstyle-nums":"font-variant-numeric:oldstyle-nums","proportional-nums":"font-variant-numeric:proportional-nums","tabular-nums":"font-variant-numeric:tabular-nums","diagonal-fractions":"font-variant-numeric:diagonal-fractions","stacked-fractions":"font-variant-numeric:stacked-fractions","whitespace-normal":"white-space:normal","whitespace-nowrap":"white-space:nowrap","whitespace-pre":"white-space:pre","whitespace-pre-line":"white-space:pre-line","whitespace-pre-wrap":"white-space:pre-wrap","whitespace-break-spaces":"white-space:break-spaces","break-normal":"overflow-wrap:normal;word-break:normal","break-words":"overflow-wrap:break-word","break-all":"word-break:break-all","break-keep":"word-break:keep-all","break-inside-avoid":"break-inside:avoid","hyphens-none":"hyphens:none","hyphens-manual":"hyphens:manual","hyphens-auto":"hyphens:auto","align-baseline":"vertical-align:baseline","align-top":"vertical-align:top","align-middle":"vertical-align:middle","align-bottom":"vertical-align:bottom","align-text-top":"vertical-align:text-top","align-text-bottom":"vertical-align:text-bottom","align-sub":"vertical-align:sub","align-super":"vertical-align:super","list-none":"list-style-type:none","list-disc":"list-style-type:disc","list-decimal":"list-style-type:decimal","list-inside":"list-style-position:inside","list-outside":"list-style-position:outside","line-clamp-none":"overflow:visible;display:block;-webkit-box-orient:horizontal;-webkit-line-clamp:none","bg-fixed":"background-attachment:fixed","bg-local":"background-attachment:local","bg-scroll":"background-attachment:scroll","bg-auto":"background-size:auto","bg-cover":"background-size:cover","bg-contain":"background-size:contain","bg-center":"background-position:center","bg-top":"background-position:top","bg-bottom":"background-position:bottom","bg-left":"background-position:left","bg-right":"background-position:right","bg-left-top":"background-position:left top","bg-left-bottom":"background-position:left bottom","bg-right-top":"background-position:right top","bg-right-bottom":"background-position:right bottom","bg-repeat":"background-repeat:repeat","bg-no-repeat":"background-repeat:no-repeat","bg-repeat-x":"background-repeat:repeat-x","bg-repeat-y":"background-repeat:repeat-y","bg-repeat-round":"background-repeat:round","bg-repeat-space":"background-repeat:space","bg-clip-border":"background-clip:border-box","bg-clip-padding":"background-clip:padding-box","bg-clip-content":"background-clip:content-box","bg-clip-text":"background-clip:text","bg-origin-border":"background-origin:border-box","bg-origin-padding":"background-origin:padding-box","bg-origin-content":"background-origin:content-box","bg-none":"background-image:none","bg-gradient-to-t":"background-image:linear-gradient(to top, var(--tw-gradient-stops))","bg-gradient-to-tr":"background-image:linear-gradient(to top right, var(--tw-gradient-stops))","bg-gradient-to-r":"background-image:linear-gradient(to right, var(--tw-gradient-stops))","bg-gradient-to-br":"background-image:linear-gradient(to bottom right, var(--tw-gradient-stops))","bg-gradient-to-b":"background-image:linear-gradient(to bottom, var(--tw-gradient-stops))","bg-gradient-to-bl":"background-image:linear-gradient(to bottom left, var(--tw-gradient-stops))","bg-gradient-to-l":"background-image:linear-gradient(to left, var(--tw-gradient-stops))","bg-gradient-to-tl":"background-image:linear-gradient(to top left, var(--tw-gradient-stops))","bg-linear-to-t":"background-image:linear-gradient(to top, var(--tw-gradient-stops))","bg-linear-to-tr":"background-image:linear-gradient(to top right, var(--tw-gradient-stops))","bg-linear-to-r":"background-image:linear-gradient(to right, var(--tw-gradient-stops))","bg-linear-to-br":"background-image:linear-gradient(to bottom right, var(--tw-gradient-stops))","bg-linear-to-b":"background-image:linear-gradient(to bottom, var(--tw-gradient-stops))","bg-linear-to-bl":"background-image:linear-gradient(to bottom left, var(--tw-gradient-stops))","bg-linear-to-l":"background-image:linear-gradient(to left, var(--tw-gradient-stops))","bg-linear-to-tl":"background-image:linear-gradient(to top left, var(--tw-gradient-stops))","border-solid":"border-style:solid","border-dashed":"border-style:dashed","border-dotted":"border-style:dotted","border-double":"border-style:double","border-hidden":"border-style:hidden","border-none":"border-style:none","border-collapse":"border-collapse:collapse","border-separate":"border-collapse:separate","table-auto":"table-layout:auto","table-fixed":"table-layout:fixed","caption-top":"caption-side:top","caption-bottom":"caption-side:bottom","outline-none":"outline:2px solid transparent;outline-offset:2px",outline:"outline-style:solid","outline-dashed":"outline-style:dashed","outline-dotted":"outline-style:dotted","outline-double":"outline-style:double","object-contain":"object-fit:contain","object-cover":"object-fit:cover","object-fill":"object-fit:fill","object-none":"object-fit:none","object-scale-down":"object-fit:scale-down","object-bottom":"object-position:bottom","object-center":"object-position:center","object-left":"object-position:left","object-left-bottom":"object-position:left bottom","object-left-top":"object-position:left top","object-right":"object-position:right","object-right-bottom":"object-position:right bottom","object-right-top":"object-position:right top","object-top":"object-position:top","aspect-auto":"aspect-ratio:auto","aspect-square":"aspect-ratio:1 / 1","aspect-video":"aspect-ratio:16 / 9","transition-none":"transition-property:none",grayscale:"filter:grayscale(100%)","grayscale-0":"filter:grayscale(0)",invert:"filter:invert(100%)","invert-0":"filter:invert(0)",sepia:"filter:sepia(100%)","sepia-0":"filter:sepia(0)","filter-none":"filter:none","backdrop-grayscale":"backdrop-filter:grayscale(100%)","backdrop-invert":"backdrop-filter:invert(100%)","backdrop-filter-none":"backdrop-filter:none","transform-none":"transform:none;translate:none;rotate:none;scale:none","transform-gpu":"transform:translateZ(0)","origin-center":"transform-origin:center","origin-top":"transform-origin:top","origin-top-right":"transform-origin:top right","origin-right":"transform-origin:right","origin-bottom-right":"transform-origin:bottom right","origin-bottom":"transform-origin:bottom","origin-bottom-left":"transform-origin:bottom left","origin-left":"transform-origin:left","origin-top-left":"transform-origin:top left","select-none":"user-select:none","select-text":"user-select:text","select-all":"user-select:all","select-auto":"user-select:auto","pointer-events-none":"pointer-events:none","pointer-events-auto":"pointer-events:auto",resize:"resize:both","resize-none":"resize:none","resize-x":"resize:horizontal","resize-y":"resize:vertical","touch-auto":"touch-action:auto","touch-none":"touch-action:none","touch-pan-x":"touch-action:pan-x","touch-pan-y":"touch-action:pan-y","touch-manipulation":"touch-action:manipulation","will-change-auto":"will-change:auto","will-change-scroll":"will-change:scroll-position","will-change-contents":"will-change:contents","will-change-transform":"will-change:transform","appearance-none":"appearance:none","appearance-auto":"appearance:auto","content-none":"content:none","fill-none":"fill:none","stroke-none":"stroke:none"},Yg=new Set(["auto","default","pointer","wait","text","move","help","not-allowed","none","context-menu","progress","cell","crosshair","vertical-text","alias","copy","no-drop","grab","grabbing","all-scroll","col-resize","row-resize","n-resize","e-resize","s-resize","w-resize","ne-resize","nw-resize","se-resize","sw-resize","ew-resize","ns-resize","nesw-resize","nwse-resize","zoom-in","zoom-out"]),Zn=e=>Array.isArray(e)?e.join(","):e,vt=(e,t)=>{let s=Zn(t);return e.map(n=>`${n}:${s}`)},wt=" > :not([hidden]) ~ :not([hidden])",Gg={spin:["spin 1s linear infinite","@keyframes spin{to{transform:rotate(360deg)}}"],ping:["ping 1s cubic-bezier(0, 0, 0.2, 1) infinite","@keyframes ping{75%,100%{transform:scale(2);opacity:0}}"],pulse:["pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite","@keyframes pulse{50%{opacity:.5}}"],bounce:["bounce 1s infinite","@keyframes bounce{0%,100%{transform:translateY(-25%);animation-timing-function:cubic-bezier(0.8,0,1,1)}50%{transform:none;animation-timing-function:cubic-bezier(0,0,0.2,1)}}"]},Xg={DEFAULT:"color, background-color, border-color, text-decoration-color, fill, stroke, opacity, box-shadow, transform, filter, backdrop-filter",all:"all",colors:"color, background-color, border-color, text-decoration-color, fill, stroke",opacity:"opacity",shadow:"box-shadow",transform:"transform, translate, rotate, scale"},fr=class{constructor(t,s){this.prefix=t,this.fn=s,this.order=0}},E=(e,t)=>new fr(e,t),Ep=e=>{let t=(m,f)=>h=>{if(h.negative&&!f.negative)return null;let b=Ye(h.restBase,e.spacing,f);return b===null?null:vt(m,h.negative?Ue(b):b)},s=(m,f)=>h=>{if(h.negative)return null;let b=Jn(h.restStem,h.modifier,e.colors,f);return b===null?null:vt(m,b)},n=(m,f,h,b)=>x=>{if(x.negative&&!h.negative)return null;let v=x.restBase===""?"DEFAULT":x.restBase,g=bs(v,f,b);return g===null?null:x.negative?typeof g=="string"?vt(m,Ue(g)):null:vt(m,g)},i=(m,f,h)=>[E(m,t([f],h)),E(`${m}x`,t([`${f}-left`,`${f}-right`],h)),E(`${m}y`,t([`${f}-top`,`${f}-bottom`],h)),E(`${m}t`,t([`${f}-top`],h)),E(`${m}r`,t([`${f}-right`],h)),E(`${m}b`,t([`${f}-bottom`],h)),E(`${m}l`,t([`${f}-left`],h))],o=m=>f=>{if(f.negative)return null;if(f.restBase==="")return vt(m,"1px");if(/^\d+(?:\.\d+)?$/.test(f.restBase))return vt(m,`${f.restBase}px`);let h=Q(f.restBase);return h&&(h.type==="length"||h.type==="line-width"||h.type===null&&Ut(h.value))?vt(m,h.value):null},r=(m,f,h)=>b=>{if(b.negative)return null;let x=h?Ht(b.restBase):Ce(b.restBase);return x===null?null:[`${m}:${f}(${x})`]},c=(m,f)=>h=>{let b=null;if(/^\d+(?:\.\d+)?$/.test(h.restBase))b=`${h.restBase}deg`;else{let x=Q(h.restBase);x&&(x.type===null||x.type==="angle")&&(b=x.value)}return b===null?null:(h.negative&&(b=Ue(b)),f?[`${m}:${f}(${b})`]:[`${m}:${b}`])},d=m=>{let f=e.fontSize[m.restStem];if(f!==void 0){let b=Array.isArray(f)?f[0]:f,x=Array.isArray(f)?f[1]??null:null,g=(m.modifier!==null?Ye(m.modifier,e.spacing):null)??x;return g?[`font-size:${b}`,`line-height:${g}`]:[`font-size:${b}`]}let h=Q(m.restBase);return h&&(h.type==="length"||h.type==="absolute-size"||h.type==="relative-size"||h.type===null&&Ut(h.value))?[`font-size:${h.value}`]:null},u=m=>f=>{if(f.negative)return null;let h=Jn(f.restStem,f.modifier,e.colors);return h===null?null:m==="from"?[`--tw-gradient-from:${h}`,"--tw-gradient-stops:var(--tw-gradient-from), var(--tw-gradient-to, transparent)"]:m==="via"?[`--tw-gradient-stops:var(--tw-gradient-from, transparent), ${h}, var(--tw-gradient-to, transparent)`]:[`--tw-gradient-to:${h}`]},p=[E("inset",t(["inset"],{negative:!0,keywords:{auto:"auto",full:"100%"}})),E("inset-x",t(["left","right"],{negative:!0,keywords:{auto:"auto",full:"100%"}})),E("inset-y",t(["top","bottom"],{negative:!0,keywords:{auto:"auto",full:"100%"}})),E("top",t(["top"],{negative:!0,keywords:{auto:"auto",full:"100%"}})),E("right",t(["right"],{negative:!0,keywords:{auto:"auto",full:"100%"}})),E("bottom",t(["bottom"],{negative:!0,keywords:{auto:"auto",full:"100%"}})),E("left",t(["left"],{negative:!0,keywords:{auto:"auto",full:"100%"}})),E("z",m=>{let f=Ce(m.restBase,{keywords:{auto:"auto",...e.zIndex}});return f===null?null:[`z-index:${m.negative?Ue(f):f}`]}),E("order",m=>{let f=Ce(m.restBase,{keywords:{first:"-9999",last:"9999",none:"0"}});return f===null?null:[`order:${m.negative?Ue(f):f}`]}),E("basis",t(["flex-basis"],{keywords:{auto:"auto",full:"100%"}})),E("flex",m=>{let f=Q(m.restBase);return f?[`flex:${f.value}`]:null}),E("grow",m=>{let f=Ce(m.restBase);return f===null?null:[`flex-grow:${f}`]}),E("shrink",m=>{let f=Ce(m.restBase);return f===null?null:[`flex-shrink:${f}`]}),E("grid-cols",m=>{if(m.restBase==="none")return["grid-template-columns:none"];if(/^\d+$/.test(m.restBase))return[`grid-template-columns:repeat(${m.restBase}, minmax(0, 1fr))`];let f=Q(m.restBase);return f?[`grid-template-columns:${f.value}`]:null}),E("grid-rows",m=>{if(m.restBase==="none")return["grid-template-rows:none"];if(/^\d+$/.test(m.restBase))return[`grid-template-rows:repeat(${m.restBase}, minmax(0, 1fr))`];let f=Q(m.restBase);return f?[`grid-template-rows:${f.value}`]:null}),E("col-span",m=>m.restBase==="full"?["grid-column:1 / -1"]:/^\d+$/.test(m.restBase)?[`grid-column:span ${m.restBase} / span ${m.restBase}`]:null),E("col-start",m=>{let f=Ce(m.restBase,{keywords:{auto:"auto"}});return f===null?null:[`grid-column-start:${f}`]}),E("col-end",m=>{let f=Ce(m.restBase,{keywords:{auto:"auto"}});return f===null?null:[`grid-column-end:${f}`]}),E("col",m=>{if(m.restBase==="auto")return["grid-column:auto"];let f=Q(m.restBase);return f?[`grid-column:${f.value}`]:null}),E("row-span",m=>m.restBase==="full"?["grid-row:1 / -1"]:/^\d+$/.test(m.restBase)?[`grid-row:span ${m.restBase} / span ${m.restBase}`]:null),E("row-start",m=>{let f=Ce(m.restBase,{keywords:{auto:"auto"}});return f===null?null:[`grid-row-start:${f}`]}),E("row-end",m=>{let f=Ce(m.restBase,{keywords:{auto:"auto"}});return f===null?null:[`grid-row-end:${f}`]}),E("row",m=>{if(m.restBase==="auto")return["grid-row:auto"];let f=Q(m.restBase);return f?[`grid-row:${f.value}`]:null}),E("gap",t(["gap"],{})),E("gap-x",t(["column-gap"],{})),E("gap-y",t(["row-gap"],{})),E("space-x",m=>{let f=Ye(m.restBase,e.spacing);return f===null?null:{decls:[`margin-left:${m.negative?Ue(f):f}`],childSelector:wt,keyframes:null}}),E("space-y",m=>{let f=Ye(m.restBase,e.spacing);return f===null?null:{decls:[`margin-top:${m.negative?Ue(f):f}`],childSelector:wt,keyframes:null}}),E("divide-x",m=>m.restBase===""?{decls:["border-left-width:1px"],childSelector:wt,keyframes:null}:/^\d+$/.test(m.restBase)?{decls:[`border-left-width:${m.restBase}px`],childSelector:wt,keyframes:null}:null),E("divide-y",m=>m.restBase===""?{decls:["border-top-width:1px"],childSelector:wt,keyframes:null}:/^\d+$/.test(m.restBase)?{decls:[`border-top-width:${m.restBase}px`],childSelector:wt,keyframes:null}:null),E("divide",m=>{let f=Jn(m.restStem,m.modifier,e.colors,e.borderColor);return f===null?null:{decls:[`border-color:${f}`],childSelector:wt,keyframes:null}}),E("columns",m=>{let f=Ce(m.restBase,{keywords:{auto:"auto"}});return f===null?null:[`columns:${f}`]})],w=[];for(let m of p)w.push(m);for(let m of i("p","padding",{}))w.push(m);for(let m of i("m","margin",{negative:!0,keywords:{auto:"auto"}}))w.push(m);let y=[E("w",t(["width"],{keywords:{auto:"auto",full:"100%",screen:"100vw",svw:"100svw",lvw:"100lvw",dvw:"100dvw",min:"min-content",max:"max-content",fit:"fit-content"}})),E("h",t(["height"],{keywords:{auto:"auto",full:"100%",screen:"100vh",svh:"100svh",lvh:"100lvh",dvh:"100dvh",min:"min-content",max:"max-content",fit:"fit-content"}})),E("size",t(["width","height"],{keywords:{auto:"auto",full:"100%",min:"min-content",max:"max-content",fit:"fit-content"}})),E("min-w",t(["min-width"],{keywords:{full:"100%",min:"min-content",max:"max-content",fit:"fit-content"}})),E("min-h",t(["min-height"],{keywords:{full:"100%",screen:"100vh",svh:"100svh",lvh:"100lvh",dvh:"100dvh",min:"min-content",max:"max-content",fit:"fit-content"}})),E("max-w",m=>{if(m.negative)return null;let f=/^screen-(.+)$/.exec(m.restBase);if(f&&e.screens[f[1]])return[`max-width:${e.screens[f[1]]}`];let h=e.maxWidth[m.restBase];if(h!==void 0)return[`max-width:${h}`];let b=Ye(m.restBase,e.spacing,{keywords:{full:"100%",min:"min-content",max:"max-content",fit:"fit-content"}});return b===null?null:[`max-width:${b}`]}),E("max-h",t(["max-height"],{keywords:{none:"none",full:"100%",screen:"100vh",svh:"100svh",lvh:"100lvh",dvh:"100dvh",min:"min-content",max:"max-content",fit:"fit-content"}})),E("text",d),E("text",s(["color"],e.textColor)),E("font",n(["font-weight"],e.fontWeight,{},(m,f)=>f==="number"||f===null&&/^\d+$/.test(m)?m:null)),E("font",n(["font-family"],e.fontFamily,{},(m,f)=>f==="family-name"||f==="generic-name"||f===null?m:null)),E("leading",m=>{let f=e.lineHeight[m.restBase];if(f!==void 0)return[`line-height:${f}`];let h=Ye(m.restBase,e.spacing,{fractions:!1});return h===null?null:[`line-height:${h}`]}),E("tracking",n(["letter-spacing"],e.letterSpacing,{negative:!0},null)),E("line-clamp",m=>{let f=Ce(m.restBase);return f===null?null:["overflow:hidden","display:-webkit-box","-webkit-box-orient:vertical",`-webkit-line-clamp:${f}`]}),E("indent",t(["text-indent"],{negative:!0})),E("decoration",s(["text-decoration-color"],{})),E("decoration",m=>{if(m.restBase==="auto")return["text-decoration-thickness:auto"];if(m.restBase==="from-font")return["text-decoration-thickness:from-font"];if(/^\d+$/.test(m.restBase))return[`text-decoration-thickness:${m.restBase}px`];let f=Q(m.restBase);return f&&(f.type==="length"||f.type===null&&Ut(f.value))?[`text-decoration-thickness:${f.value}`]:null}),E("underline-offset",m=>{if(/^\d+$/.test(m.restBase))return[`text-underline-offset:${m.restBase}px`];let f=Q(m.restBase);return f?[`text-underline-offset:${f.value}`]:null}),E("bg",s(["background-color"],e.backgroundColor)),E("bg",m=>{let f=Q(m.restBase);return f?f.type==="url"||f.type==="image"||/^url\(/.test(f.value)?[`background-image:${f.value}`]:f.type==="length"||f.type==="size"?[`background-size:${f.value}`]:f.type==="position"?[`background-position:${f.value}`]:null:null}),E("from",u("from")),E("via",u("via")),E("to",u("to")),E("border",o(["border-width"])),E("border",s(["border-color"],e.borderColor)),E("border-x",o(["border-left-width","border-right-width"])),E("border-x",s(["border-left-color","border-right-color"],e.borderColor)),E("border-y",o(["border-top-width","border-bottom-width"])),E("border-y",s(["border-top-color","border-bottom-color"],e.borderColor)),E("border-t",o(["border-top-width"])),E("border-t",s(["border-top-color"],e.borderColor)),E("border-r",o(["border-right-width"])),E("border-r",s(["border-right-color"],e.borderColor)),E("border-b",o(["border-bottom-width"])),E("border-b",s(["border-bottom-color"],e.borderColor)),E("border-l",o(["border-left-width"])),E("border-l",s(["border-left-color"],e.borderColor)),E("border-spacing",t(["border-spacing"],{})),E("rounded",n(["border-radius"],e.borderRadius,{},null)),E("rounded-t",n(["border-top-left-radius","border-top-right-radius"],e.borderRadius,{},null)),E("rounded-r",n(["border-top-right-radius","border-bottom-right-radius"],e.borderRadius,{},null)),E("rounded-b",n(["border-bottom-right-radius","border-bottom-left-radius"],e.borderRadius,{},null)),E("rounded-l",n(["border-top-left-radius","border-bottom-left-radius"],e.borderRadius,{},null)),E("rounded-tl",n(["border-top-left-radius"],e.borderRadius,{},null)),E("rounded-tr",n(["border-top-right-radius"],e.borderRadius,{},null)),E("rounded-br",n(["border-bottom-right-radius"],e.borderRadius,{},null)),E("rounded-bl",n(["border-bottom-left-radius"],e.borderRadius,{},null)),E("outline",m=>{if(/^\d+$/.test(m.restBase))return[`outline-width:${m.restBase}px`];let f=Q(m.restBase);return f&&(f.type==="length"||f.type===null&&Ut(f.value))?[`outline-width:${f.value}`]:null}),E("outline",s(["outline-color"],{})),E("outline-offset",m=>{let f=null;if(/^\d+$/.test(m.restBase))f=`${m.restBase}px`;else{let h=Q(m.restBase);h&&(f=h.value)}return f===null?null:[`outline-offset:${m.negative?Ue(f):f}`]}),E("shadow",n(["box-shadow"],e.boxShadow,{},(m,f)=>f===null||f==="shadow"?m:null)),E("ring",m=>{let f=null;return m.restBase===""?f="3px":/^\d+$/.test(m.restBase)&&(f=`${m.restBase}px`),f===null?null:[`box-shadow:0 0 0 ${f} var(--tw-ring-color, rgb(59 130 246 / 0.5))`]}),E("ring",s(["--tw-ring-color"],{})),E("opacity",m=>{let f=Ht(m.restBase);return f===null?null:[`opacity:${f}`]}),E("blur",m=>{let f=bs(m.restBase===""?"DEFAULT":m.restBase,e.blur,null);return f===null?null:[`filter:blur(${Zn(f)})`]}),E("brightness",r("filter","brightness",!0)),E("contrast",r("filter","contrast",!0)),E("saturate",r("filter","saturate",!0)),E("hue-rotate",c("filter","hue-rotate")),E("drop-shadow",m=>{let f=bs(m.restBase===""?"DEFAULT":m.restBase,e.dropShadow,null);return f===null?null:[`filter:drop-shadow(${Zn(f)})`]}),E("backdrop-blur",m=>{let f=bs(m.restBase===""?"DEFAULT":m.restBase,e.blur,null);return f===null?null:[`backdrop-filter:blur(${Zn(f)})`]}),E("backdrop-brightness",r("backdrop-filter","brightness",!0)),E("backdrop-contrast",r("backdrop-filter","contrast",!0)),E("backdrop-saturate",r("backdrop-filter","saturate",!0)),E("backdrop-opacity",r("backdrop-filter","opacity",!0)),E("transition",m=>{let f=Xg[m.restBase===""?"DEFAULT":m.restBase];if(f===void 0){let h=Q(m.restBase);return h?[`transition-property:${h.value}`,`transition-timing-function:${e.transitionTimingFunction.DEFAULT}`,"transition-duration:150ms"]:null}return[`transition-property:${f}`,`transition-timing-function:${e.transitionTimingFunction.DEFAULT}`,"transition-duration:150ms"]}),E("duration",m=>{if(/^\d+$/.test(m.restBase))return[`transition-duration:${m.restBase}ms`];let f=Q(m.restBase);return f?[`transition-duration:${f.value}`]:null}),E("delay",m=>{if(/^\d+$/.test(m.restBase))return[`transition-delay:${m.restBase}ms`];let f=Q(m.restBase);return f?[`transition-delay:${f.value}`]:null}),E("ease",n(["transition-timing-function"],e.transitionTimingFunction,{},null)),E("animate",m=>{if(m.restBase==="none")return["animation:none"];let f=Gg[m.restBase];if(f)return{decls:[`animation:${f[0]}`],childSelector:null,keyframes:f[1]};let h=Q(m.restBase);return h?[`animation:${h.value}`]:null}),E("translate-x",m=>{let f=Ye(m.restBase,e.spacing,{keywords:{full:"100%"}});return f===null?null:[`--tw-translate-x:${m.negative?Ue(f):f}`,"translate:var(--tw-translate-x, 0) var(--tw-translate-y, 0)"]}),E("translate-y",m=>{let f=Ye(m.restBase,e.spacing,{keywords:{full:"100%"}});return f===null?null:[`--tw-translate-y:${m.negative?Ue(f):f}`,"translate:var(--tw-translate-x, 0) var(--tw-translate-y, 0)"]}),E("rotate",c("rotate",null)),E("scale",m=>{let f=Ht(m.restBase);return f===null?null:[`scale:${f}`]}),E("scale-x",m=>{let f=Ht(m.restBase);return f===null?null:[`scale:${f} 1`]}),E("scale-y",m=>{let f=Ht(m.restBase);return f===null?null:[`scale:1 ${f}`]}),E("skew-x",c("transform","skewX")),E("skew-y",c("transform","skewY")),E("cursor",m=>{if(Yg.has(m.restBase))return[`cursor:${m.restBase}`];let f=Q(m.restBase);return f?[`cursor:${f.value}`]:null}),E("will-change",m=>{let f=Q(m.restBase);return f?[`will-change:${f.value}`]:null}),E("caret",s(["caret-color"],{})),E("accent",s(["accent-color"],{})),E("placeholder",s(["color"],{})),E("fill",s(["fill"],{})),E("stroke",s(["stroke"],{})),E("stroke",m=>{if(/^\d+$/.test(m.restBase))return[`stroke-width:${m.restBase}`];let f=Q(m.restBase);return f&&(f.type==="length"||f.type==="number"||f.type===null&&Ut(f.value))?[`stroke-width:${f.value}`]:null}),E("aspect",m=>{let f=Q(m.restBase);return f?[`aspect-ratio:${f.value}`]:null}),E("object",m=>{let f=Q(m.restBase);return f?[`object-position:${f.value}`]:null}),E("content",m=>{let f=Q(m.restBase);return f?[`content:${f.value}`]:null}),E("align",m=>{let f=Q(m.restBase);return f?[`vertical-align:${f.value}`]:null}),E("list",m=>{let f=Q(m.restBase);return f?[`list-style-type:${f.value}`]:null})];for(let m of y)w.push(m);let $=new Map,T=0;for(let[m,f]of Object.entries(Kg))$.set(m,{decls:f.split(";"),childSelector:null,keyframes:null,order:T++});for(let m of w)m.order=T++;let S=m=>{let f=/^\[(--[\w-]+|[a-z-]+):(.+)\]$/.exec(m);return f?{decls:[`${f[1]}:${f[2].replace(/_/g," ")}`],childSelector:null,keyframes:null,order:T}:null};return{match:m=>{if(!m.negative&&!m.modifier){let f=$.get(m.base);if(f)return f}for(let f of w){let h=null;if(m.base===f.prefix?h="":m.base.startsWith(`${f.prefix}-`)&&(h=m.base.slice(f.prefix.length+1)),h===null)continue;let b=m.stem===f.prefix?"":m.stem.startsWith(`${f.prefix}-`)?m.stem.slice(f.prefix.length+1):h,x=f.fn({raw:m.raw,variants:m.variants,important:m.important,negative:m.negative,base:m.base,stem:m.stem,modifier:m.modifier,restBase:h,restStem:b});if(x!==null)return Array.isArray(x)?{decls:x,childSelector:null,keyframes:null,order:f.order}:{decls:x.decls,childSelector:x.childSelector,keyframes:x.keyframes,order:f.order}}return m.base.startsWith("[")?S(m.base):null}}};var hr=e=>{let t="";for(let s=0;s<e.length;s++){let n=e[s];s===0&&/\d/.test(n)?t+=`\\3${n} `:/[a-zA-Z0-9_-]/.test(n)?t+=n:t+=`\\${n}`}return t},ei={hover:":hover",focus:":focus","focus-within":":focus-within","focus-visible":":focus-visible",active:":active",visited:":visited",target:":target",first:":first-child",last:":last-child",only:":only-child",odd:":nth-child(odd)",even:":nth-child(even)","first-of-type":":first-of-type","last-of-type":":last-of-type","only-of-type":":only-of-type",empty:":empty",disabled:":disabled",enabled:":enabled",checked:":checked",indeterminate:":indeterminate",default:":default",required:":required",optional:":optional",valid:":valid",invalid:":invalid","in-range":":in-range","out-of-range":":out-of-range","placeholder-shown":":placeholder-shown",autofill:":autofill","read-only":":read-only",open:"[open]"},Ip={before:"::before",after:"::after",placeholder:"::placeholder",file:"::file-selector-button",marker:"::marker",selection:"::selection","first-line":"::first-line","first-letter":"::first-letter",backdrop:"::backdrop"},Ap={print:["print",3e5],"motion-reduce":["(prefers-reduced-motion: reduce)",31e4],"motion-safe":["(prefers-reduced-motion: no-preference)",31e4],portrait:["(orientation: portrait)",32e4],landscape:["(orientation: landscape)",32e4],"contrast-more":["(prefers-contrast: more)",33e4],"contrast-less":["(prefers-contrast: less)",33e4]},Pp=e=>{let t=s=>parseInt(e[s]??"",10)||0;return(s,n)=>{let i=[],o="",r=[],c=0;for(let p of s){if(ei[p]!==void 0){o+=ei[p];continue}if(Ip[p]!==void 0){o+=Ip[p];continue}if(e[p]!==void 0){r.push(`(min-width: ${e[p]})`),c=Math.max(c,t(p));continue}if(p.startsWith("max-")&&e[p.slice(4)]!==void 0){let w=p.slice(4);r.push(`(max-width: ${parseInt(e[w]??"",10)-.02}px)`),c=Math.max(c,1e5+(1e5-t(w)));continue}if(Ap[p]!==void 0){let[w,y]=Ap[p];r.push(w),c=Math.max(c,y);continue}if(p==="dark"){i.push(":root.dark");continue}if(p==="ltr"||p==="rtl"){i.push(`[dir="${p}"]`);continue}if(p.startsWith("group-")){let w=ei[p.slice(6)];if(w===void 0)return null;i.push(`.group${w}`);continue}if(p.startsWith("peer-")){let w=ei[p.slice(5)];if(w===void 0)return null;i.push(`.peer${w} ~`);continue}if(p.startsWith("aria-")){let w=p.slice(5);w.startsWith("[")&&w.endsWith("]")?o+=`[aria-${Bt(w.slice(1,-1))}]`:o+=`[aria-${w}="true"]`;continue}if(p.startsWith("data-")){let w=p.slice(5);w.startsWith("[")&&w.endsWith("]")?o+=`[data-${Bt(w.slice(1,-1))}]`:o+=`[data-${w}]`;continue}if(p.startsWith("[")&&p.endsWith("]")){let w=Bt(p.slice(1,-1));if(!w.includes("&"))return null;let y=`.${hr(n)}${o}`,$=w.replaceAll("&",y);return{selector:i.length?`${i.join(" ")} ${$}`:$,medias:r,weight:c}}return null}let d=`.${hr(n)}${o}`;return{selector:i.length?`${i.join(" ")} ${d}`:d,medias:r,weight:c}}};var ti=e=>{let t=new Map,s=new Set;for(let o of e){o.keyframes&&s.add(o.keyframes);let r=o.medias.join(" and "),c=t.get(r);c||t.set(r,c={weight:o.weight,rules:[]}),c.weight=Math.max(c.weight,o.weight),c.rules.push(o)}let n=Array.from(t.entries()).sort((o,r)=>o[0]===""?-1:r[0]===""?1:o[1].weight-r[1].weight||(o[0]<r[0]?-1:1)),i=[...Array.from(s).sort()];for(let[o,r]of n){r.rules.sort((d,u)=>d.order-u.order||(d.cls<u.cls?-1:d.cls>u.cls?1:0));let c=r.rules.map(d=>{let u=d.important?d.decls.map(p=>`${p} !important`).join(";"):d.decls.join(";");return`${d.selector}{${u}}`});o===""?i.push(...c):i.push(`@media ${o}{${c.join("")}}`)}return i.join(`
`)};var Qg=/^(?:#|rgba?\(|hsla?\(|oklch\(|oklab\(|color-mix\(|var\()/i,si=e=>typeof e=="string"&&Qg.test(e.trim()),gr=(e={})=>{let t={};for(let[s,n]of Object.entries(e?.color??{}))si(n)&&(t[s]=`var(--color-${s})`);for(let[s,n]of Object.entries(e?.text??{}))s==="color"||t[s]||!si(n)||(t[s]=`var(--text-${s})`);return t},Jg=e=>{let t={};for(let[s,n]of Object.entries(e??{}))typeof n=="string"&&/^[\d.]+(?:rem|px|em)$/.test(n.trim())&&(t[s]=`var(--text-${s})`);return t},Ge=e=>({DEFAULT:`var(--color-${e})`,lighter:`var(--color-${e}-lighter)`,light:`var(--color-${e}-light)`,dark:`var(--color-${e}-dark)`,darker:`var(--color-${e}-darker)`}),jp={default:"var(--text-color)",muted:"var(--text-muted)",inverted:"var(--color-inverse)",canvas:"var(--canvas-background)",surface:Ge("surface"),accent:Ge("accent"),inverse:Ge("inverse"),primary:Ge("primary"),secondary:Ge("secondary"),success:Ge("success"),danger:Ge("danger"),warning:Ge("warning"),info:Ge("info"),hover:"var(--color-hover)",focus:"var(--color-focus)",dim:"var(--border-color)",ide:{sidebar:"var(--ide-sidebar-background, var(--color-inverse))","sidebar-border":"var(--ide-sidebar-border, var(--color-surface))",content:"var(--ide-content-background, var(--color-inverse))"},"on-surface":"var(--color-on-surface)","on-accent":"var(--color-on-accent)","on-inverse":"var(--color-on-inverse)","on-primary":"var(--color-on-primary)","on-secondary":"var(--color-on-secondary)","on-success":"var(--color-on-success)","on-danger":"var(--color-on-danger)","on-warning":"var(--color-on-warning)","on-info":"var(--color-on-info)"},Zg={inherit:"inherit",current:"currentColor",transparent:"transparent",black:"#000",white:"#fff"},Oe={screens:{sm:"640px",md:"768px",lg:"1024px",xl:"1280px","2xl":"1536px"},colors:{...Zg,...jp},textColor:{DEFAULT:"var(--text-color)",bg:"var(--canvas-background)"},backgroundColor:{DEFAULT:"var(--canvas-background)",bg:"var(--canvas-background)"},borderColor:{DEFAULT:"var(--border-color)",bg:"var(--canvas-background)"},spacing:{px:"1px"},fontSize:{xs:["0.75rem","1rem"],sm:["0.875rem","1.25rem"],base:["1rem","1.5rem"],lg:["1.125rem","1.75rem"],xl:["1.25rem","1.75rem"],"2xl":["1.5rem","2rem"],"3xl":["1.875rem","2.25rem"],"4xl":["2.25rem","2.5rem"],"5xl":["3rem","1"],"6xl":["3.75rem","1"],"7xl":["4.5rem","1"],"8xl":["6rem","1"],"9xl":["8rem","1"]},fontWeight:{thin:"var(--font-thin, 100)",extralight:"var(--font-extralight, 200)",light:"var(--font-light, 300)",normal:"var(--font-normal, 400)",medium:"var(--font-medium, 500)",semibold:"var(--font-semibold, 600)",bold:"var(--font-bold, 700)",extrabold:"var(--font-extrabold, 800)",black:"var(--font-black, 900)"},fontFamily:{sans:'ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"',serif:'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',mono:'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace'},borderRadius:{none:"0px",xs:"0.125rem",sm:"0.25rem",DEFAULT:"0.25rem",md:"0.375rem",lg:"0.5rem",xl:"0.75rem","2xl":"1rem","3xl":"1.5rem","4xl":"2rem",full:"9999px"},boxShadow:{sm:"0 1px 2px 0 rgb(0 0 0 / 0.05)",DEFAULT:"0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)",md:"0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",lg:"0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)",xl:"0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)","2xl":"0 25px 50px -12px rgb(0 0 0 / 0.25)",inner:"inset 0 2px 4px 0 rgb(0 0 0 / 0.05)",none:"0 0 #0000"},dropShadow:{sm:"0 1px 1px rgb(0 0 0 / 0.05)",DEFAULT:"0 1px 2px rgb(0 0 0 / 0.1)",md:"0 4px 3px rgb(0 0 0 / 0.07)",lg:"0 10px 8px rgb(0 0 0 / 0.04)",xl:"0 20px 13px rgb(0 0 0 / 0.03)","2xl":"0 25px 25px rgb(0 0 0 / 0.15)",none:"0 0 #0000"},lineHeight:{none:"1",tight:"1.25",snug:"1.375",normal:"1.5",relaxed:"1.625",loose:"2"},letterSpacing:{tighter:"-0.05em",tight:"-0.025em",normal:"0em",wide:"0.025em",wider:"0.05em",widest:"0.1em"},blur:{none:"0",sm:"4px",DEFAULT:"8px",md:"12px",lg:"16px",xl:"24px","2xl":"40px","3xl":"64px"},zIndex:{auto:"auto"},maxWidth:{none:"none",xs:"20rem",sm:"24rem",md:"28rem",lg:"32rem",xl:"36rem","2xl":"42rem","3xl":"48rem","4xl":"56rem","5xl":"64rem","6xl":"72rem","7xl":"80rem",prose:"65ch"},transitionTimingFunction:{DEFAULT:"cubic-bezier(0.4, 0, 0.2, 1)",linear:"linear",in:"cubic-bezier(0.4, 0, 1, 1)",out:"cubic-bezier(0, 0, 0.2, 1)","in-out":"cubic-bezier(0.4, 0, 0.2, 1)"}},ys=(e,t,s=()=>!0)=>{let n={};for(let[i,o]of Object.entries(e??{}))typeof o=="string"&&s(i,o)&&(n[i]=`var(--${t}-${i})`);return n},eb=e=>{let t={};for(let[s,n]of Object.entries(e))typeof n=="string"&&!s.startsWith("on-")&&!e[`on-${s}`]&&(t[`on-${s}`]=`var(--color-on-${s})`);return t},tb=e=>{let t={};for(let[s,n]of Object.entries(e??{}))typeof n=="string"?t[s]=n:typeof n=="number"&&(t[s]=String(n));return t},vs=(e={},t={})=>{let s=t.palette===void 0?null:t.palette,n=gr(e),i=gr({color:e?.color}),o=s!==null?{...s,...Oe.colors}:{...Oe.colors};for(let[r,c]of Object.entries({...n,...eb(i)})){let d=o[r];o[r]=d&&typeof d=="object"?{...d,DEFAULT:c}:c}return{...Oe,screens:{...Oe.screens,...tb(e?.screens)},colors:o,spacing:{...Oe.spacing,...ys(e?.spacing,"spacing")},borderRadius:{...Oe.borderRadius,...ys(e?.radius,"radius")},boxShadow:{...Oe.boxShadow,...ys(e?.shadow,"shadow")},lineHeight:{...Oe.lineHeight,...ys(e?.leading,"leading")},fontSize:{...Oe.fontSize,...Jg(e?.text)},fontFamily:{...Oe.fontFamily,...ys(e?.font,"font",(r,c)=>r!=="google"&&r!=="size"&&!/^\d/.test(c)&&!si(c))}}};var br=`*,::before,::after{box-sizing:border-box;border-width:0;border-style:solid;border-color:var(--border-color,currentColor)}
::before,::after{--tw-content:''}`;var Rp=(e={})=>{let t=e.theme===void 0?vs():e.theme,s=e.safelist===void 0?[]:e.safelist,n=Ep(t),i=Pp(t.screens),o=new Map,r=u=>{if(o.has(u))return o.get(u)??null;let p=c(u);return o.set(u,p),p},c=u=>{let p=pr(u);if(!p)return null;let w=n.match(p);if(!w)return null;let y=i(p.variants,u);return y?{cls:u,selector:w.childSelector!==null?y.selector+w.childSelector:y.selector,medias:y.medias,weight:y.weight,decls:w.decls,order:w.order,important:p.important,keyframes:w.keyframes===null?void 0:w.keyframes}:null};return{compile:r,generate:(u=[])=>{let p=[],w=[],y=[],$=new Set;for(let T of[...s,...u]){if($.has(T))continue;$.add(T);let S=r(T);S?(p.push(T),y.push(S)):w.push(T)}return{css:ti(y),matched:p,unknown:w}},stringify:ti,theme:t}};var Op=(e,t={})=>{let s=t.doc??globalThis.document,n=t.raf??(g=>requestAnimationFrame(g)),i=t.preflight??!0,o=new Set,r=[],c=null,d=!1,u=null,p=()=>c||(c=s.querySelector("style[data-tw-runtime]"),c||(c=s.createElement("style"),c.setAttribute("data-tw-runtime",""),s.head.appendChild(c)),c),w=()=>{d=!1;let g=e.stringify(r),_=i?`${br}
${g}`:g;p().textContent=_},y=()=>{d||(d=!0,n(w))},$=g=>{if(o.has(g))return;o.add(g);let _=e.compile(g);_?(r.push(_),y()):/[:[/]/.test(g)&&/[a-z]/i.test(g)&&!/^[a-z]+\/[a-z.+-]+$/.test(g)&&console.warn(`[tw] unknown class: ${g}`)},T=g=>{for(let _ of g)$(_)},S=g=>{if(g.classList)for(let _ of g.classList)$(_)},M=g=>{if(S(g),g.querySelectorAll)for(let _ of g.querySelectorAll("[class]"))S(_)},m=g=>{for(let _ of g)if(_.type==="attributes")S(_.target);else for(let R of _.addedNodes)R.nodeType===1&&M(R)},f={subtree:!0,childList:!0,attributes:!0,attributeFilter:["class"]},h=typeof WeakSet<"u"?new WeakSet:null,b=g=>{!g||h?.has(g)||(h?.add(g),M(g),u?.observe(g,f))};return{start:()=>{typeof MutationObserver<"u"&&(u=new MutationObserver(m)),b(s.documentElement),y()},stop:()=>{u?.disconnect(),u=null},addClasses:T,flush:w,seen:o,unknown:()=>[...o].filter(g=>!e.compile(g))}};var ni=class{runtime=null;start(t){if(this.runtime!==null)return;let s=Rp({theme:vs(t)}),n=Op(s);n.start(),this.runtime=n}stop(){let t=this.runtime;this.runtime=null,t?.stop()}};await Dr(lp,{stores:new Qn,utilities:new ni});
