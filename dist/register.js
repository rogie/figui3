var o=((e)=>typeof require<"u"?require:typeof Proxy<"u"?new Proxy(e,{get:(n,r)=>(typeof require<"u"?require:n)[r]}):e)(function(e){if(typeof require<"u")return require.apply(this,arguments);throw Error('Dynamic require of "'+e+'" is not supported')});/*!
MIT License
Copyright (c) 2026 Rogie King
License: https://github.com/rogie/figui3/blob/main/LICENSE
*/var i;function t(){return typeof window<"u"&&typeof document<"u"&&typeof customElements<"u"}function u(){if(!t())return Promise.resolve();return i??=import("./fig.js").then(()=>{}),i}async function f(){if(!t())return;await u()}export{u as registerFigUI,f as register};
