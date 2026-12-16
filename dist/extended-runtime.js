var q0=(u,m)=>()=>(u&&(m=u(u=0)),m);var l0={};var A0=q0(()=>{/*!
ISC License
Vendored from @ungap/custom-elements-builtin@0.6.5.

Copyright (c) 2018, Andrea Giammarchi, @WebReflection

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE
OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
PERFORMANCE OF THIS SOFTWARE.
*/(function(u,m,n){if(u.importNode.length!=1||m.get("ungap-li"))return;var f="extends";try{var b={};b[f]="li";var N=HTMLLIElement,p=function(){return Reflect.construct(N,[],p)};if(p.prototype=n.create(N.prototype),m.define("ungap-li",p,b),!/is="ungap-li"/.test(new p().outerHTML))throw b}catch(a){(function(){var L="attributeChangedCallback",M="connectedCallback",O="disconnectedCallback",r=Element.prototype,G=n.assign,k=n.create,Y=n.defineProperties,Q=n.getOwnPropertyDescriptor,Z=n.setPrototypeOf,C=m.define,h=m.get,d=m.upgrade,w=m.whenDefined,X=k(null),q=new WeakMap,F={childList:!0,subtree:!0};Reflect.ownKeys(self).filter(function(T){return typeof T=="string"&&/^HTML(?!Element)/.test(T)}).forEach(function(T){function s(){}var z=self[T];Z(s,z),(s.prototype=z.prototype).constructor=s,z={},z[T]={value:s},Y(self,z)}),new MutationObserver(P).observe(u,F),M0(Document.prototype,"importNode"),M0(Node.prototype,"cloneNode"),Y(m,{define:{value:function(T,s,z){if(T=T.toLowerCase(),z&&f in z){X[T]=G({},z,{Class:s});var I=z[f]+'[is="'+T+'"]',$=u.querySelectorAll(I);for(var H=0,U=$.length;H<U;H++)y($[H])}else C.apply(m,arguments)}},get:{value:function(T){return T in X?X[T].Class:h.call(m,T)}},upgrade:{value:function(T){var s=c(T);if(s&&!(T instanceof s.Class))x(T,s);else d.call(m,T)}},whenDefined:{value:function(T){return T in X?Promise.resolve():w.call(m,T)}}});var o=u.createElement;Y(u,{createElement:{value:function(T,s){var z=o.call(u,T);if(s&&"is"in s)z.setAttribute("is",s.is),m.upgrade(z);return z}}});var g=Q(r,"attachShadow").value,K=Q(r,"innerHTML");Y(r,{attachShadow:{value:function(){var T=g.apply(this,arguments);return new MutationObserver(P).observe(T,F),T}},innerHTML:{get:K.get,set:function(T){if(K.set.call(this,T),/\bis=("|')?[a-z0-9_-]+\1/i.test(T))A(this,y)}}});function P(T){for(var s=0,z=T.length;s<z;s++){var I=T[s],$=I.addedNodes,H=I.removedNodes;for(var U=0,S=$.length;U<S;U++)y($[U]);for(var e=0,Q0=H.length;e<Q0;e++)i(H[e])}}function t(T){for(var s=0,z=T.length;s<z;s++){var I=T[s],$=I.attributeName,H=I.oldValue,U=I.target,S=U.getAttribute($);if(L in U&&!(H==S&&S==null))U[L]($,H,U.getAttribute($),null)}}function i(T){if(T.nodeType!==1)return;var s=c(T);if(s&&T instanceof s.Class&&O in T&&q.get(T)!==O)q.set(T,O),Promise.resolve(T).then(D);A(T,i)}function c(T){var s=T.getAttribute("is");if(s){if(s=s.toLowerCase(),s in X)return X[s]}return null}function R(T){T[M]()}function D(T){T[O]()}function x(T,s){var z=s.Class,I=z.observedAttributes||[];if(Z(T,z.prototype),I.length){new MutationObserver(t).observe(T,{attributes:!0,attributeFilter:I,attributeOldValue:!0});var $=[];for(var H=0,U=I.length;H<U;H++)$.push({attributeName:I[H],oldValue:null,target:T});t($)}}function y(T){if(T.nodeType!==1)return;var s=c(T);if(s){if(!(T instanceof s.Class))x(T,s);if(M in T&&T.isConnected&&q.get(T)!==M)q.set(T,M),Promise.resolve(T).then(R)}A(T,y)}function A(T,s){for(var z=T.content,I=(z&&z.nodeType==11?z:T).querySelectorAll("[is]"),$=0,H=I.length;$<H;$++)s(I[$])}function M0(T,s){var z=T[s],I={};I[s]={value:function(){var $=z.apply(this,arguments);switch($.nodeType){case 1:case 11:A($,y)}return $}},Y(T,I)}})()}})(document,customElements,Object)});/*!
MIT License
Copyright (c) 2026 Rogie King
License: https://github.com/rogie/figui3/blob/main/LICENSE
*/var B0=new Set(["srgb","display-p3"]);var N0={srgb:[[0.4123907992659595,0.35758433938387796,0.1804807884018343],[0.21263900587151036,0.7151686787677559,0.07219231536073371],[0.01933081871559185,0.11919477979462599,0.9505321522496607]],"display-p3":[[0.4865709486482162,0.26566769316909306,0.1982172852343625],[0.2289745640697488,0.6917385218365064,0.079286914093745],[0,0.04511338185890264,1.043944368900976]]},J0={srgb:[[3.2409699419045226,-1.537383177570094,-0.4986107602930034],[-0.9692436362808796,1.8759675015077202,0.04155505740717559],[0.05563007969699366,-0.20397695888897652,1.0569715142428786]],"display-p3":[[2.493496911941425,-0.9313836179191239,-0.40271078445071684],[-0.8294889695615747,1.7626640603183465,0.023624685841943577],[0.03584583024378447,-0.07617238926804182,0.9568845240076872]]};function l(u){return B0.has(u)?u:"srgb"}function W(u,m,n){return Math.max(m,Math.min(n,Number(u)||0))}function u0(u,m){return u.map((n)=>n[0]*m[0]+n[1]*m[1]+n[2]*m[2])}function _(u){let m=u/255;return m<=0.04045?m/12.92:((m+0.055)/1.055)**2.4}function c0(u){return u<=0.0031308?12.92*u:1.055*Math.max(u,0)**0.4166666666666667-0.055}function Z0(u,m,n){return[_(u),_(m),_(n)]}function C0(u,{clip:m=!0}={}){let n=u.map((b)=>c0(b)*255),f=m?n.map((b)=>W(b,0,255)):n;return{r:Math.round(f[0]),g:Math.round(f[1]),b:Math.round(f[2])}}function s0(u,m){return u0(J0[l(m)],u)}function F0(u,m,n){let f=Math.cbrt(0.4122214708*u+0.5363325363*m+0.0514459929*n),b=Math.cbrt(0.2119034982*u+0.6806995451*m+0.1073969566*n),N=Math.cbrt(0.0883024619*u+0.2817188376*m+0.6299787005*n);return{l:0.2104542553*f+0.793617785*b-0.0040720468*N,a:1.9779984951*f-2.428592205*b+0.4505937099*N,b:0.0259040371*f+0.7827717662*b-0.808675766*N}}function i0(u,m,n){let f=u+0.3963377774*m+0.2158037573*n,b=u-0.1055613458*m-0.0638541728*n,N=u-0.0894841775*m-1.291485548*n,p=f**3,a=b**3,L=N**3;return[4.0767416621*p-3.3077115913*a+0.2309699292*L,-1.2684380046*p+2.6097574011*a-0.3413193965*L,-0.0041960863*p-0.7034186147*a+1.707614701*L]}function h0(u,m,n,f){let b=i0(u,m,n);if(l(f)==="srgb")return b;let N=u0(N0.srgb,b);return s0(N,f)}function B(u){let m=Number(u);if(!Number.isFinite(m))return 0;return(m%360+360)%360}function L0(u){let m=String(u??"").trim().replace(/^#/,"");if(m.length===3||m.length===4)m=[...m].map((n)=>n.repeat(2)).join("");if(!/^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(m))throw TypeError(`Invalid hex color: ${u}`);return{r:parseInt(m.slice(0,2),16),g:parseInt(m.slice(2,4),16),b:parseInt(m.slice(4,6),16),a:m.length===8?parseInt(m.slice(6,8),16)/255:1}}function R0(u){return _(W(u,0,255))}function O0(u){return Math.round(W(c0(Number(u)),0,1)*255)}function z0(u,m,n,{colorSpace:f="srgb"}={}){let b=Z0(u,m,n);if(l(f)==="display-p3"){let N=u0(N0["display-p3"],b);b=s0(N,"srgb")}return F0(...b)}function a0(u,m,n,{colorSpace:f="srgb",clip:b=!0}={}){return C0(h0(u,m,n,f),{clip:b})}function r0(u,m,n){let f=Math.sqrt(m*m+n*n);return{l:u,c:f,h:f<0.0000001?0:B(Math.atan2(n,m)*180/Math.PI)}}function $0(u,m,n){let f=B(n)*Math.PI/180;return{l:Number(u),a:Number(m)*Math.cos(f),b:Number(m)*Math.sin(f)}}function I0(u,m,n){let f=W(u,0,255)/255,b=W(m,0,255)/255,N=W(n,0,255)/255,p=Math.max(f,b,N),a=Math.min(f,b,N),L=p-a,M=0;if(L!==0)if(p===f)M=60*((b-N)/L%6);else if(p===b)M=60*((N-f)/L+2);else M=60*((f-b)/L+4);let O=(p+a)/2,r=L===0?0:L/(1-Math.abs(2*O-1));return{h:B(M),s:r*100,l:O*100}}function G0(u,m,n){let f=B(u),b=W(m,0,100)/100,N=W(n,0,100)/100,p=(1-Math.abs(2*N-1))*b,a=f/60,L=p*(1-Math.abs(a%2-1)),M;if(a<1)M=[p,L,0];else if(a<2)M=[L,p,0];else if(a<3)M=[0,p,L];else if(a<4)M=[0,L,p];else if(a<5)M=[L,0,p];else M=[p,0,L];let O=N-p/2;return{r:Math.round((M[0]+O)*255),g:Math.round((M[1]+O)*255),b:Math.round((M[2]+O)*255)}}function H0(u,m,n,f="shorter"){let b=B(u),p=B(m)-b;switch(f){case"longer":if(p>0&&p<180)p-=360;else if(p<0&&p>-180)p+=360;break;case"increasing":if(p<0)p+=360;break;case"decreasing":if(p>0)p-=360;break;default:if(p>180)p-=360;else if(p<-180)p+=360;break}return B(b+p*Number(n))}/*!
MIT License
Copyright (c) 2026 Rogie King
License: https://github.com/rogie/figui3/blob/main/LICENSE
*/var n0=Object.freeze([{name:"add",sizes:[24],component:24},{name:"adjust",sizes:[16,24],component:{medium:24,small:16}},{name:"angle",sizes:[24],component:24},{name:"arrow-left",sizes:[16,24],component:{medium:24,small:16}},{name:"audio",sizes:[24],component:24},{name:"back",sizes:[24],component:24},{name:"checkmark",sizes:[16,24],component:{medium:24,small:16}},{name:"chevron",sizes:[16,24],component:{medium:24,small:16}},{name:"close",sizes:[16,24],component:{medium:24,small:16}},{name:"copy",sizes:[16,24],component:{medium:24,small:16}},{name:"detach",sizes:[16,24]},{name:"download",sizes:[24],component:24},{name:"drag-handle",sizes:[16],component:16},{name:"edit",sizes:[16,24],component:{medium:24,small:16}},{name:"eyedropper",sizes:[24],component:24},{name:"forward",sizes:[24],component:24},{name:"globe",sizes:[16,24],component:{medium:24,small:16}},{name:"hidden",sizes:[16,24],component:{medium:24,small:16}},{name:"image",sizes:[24],component:24},{name:"minus",sizes:[24],component:24},{name:"moon",sizes:[24],component:24},{name:"more",sizes:[16,24],component:{medium:24,small:16}},{name:"pause",sizes:[24],component:24},{name:"play",sizes:[24],component:24},{name:"reset",sizes:[16,24],component:{medium:24,small:16}},{name:"rotate",sizes:[24],component:24},{name:"rotate3d",sizes:[24],component:24},{name:"search",sizes:[24],component:24},{name:"send",sizes:[16,24],component:{medium:24,small:16}},{name:"settings",sizes:[16,24],component:{medium:24,small:16}},{name:"sound",sizes:[16,24],component:{medium:24,small:16}},{name:"sound-off",sizes:[16,24],component:{medium:24,small:16}},{name:"spinner",sizes:[16,24]},{name:"steppers",sizes:[24],component:24},{name:"sun",sizes:[24],component:24},{name:"swap",sizes:[24],component:24},{name:"trash",sizes:[16,24],component:{medium:24,small:16}},{name:"upload",sizes:[24],component:24},{name:"variable",sizes:[14,16]},{name:"video",sizes:[16,24],component:{medium:24,small:16}},{name:"visible",sizes:[16,24],component:{medium:24,small:16}},{name:"warning",sizes:[16,24],component:{medium:24,small:16}}]),m0=(u,m)=>`--icon-${u}-${m}`,w0=Object.freeze(Object.fromEntries(n0.filter((u)=>u.component).map((u)=>{if(typeof u.component==="number")return[u.name,m0(u.component,u.name)];return[u.name,Object.freeze({medium:m0(u.component.medium,u.name),small:m0(u.component.small,u.name)})]}))),R2=Object.freeze(n0.filter((u)=>u.component&&u.sizes.includes(16)).map((u)=>u.name)),O2=Object.freeze(n0.filter((u)=>u.component&&u.sizes.includes(24)).map((u)=>u.name));var o0="http://www.w3.org/2000/svg";function b0(u,m){let n=(f)=>{if(f===null||f===void 0||f===!1)return;if(Array.isArray(f)){f.forEach(n);return}u.append(f instanceof Node?f:String(f))};return n(m),u}function T0(u,m={}){for(let[n,f]of Object.entries(m)){if(f===null||f===void 0||f===!1)continue;if(n==="className")if(u.namespaceURI==="http://www.w3.org/2000/svg")u.setAttribute("class",String(f));else u.className=String(f);else if(f===!0)u.setAttribute(n,"");else u.setAttribute(n,String(f))}return u}function g0(u,m,n){let f=document.createElement(u);return T0(f,m),b0(f,n)}function S0(u,m,n){let f=document.createElementNS("http://www.w3.org/2000/svg",u);return T0(f,m),b0(f,n)}function _0(u,m){requestAnimationFrame(()=>{if(u&&!u.isConnected)return;m()})}function V0(u,m){return u.hasAttribute(m)&&u.getAttribute(m)!=="false"}function f0(u){if(Array.isArray(u))return u.map((m)=>f0(m));if(u&&typeof u==="object")return Object.fromEntries(Object.entries(u).map(([m,n])=>[m,f0(n)]));return u}function V(u,m){if(Object.is(u,m))return!0;if(typeof u==="number"&&typeof m==="number")return Number.isFinite(u)&&Number.isFinite(m)&&Math.abs(u-m)<=Number.EPSILON*Math.max(1,Math.abs(u),Math.abs(m))*16;if(Array.isArray(u)||Array.isArray(m))return Array.isArray(u)&&Array.isArray(m)&&u.length===m.length&&u.every((n,f)=>V(n,m[f]));if(u&&m&&typeof u==="object"&&typeof m==="object"){let n=Object.keys(u).sort(),f=Object.keys(m).sort();return V(n,f)&&n.every((b)=>V(u[b],m[b]))}return!1}function E0(u,m){let n=u.closest("form");if(!n)return()=>{};let f=(b)=>{queueMicrotask(()=>{if(!b.defaultPrevented&&u.isConnected)m()})};return n.addEventListener("reset",f),()=>n.removeEventListener("reset",f)}var p0=globalThis.HTMLElement??class{},v0=globalThis.HTMLDialogElement??p0,d0=class extends(globalThis.CustomEvent??class{}){constructor(u,m={}){super(u,m.bubbles&&m.composed===void 0?{...m,composed:!0}:m)}};var y0=new Set,D0=0;function J(u,m){if(y0.has(u))return;y0.add(u),console.warn(`[figui3] ${m}`)}function E(u,m,n){if(typeof customElements>"u")return!1;let f=customElements.get(u);if(f){if(f!==m)J(`registration:${u}`,`Custom element "${u}" is already registered with a different constructor.`);return f===m}return customElements.define(u,m,n),!0}function t0(u,m,n="selector",{warnMissing:f=!0}={}){if(!u?.querySelectorAll||typeof m!=="string")return null;try{let b=u.querySelectorAll(m);if(b.length===0){if(f)J(`selector:missing:${n}:${m}`,`${n} "${m}" did not match an element.`);return null}if(b.length>1)J(`selector:ambiguous:${n}:${m}`,`${n} "${m}" matched ${b.length} elements; using the first.`);return b[0]}catch{return J(`selector:invalid:${n}:${m}`,`${n} "${m}" is not a valid selector.`),null}}function e0(u,m,n="selector"){if(!u?.closest||typeof m!=="string")return null;try{return u.closest(m)}catch{return J(`closest:invalid:${n}:${m}`,`${n} "${m}" is not a valid selector.`),null}}function v(u="fig"){return D0+=1,`${u}-${D0.toString(36)}`}function u2(){if(typeof navigator>"u")return!1;let u=navigator.userAgent||"",m=/\b(iPad|iPhone|iPod)\b/.test(u)||/\bMacintosh\b/.test(u)&&/\bMobile\b/.test(u),n=/\bAppleWebKit\b/.test(u)&&!/\b(Chrome|Chromium|Edg|OPR|SamsungBrowser)\b/.test(u);return m||n}function m2(u,m={}){let n=document.createElement("fig-icon");if(u)n.setAttribute("name",u);if(m.size)n.setAttribute("size",m.size);if(m.slot)n.setAttribute("slot",m.slot);if(m.className)n.className=m.className;return n}function x2(u,m,n){let f=Number(m),b=Number(n),N=Number.isFinite(f)?Math.max(0,Math.min(1,f)):Number.isFinite(b)?Math.max(0,Math.min(100,b))/100:1,p=Number.isFinite(b)?Math.max(0,Math.min(100,b)):Math.round(N*100);return{color:u,alpha:N,opacity:p}}function Y2({owner:u,onStart:m,onEnd:n,startClass:f="",endClass:b="",chevronClass:N="",startLabel:p="Scroll back",endLabel:a="Scroll forward"}={}){let L=(M,O)=>{let r=document.createElement("button");if(r.type="button",r.className=["fig-overflow",`fig-overflow-${M}`,M==="start"?f:b].filter(Boolean).join(" "),r.dataset.figOverflow=M,u)r.setAttribute(`data-fig-${u}-nav`,M);return r.setAttribute("tabindex","-1"),r.setAttribute("aria-label",M==="start"?p:a),r.appendChild(m2("chevron",{size:"small",className:["fig-overflow-chevron",N].filter(Boolean).join(" ")})),r.addEventListener("click",(G)=>{G.preventDefault(),G.stopPropagation(),O?.(G)}),r};return{start:L("start",m),end:L("end",n)}}var Y0=`
fig-select-options,
.fig-menu-options {
  --fig-vertical-overflow-size: var(--spacer-4);
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 0;
  width: 100%;
  max-width: 100%;
  max-height: calc(100vh - 1rem);
  padding: 0;
  overflow: hidden auto;
  scrollbar-width: none;
}
fig-select-options::-webkit-scrollbar,
.fig-menu-options::-webkit-scrollbar {
  display: none;
}
fig-select-options > :not(.fig-overflow),
.fig-menu-options > :not(.fig-overflow) {
  flex-shrink: 0;
}
fig-select-options > :nth-child(1 of :not(.fig-overflow)):not(:is(fig-separator, fig-menu-separator):has(> label)),
.fig-menu-options > :nth-child(1 of :not(.fig-overflow)):not(:is(fig-separator, fig-menu-separator):has(> label)) {
  margin-top: var(--spacer-2);
}
fig-select-options > :not(.fig-overflow):last-child,
.fig-menu-options > :not(.fig-overflow):last-child,
fig-select-options > :not(.fig-overflow):has(+ .fig-overflow-end),
.fig-menu-options > :not(.fig-overflow):has(+ .fig-overflow-end) {
  margin-bottom: var(--spacer-2);
}
fig-select-options > .fig-overflow,
.fig-menu-options > .fig-overflow {
  all: unset;
  box-sizing: border-box;
  position: sticky;
  left: 0;
  z-index: 3;
  flex: 0 0 var(--fig-vertical-overflow-size);
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: var(--fig-vertical-overflow-size);
  margin: 0;
  cursor: pointer;
  opacity: 0;
  pointer-events: none;
  color: var(--figma-color-text-menu);
  background: var(--figma-color-bg-menu) !important;
}
fig-select-options > .fig-overflow::before,
.fig-menu-options > .fig-overflow::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: 0;
  background: var(--figma-color-bg-menu) !important;
}
fig-select-options > .fig-overflow:hover,
.fig-menu-options > .fig-overflow:hover {
  color: var(--figma-color-text-menu);
}
fig-select-options > .fig-overflow:hover::before,
.fig-menu-options > .fig-overflow:hover::before {
  background: light-dark(
    rgba(0, 0, 0, 0.06),
    rgba(255, 255, 255, 0.08)
  ) !important;
}
fig-select-options > .fig-overflow .fig-overflow-chevron,
.fig-menu-options > .fig-overflow .fig-overflow-chevron {
  position: relative;
}
fig-select-options > .fig-overflow:active .fig-overflow-chevron,
.fig-menu-options > .fig-overflow:active .fig-overflow-chevron {
  transform: translateY(1px);
}
fig-select-options.overflow-start > .fig-overflow-start,
.fig-menu-options.overflow-start > .fig-overflow-start,
fig-select-options.overflow-end > .fig-overflow-end,
.fig-menu-options.overflow-end > .fig-overflow-end {
  opacity: 1;
  pointer-events: auto;
}
fig-select-options > .fig-overflow-start,
.fig-menu-options > .fig-overflow-start {
  order: -1;
  top: 0;
  margin-block-end: calc(-1 * var(--fig-vertical-overflow-size));
}
fig-select-options > .fig-overflow-start::before,
.fig-menu-options > .fig-overflow-start::before {
  border-radius: var(--radius-large) var(--radius-large) 0 0;
}
fig-select-options > .fig-overflow-start .fig-overflow-chevron,
.fig-menu-options > .fig-overflow-start .fig-overflow-chevron {
  rotate: 180deg;
}
fig-select-options > .fig-overflow-end,
.fig-menu-options > .fig-overflow-end {
  order: 1;
  bottom: 0;
  margin-block-start: calc(-1 * var(--fig-vertical-overflow-size));
}
fig-select-options > .fig-overflow-end::before,
.fig-menu-options > .fig-overflow-end::before {
  border-radius: 0 0 var(--radius-large) var(--radius-large);
}
fig-select-options.overflow-start > :is(fig-separator, fig-menu-separator)[sticky]:not([sticky="false"]),
.fig-menu-options.overflow-start > :is(fig-separator, fig-menu-separator)[sticky]:not([sticky="false"]) {
  top: var(--fig-vertical-overflow-size, var(--spacer-4)) !important;
}
`,X0=`
fig-icon {
  contain: size;
  --size: var(--spacer-4);
  display: inline-flex;
  width: var(--size);
  height: var(--size);
  flex-shrink: 0;
  background: currentColor;
  mask-image: var(--icon);
  mask-size: contain;
  mask-repeat: no-repeat;
  mask-position: center;
  -webkit-mask-image: var(--icon);
  -webkit-mask-size: contain;
  -webkit-mask-repeat: no-repeat;
  -webkit-mask-position: center;
}
fig-icon[size="small"] {
  --size: var(--spacer-3);
}
`,K0=typeof CSSStyleSheet==="function"&&typeof CSSStyleSheet.prototype.replaceSync==="function"?new CSSStyleSheet:null;K0?.replaceSync(Y0);var P0=typeof CSSStyleSheet==="function"&&typeof CSSStyleSheet.prototype.replaceSync==="function"?new CSSStyleSheet:null;P0?.replaceSync(X0);function U0(u,m,n,f){if(!u||!n)return;if(m&&"adoptedStyleSheets"in u){if([...u.adoptedStyleSheets].includes(m))return;u.adoptedStyleSheets=[...u.adoptedStyleSheets,m];return}let b=u===document?document.documentElement:u;if(b.querySelector?.(`style[data-fig-${f}]`))return;let N=document.createElement("style");N.setAttribute(`data-fig-${f}`,""),N.textContent=n,b.prepend(N)}function n2(u,m={}){if(U0(u,K0,Y0,"vertical-overflow"),m.icons)U0(u,P0,X0,"shadow-icon")}if(typeof document<"u")n2(document);function k0(u,m,n="x",f=2){if(!u||!m)return!1;let b=n==="x",N=b?m.scrollWidth:m.scrollHeight,p=b?m.clientWidth:m.clientHeight,a=b?m.scrollLeft:m.scrollTop,L=N-p>f,M=!L||a<=f,O=!L||a+p>=N-f;return u.classList.toggle("overflow-start",!M),u.classList.toggle("overflow-end",!O),L}function X2(u,m="x",n=1,f="smooth"){if(!u)return;let b=m==="x",p=(b?u.clientWidth:u.clientHeight)*0.8*n;u.scrollBy({[b?"left":"top"]:p,behavior:f})}function K2(u,m,n="y",f="auto"){if(!u||!m||!u.contains(m))return;requestAnimationFrame(()=>{if(!u.isConnected||!m.isConnected)return;let b=n==="x",N=b?u.scrollWidth:u.scrollHeight,p=b?u.clientWidth:u.clientHeight;if(N<=p+1){k0(u,u,n);return}let a=m.getBoundingClientRect(),L=u.getBoundingClientRect(),M=b?u.scrollLeft:u.scrollTop,O=(b?a.left-L.left:a.top-L.top)+M,r=b?a.width:a.height,G=N-p,k=Math.max(0,Math.min(O+r/2-p/2,G));u.scrollTo({[b?"left":"top"]:k,behavior:f}),k0(u,u,n)})}function P2(){return typeof customElements<"u"&&!!customElements.get("fig-fill-picker")}function f2(){if(typeof window>"u"||!window.customElements||typeof HTMLButtonElement>"u")return!1;let u=v("fig-builtin-probe");class m extends HTMLButtonElement{}try{return customElements.define(u,m,{extends:"button"}),document.createElement("button",{is:u})instanceof m}catch(n){return!1}}var W0=u2()&&!f2(),b2=(W0?Promise.resolve().then(() => (A0(),l0)):Promise.resolve()).then(()=>{}).catch((u)=>{throw u});function W2(u,m,n){if(typeof customElements>"u")return;let f=()=>E(u,m,n);if(!W0){f();return}b2.then(f).catch((b)=>{console.error(`[figui3] Failed to load customized built-in polyfill for "${u}".`,b)})}function j2(u,m){E(u,m)}function Q2(){return v("fig")}function q2(u=document){if(!u.body)return null;let m="data-figui-overlay-root",n=u.body.querySelector(`:scope > [${m}]`);if(!n)n=u.createElement("div"),n.setAttribute(m,""),u.body.append(n);return n}var T2=1e4;function B2(){return T2++}function J2(u,m,n){if(n&&n.trim())u.style.setProperty(m,n.trim());else u.style.removeProperty(m)}function Z2(u){return String(u??"").replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/'/g,"&#39;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}var j=null,x0=null;function C2(u=1,m=1){if(!j)j=document.createElement("canvas"),x0=j.getContext("2d");if(j.width!==u)j.width=u;if(j.height!==m)j.height=m;return{canvas:j,ctx:x0}}function F2(){return p0.prototype.hasOwnProperty("popover")}function p2({threshold:u=0,listenerTarget:m=globalThis,capture:n=!1,cancelOnBlur:f=!0,onActivate:b=()=>{},onMove:N=()=>{},onCommit:p=()=>{},onCancel:a=()=>{},onFinish:L=()=>{}}={}){let M="idle",O=null,r=null,G=null,k=null,Y=null,Q=!1,Z=[],C=(c,R)=>({event:c,reason:R,state:M,pointerId:O,startEvent:r,data:Y,signal:G?.signal??null,active:Q,session:i}),h=(c)=>O!==null&&(c?.pointerId===void 0||c.pointerId===O),d=(c,R)=>{if(c&&R!==null&&c.hasPointerCapture?.(R))try{c.releasePointerCapture(R)}catch{}},w=(c)=>{for(let R of Z.splice(0))R.target.removeEventListener(R.type,R.listener,R.options);c?.abort()},X=()=>{let c=G,R=k,D=O;G=null,k=null,O=null,r=null,Y=null,Q=!1,M="idle",w(c),d(R,D)},q=(c,R,D)=>{if(M!=="pending"&&M!=="active"||!h(R))return!1;M=c;let x=G,y=C(R,D);w(x);try{if(c==="committing")p(y);else a(y)}finally{try{L(y)}finally{if(G===x)X()}}return!0},F=(c)=>{if(M!=="pending")return;if(M="active",Q=!0,n&&k?.setPointerCapture&&O!==null)try{k.setPointerCapture(O)}catch{}b(C(c))},o=(c)=>{if(!h(c)||M!=="pending"&&M!=="active")return!1;if(M==="pending"){let R=(c.clientX??0)-(r?.clientX??0),D=(c.clientY??0)-(r?.clientY??0);if(Math.hypot(R,D)<Math.max(0,Number(u)||0))return!1;F(c)}return N(C(c)),!0},g=(c,R="pointerup")=>q("committing",c,R),K=(c="cancelled",R)=>q("cancelled",R,c),P=(c,R,D,x={})=>{if(!G||M==="idle")return!1;return c.addEventListener(R,D,{...x,signal:G.signal}),Z.push({target:c,type:R,listener:D,options:x}),!0},i={get state(){return M},get pointerId(){return O},get active(){return Q},get signal(){return G?.signal??null},start:(c,{target:R=m,captureTarget:D=c?.currentTarget,data:x=null,listenerOptions:y={}}={})=>{if(M==="pending"||M==="active")K("replaced");if(c?.pointerId===void 0||c?.pointerId===null)return!1;if(M==="committing"||M==="cancelled")X();if(M!=="idle")return!1;if(M="pending",O=c.pointerId,r=c,Y=x,k=D,G=new AbortController,P(R,"pointermove",o,y),P(R,"pointerup",(A)=>g(A),y),P(R,"pointercancel",(A)=>K("pointercancel",A),y),f)P(globalThis,"blur",(A)=>K("blur",A));if(k)P(k,"lostpointercapture",(A)=>K("lostpointercapture",A));if((Number(u)||0)<=0)F(c);return!0},move:o,commit:g,cancel:K,abort(c="abort"){return K(c)},listen:P};return i}function M2(u){try{let m=u();if(m&&typeof m.catch==="function")m.catch(()=>{})}catch{}}class j0{#m=0;#u=!1;#n=[];get disposed(){return this.#u}begin(){if(this.#u)return this.#b(this.#m);let u=++this.#m;return this.#f(),this.#b(u)}cancel(){if(this.#u)return;this.#m+=1,this.#f()}dispose(){if(this.#u)return;this.#u=!0,this.#m+=1,this.#f()}#b(u){return{isCurrent:()=>!this.#u&&u===this.#m,own:(m)=>this.#T(u,m)}}#T(u,m){let n=!0,f=()=>{if(!n)return;n=!1;let N=this.#n.indexOf(f);if(N>=0)this.#n.splice(N,1);M2(m)},b=()=>{if(!n)return;n=!1;let N=this.#n.indexOf(f);if(N>=0)this.#n.splice(N,1)};if(this.#u||u!==this.#m||typeof m!=="function")f();else this.#n.push(f);return{dispose:f,forget:b}}#f(){this.#n.splice(0).reverse().forEach((m)=>m())}}export{P2 as hasFigFillPicker,J as figWarnInvariant,K0 as figVerticalOverflowSheet,V as figValuesEqual,Q2 as figUniqueId,k0 as figSyncOverflowState,J2 as figSyncCssVar,F2 as figSupportsPopover,f2 as figSupportsCustomizedBuiltIns,P0 as figShadowIconSheet,T0 as figSetAttributes,X2 as figScrollOverflowPage,K2 as figScrollElementToCenter,I0 as figRgbToHsl,z0 as figRGBToOklab,R0 as figRGBToLinear,t0 as figQuerySelector,$0 as figOklchToOklab,a0 as figOklabToRGB,r0 as figOklabToOklch,_0 as figNextFrame,W0 as figNeedsBuiltInPolyfill,O0 as figLinearToSRGB,u2 as figIsWebKitOrIOSBrowser,v as figInvariantId,H0 as figInterpolateHue,G0 as figHslToRGB,L0 as figHexToRGB,C2 as figGetSharedCanvas,q2 as figGetOverlayRoot,B2 as figGetHighestZIndex,Z2 as figEscapeAttribute,j2 as figDefineElement,W2 as figDefineCustomizedBuiltIn,E as figDefineCustomElement,S0 as figCreateSvgElement,p2 as figCreatePointerSession,g0 as figCreateElement,x2 as figColorEventAliases,e0 as figClosest,f0 as figCloneValue,b2 as figBuiltInPolyfillReady,V0 as figBooleanAttribute,E0 as figBindFormReset,b0 as figAppendChildren,n2 as figAdoptVerticalOverflowStyles,U0 as figAdoptConstructedSheet,Y2 as createFigOverflowButtons,m2 as createFigIcon,p0 as HTMLElement,v0 as HTMLDialogElement,Y0 as FIG_VERTICAL_OVERFLOW_CSS,o0 as FIG_SVG_NAMESPACE,X0 as FIG_SHADOW_ICON_CSS,w0 as FIG_ICON_TOKENS,d0 as CustomEvent,j0 as AsyncOperationOwner};
