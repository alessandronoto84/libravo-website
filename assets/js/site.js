// Menü auf schmalen Bildschirmen öffnen und schließen
(function(){
  document.documentElement.classList.add('js');
  var btn=document.querySelector('.menu-btn'),nav=document.getElementById('nav');
  if(!btn||!nav)return;
  function set(open){nav.classList.toggle('open',open);btn.setAttribute('aria-expanded',open?'true':'false');btn.textContent=open?'Schließen':'Menü';}
  btn.addEventListener('click',function(){set(!nav.classList.contains('open'));});
  nav.addEventListener('click',function(e){if(e.target.tagName==='A')set(false);});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&nav.classList.contains('open')){set(false);btn.focus();}});
})();

// Umschalter für Einblicke und Preise (ohne JavaScript bleiben alle Ansichten untereinander sichtbar)
(function(){
  function show(tab,opt){
    opt=opt||{};
    var tabs=[].slice.call(tab.closest('[data-tabs]').querySelectorAll('[role=tab]'));
    tabs.forEach(function(x){
      var on=x===tab,panel=document.getElementById(x.getAttribute('aria-controls'));
      x.setAttribute('aria-selected',on?'true':'false');
      x.tabIndex=on?0:-1;
      panel.hidden=!on;
      panel.classList.toggle('in',on&&!opt.first);
    });
    // auf schmalen Bildschirmen den gewählten Reiter ganz in die Leiste holen
    var rail=tab.closest('.rail');if(rail&&!opt.first)rail.scrollTo({left:tab.offsetLeft-rail.offsetLeft-(rail.clientWidth-tab.offsetWidth)/2,behavior:'smooth'});
    if(opt.focus)tab.focus({preventScroll:!!opt.scroll});
    if(opt.scroll)(tab.closest('.explorer')||tab.parentNode).scrollIntoView();
  }
  [].forEach.call(document.querySelectorAll('[data-tabs]'),function(list){
    var tabs=[].slice.call(list.querySelectorAll('[role=tab]'));
    tabs.forEach(function(t,i){
      t.addEventListener('click',function(){show(t);});
      t.addEventListener('keydown',function(e){
        var n=null,k=e.key;
        if(k==='ArrowRight'||k==='ArrowDown')n=tabs[(i+1)%tabs.length];
        else if(k==='ArrowLeft'||k==='ArrowUp')n=tabs[(i-1+tabs.length)%tabs.length];
        else if(k==='Home')n=tabs[0];
        else if(k==='End')n=tabs[tabs.length-1];
        if(n){e.preventDefault();show(n,{focus:true});}
      });
    });
    show(tabs[0],{first:true});
  });
  // Links, die einen Tarif-Reiter mit öffnen
  [].forEach.call(document.querySelectorAll('a[data-tab]'),function(a){
    a.addEventListener('click',function(e){e.preventDefault();show(document.getElementById(a.getAttribute('data-tab')),{focus:true,scroll:true});});
  });
})();

// Smartphone im Kopfbereich: blättern per Klick, Wischen oder Pfeil, neigt sich zur Maus
(function(){
  var box=document.querySelector('[data-phone]');if(!box)return;
  var ph=box.querySelector('.phone'),sc=box.querySelector('.screens'),im=[].slice.call(sc.querySelectorAll('img')),
      name=box.querySelector('.phone-nav b'),pos=box.querySelector('.phone-nav span'),cur=0,
      calm=window.matchMedia('(prefers-reduced-motion:reduce)');
  function label(i){if(i===cur||!im[i])return;cur=i;name.textContent=im[i].getAttribute('data-name');pos.textContent=(i+1)+' von '+im.length;}
  function go(i){i=(i+im.length)%im.length;im[i].loading='eager';sc.scrollTo({left:i*sc.clientWidth,behavior:calm.matches?'auto':'smooth'});}
  sc.addEventListener('scroll',function(){label(Math.round(sc.scrollLeft/sc.clientWidth));},{passive:true});
  ph.addEventListener('click',function(){go(cur+1);});
  [].forEach.call(box.querySelectorAll('[data-step]'),function(b){b.addEventListener('click',function(){go(cur+ +b.getAttribute('data-step'));});});
  sc.addEventListener('keydown',function(e){var d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(d){e.preventDefault();go(cur+d);}});
  box.addEventListener('pointerenter',function(){im.forEach(function(x){x.loading='eager';});});
  box.addEventListener('pointermove',function(e){
    if(e.pointerType!=='mouse'||calm.matches)return;
    var r=box.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
    ph.classList.add('live');ph.style.transform='rotateY('+(x*26).toFixed(1)+'deg) rotateX('+(-y*14).toFixed(1)+'deg) scale(1.03)';
  });
  box.addEventListener('pointerleave',function(){ph.classList.remove('live');ph.style.transform='';});
})();

