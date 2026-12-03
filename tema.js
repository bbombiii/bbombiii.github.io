/* SEI: tema por franja del dia (sol de Madrid, calculado en local, sin red).
   amanecer: salida-30min a salida+60 | manana: hasta 12:30 | tarde: hasta puesta-45 | atardecer: puesta-45 a puesta+45 | noche: desde puesta+45 hasta las 4:00 | medianoche (previo al amanecer): 4:00 a salida-30. (4.4.4, el usuario 1-dic 18:13)
   Respaldo: localStorage sei_tema_auto='0' fija "noche" (el fondo anterior). ?tema=nombre fuerza un tema (solo esa carga). */
(function(){
  var LAT=40.4168, LON=-3.7038, TZ='Europe/Madrid';
  var BG={noche:'#010a33',medianoche:'#050d24',amanecer:'#1a0f0b',manana:'#06202e',tarde:'#08202c',atardecer:'#1a1640'};
  var LOW={};
  function parts(d){var f=new Intl.DateTimeFormat('en-GB',{timeZone:TZ,year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',hour12:false}).formatToParts(d),o={};f.forEach(function(p){o[p.type]=+p.value});if(o.hour===24)o.hour=0;return o}
  function sun(y,m,dd,offMin){
    var N=Math.round((Date.UTC(y,m-1,dd)-Date.UTC(y,0,0))/864e5),g=2*Math.PI/365*(N-1);
    var eq=229.18*(0.000075+0.001868*Math.cos(g)-0.032077*Math.sin(g)-0.014615*Math.cos(2*g)-0.040849*Math.sin(2*g));
    var d=0.006918-0.399912*Math.cos(g)+0.070257*Math.sin(g)-0.006758*Math.cos(2*g)+0.000907*Math.sin(2*g)-0.002697*Math.cos(3*g)+0.00148*Math.sin(3*g);
    var la=LAT*Math.PI/180,c=Math.cos(90.833*Math.PI/180)/(Math.cos(la)*Math.cos(d))-Math.tan(la)*Math.tan(d);
    c=Math.max(-1,Math.min(1,c));var ha=Math.acos(c)*180/Math.PI;
    return {rise:720-4*(LON+ha)-eq+offMin,set:720-4*(LON-ha)-eq+offMin};
  }
  function franja(now){
    var p=parts(now);
    var utcMin=now.getUTCHours()*60+now.getUTCMinutes();
    var loc=p.hour*60+p.minute, off=loc-utcMin; if(off>720)off-=1440; if(off<-720)off+=1440;
    var s=sun(p.year,p.month,p.day,off), R=s.rise, S=s.set;
    if(loc<240)return 'noche';
    if(loc<R-30)return 'medianoche';
    if(loc<R+60)return 'amanecer';
    if(loc<750)return 'manana';
    if(loc<S-45)return 'tarde';
    if(loc<S+45)return 'atardecer';
    return 'noche';
  }
  function apply(){
    try{document.documentElement.style.setProperty('--dpr',String(window.devicePixelRatio||1))}catch(e){}
    var t='noche';
    try{
      var q=/[?&]tema=([a-z]+)/.exec(location.search);
      if(q&&BG[q[1]])t=q[1];
      else if(localStorage.getItem('sei_tema_auto')!=='0')t=franja(new Date());
    }catch(e){}
    var h=document.documentElement;
    if(h.getAttribute('data-tema')!==t){h.setAttribute('data-tema',t);if(LOW[t])h.setAttribute('data-low','1');else h.removeAttribute('data-low');
      /* En la app instalada (standalone) el theme-color tiñe la barra de estado de iOS:
         se fuerza negro para que la barra y el degradado superior sean un solo negro.
         En el navegador se mantiene el color del tema. */
      var st=false;try{st=!!(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true}catch(e){}
      var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',st?'#000000':BG[t]);}
  }
  /* Saludo: hora real, independiente del fondo. Buenos dias desde el amanecer hasta las 16:30, buenas tardes hasta la puesta de sol, buenas noches desde la puesta hasta el amanecer. */
  window.seiSaludo=function(){
    var now=new Date(),p=parts(now),utcMin=now.getUTCHours()*60+now.getUTCMinutes(),loc=p.hour*60+p.minute,off=loc-utcMin;
    if(off>720)off-=1440;if(off<-720)off+=1440;
    var s=sun(p.year,p.month,p.day,off);
    if(loc<390)return 'Buenas noches'; /* 4.4.26: hasta las 6:30; antes dependia del amanecer y en invierno daba noches a las 7:22 */
    if(loc<990)return 'Buenos días';
    if(loc<s.set)return 'Buenas tardes';
    return 'Buenas noches';
  };
  /* Salida y puesta de sol de hoy en minutos locales (para el arco del día del inicio). */
  window.seiSol=function(){
    var now=new Date(),p=parts(now),utcMin=now.getUTCHours()*60+now.getUTCMinutes(),loc=p.hour*60+p.minute,off=loc-utcMin;
    if(off>720)off-=1440;if(off<-720)off+=1440;
    return sun(p.year,p.month,p.day,off);
  };
  apply();
  setInterval(apply,60000);
  document.addEventListener('visibilitychange',function(){if(!document.hidden)apply()});
})();
