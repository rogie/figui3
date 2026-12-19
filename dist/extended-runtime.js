var Wn=(n,m)=>()=>(n&&(m=n(n=0)),m);var n1={};var Gn=Wn(()=>{/*!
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
*/(function(n,m,s){if(n.importNode.length!=1||m.get("ungap-li"))return;var o="extends";try{var u={};u[o]="li";var e=HTMLLIElement,c=function(){return Reflect.construct(e,[],c)};if(c.prototype=s.create(e.prototype),m.define("ungap-li",c,u),!/is="ungap-li"/.test(new c().outerHTML))throw u}catch(M){(function(){var i="attributeChangedCallback",p="connectedCallback",T="disconnectedCallback",N=Element.prototype,y=s.assign,H=s.create,k=s.defineProperties,K=s.getOwnPropertyDescriptor,Q=s.setPrototypeOf,h=m.define,J=m.get,E=m.upgrade,Z=m.whenDefined,A=H(null),P=new WeakMap,q={childList:!0,subtree:!0};Reflect.ownKeys(self).filter(function(a){return typeof a=="string"&&/^HTML(?!Element)/.test(a)}).forEach(function(a){function z(){}var r=self[a];Q(z,r),(z.prototype=r.prototype).constructor=z,r={},r[a]={value:z},k(self,r)}),new MutationObserver(x).observe(n,q),pn(Document.prototype,"importNode"),pn(Node.prototype,"cloneNode"),k(m,{define:{value:function(a,z,r){if(a=a.toLowerCase(),r&&o in r){A[a]=y({},r,{Class:z});var R=r[o]+'[is="'+a+'"]',L=n.querySelectorAll(R);for(var O=0,G=L.length;O<G;O++)$(L[O])}else h.apply(m,arguments)}},get:{value:function(a){return a in A?A[a].Class:J.call(m,a)}},upgrade:{value:function(a){var z=f(a);if(z&&!(a instanceof z.Class))D(a,z);else E.call(m,a)}},whenDefined:{value:function(a){return a in A?Promise.resolve():Z.call(m,a)}}});var C=n.createElement;k(n,{createElement:{value:function(a,z){var r=C.call(n,a);if(z&&"is"in z)r.setAttribute("is",z.is),m.upgrade(r);return r}}});var w=K(N,"attachShadow").value,U=K(N,"innerHTML");k(N,{attachShadow:{value:function(){var a=w.apply(this,arguments);return new MutationObserver(x).observe(a,q),a}},innerHTML:{get:U.get,set:function(a){if(U.set.call(this,a),/\bis=("|')?[a-z0-9_-]+\1/i.test(a))t(this,$)}}});function x(a){for(var z=0,r=a.length;z<r;z++){var R=a[z],L=R.addedNodes,O=R.removedNodes;for(var G=0,g=L.length;G<g;G++)$(L[G]);for(var d=0,Pn=O.length;d<Pn;d++)B(O[d])}}function v(a){for(var z=0,r=a.length;z<r;z++){var R=a[z],L=R.attributeName,O=R.oldValue,G=R.target,g=G.getAttribute(L);if(i in G&&!(O==g&&g==null))G[i](L,O,G.getAttribute(L),null)}}function B(a){if(a.nodeType!==1)return;var z=f(a);if(z&&a instanceof z.Class&&T in a&&P.get(a)!==T)P.set(a,T),Promise.resolve(a).then(I);t(a,B)}function f(a){var z=a.getAttribute("is");if(z){if(z=z.toLowerCase(),z in A)return A[z]}return null}function b(a){a[p]()}function I(a){a[T]()}function D(a,z){var r=z.Class,R=r.observedAttributes||[];if(Q(a,r.prototype),R.length){new MutationObserver(v).observe(a,{attributes:!0,attributeFilter:R,attributeOldValue:!0});var L=[];for(var O=0,G=R.length;O<G;O++)L.push({attributeName:R[O],oldValue:null,target:a});v(L)}}function $(a){if(a.nodeType!==1)return;var z=f(a);if(z){if(!(a instanceof z.Class))D(a,z);if(p in a&&a.isConnected&&P.get(a)!==p)P.set(a,p),Promise.resolve(a).then(b)}t(a,$)}function t(a,z){for(var r=a.content,R=(r&&r.nodeType==11?r:a).querySelectorAll("[is]"),L=0,O=R.length;L<O;L++)z(R[L])}function pn(a,z){var r=a[z],R={};R[z]={value:function(){var L=r.apply(this,arguments);switch(L.nodeType){case 1:case 11:t(L,$)}return L}},k(a,R)}})()}})(document,customElements,Object)});/*!
MIT License
Copyright (c) 2026 Rogie King
License: https://github.com/rogie/figui3/blob/main/LICENSE
*/var jn=new Set(["srgb","display-p3"]);var en={srgb:[[0.4123907992659595,0.35758433938387796,0.1804807884018343],[0.21263900587151036,0.7151686787677559,0.07219231536073371],[0.01933081871559185,0.11919477979462599,0.9505321522496607]],"display-p3":[[0.4865709486482162,0.26566769316909306,0.1982172852343625],[0.2289745640697488,0.6917385218365064,0.079286914093745],[0,0.04511338185890264,1.043944368900976]]},Qn={srgb:[[3.2409699419045226,-1.537383177570094,-0.4986107602930034],[-0.9692436362808796,1.8759675015077202,0.04155505740717559],[0.05563007969699366,-0.20397695888897652,1.0569715142428786]],"display-p3":[[2.493496911941425,-0.9313836179191239,-0.40271078445071684],[-0.8294889695615747,1.7626640603183465,0.023624685841943577],[0.03584583024378447,-0.07617238926804182,0.9568845240076872]]};function l(n){return jn.has(n)?n:"srgb"}function Y(n,m,s){return Math.max(m,Math.min(s,Number(n)||0))}function nn(n,m){return n.map((s)=>s[0]*m[0]+s[1]*m[1]+s[2]*m[2])}function F(n){let m=n/255;return m<=0.04045?m/12.92:((m+0.055)/1.055)**2.4}function fn(n){return n<=0.0031308?12.92*n:1.055*Math.max(n,0)**0.4166666666666667-0.055}function hn(n,m,s){return[F(n),F(m),F(s)]}function qn(n,{clip:m=!0}={}){let s=n.map((u)=>fn(u)*255),o=m?s.map((u)=>Y(u,0,255)):s;return{r:Math.round(o[0]),g:Math.round(o[1]),b:Math.round(o[2])}}function zn(n,m){return nn(Qn[l(m)],n)}function Bn(n,m,s){let o=Math.cbrt(0.4122214708*n+0.5363325363*m+0.0514459929*s),u=Math.cbrt(0.2119034982*n+0.6806995451*m+0.1073969566*s),e=Math.cbrt(0.0883024619*n+0.2817188376*m+0.6299787005*s);return{l:0.2104542553*o+0.793617785*u-0.0040720468*e,a:1.9779984951*o-2.428592205*u+0.4505937099*e,b:0.0259040371*o+0.7827717662*u-0.808675766*e}}function Jn(n,m,s){let o=n+0.3963377774*m+0.2158037573*s,u=n-0.1055613458*m-0.0638541728*s,e=n-0.0894841775*m-1.291485548*s,c=o**3,M=u**3,i=e**3;return[4.0767416621*c-3.3077115913*M+0.2309699292*i,-1.2684380046*c+2.6097574011*M-0.3413193965*i,-0.0041960863*c-0.7034186147*M+1.707614701*i]}function Zn(n,m,s,o){let u=Jn(n,m,s);if(l(o)==="srgb")return u;let e=nn(en.srgb,u);return zn(e,o)}function W(n){let m=Number(n);if(!Number.isFinite(m))return 0;return(m%360+360)%360}function bn(n){let m=String(n??"").trim().replace(/^#/,"");if(m.length===3||m.length===4)m=[...m].map((s)=>s.repeat(2)).join("");if(!/^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(m))throw TypeError(`Invalid hex color: ${n}`);return{r:parseInt(m.slice(0,2),16),g:parseInt(m.slice(2,4),16),b:parseInt(m.slice(4,6),16),a:m.length===8?parseInt(m.slice(6,8),16)/255:1}}function Tn(n){return F(Y(n,0,255))}function rn(n){return Math.round(Y(fn(Number(n)),0,1)*255)}function Mn(n,m,s,{colorSpace:o="srgb"}={}){let u=hn(n,m,s);if(l(o)==="display-p3"){let e=nn(en["display-p3"],u);u=zn(e,"srgb")}return Bn(...u)}function Nn(n,m,s,{colorSpace:o="srgb",clip:u=!0}={}){return qn(Zn(n,m,s,o),{clip:u})}function Ln(n,m,s){let o=Math.sqrt(m*m+s*s);return{l:n,c:o,h:o<0.0000001?0:W(Math.atan2(s,m)*180/Math.PI)}}function Rn(n,m,s){let o=W(s)*Math.PI/180;return{l:Number(n),a:Number(m)*Math.cos(o),b:Number(m)*Math.sin(o)}}function yn(n,m,s){let o=Y(n,0,255)/255,u=Y(m,0,255)/255,e=Y(s,0,255)/255,c=Math.max(o,u,e),M=Math.min(o,u,e),i=c-M,p=0;if(i!==0)if(c===o)p=60*((u-e)/i%6);else if(c===u)p=60*((e-o)/i+2);else p=60*((o-u)/i+4);let T=(c+M)/2,N=i===0?0:i/(1-Math.abs(2*T-1));return{h:W(p),s:N*100,l:T*100}}function On(n,m,s){let o=W(n),u=Y(m,0,100)/100,e=Y(s,0,100)/100,c=(1-Math.abs(2*e-1))*u,M=o/60,i=c*(1-Math.abs(M%2-1)),p;if(M<1)p=[c,i,0];else if(M<2)p=[i,c,0];else if(M<3)p=[0,c,i];else if(M<4)p=[0,i,c];else if(M<5)p=[i,0,c];else p=[c,0,i];let T=e-c/2;return{r:Math.round((p[0]+T)*255),g:Math.round((p[1]+T)*255),b:Math.round((p[2]+T)*255)}}function $n(n,m,s,o="shorter"){let u=W(n),c=W(m)-u;switch(o){case"longer":if(c>0&&c<180)c-=360;else if(c<0&&c>-180)c+=360;break;case"increasing":if(c<0)c+=360;break;case"decreasing":if(c>0)c-=360;break;default:if(c>180)c-=360;else if(c<-180)c+=360;break}return W(u+c*Number(s))}/*!
MIT License
Copyright (c) 2026 Rogie King
License: https://github.com/rogie/figui3/blob/main/LICENSE
*/var sn=Object.freeze([{name:"add",sizes:[24],component:24},{name:"adjust",sizes:[16,24],component:{medium:24,small:16}},{name:"angle",sizes:[24],component:24},{name:"animated",sizes:[16],component:16},{name:"arrow",sizes:[16],component:16},{name:"arrow-left",sizes:[16,24],component:{medium:24,small:16}},{name:"audio",sizes:[24],component:24},{name:"audio-layer",sizes:[16],component:16},{name:"autolayout-absolute-position",sizes:[16],component:16},{name:"autolayout-grid",sizes:[16],component:16},{name:"autolayout-horizontal-bottom",sizes:[16],component:16},{name:"autolayout-horizontal-center",sizes:[16],component:16},{name:"autolayout-horizontal-top",sizes:[16],component:16},{name:"autolayout-vertical-center",sizes:[16],component:16},{name:"autolayout-vertical-left",sizes:[16],component:16},{name:"autolayout-vertical-right",sizes:[16],component:16},{name:"autolayout-vertical-wrap-bottom",sizes:[16],component:16},{name:"autolayout-vertical-wrap-center",sizes:[16],component:16},{name:"autolayout-vertical-wrap-top",sizes:[16],component:16},{name:"autolayout-wrap-center",sizes:[16],component:16},{name:"autolayout-wrap-left",sizes:[16],component:16},{name:"autolayout-wrap-right",sizes:[16],component:16},{name:"back",sizes:[24],component:24},{name:"boolean-exclude",sizes:[16],component:16},{name:"boolean-intersect",sizes:[16],component:16},{name:"boolean-subtract",sizes:[16],component:16},{name:"boolean-union",sizes:[16],component:16},{name:"brush",sizes:[16],component:16},{name:"checkmark",sizes:[16,24],component:{medium:24,small:16}},{name:"chevron",sizes:[16,24],component:{medium:24,small:16}},{name:"close",sizes:[16,24],component:{medium:24,small:16}},{name:"code-component",sizes:[16],component:16},{name:"code-instance",sizes:[16],component:16},{name:"code-layer",sizes:[16],component:16},{name:"component",sizes:[16],component:16},{name:"component-set",sizes:[16],component:16},{name:"connector-noodle",sizes:[16],component:16},{name:"copy",sizes:[16,24],component:{medium:24,small:16}},{name:"detach",sizes:[16,24]},{name:"download",sizes:[24],component:24},{name:"drag-handle",sizes:[16],component:16},{name:"edit",sizes:[16,24],component:{medium:24,small:16}},{name:"ellipse",sizes:[16],component:16},{name:"embed",sizes:[16],component:16},{name:"eyedropper",sizes:[24],component:24},{name:"flatten",sizes:[16],component:16},{name:"forward",sizes:[24],component:24},{name:"frame",sizes:[16],component:16},{name:"globe",sizes:[16,24],component:{medium:24,small:16}},{name:"group",sizes:[16],component:16},{name:"hidden",sizes:[16,24],component:{medium:24,small:16}},{name:"image",sizes:[16,24],component:{medium:24,small:16}},{name:"instance",sizes:[16],component:16},{name:"line",sizes:[16],component:16},{name:"line-elbow",sizes:[16],component:16},{name:"locked",sizes:[16],component:16},{name:"locked-child",sizes:[16],component:16},{name:"locked-layer-child",sizes:[16],component:16},{name:"make-layer",sizes:[16],component:16},{name:"mask",sizes:[16],component:16},{name:"minus",sizes:[24],component:24},{name:"missing-image",sizes:[16],component:16},{name:"moon",sizes:[24],component:24},{name:"more",sizes:[16,24],component:{medium:24,small:16}},{name:"other",sizes:[16],component:16},{name:"pause",sizes:[24],component:24},{name:"pen",sizes:[16],component:16},{name:"play",sizes:[24],component:24},{name:"polygon",sizes:[16],component:16},{name:"rectangle",sizes:[16],component:16},{name:"reset",sizes:[16,24],component:{medium:24,small:16}},{name:"rich-text",sizes:[16],component:16},{name:"rotate",sizes:[24],component:24},{name:"rotate3d",sizes:[24],component:24},{name:"search",sizes:[24],component:24},{name:"section",sizes:[16],component:16},{name:"send",sizes:[16,24],component:{medium:24,small:16}},{name:"settings",sizes:[16,24],component:{medium:24,small:16}},{name:"shape-text",sizes:[16],component:16},{name:"shapes",sizes:[16],component:16},{name:"slice",sizes:[16],component:16},{name:"slide",sizes:[16],component:16},{name:"slot",sizes:[16],component:16},{name:"sound",sizes:[16,24],component:{medium:24,small:16}},{name:"sound-off",sizes:[16,24],component:{medium:24,small:16}},{name:"spinner",sizes:[16,24]},{name:"star",sizes:[16],component:16},{name:"steppers",sizes:[24],component:24},{name:"sticky",sizes:[16],component:16},{name:"sun",sizes:[24],component:24},{name:"swap",sizes:[24],component:24},{name:"table",sizes:[16],component:16},{name:"text",sizes:[16],component:16},{name:"trash",sizes:[16,24],component:{medium:24,small:16}},{name:"unlocked",sizes:[16],component:16},{name:"upload",sizes:[24],component:24},{name:"variable",sizes:[14,16]},{name:"variant",sizes:[16],component:16},{name:"vector",sizes:[16],component:16},{name:"video",sizes:[16,24],component:{medium:24,small:16}},{name:"visible",sizes:[16,24],component:{medium:24,small:16}},{name:"warning",sizes:[16,24],component:{medium:24,small:16}},{name:"widget",sizes:[16],component:16}]),mn=(n,m)=>`--icon-${n}-${m}`,Cn=Object.freeze(Object.fromEntries(sn.filter((n)=>n.component).map((n)=>{if(typeof n.component==="number")return[n.name,mn(n.component,n.name)];return[n.name,Object.freeze({medium:mn(n.component.medium,n.name),small:mn(n.component.small,n.name)})]}))),T1=Object.freeze(sn.filter((n)=>n.component&&n.sizes.includes(16)).map((n)=>n.name)),r1=Object.freeze(sn.filter((n)=>n.component&&n.sizes.includes(24)).map((n)=>n.name));var wn="http://www.w3.org/2000/svg";function un(n,m){let s=(o)=>{if(o===null||o===void 0||o===!1)return;if(Array.isArray(o)){o.forEach(s);return}n.append(o instanceof Node?o:String(o))};return s(m),n}function an(n,m={}){for(let[s,o]of Object.entries(m)){if(o===null||o===void 0||o===!1)continue;if(s==="className")if(n.namespaceURI==="http://www.w3.org/2000/svg")n.setAttribute("class",String(o));else n.className=String(o);else if(o===!0)n.setAttribute(s,"");else n.setAttribute(s,String(o))}return n}function gn(n,m,s){let o=document.createElement(n);return an(o,m),un(o,s)}function Fn(n,m,s){let o=document.createElementNS("http://www.w3.org/2000/svg",n);return an(o,m),un(o,s)}function Sn(n,m){requestAnimationFrame(()=>{if(n&&!n.isConnected)return;m()})}function _n(n,m){return n.hasAttribute(m)&&n.getAttribute(m)!=="false"}function on(n){if(Array.isArray(n))return n.map((m)=>on(m));if(n&&typeof n==="object")return Object.fromEntries(Object.entries(n).map(([m,s])=>[m,on(s)]));return n}function S(n,m){if(Object.is(n,m))return!0;if(typeof n==="number"&&typeof m==="number")return Number.isFinite(n)&&Number.isFinite(m)&&Math.abs(n-m)<=Number.EPSILON*Math.max(1,Math.abs(n),Math.abs(m))*16;if(Array.isArray(n)||Array.isArray(m))return Array.isArray(n)&&Array.isArray(m)&&n.length===m.length&&n.every((s,o)=>S(s,m[o]));if(n&&m&&typeof n==="object"&&typeof m==="object"){let s=Object.keys(n).sort(),o=Object.keys(m).sort();return S(s,o)&&s.every((u)=>S(n[u],m[u]))}return!1}function Vn(n,m){let s=n.closest("form");if(!s)return()=>{};let o=(u)=>{queueMicrotask(()=>{if(!u.defaultPrevented&&n.isConnected)m()})};return s.addEventListener("reset",o),()=>s.removeEventListener("reset",o)}var cn=globalThis.HTMLElement??class{},En=globalThis.HTMLDialogElement??cn,vn=class extends(globalThis.CustomEvent??class{}){constructor(n,m={}){super(n,m.bubbles&&m.composed===void 0?{...m,composed:!0}:m)}};var In=new Set,tn=0;function j(n,m){if(In.has(n))return;In.add(n),console.warn(`[figui3] ${m}`)}function _(n,m,s){if(typeof customElements>"u")return!1;let o=customElements.get(n);if(o){if(o!==m)j(`registration:${n}`,`Custom element "${n}" is already registered with a different constructor.`);return o===m}return customElements.define(n,m,s),!0}function dn(n,m,s="selector",{warnMissing:o=!0}={}){if(!n?.querySelectorAll||typeof m!=="string")return null;try{let u=n.querySelectorAll(m);if(u.length===0){if(o)j(`selector:missing:${s}:${m}`,`${s} "${m}" did not match an element.`);return null}if(u.length>1)j(`selector:ambiguous:${s}:${m}`,`${s} "${m}" matched ${u.length} elements; using the first.`);return u[0]}catch{return j(`selector:invalid:${s}:${m}`,`${s} "${m}" is not a valid selector.`),null}}function ln(n,m,s="selector"){if(!n?.closest||typeof m!=="string")return null;try{return n.closest(m)}catch{return j(`closest:invalid:${s}:${m}`,`${s} "${m}" is not a valid selector.`),null}}function V(n="fig"){return tn+=1,`${n}-${tn.toString(36)}`}function m1(){if(typeof navigator>"u")return!1;let n=navigator.userAgent||"",m=/\b(iPad|iPhone|iPod)\b/.test(n)||/\bMacintosh\b/.test(n)&&/\bMobile\b/.test(n),s=/\bAppleWebKit\b/.test(n)&&!/\b(Chrome|Chromium|Edg|OPR|SamsungBrowser)\b/.test(n);return m||s}function s1(n,m={}){let s=document.createElement("fig-icon");if(n)s.setAttribute("name",n);if(m.size)s.setAttribute("size",m.size);if(m.slot)s.setAttribute("slot",m.slot);if(m.className)s.className=m.className;return s}function k1(n,m,s){let o=Number(m),u=Number(s),e=Number.isFinite(o)?Math.max(0,Math.min(1,o)):Number.isFinite(u)?Math.max(0,Math.min(100,u))/100:1,c=Number.isFinite(u)?Math.max(0,Math.min(100,u)):Math.round(e*100);return{color:n,alpha:e,opacity:c}}function A1({owner:n,onStart:m,onEnd:s,startClass:o="",endClass:u="",chevronClass:e="",startLabel:c="Scroll back",endLabel:M="Scroll forward"}={}){let i=(p,T)=>{let N=document.createElement("button");if(N.type="button",N.className=["fig-overflow",`fig-overflow-${p}`,p==="start"?o:u].filter(Boolean).join(" "),N.dataset.figOverflow=p,n)N.setAttribute(`data-fig-${n}-nav`,p);return N.setAttribute("tabindex","-1"),N.setAttribute("aria-label",p==="start"?c:M),N.appendChild(s1("chevron",{size:"small",className:["fig-overflow-chevron",e].filter(Boolean).join(" ")})),N.addEventListener("click",(y)=>{y.preventDefault(),y.stopPropagation(),T?.(y)}),N};return{start:i("start",m),end:i("end",s)}}var An=`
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
.fig-menu-options.overflow-start > .fig-menu-items > ::slotted(:is(fig-separator, fig-menu-separator)[sticky]:not([sticky="false"])),
.fig-menu-options.overflow-start > :is(fig-separator, fig-menu-separator)[sticky]:not([sticky="false"]) {
  top: var(--fig-vertical-overflow-size, var(--spacer-4)) !important;
}
`,Un=`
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
`,xn=typeof CSSStyleSheet==="function"&&typeof CSSStyleSheet.prototype.replaceSync==="function"?new CSSStyleSheet:null;xn?.replaceSync(An);var Yn=typeof CSSStyleSheet==="function"&&typeof CSSStyleSheet.prototype.replaceSync==="function"?new CSSStyleSheet:null;Yn?.replaceSync(Un);function Hn(n,m,s,o){if(!n||!s)return;if(m&&"adoptedStyleSheets"in n){if([...n.adoptedStyleSheets].includes(m))return;n.adoptedStyleSheets=[...n.adoptedStyleSheets,m];return}let u=n===document?document.documentElement:n;if(u.querySelector?.(`style[data-fig-${o}]`))return;let e=document.createElement("style");e.setAttribute(`data-fig-${o}`,""),e.textContent=s,u.prepend(e)}function o1(n,m={}){if(Hn(n,xn,An,"vertical-overflow"),m.icons)Hn(n,Yn,Un,"shadow-icon")}if(typeof document<"u")o1(document);function Dn(n,m,s="x",o=2){if(!n||!m)return!1;let u=s==="x",e=u?m.scrollWidth:m.scrollHeight,c=u?m.clientWidth:m.clientHeight,M=u?m.scrollLeft:m.scrollTop,i=e-c>o,p=!i||M<=o,T=!i||M+c>=e-o;return n.classList.toggle("overflow-start",!p),n.classList.toggle("overflow-end",!T),i}function U1(n,m="x",s=1,o="smooth"){if(!n)return;let u=m==="x",c=(u?n.clientWidth:n.clientHeight)*0.8*s;n.scrollBy({[u?"left":"top"]:c,behavior:o})}function x1(n,m,s="y",o="auto"){if(!n||!m||!n.contains(m))return;requestAnimationFrame(()=>{if(!n.isConnected||!m.isConnected)return;let u=s==="x",e=u?n.scrollWidth:n.scrollHeight,c=u?n.clientWidth:n.clientHeight;if(e<=c+1){Dn(n,n,s);return}let M=m.getBoundingClientRect(),i=n.getBoundingClientRect(),p=u?n.scrollLeft:n.scrollTop,T=(u?M.left-i.left:M.top-i.top)+p,N=u?M.width:M.height,y=e-c,H=Math.max(0,Math.min(T+N/2-c/2,y));n.scrollTo({[u?"left":"top"]:H,behavior:o}),Dn(n,n,s)})}function Y1(){return typeof customElements<"u"&&!!customElements.get("fig-fill-picker")}function u1(){if(typeof window>"u"||!window.customElements||typeof HTMLButtonElement>"u")return!1;let n=V("fig-builtin-probe");class m extends HTMLButtonElement{}try{return customElements.define(n,m,{extends:"button"}),document.createElement("button",{is:n})instanceof m}catch(s){return!1}}var Xn=m1()&&!u1(),a1=(Xn?Promise.resolve().then(() => (Gn(),n1)):Promise.resolve()).then(()=>{}).catch((n)=>{throw n});function X1(n,m,s){if(typeof customElements>"u")return;let o=()=>_(n,m,s);if(!Xn){o();return}a1.then(o).catch((u)=>{console.error(`[figui3] Failed to load customized built-in polyfill for "${n}".`,u)})}function K1(n,m){_(n,m)}function P1(){return V("fig")}function W1(n=document){if(!n.body)return null;let m="data-figui-overlay-root",s=n.body.querySelector(`:scope > [${m}]`);if(!s)s=n.createElement("div"),s.setAttribute(m,""),n.body.append(s);return s}var c1=1e4;function j1(){return c1++}function Q1(n,m,s){if(s&&s.trim())n.style.setProperty(m,s.trim());else n.style.removeProperty(m)}function h1(n){return String(n??"").replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/'/g,"&#39;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}var X=null,kn=null;function q1(n=1,m=1){if(!X)X=document.createElement("canvas"),kn=X.getContext("2d");if(X.width!==n)X.width=n;if(X.height!==m)X.height=m;return{canvas:X,ctx:kn}}function B1(){return cn.prototype.hasOwnProperty("popover")}function p1({threshold:n=0,listenerTarget:m=globalThis,capture:s=!1,cancelOnBlur:o=!0,onActivate:u=()=>{},onMove:e=()=>{},onCommit:c=()=>{},onCancel:M=()=>{},onFinish:i=()=>{}}={}){let p="idle",T=null,N=null,y=null,H=null,k=null,K=!1,Q=[],h=(f,b)=>({event:f,reason:b,state:p,pointerId:T,startEvent:N,data:k,signal:y?.signal??null,active:K,session:B}),J=(f)=>T!==null&&(f?.pointerId===void 0||f.pointerId===T),E=(f,b)=>{if(f&&b!==null&&f.hasPointerCapture?.(b))try{f.releasePointerCapture(b)}catch{}},Z=(f)=>{for(let b of Q.splice(0))b.target.removeEventListener(b.type,b.listener,b.options);f?.abort()},A=()=>{let f=y,b=H,I=T;y=null,H=null,T=null,N=null,k=null,K=!1,p="idle",Z(f),E(b,I)},P=(f,b,I)=>{if(p!=="pending"&&p!=="active"||!J(b))return!1;p=f;let D=y,$=h(b,I);Z(D);try{if(f==="committing")c($);else M($)}finally{try{i($)}finally{if(y===D)A()}}return!0},q=(f)=>{if(p!=="pending")return;if(p="active",K=!0,s&&H?.setPointerCapture&&T!==null)try{H.setPointerCapture(T)}catch{}u(h(f))},C=(f)=>{if(!J(f)||p!=="pending"&&p!=="active")return!1;if(p==="pending"){let b=(f.clientX??0)-(N?.clientX??0),I=(f.clientY??0)-(N?.clientY??0);if(Math.hypot(b,I)<Math.max(0,Number(n)||0))return!1;q(f)}return e(h(f)),!0},w=(f,b="pointerup")=>P("committing",f,b),U=(f="cancelled",b)=>P("cancelled",b,f),x=(f,b,I,D={})=>{if(!y||p==="idle")return!1;return f.addEventListener(b,I,{...D,signal:y.signal}),Q.push({target:f,type:b,listener:I,options:D}),!0},B={get state(){return p},get pointerId(){return T},get active(){return K},get signal(){return y?.signal??null},start:(f,{target:b=m,captureTarget:I=f?.currentTarget,data:D=null,listenerOptions:$={}}={})=>{if(p==="pending"||p==="active")U("replaced");if(f?.pointerId===void 0||f?.pointerId===null)return!1;if(p==="committing"||p==="cancelled")A();if(p!=="idle")return!1;if(p="pending",T=f.pointerId,N=f,k=D,H=I,y=new AbortController,x(b,"pointermove",C,$),x(b,"pointerup",(t)=>w(t),$),x(b,"pointercancel",(t)=>U("pointercancel",t),$),o)x(globalThis,"blur",(t)=>U("blur",t));if(H)x(H,"lostpointercapture",(t)=>U("lostpointercapture",t));if((Number(n)||0)<=0)q(f);return!0},move:C,commit:w,cancel:U,abort(f="abort"){return U(f)},listen:x};return B}function e1(n){try{let m=n();if(m&&typeof m.catch==="function")m.catch(()=>{})}catch{}}class Kn{#m=0;#n=!1;#s=[];get disposed(){return this.#n}begin(){if(this.#n)return this.#u(this.#m);let n=++this.#m;return this.#o(),this.#u(n)}cancel(){if(this.#n)return;this.#m+=1,this.#o()}dispose(){if(this.#n)return;this.#n=!0,this.#m+=1,this.#o()}#u(n){return{isCurrent:()=>!this.#n&&n===this.#m,own:(m)=>this.#a(n,m)}}#a(n,m){let s=!0,o=()=>{if(!s)return;s=!1;let e=this.#s.indexOf(o);if(e>=0)this.#s.splice(e,1);e1(m)},u=()=>{if(!s)return;s=!1;let e=this.#s.indexOf(o);if(e>=0)this.#s.splice(e,1)};if(this.#n||n!==this.#m||typeof m!=="function")o();else this.#s.push(o);return{dispose:o,forget:u}}#o(){this.#s.splice(0).reverse().forEach((m)=>m())}}export{Y1 as hasFigFillPicker,j as figWarnInvariant,xn as figVerticalOverflowSheet,S as figValuesEqual,P1 as figUniqueId,Dn as figSyncOverflowState,Q1 as figSyncCssVar,B1 as figSupportsPopover,u1 as figSupportsCustomizedBuiltIns,Yn as figShadowIconSheet,an as figSetAttributes,U1 as figScrollOverflowPage,x1 as figScrollElementToCenter,yn as figRgbToHsl,Mn as figRGBToOklab,Tn as figRGBToLinear,dn as figQuerySelector,Rn as figOklchToOklab,Nn as figOklabToRGB,Ln as figOklabToOklch,Sn as figNextFrame,Xn as figNeedsBuiltInPolyfill,rn as figLinearToSRGB,m1 as figIsWebKitOrIOSBrowser,V as figInvariantId,$n as figInterpolateHue,On as figHslToRGB,bn as figHexToRGB,q1 as figGetSharedCanvas,W1 as figGetOverlayRoot,j1 as figGetHighestZIndex,h1 as figEscapeAttribute,K1 as figDefineElement,X1 as figDefineCustomizedBuiltIn,_ as figDefineCustomElement,Fn as figCreateSvgElement,p1 as figCreatePointerSession,gn as figCreateElement,k1 as figColorEventAliases,ln as figClosest,on as figCloneValue,a1 as figBuiltInPolyfillReady,_n as figBooleanAttribute,Vn as figBindFormReset,un as figAppendChildren,o1 as figAdoptVerticalOverflowStyles,Hn as figAdoptConstructedSheet,A1 as createFigOverflowButtons,s1 as createFigIcon,cn as HTMLElement,En as HTMLDialogElement,An as FIG_VERTICAL_OVERFLOW_CSS,wn as FIG_SVG_NAMESPACE,Un as FIG_SHADOW_ICON_CSS,Cn as FIG_ICON_TOKENS,vn as CustomEvent,Kn as AsyncOperationOwner};
