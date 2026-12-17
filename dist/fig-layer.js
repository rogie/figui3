var $1=(n,m)=>()=>(n&&(m=n(n=0)),m);var P1={};var v=$1(()=>{/*!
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
*/(function(n,m,s){if(n.importNode.length!=1||m.get("ungap-li"))return;var u="extends";try{var f={};f[u]="li";var c=HTMLLIElement,A=function(){return Reflect.construct(c,[],A)};if(A.prototype=s.create(c.prototype),m.define("ungap-li",A,f),!/is="ungap-li"/.test(new A().outerHTML))throw f}catch(k1){(function(){var D="attributeChangedCallback",G="connectedCallback",r="disconnectedCallback",P=Element.prototype,z1=s.assign,T1=s.create,$=s.defineProperties,K=s.getOwnPropertyDescriptor,k=s.setPrototypeOf,c1=m.define,M1=m.get,f1=m.upgrade,N1=m.whenDefined,a=T1(null),U=new WeakMap,B={childList:!0,subtree:!0};Reflect.ownKeys(self).filter(function(p){return typeof p=="string"&&/^HTML(?!Element)/.test(p)}).forEach(function(p){function i(){}var z=self[p];k(i,z),(i.prototype=z.prototype).constructor=i,z={},z[p]={value:i},$(self,z)}),new MutationObserver(h).observe(n,B),E(Document.prototype,"importNode"),E(Node.prototype,"cloneNode"),$(m,{define:{value:function(p,i,z){if(p=p.toLowerCase(),z&&u in z){a[p]=z1({},z,{Class:i});var M=z[u]+'[is="'+p+'"]',T=n.querySelectorAll(M);for(var L=0,R=T.length;L<R;L++)b(T[L])}else c1.apply(m,arguments)}},get:{value:function(p){return p in a?a[p].Class:M1.call(m,p)}},upgrade:{value:function(p){var i=J(p);if(i&&!(p instanceof i.Class))w(p,i);else f1.call(m,p)}},whenDefined:{value:function(p){return p in a?Promise.resolve():N1.call(m,p)}}});var L1=n.createElement;$(n,{createElement:{value:function(p,i){var z=L1.call(n,p);if(i&&"is"in i)z.setAttribute("is",i.is),m.upgrade(z);return z}}});var R1=K(P,"attachShadow").value,_=K(P,"innerHTML");$(P,{attachShadow:{value:function(){var p=R1.apply(this,arguments);return new MutationObserver(h).observe(p,B),p}},innerHTML:{get:_.get,set:function(p){if(_.set.call(this,p),/\bis=("|')?[a-z0-9_-]+\1/i.test(p))Y(this,b)}}});function h(p){for(var i=0,z=p.length;i<z;i++){var M=p[i],T=M.addedNodes,L=M.removedNodes;for(var R=0,X=T.length;R<X;R++)b(T[R]);for(var Z=0,O1=L.length;Z<O1;Z++)t(L[Z])}}function C(p){for(var i=0,z=p.length;i<z;i++){var M=p[i],T=M.attributeName,L=M.oldValue,R=M.target,X=R.getAttribute(T);if(D in R&&!(L==X&&X==null))R[D](T,L,R.getAttribute(T),null)}}function t(p){if(p.nodeType!==1)return;var i=J(p);if(i&&p instanceof i.Class&&r in p&&U.get(p)!==r)U.set(p,r),Promise.resolve(p).then(a1);Y(p,t)}function J(p){var i=p.getAttribute("is");if(i){if(i=i.toLowerCase(),i in a)return a[i]}return null}function o1(p){p[G]()}function a1(p){p[r]()}function w(p,i){var z=i.Class,M=z.observedAttributes||[];if(k(p,z.prototype),M.length){new MutationObserver(C).observe(p,{attributes:!0,attributeFilter:M,attributeOldValue:!0});var T=[];for(var L=0,R=M.length;L<R;L++)T.push({attributeName:M[L],oldValue:null,target:p});C(T)}}function b(p){if(p.nodeType!==1)return;var i=J(p);if(i){if(!(p instanceof i.Class))w(p,i);if(G in p&&p.isConnected&&U.get(p)!==G)U.set(p,G),Promise.resolve(p).then(o1)}Y(p,b)}function Y(p,i){for(var z=p.content,M=(z&&z.nodeType==11?z:p).querySelectorAll("[is]"),T=0,L=M.length;T<L;T++)i(M[T])}function E(p,i){var z=p[i],M={};M[i]={value:function(){var T=z.apply(this,arguments);switch(T.nodeType){case 1:case 11:Y(T,b)}return T}},$(p,M)}})()}})(document,customElements,Object)});/*!
MIT License
Copyright (c) 2026 Rogie King
License: https://github.com/rogie/figui3/blob/main/LICENSE
*//*!
MIT License
Copyright (c) 2026 Rogie King
License: https://github.com/rogie/figui3/blob/main/LICENSE
*/var j=Object.freeze([{name:"add",sizes:[24],component:24},{name:"adjust",sizes:[16,24],component:{medium:24,small:16}},{name:"angle",sizes:[24],component:24},{name:"animated",sizes:[16],component:16},{name:"arrow",sizes:[16],component:16},{name:"arrow-left",sizes:[16,24],component:{medium:24,small:16}},{name:"audio",sizes:[24],component:24},{name:"audio-layer",sizes:[16],component:16},{name:"autolayout-absolute-position",sizes:[16],component:16},{name:"autolayout-grid",sizes:[16],component:16},{name:"autolayout-horizontal-bottom",sizes:[16],component:16},{name:"autolayout-horizontal-center",sizes:[16],component:16},{name:"autolayout-horizontal-top",sizes:[16],component:16},{name:"autolayout-vertical-center",sizes:[16],component:16},{name:"autolayout-vertical-left",sizes:[16],component:16},{name:"autolayout-vertical-right",sizes:[16],component:16},{name:"autolayout-vertical-wrap-bottom",sizes:[16],component:16},{name:"autolayout-vertical-wrap-center",sizes:[16],component:16},{name:"autolayout-vertical-wrap-top",sizes:[16],component:16},{name:"autolayout-wrap-center",sizes:[16],component:16},{name:"autolayout-wrap-left",sizes:[16],component:16},{name:"autolayout-wrap-right",sizes:[16],component:16},{name:"back",sizes:[24],component:24},{name:"boolean-exclude",sizes:[16],component:16},{name:"boolean-intersect",sizes:[16],component:16},{name:"boolean-subtract",sizes:[16],component:16},{name:"boolean-union",sizes:[16],component:16},{name:"brush",sizes:[16],component:16},{name:"checkmark",sizes:[16,24],component:{medium:24,small:16}},{name:"chevron",sizes:[16,24],component:{medium:24,small:16}},{name:"close",sizes:[16,24],component:{medium:24,small:16}},{name:"code-component",sizes:[16],component:16},{name:"code-instance",sizes:[16],component:16},{name:"code-layer",sizes:[16],component:16},{name:"component",sizes:[16],component:16},{name:"component-set",sizes:[16],component:16},{name:"connector-noodle",sizes:[16],component:16},{name:"copy",sizes:[16,24],component:{medium:24,small:16}},{name:"detach",sizes:[16,24]},{name:"download",sizes:[24],component:24},{name:"drag-handle",sizes:[16],component:16},{name:"edit",sizes:[16,24],component:{medium:24,small:16}},{name:"ellipse",sizes:[16],component:16},{name:"embed",sizes:[16],component:16},{name:"eyedropper",sizes:[24],component:24},{name:"flatten",sizes:[16],component:16},{name:"forward",sizes:[24],component:24},{name:"frame",sizes:[16],component:16},{name:"globe",sizes:[16,24],component:{medium:24,small:16}},{name:"group",sizes:[16],component:16},{name:"hidden",sizes:[16,24],component:{medium:24,small:16}},{name:"image",sizes:[16,24],component:{medium:24,small:16}},{name:"instance",sizes:[16],component:16},{name:"line",sizes:[16],component:16},{name:"line-elbow",sizes:[16],component:16},{name:"locked",sizes:[16],component:16},{name:"locked-layer-child",sizes:[16],component:16},{name:"make-layer",sizes:[16],component:16},{name:"mask",sizes:[16],component:16},{name:"minus",sizes:[24],component:24},{name:"missing-image",sizes:[16],component:16},{name:"moon",sizes:[24],component:24},{name:"more",sizes:[16,24],component:{medium:24,small:16}},{name:"other",sizes:[16],component:16},{name:"pause",sizes:[24],component:24},{name:"pen",sizes:[16],component:16},{name:"play",sizes:[24],component:24},{name:"polygon",sizes:[16],component:16},{name:"rectangle",sizes:[16],component:16},{name:"reset",sizes:[16,24],component:{medium:24,small:16}},{name:"rich-text",sizes:[16],component:16},{name:"rotate",sizes:[24],component:24},{name:"rotate3d",sizes:[24],component:24},{name:"search",sizes:[24],component:24},{name:"section",sizes:[16],component:16},{name:"send",sizes:[16,24],component:{medium:24,small:16}},{name:"settings",sizes:[16,24],component:{medium:24,small:16}},{name:"shape-text",sizes:[16],component:16},{name:"shapes",sizes:[16],component:16},{name:"slice",sizes:[16],component:16},{name:"slide",sizes:[16],component:16},{name:"slot",sizes:[16],component:16},{name:"sound",sizes:[16,24],component:{medium:24,small:16}},{name:"sound-off",sizes:[16,24],component:{medium:24,small:16}},{name:"spinner",sizes:[16,24]},{name:"star",sizes:[16],component:16},{name:"steppers",sizes:[24],component:24},{name:"sticky",sizes:[16],component:16},{name:"sun",sizes:[24],component:24},{name:"swap",sizes:[24],component:24},{name:"table",sizes:[16],component:16},{name:"text",sizes:[16],component:16},{name:"trash",sizes:[16,24],component:{medium:24,small:16}},{name:"unlocked",sizes:[16],component:16},{name:"upload",sizes:[24],component:24},{name:"variable",sizes:[14,16]},{name:"variant",sizes:[16],component:16},{name:"vector",sizes:[16],component:16},{name:"video",sizes:[16,24],component:{medium:24,small:16}},{name:"visible",sizes:[16,24],component:{medium:24,small:16}},{name:"warning",sizes:[16,24],component:{medium:24,small:16}},{name:"widget",sizes:[16],component:16}]),W=(n,m)=>`--icon-${n}-${m}`,y=Object.freeze(Object.fromEntries(j.filter((n)=>n.component).map((n)=>{if(typeof n.component==="number")return[n.name,W(n.component,n.name)];return[n.name,Object.freeze({medium:W(n.component.medium,n.name),small:W(n.component.small,n.name)})]}))),t1=Object.freeze(j.filter((n)=>n.component&&n.sizes.includes(16)).map((n)=>n.name)),w1=Object.freeze(j.filter((n)=>n.component&&n.sizes.includes(24)).map((n)=>n.name));function F(n,m){let s=(u)=>{if(u===null||u===void 0||u===!1)return;if(Array.isArray(u)){u.forEach(s);return}n.append(u instanceof Node?u:String(u))};return s(m),n}function V(n,m={}){for(let[s,u]of Object.entries(m)){if(u===null||u===void 0||u===!1)continue;if(s==="className")if(n.namespaceURI==="http://www.w3.org/2000/svg")n.setAttribute("class",String(u));else n.className=String(u);else if(u===!0)n.setAttribute(s,"");else n.setAttribute(s,String(u))}return n}function N(n,m,s){let u=document.createElement(n);return V(u,m),F(u,s)}function O(n,m){return n.hasAttribute(m)&&n.getAttribute(m)!=="false"}var o=globalThis.HTMLElement??class{},q1=globalThis.HTMLDialogElement??o,x=class extends(globalThis.CustomEvent??class{}){constructor(n,m={}){super(n,m.bubbles&&m.composed===void 0?{...m,composed:!0}:m)}};var S=new Set,g=0;function H(n,m){if(S.has(n))return;S.add(n),console.warn(`[figui3] ${m}`)}function Q(n,m,s){if(typeof customElements>"u")return!1;let u=customElements.get(n);if(u){if(u!==m)H(`registration:${n}`,`Custom element "${n}" is already registered with a different constructor.`);return u===m}return customElements.define(n,m,s),!0}function d(n="fig"){return g+=1,`${n}-${g.toString(36)}`}function J1(){if(typeof navigator>"u")return!1;let n=navigator.userAgent||"",m=/\b(iPad|iPhone|iPod)\b/.test(n)||/\bMacintosh\b/.test(n)&&/\bMobile\b/.test(n),s=/\bAppleWebKit\b/.test(n)&&!/\b(Chrome|Chromium|Edg|OPR|SamsungBrowser)\b/.test(n);return m||s}function l(n,m={}){let s=document.createElement("fig-icon");if(n)s.setAttribute("name",n);if(m.size)s.setAttribute("size",m.size);if(m.slot)s.setAttribute("slot",m.slot);if(m.className)s.className=m.className;return s}var n1=`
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
`,m1=`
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
`,s1=typeof CSSStyleSheet==="function"&&typeof CSSStyleSheet.prototype.replaceSync==="function"?new CSSStyleSheet:null;s1?.replaceSync(n1);var p1=typeof CSSStyleSheet==="function"&&typeof CSSStyleSheet.prototype.replaceSync==="function"?new CSSStyleSheet:null;p1?.replaceSync(m1);function e(n,m,s,u){if(!n||!s)return;if(m&&"adoptedStyleSheets"in n){if([...n.adoptedStyleSheets].includes(m))return;n.adoptedStyleSheets=[...n.adoptedStyleSheets,m];return}let f=n===document?document.documentElement:n;if(f.querySelector?.(`style[data-fig-${u}]`))return;let c=document.createElement("style");c.setAttribute(`data-fig-${u}`,""),c.textContent=s,f.prepend(c)}function Z1(n,m={}){if(e(n,s1,n1,"vertical-overflow"),m.icons)e(n,p1,m1,"shadow-icon")}if(typeof document<"u")Z1(document);function W1(){if(typeof window>"u"||!window.customElements||typeof HTMLButtonElement>"u")return!1;let n=d("fig-builtin-probe");class m extends HTMLButtonElement{}try{return customElements.define(n,m,{extends:"button"}),document.createElement("button",{is:n})instanceof m}catch(s){return!1}}var j1=J1()&&!W1(),M6=(j1?Promise.resolve().then(() => (v(),P1)):Promise.resolve()).then(()=>{}).catch((n)=>{throw n});function q(n,m){Q(n,m)}class u1 extends o{#n=!1;#u=!1;#s=new WeakMap;#f=this.#b.bind(this);#m=this.#o.bind(this);#p=this.#O.bind(this);#z=this.#R.bind(this);#T=this.#r.bind(this);#N=()=>{this.#G(),this.#x()};#c=new MutationObserver(this.#N);connectedCallback(){this.type=this.getAttribute("type")||"button",this.#n=this.hasAttribute("selected")&&this.getAttribute("selected")!=="false",this.removeEventListener("keydown",this.#f),this.removeEventListener("keyup",this.#m),this.removeEventListener("click",this.#p),this.removeEventListener("focus",this.#z),this.removeEventListener("blur",this.#T),this.addEventListener("keydown",this.#f),this.addEventListener("keyup",this.#m),this.addEventListener("click",this.#p),this.addEventListener("focus",this.#z),this.addEventListener("blur",this.#T),this.#c.observe(this,{childList:!0}),this.#I(),this.#x()}get type(){return this.getAttribute("type")||"button"}set type(n){this.setAttribute("type",n)}get selected(){return this.#n}set selected(n){if(n&&n!=="false")this.setAttribute("selected","");else this.removeAttribute("selected")}get disabled(){return this.#i()}set disabled(n){if(n&&n!=="false")this.setAttribute("disabled","");else this.removeAttribute("disabled")}#i(){return this.hasAttribute("disabled")&&this.getAttribute("disabled")!=="false"}#M(){return this.type==="select"||this.type==="upload"}#O(n){if(this.#i()){n.stopPropagation(),n.stopImmediatePropagation();return}if(this.type==="toggle")if(this.selected)this.removeAttribute("selected");else this.setAttribute("selected","");if(this.type==="submit"){let m=this.closest("form");if(m)if(typeof m.requestSubmit==="function")m.requestSubmit();else m.submit()}if(this.type==="link"){let m=this.getAttribute("href"),s=this.getAttribute("target");if(m)if(s)window.open(m,s);else window.location.href=m}}#L(){if(this.type==="select")return this.querySelector("select, fig-dropdown");if(this.type==="upload")return this.querySelector('input[type="file"], input');return null}#$(){let n=this.#L();if(n instanceof HTMLSelectElement)return n;if(n?.tagName==="FIG-DROPDOWN")return n.select||n.querySelector?.("select")||null;return null}#b(n){if(this.type==="select"){this.#a(n);return}if(this.#M()||this.#i())return;if(n.altKey||n.ctrlKey||n.metaKey||n.shiftKey)return;if(n.key==="Enter"){n.preventDefault(),this.click();return}if(n.key===" ")n.preventDefault(),this.#u=!0}#o(n){if(n.key!==" ")return;let m=this.#u;if(this.#u=!1,!m||this.#M()||this.#i())return;if(n.altKey||n.ctrlKey||n.metaKey||n.shiftKey)return;this.click()}#a(n){if(n.key!=="Enter")return;if(n.altKey||n.ctrlKey||n.metaKey||n.shiftKey)return;let m=this.#$();if(!m||m.disabled||m.multiple)return;if(typeof m.showPicker!=="function")return;n.preventDefault();try{m.showPicker()}catch{}}#R(){if(this.matches(":focus-visible"))this.setAttribute("data-focus-visible","")}#r(){this.#u=!1,this.removeAttribute("data-focus-visible")}#A(){if(this.type!=="toggle"){this.removeAttribute("aria-pressed");return}let n=this.hasAttribute("selected")&&this.getAttribute("selected")!=="false";this.setAttribute("aria-pressed",n?"true":"false")}#x(){let m=Array.from(this.querySelectorAll(':scope > fig-icon[slot="append"][data-generated="select-chevron"]')),s=m[0];if(m.slice(1).forEach((c)=>c.remove()),this.type!=="select"){s?.remove();return}if(this.querySelector(':scope > [slot="append"]:not([data-generated])')){s?.remove();return}if(s)return;let f=l("chevron",{size:"small"});f.setAttribute("slot","append"),f.setAttribute("data-generated","select-chevron"),this.append(f)}#I(){let n=this.#i();if(this.#M()){if(this.getAttribute("role")==="button")this.removeAttribute("role");this.removeAttribute("tabindex")}else this.setAttribute("role","button"),this.setAttribute("tabindex",n?"-1":"0");if(n)this.setAttribute("aria-disabled","true");else this.removeAttribute("aria-disabled");this.#G(),this.#A()}#G(){let n=this.#L();if(!n)return;if(this.#i()){if(!this.#s.has(n))this.#s.set(n,n.hasAttribute("disabled")&&n.getAttribute("disabled")!=="false");n.setAttribute("disabled","")}else if(this.#s.has(n)){let s=this.#s.get(n);if(this.#s.delete(n),s)n.setAttribute("disabled","");else n.removeAttribute("disabled")}}static get observedAttributes(){return["disabled","selected","type"]}attributeChangedCallback(n,m,s){if(m===s)return;if(!this.isConnected)return;switch(n){case"type":this.#I(),this.#x();break;case"disabled":this.#I();break;case"selected":this.#n=s!==null&&s!=="false",this.#A();break;default:break}}disconnectedCallback(){this.#u=!1,this.removeEventListener("keydown",this.#f),this.removeEventListener("keyup",this.#m),this.removeEventListener("click",this.#p),this.removeEventListener("focus",this.#z),this.removeEventListener("blur",this.#T),this.#c.disconnect()}}q("fig-button",u1);function y1(n,m="medium"){let s=n&&y[n];if(!s)return"";let u=typeof s==="string"?s:s[m==="small"?"small":"medium"];return u?`var(${u})`:""}var H1={primary:"--figma-color-icon",secondary:"--figma-color-icon-secondary",tertiary:"--figma-color-icon-tertiary",disabled:"--figma-color-icon-disabled",brand:"--figma-color-icon-brand",component:"--figma-color-icon-component",danger:"--figma-color-icon-danger",success:"--figma-color-icon-success",warning:"--figma-color-icon-warning",selected:"--figma-color-icon-selected",hover:"--figma-color-icon-hover",pressed:"--figma-color-icon-pressed",onbrand:"--figma-color-icon-onbrand",oncomponent:"--figma-color-icon-oncomponent",ondanger:"--figma-color-icon-ondanger",ondisabled:"--figma-color-icon-ondisabled",oninverse:"--figma-color-icon-oninverse",onselected:"--figma-color-icon-onselected",onsuccess:"--figma-color-icon-onsuccess",onwarning:"--figma-color-icon-onwarning"};function D1(n){if(!n)return"";if(n.startsWith("var("))return n;let m=H1[n.toLowerCase()];return m?`var(${m})`:n}class i1 extends o{static get observedAttributes(){return["name","size","color"]}connectedCallback(){this.#n()}attributeChangedCallback(n,m,s){if(m!==s)this.#n()}#n(){let n=this.getAttribute("name"),m=this.getAttribute("size")||"medium",s=y1(n,m);if(s)this.style.setProperty("--icon",s);else this.style.removeProperty("--icon");if(m==="small")this.style.setProperty("--size","var(--spacer-3)");else this.style.removeProperty("--size");let u=D1(this.getAttribute("color"));if(u)this.style.backgroundColor=u,this.style.setProperty("--icon-color",u);else this.style.removeProperty("background-color"),this.style.removeProperty("--icon-color");if(!this.hasAttribute("aria-hidden"))this.setAttribute("aria-hidden","true")}}q("fig-icon",i1);var K1=['[slot="trailing"]',".fig-layer-actions","button","fig-button","a[href]","input","select","textarea","summary","label[for]","[contenteditable]","[tabindex]",'[role="button"]','[role="link"]','[role="switch"]'].join(",");class I extends o{static get observedAttributes(){return["label","selected","open","visible","locked","disabled","actions"]}#n=N("div",{part:"target"});#u;#s;#f=N("div",{role:"group",part:"children"},[N("slot")]);#m;#p;#z=new MutationObserver(()=>this.#M());#T=null;#N=null;#c=null;#i=0;constructor(){super();this.attachShadow({mode:"open"}).append(this.#n,this.#f),this.addEventListener("click",this.#$),this.addEventListener("keydown",this.#b)}connectedCallback(){if(!this.hasAttribute("role"))this.setAttribute("role","treeitem");if(this.#M(),!this.hasAttribute("label")&&this.#s?.isConnected)this.#i=requestAnimationFrame(()=>{if(!this.hasAttribute("label")&&this.#s?.isConnected)H("fig-layer-row","fig-layer requires a direct .fig-layer-row child or a label attribute.")})}disconnectedCallback(){cancelAnimationFrame(this.#i),this.#z.disconnect()}#M(){this.#z.disconnect();let n=this.querySelector(":scope > .fig-layer-row");if(this.#O(n),n){if(this.#u??=N("slot",{name:"row"}),this.#n.firstChild!==this.#u)this.#n.replaceChildren(this.#u);if(n.slot!=="row")n.slot="row";if(this.#m=n.querySelector(".fig-layer-chevron"),!this.#m)this.#m=N("span",{className:"fig-layer-chevron"}),n.prepend(this.#m);this.#z.observe(n,{childList:!0,subtree:!0,characterData:!0})}else{if(this.#s??=N("div",{part:"row"},[N("span",{part:"chevron"}),N("slot",{name:"leading"}),N("label",{part:"label"}),N("slot",{name:"trailing",part:"actions"}),N("slot",{name:"toggles"})]),this.#n.firstChild!==this.#s)this.#n.replaceChildren(this.#s);this.#m=this.#s.firstElementChild,this.#s.querySelector("label").textContent=this.label}this.#z.observe(this,{childList:!0});let m=n?.querySelector("label, .fig-layer-name")?.textContent??n?.textContent??this.label;if(!this.hasAttribute("aria-label")||this.getAttribute("aria-label")===this.#N)this.#N=m.trim(),this.setAttribute("aria-label",this.#N);this.#L()}#O(n){let m=n?n.querySelector(".fig-layer-actions"):this.querySelector(':scope > [slot="trailing"]');if(!this.actions||m){this.#p?.remove(),this.#p=null;return}if(!this.#p){let u=(f,c)=>N("fig-button",{type:"toggle",icon:!0,variant:"ghost","data-action":f,"aria-label":c},N("fig-icon",{size:"small"}));this.#p=N("span",{slot:"toggles","data-generated":"layer-actions"},[u("locked","Lock layer"),u("visible","Toggle visibility")]),this.#p.addEventListener("click",(f)=>{f.stopPropagation();let c=f.target.closest("fig-button");if(!c||this.disabled)return;if(c.dataset.action==="locked")this.locked=c.selected;else this.visible=c.selected})}let s=n??this;if(this.#p.parentNode!==s)s.append(this.#p)}#L(){let n=!!this.querySelector(":scope > fig-layer");if(this.#f.hidden=!n||!this.open,this.#n.inert=this.disabled,this.#p){let[s,u]=this.#p.children;s.toggleAttribute("selected",this.locked),u.toggleAttribute("selected",this.visible),s.firstElementChild.setAttribute("name",this.locked?"locked":"unlocked"),u.firstElementChild.setAttribute("name",this.visible?"visible":"hidden"),s.disabled=u.disabled=this.disabled}if(this.disabled)this.#T??=this.getAttribute("tabindex")??"0",this.tabIndex=-1;else if(this.#T!==null||!this.hasAttribute("tabindex"))this.setAttribute("tabindex",this.#T??"0"),this.#T=null;if(this.setAttribute("aria-disabled",String(this.disabled)),this.setAttribute("aria-selected",String(this.selected)),!this.hasAttribute("aria-description")||this.getAttribute("aria-description")===this.#c)if(this.#c=[this.locked&&"Locked",!this.visible&&"Hidden"].filter(Boolean).join(", "),this.#c)this.setAttribute("aria-description",this.#c);else this.removeAttribute("aria-description");let m=this.#m;if(m.tabIndex=-1,n)this.setAttribute("aria-expanded",String(this.open)),m.setAttribute("role","button"),m.setAttribute("aria-label",this.open?"Collapse layer":"Expand layer"),m.setAttribute("aria-expanded",String(this.open)),m.setAttribute("aria-disabled",String(this.disabled));else{this.removeAttribute("aria-expanded");for(let s of["role","aria-label","aria-expanded","aria-disabled"])m.removeAttribute(s)}}#$=(n)=>{if(this.disabled||n.defaultPrevented)return;let m=n.composedPath();if(m.find((s)=>s instanceof I)!==this)return;if(m.includes(this.#m)){if(n.stopPropagation(),this.focus({preventScroll:!0}),this.hasAttribute("aria-expanded"))this.open=!this.open;return}if(m[0]!==this&&!m.includes(this.#n))return;if(m.slice(0,m.indexOf(this)).some((s)=>s.matches?.(K1)))return;this.focus({preventScroll:!0}),this.#a()};#b=(n)=>{if(this.disabled||n.defaultPrevented||n.altKey||n.metaKey||n.ctrlKey)return;let[m]=n.composedPath();if(m===this.#m&&["Enter"," "].includes(n.key)){if(n.preventDefault(),!n.repeat)this.#m.click();return}if(m!==this)return;switch(n.key){case"Enter":case" ":if(n.preventDefault(),!n.repeat)this.#a();break;case"ArrowRight":if(!this.hasAttribute("aria-expanded"))return;if(n.preventDefault(),!this.open)this.open=!0;else this.querySelector(':scope > fig-layer:not([aria-disabled="true"])')?.focus();break;case"ArrowLeft":if(n.preventDefault(),this.open&&this.hasAttribute("aria-expanded"))this.open=!1;else if(this.parentElement instanceof I&&!this.parentElement.disabled)this.parentElement.focus();break}};#o(){let n=this;while(n.parentElement instanceof I)n=n.parentElement;return n}#a(){if(!this.dispatchEvent(new x("activate",{bubbles:!0,cancelable:!0,detail:{value:this.value}}))||!this.autoSelect||this.selected||!this.isConnected||this.disabled)return;let m=this.#o();if(m.selected&&m.autoSelect)m.selected=!1;for(let s of m.querySelectorAll("fig-layer[selected]"))if(s.selected&&s.autoSelect&&s.#o()===m)s.selected=!1;this.selected=!0,this.dispatchEvent(new x("change",{bubbles:!0,detail:{selected:!0,value:this.value}}))}get label(){return this.getAttribute("label")??""}set label(n){this.setAttribute("label",n??"")}get value(){return this.getAttribute("value")??""}set value(n){this.setAttribute("value",n??"")}get variant(){return this.getAttribute("variant")==="component"?"component":"default"}set variant(n){if(n==="component")this.setAttribute("variant",n);else this.removeAttribute("variant")}get autoSelect(){return this.closest("fig-layer[auto-select]")?.getAttribute("auto-select")!=="false"}set autoSelect(n){this.setAttribute("auto-select",String(n))}get selected(){return O(this,"selected")}set selected(n){this.#R("selected",n)}get locked(){return O(this,"locked")}set locked(n){this.#R("locked",n)}get actions(){return this.getAttribute("actions")!=="false"}set actions(n){this.setAttribute("actions",String(n))}get disabled(){return O(this,"disabled")}set disabled(n){this.#R("disabled",n)}get open(){return O(this,"open")}set open(n){this.setAttribute("open",String(n!=null&&n!==!1&&n!=="false"))}get visible(){return this.getAttribute("visible")!=="false"}set visible(n){this.setAttribute("visible",String(n!==!1&&n!=="false"))}#R(n,m){if(m===!1||m==="false"||m==null)this.removeAttribute(n);else this.setAttribute(n,"")}attributeChangedCallback(n,m,s){if(m===s)return;if(this.isConnected&&this.#m){if(n==="open"&&!this.open){let c=this.getRootNode().activeElement;if(c&&this.contains(c)&&c.closest("fig-layer")!==this)this.focus()}if(n==="label"||n==="actions")this.#M();else this.#L()}if(!["open","visible","locked"].includes(n))return;if((m!=="false"&&(n==="visible"||m!==null))===this[n])return;let f={open:"openchange",visible:"visibilitychange",locked:"lockchange"}[n];this.dispatchEvent(new x(f,{bubbles:!0,detail:{[n]:this[n]}}))}}Q("fig-layer",I);/*!
MIT License
Copyright (c) 2026 Rogie King
License: https://github.com/rogie/figui3/blob/main/LICENSE
*/
