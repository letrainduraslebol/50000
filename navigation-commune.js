/* Navigation commune : amélioration progressive, sans dépendance. */
(function(){
  "use strict";
  function init(){
    // Rediriger la navigation des anciens outils avant de construire le menu.
    for(const a of document.querySelectorAll("a[href]")){
      const ref=a.getAttribute("href").replace(/^\//,"").replace(/\.html$/,"");
      const targets={"50000-99555":["/50000-00986#inventaire","INVENTAIRE"],"50000-99556":["/50000-00986?etat=oui#inventaire","TRAJETS AFFECTÉS"],"50000-Y5500":["/50000-00550","ORGANIGRAMME"]};
      if(Object.hasOwn(targets,ref)){const [href,label]=targets[ref];a.setAttribute("href",href);if(a.textContent.trim()===ref)a.textContent=label;}
    }
    for(const span of document.querySelectorAll(".mesure-reference span")){const labels={"50000-99555":"INVENTAIRE","50000-99556":"TRAJETS AFFECTÉS"};if(Object.hasOwn(labels,span.textContent.trim()))span.textContent=labels[span.textContent.trim()];}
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
      bar.classList.toggle("tdrb-menu-compact",mq.matches);
      if(!mq.matches)setOpen(false);
    }
    fitMenu();
    if(mq.addEventListener)mq.addEventListener("change",fitMenu);
    else if(mq.addListener)mq.addListener(fitMenu);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
