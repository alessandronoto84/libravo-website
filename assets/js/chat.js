// Chat-Assistent. Läuft ganz im Browser: keine Anfrage an einen Server, kein Cookie, kein Speicher. Antworten: chat-wissen.js
(function(){
  var WISSEN=window.LibravoChat,MAIL='info@libravo.de',MAX=300;
  if(!WISSEN)return;
  function el(tag,attr,kinder){
    var e=document.createElement(tag);
    Object.keys(attr||{}).forEach(function(k){if(k==='text')e.textContent=attr[k];else e.setAttribute(k,attr[k]);});
    (kinder||[]).forEach(function(k){e.appendChild(k);});
    return e;
  }
  var knopf=el('button',{type:'button','class':'chat-open','aria-expanded':'false','aria-controls':'chat',text:'Fragen zu Libravo?'});
  var zu=el('button',{type:'button','class':'chat-close','aria-label':'Chat schließen',text:'Schließen'});
  var log=el('div',{'class':'chat-log',role:'log','aria-live':'polite','aria-label':'Gespräch',tabindex:'0'});
  var wahl=el('div',{'class':'chat-chips',role:'group','aria-label':'Häufige Fragen'});
  var feld=el('textarea',{id:'chat-feld',rows:'1',maxlength:String(MAX),placeholder:'Deine Frage',enterkeyhint:'send'});
  var senden=el('button',{type:'submit','class':'btn solid sm',text:'Senden'});
  var form=el('form',{'class':'chat-form'},[el('label',{'class':'sr','for':'chat-feld',text:'Deine Frage zu Libravo'}),feld,senden]);
  var recht=el('p',{'class':'chat-note'},[document.createTextNode('Automatischer Assistent, keine Beratung. Deine Fragen bleiben in deinem Browser. '),el('a',{href:'/datenschutz#chat',text:'Datenschutz'})]);
  var fenster=el('section',{id:'chat','class':'chat',role:'dialog','aria-labelledby':'chat-titel',hidden:''},[
    el('div',{'class':'chat-head dark'},[el('h2',{id:'chat-titel',text:'Frag Libravo'}),zu]),log,form,recht]);

  // Antworten kommen als Text: Absätze, Listen mit „- “, **fett** und eigene Adressen. Nie als HTML einsetzen.
  function inhalt(ziel,text){
    var muster=/\*\*([^*]+)\*\*|(info@libravo\.de)|((?:https?:\/\/)?(?:www\.)?libravo\.de(?:\/[a-z#\/-]*)?)/g,m,ab=0;
    while((m=muster.exec(text))){
      ziel.appendChild(document.createTextNode(text.slice(ab,m.index)));ab=muster.lastIndex;
      if(m[1])ziel.appendChild(el('b',{text:m[1]}));
      else if(m[2])ziel.appendChild(el('a',{href:'mailto:'+MAIL,text:MAIL}));
      else ziel.appendChild(el('a',{href:m[3].replace(/^(https?:\/\/)?(www\.)?libravo\.de/,'')||'/',text:m[3]}));
    }
    ziel.appendChild(document.createTextNode(text.slice(ab)));
  }
  function blase(wer,text){
    var b=el('div',{'class':'chat-msg '+wer},[el('span',{'class':'sr',text:wer==='du'?'Du: ':'Assistent: '})]),liste=null;
    text.split('\n').forEach(function(z){
      z=z.trim();if(!z){liste=null;return;}
      var p=z.match(/^[-•*]\s+(.*)/);
      if(p){if(!liste){liste=el('ul');b.appendChild(liste);}var li=el('li');inhalt(li,p[1]);liste.appendChild(li);}
      else{liste=null;var a=el('p');inhalt(a,z);b.appendChild(a);}
    });
    log.appendChild(b);return b;
  }
  function zeige(b){log.scrollTop=Math.max(0,b.offsetTop-log.offsetTop-12);}
  function chips(texte){
    wahl.textContent='';wahl.hidden=!texte.length;
    texte.forEach(function(t){var c=el('button',{type:'button',text:t});c.addEventListener('click',function(){frage(t);});wahl.appendChild(c);});
    log.appendChild(wahl);
  }
  function wachse(){feld.style.height='auto';feld.style.height=Math.min(feld.scrollHeight+2,120)+'px';}
  function frage(text){
    text=text.trim().slice(0,MAX);if(!text)return;
    if(document.activeElement!==feld)log.focus({preventScroll:true});
    feld.value='';wachse();
    var mein=blase('du',text),e=WISSEN.antwort(text);
    blase('ki',(e.frage?'**'+e.frage+'**\n':'')+e.a);chips(e.n);zeige(mein);
  }
  var von=null;
  // Auf schmalen Bildschirmen füllt das Fenster alles: dann ist die Seite dahinter für Tastatur und Vorleser gesperrt.
  var schmal=matchMedia('(max-width:640px)');
  function sperre(){
    var an=!fenster.hidden&&schmal.matches;
    if(an)fenster.setAttribute('aria-modal','true');else fenster.removeAttribute('aria-modal');
    [].forEach.call(document.body.children,function(e){if(e!==fenster)e.inert=an;});
  }
  schmal.addEventListener('change',sperre);
  function offen(ja){
    fenster.hidden=!ja;knopf.hidden=ja;knopf.setAttribute('aria-expanded',ja?'true':'false');
    document.documentElement.classList.toggle('chat-an',ja);sperre();
    if(ja){if(matchMedia('(hover:hover)').matches)feld.focus();else zu.focus();}else{da=true;(von||knopf).focus({preventScroll:true});von=null;}
  }
  knopf.addEventListener('click',function(){offen(true);});
  zu.addEventListener('click',function(){offen(false);});
  fenster.addEventListener('keydown',function(e){if(e.key==='Escape'){e.stopPropagation();offen(false);}});
  fenster.addEventListener('click',function(e){var a=e.target.closest('a');if(a&&innerWidth<=640&&/#/.test(a.getAttribute('href'))&&a.pathname===location.pathname)offen(false);});
  form.addEventListener('submit',function(e){e.preventDefault();frage(feld.value);});
  feld.addEventListener('input',wachse);
  feld.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();frage(feld.value);}});
  blase('ki',WISSEN.gruss);chips(WISSEN.start);
  // Am Seitenanfang würde der Knopf das Handy-Bild verdecken: erst nach dem ersten Scrollen zeigen. Im Abschnitt „Fragen“ steht ein fester Knopf.
  var da=false;
  function zeigen(){if(!da&&(scrollY>80||document.documentElement.scrollHeight<=innerHeight)){da=true;if(fenster.hidden)knopf.hidden=false;}}
  knopf.hidden=true;addEventListener('scroll',zeigen,{passive:true});
  [].forEach.call(document.querySelectorAll('[data-chat]'),function(b){b.hidden=false;b.addEventListener('click',function(){von=b;offen(true);});});
  document.body.appendChild(knopf);document.body.appendChild(fenster);zeigen();
})();