// Fahrplan: Seiten fliegen vom Sprechen bis zum fertigen Buch. Ohne JavaScript steht das Schlussbild.
(function(){
  var svg=document.querySelector('.stage');if(!svg)return;
  var NS='http://www.w3.org/2000/svg',btn=document.querySelector('.play'),air=svg.querySelector('.air'),
      li=[].slice.call(document.querySelectorAll('.lanes li')),calm=window.matchMedia('(prefers-reduced-motion:reduce)'),
      tall=window.matchMedia('(max-width:900px)'),LEN=22.5,
      WIDE={person:[70,190],phone:[262,190],claude:[462,190],lector:[668,190],book:[862,190],out:[1030,190]},
      TALL={person:[84,150],phone:[262,150],claude:[84,460],lector:[256,460],book:[84,770],out:[262,770]},
      P=WIDE,st={},q=function(s){return svg.querySelector(s);};
  ['person','phone','claude','lector','book'].forEach(function(k){st[k]=q('[data-st='+k+']');});
  var waves=svg.querySelectorAll('.voice path'),fix=svg.querySelectorAll('.fix path'),lines=svg.querySelectorAll('.lines path'),pen=q('.pen'),bk=q('.bk'),mic=q('.mic'),
      glow={person:st.person.querySelector('.glow'),phone:st.phone.querySelector('.glow'),claude:st.claude.querySelector('.glow'),lector:st.lector.querySelector('.glow'),book:st.book.querySelector('.glow')};
  function el(n,a,up){var e=document.createElementNS(NS,n);Object.keys(a).forEach(function(k){e.setAttribute(k,a[k]);});if(up)up.appendChild(e);return e;}
  // Dokument mit Schild darüber: genau ein Blatt je Übergabe, damit die Linie ruhig bleibt
  function page(txt,stack){
    var g=el('g',{'class':'pg'}),w=44,h=58,bw=txt.length*7.7+22;
    if(stack){el('rect',{'class':'back',x:-w/2+7,y:-h/2+7,width:w,height:h,rx:2},g);}
    el('rect',{x:-w/2,y:-h/2,width:w,height:h,rx:2},g);
    el('path',{'class':'hd',d:'M-13 -19H7'},g);el('path',{d:'M-13 -10H13M-13 -2H13M-13 6H13M-13 14H13M-13 22H3'},g);
    el('rect',{'class':'tag',x:-bw/2,y:-h/2-34,width:bw,height:26,rx:13},g);
    el('text',{y:-h/2-16},g).textContent=txt;
    g.style.display='none';air.appendChild(g);return g;
  }
  // kleines Buch, kopiert aus der ersten Plattform-Zeile
  var outs=[].slice.call(svg.querySelectorAll('.out')),OY=[-81,-35,11,57];
  function oy(n){return P.out[1]+OY[n];}
  function mini(){var g=outs[0].cloneNode(true);g.removeChild(g.querySelector('text'));g.setAttribute('class','mini');g.style.display='none';air.appendChild(g);return g;}
  // Flüge: von, nach, Start, Dauer, Bogenhöhe, Versatz am Start und Ziel
  var F=[],i;
  function doc(txt,a,b,t,d,stack){F.push({g:page(txt,stack),a:a,b:b,t:t,d:d,h:66,o:[0,-44],e:[0,-44],s:.6});}
  doc('Interview','person','phone',1.2,2.6);
  doc('Buchbibel','phone','claude',4.4,2.4);
  doc('Produktionssystem','phone','claude',6,2.4);
  doc('Rohmanuskript','claude','lector',9.8,2.4,1);
  doc('Fertiges Manuskript','lector','book',13,2.4,1);
  for(i=0;i<4;i++)F.push({g:mini(),a:'book',out:i,t:16+i*.3,d:1,h:0,o:[64,0],s:.7,keep:1});
  var ON=[.3,4.2,5.9,8,12,13.2,14,14.8];
  function c(x){return x<0?0:x>1?1:x;}
  function ease(x){return x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2;}
  function bump(t,a,b){return c((t-a)/.5)*c((b-t)/.6);}
  function draw(t){
    F.forEach(function(f){
      var u=(t-f.t)/f.d;if(u<=0||u>=1){f.g.style.display='none';return;}
      var k=ease(u),A=P[f.a],B=f.keep?[P.out[0]-58,oy(f.out)]:[P[f.b][0]+f.e[0],P[f.b][1]+f.e[1]],x0=A[0]+f.o[0],y0=A[1]+f.o[1],x1=B[0],y1=B[1],h=f.h,
          s=u<.25?f.s+(1-f.s)*u*4:u>.8&&!f.keep?1-(1-f.s)*(u-.8)*5:1;
      // schmal: Wechsel in die nächste Reihe läuft durch die Lücke zwischen den Reihen
      if(!f.keep&&tall.matches){y0=y1=A[1]+(A[1]!==P[f.b][1]?195:6);h=0;}
      f.g.style.display='';f.g.setAttribute('opacity',Math.min(1,u*6,f.keep?1:(1-u)*6).toFixed(2));
      f.g.setAttribute('transform','translate('+(x0+(x1-x0)*k).toFixed(1)+' '+(y0+(y1-y0)*k-4*h*k*(1-k)).toFixed(1)+') scale('+s.toFixed(2)+')');
    });
    var talk=bump(t,.2,4.6);
    [].forEach.call(waves,function(w,n){w.setAttribute('opacity',(talk*(.25+.75*Math.max(0,Math.sin(t*7-n*1.1)))).toFixed(2));});
    mic.setAttribute('r',(14+talk*2*Math.abs(Math.sin(t*5))).toFixed(1));
    [['person',.2,4],['phone',3.2,7.4],['claude',7.6,11.4],['lector',11.4,14.6],['book',14.6,18.4]].forEach(function(z){glow[z[0]].style.opacity=(bump(t,z[1],z[2])*.16).toFixed(3);});
    // Das Manuskript schreibt sich Zeile für Zeile, der Stift geht mit
    var w=c((t-7.9)/2)*7,n0=Math.min(6,Math.floor(w)),wd=n0===6?40:68;
    [].forEach.call(lines,function(p,n){var full=n===6?40:68,v=c(w-n);p.setAttribute('d','M-36 '+(-34+n*14)+'h'+(full*v).toFixed(1));p.setAttribute('opacity',v>0?1:0);});
    pen.setAttribute('opacity',c((t-7.6)/.3).toFixed(2));
    pen.setAttribute('transform','translate('+(-36+wd*c(w-n0)).toFixed(1)+' '+(-34+n0*14)+')');
    [].forEach.call(fix,function(p,n){p.setAttribute('opacity',c((t-12.1-n*.3)/.25).toFixed(2));});
    outs.forEach(function(g,n){g.setAttribute('opacity',(.38+.62*c((t-16.9-n*.3)/.3)).toFixed(2));});
    var b=c((t-14.9)/1.1);bk.setAttribute('opacity',b.toFixed(2));bk.setAttribute('transform','translate(0 '+((1-ease(b))*18).toFixed(1)+') scale('+(.9+.1*ease(b)).toFixed(3)+')');
    li.forEach(function(x,n){var on=t>=ON[n];x.classList.toggle('on',on);x.classList.toggle('now',on&&t<(ON[n+1]||18.4));});
  }
  function lay(){
    P=tall.matches?TALL:WIDE;svg.classList.toggle('tall',tall.matches);svg.setAttribute('viewBox',tall.matches?'0 -26 350 936':'0 0 1120 336');
    outs.forEach(function(g,n){g.setAttribute('transform','translate('+(P.out[0]-58)+' '+oy(n)+')');});
    Object.keys(P).forEach(function(k){if(st[k])st[k].setAttribute('transform','translate('+P[k]+')');var l=q('[data-lab='+k+']');l.setAttribute('transform','translate('+P[k][0]+' '+(P[k][1]+(tall.matches?102:110))+')');});
    draw(T);
  }
  var T=LEN-.3,run=!calm.matches,seen=false,last=0,raf=0;
  function tick(n){raf=0;if(!run||!seen)return;if(last)T+=Math.min(.1,(n-last)/1000);last=n;if(T>=LEN)T=0;draw(T);raf=requestAnimationFrame(tick);}
  function kick(){last=0;if(run&&seen&&!raf)raf=requestAnimationFrame(tick);}
  function lbl(){btn.textContent=run?'Animation anhalten':'Animation abspielen';}
  btn.hidden=false;lbl();
  btn.addEventListener('click',function(){run=!run;lbl();kick();});
  tall.addEventListener('change',lay);
  calm.addEventListener('change',function(){if(calm.matches){run=false;T=LEN-.3;draw(T);lbl();}});
  if(run)T=0;lay();
  new IntersectionObserver(function(e){seen=e[e.length-1].isIntersecting;kick();},{threshold:.15}).observe(svg);
  svg.stageAt=function(t){run=false;lbl();T=t;draw(t);};
})();
