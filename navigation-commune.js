/* Navigation commune : amélioration progressive, sans dépendance. */
(function(){
  "use strict";
  function init(){
    if(document.querySelector(".tdrb-menu"))return;
    const source=document.querySelector("body > .tdrb-source, main > header > nav.navigation-70000, main > header > nav.navigation, main > header > nav.reference");
    if(!source)return;
    const anchors=Array.from(source.querySelectorAll("a[href]"));
    if(!anchors.length)return;
    const icon='<svg class="tdrb-home-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10 12 3l9 7v11h-7v-7h-4v7H3z"/></svg>';
    function copyLink(a){
      const link=document.createElement("a");
      for(const attr of ["href","target","rel","aria-current","title"])if(a.hasAttribute(attr))link.setAttribute(attr,a.getAttribute(attr));
      const label=(a.getAttribute("aria-label")||a.textContent).trim().toUpperCase();
      const span=document.createElement("span");span.className="tdrb-link-label";span.textContent=label;link.appendChild(span);
      if(label==="ACCUEIL")link.insertAdjacentHTML("afterbegin",icon);
      return link;
    }
    const bar=document.createElement("div");bar.className="tdrb-menu";
    const inner=document.createElement("div");inner.className="tdrb-menu-inner";
    const current=copyLink(anchors.find(a=>a.getAttribute("aria-current")==="page")||anchors[0]);current.className="tdrb-mobile-current";
    const toggle=document.createElement("button");toggle.type="button";toggle.className="tdrb-toggle";
    toggle.setAttribute("aria-label","Ouvrir le menu");toggle.setAttribute("aria-expanded","false");toggle.setAttribute("aria-controls","tdrb-menu-links");
    toggle.innerHTML='<svg class="tdrb-open" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18M3 12h18M3 19h18"/></svg><svg class="tdrb-close" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19"/></svg><span class="tdrb-open-label" aria-hidden="true">MENU</span><span class="tdrb-close-label" aria-hidden="true">FERMER</span>';
    const links=document.createElement("nav");links.className="tdrb-links";links.id="tdrb-menu-links";links.setAttribute("aria-label","Navigation principale");
    anchors.forEach(a=>links.appendChild(copyLink(a)));
    function setOpen(open){toggle.setAttribute("aria-expanded",String(open));toggle.setAttribute("aria-label",open?"Fermer le menu":"Ouvrir le menu");links.classList.toggle("tdrb-expanded",open);}
    toggle.addEventListener("click",()=>setOpen(toggle.getAttribute("aria-expanded")!=="true"));
    links.addEventListener("click",e=>{if(e.target.closest("a"))setOpen(false);});
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&toggle.getAttribute("aria-expanded")==="true"){setOpen(false);toggle.focus();}});
    document.addEventListener("click",e=>{if(!bar.contains(e.target))setOpen(false);});
    const mq=window.matchMedia("(max-width:900px)");if(mq.addEventListener)mq.addEventListener("change",()=>setOpen(false));
    inner.append(current,toggle,links);bar.appendChild(inner);document.body.prepend(bar);
    source.classList.add("tdrb-original");document.body.classList.add("tdrb-menu-ready");
    function fitMenu(){
      bar.classList.remove("tdrb-menu-compact");
      if(mq.matches){bar.classList.add("tdrb-menu-compact");return;}
      const compact=links.scrollWidth>links.clientWidth+1;
      bar.classList.toggle("tdrb-menu-compact",compact);
      if(!compact)setOpen(false);
    }
    fitMenu();
    window.addEventListener("resize",fitMenu,{passive:true});
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fitMenu);
    if(typeof ResizeObserver==="function"){
      let lastWidth=bar.clientWidth;
      const observer=new ResizeObserver(()=>{
        const width=bar.clientWidth;
        if(width!==lastWidth){lastWidth=width;fitMenu();}
      });
      observer.observe(bar);
    }
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
