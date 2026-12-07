/* PRUEBA V1.0.0 - MODO DEMO AISLADO (carpeta /v1-0-0-prueba/).
   1) Ninguna peticion sale a Supabase: fetch se intercepta y responde con datos ficticios en memoria.
   2) localStorage propio con prefijo 'v100p:'. 3) Sesion simulada. Al recargar vuelve al estado inicial. */
(function(){
'use strict';
var PREF='v100p:';
var g=Storage.prototype.getItem,s=Storage.prototype.setItem,r=Storage.prototype.removeItem;
Storage.prototype.getItem=function(k){return g.call(this,PREF+k)};
Storage.prototype.setItem=function(k,v){return s.call(this,PREF+k,String(v))};
Storage.prototype.removeItem=function(k){return r.call(this,PREF+k)};
var uid=0;function id(){uid++;return 'demo-'+String(uid).padStart(8,'0')+'-0000-0000-0000-000000000000'}
function ago(n){var d=new Date();d.setDate(d.getDate()-n);return d.toISOString()}
var USER={id:'demo-user-0000-0000-0000-000000000000',aud:'authenticated',role:'authenticated',email:'prueba@invalid.local',email_confirmed_at:ago(0),user_metadata:{},app_metadata:{},created_at:ago(0)};
function sess(){var n=Math.floor(Date.now()/1000);return{access_token:'demo-no-valido',refresh_token:'demo',token_type:'bearer',expires_in:315360000,expires_at:n+315360000,user:USER}}
var DB={
 tasks:[{id:id(),title:'Tarea de ejemplo pendiente',area:'estudio',done:false,created_at:ago(1)},{id:id(),title:'Otra tarea de demostracion',area:'personal',done:false,created_at:ago(2)},{id:id(),title:'Tarea completada (demo)',area:'estudio',done:true,created_at:ago(3)}],
 notes:[{id:id(),title:'Nota de ejemplo',body:'Texto ficticio de demostracion.',tags:'demo',updated_at:ago(1)}],
 topics:[{id:id(),module:'Modulo de ejemplo 1',title:'Tema ficticio A',url:null,done:true,ord:1},{id:id(),module:'Modulo de ejemplo 1',title:'Tema ficticio B',url:null,done:false,ord:2},{id:id(),module:'Modulo de ejemplo 2',title:'Tema ficticio C',url:null,done:false,ord:3}],
 lessons:[],resources:[],quiz_results:[],test_attempts:[],test_answers:[],kana_stats:[],test_questions:[]
};
var L1=id(),L2=id();
DB.lessons=[
 {id:L1,lang:'en',day:1,title:'Leccion de ejemplo (ingles)',body:'<p>Contenido ficticio de demostracion.</p>',quiz:[{q:'Pregunta de ejemplo',o:['A','B','C'],a:0}],video_url:null},
 {id:L2,lang:'ja',day:1,title:'Leccion de ejemplo (japones)',body:'<p>Contenido ficticio de demostracion.</p>',quiz:[{q:'Pregunta de ejemplo',o:['A','B','C'],a:1}],video_url:null}];
DB.resources=[{id:id(),section:'estudios',title:'Recurso de ejemplo',url:'https://example.com',note:'Enlace ficticio',ord:1},{id:id(),section:'idiomas',title:'Recurso de ejemplo',url:'https://example.com',note:'Enlace ficticio',ord:1}];
function json(o,st){return new Response(JSON.stringify(o),{status:st||200,headers:{'Content-Type':'application/json'}})}
function filt(rows,q){var out=rows;q.forEach(function(v,k){if(['select','order','limit','offset','on_conflict','columns'].indexOf(k)>=0)return;var m=/^eq\.(.*)$/.exec(v);if(m)out=out.filter(function(x){return String(x[k])===m[1]})});return out}
var realFetch=window.fetch.bind(window);
window.fetch=function(input,init){
 var url=typeof input==='string'?input:input.url;
 var method=((init&&init.method)||(typeof input!=='string'&&input.method)||'GET').toUpperCase();
 if(/supabase\.(co|in)/.test(url))return Promise.reject(new TypeError('bloqueado en la prueba'));
 if(url.indexOf('demo-v100.invalid')<0)return realFetch(input,init);
 var u=new URL(url),p=u.pathname,hd=new Headers((init&&init.headers)||{});
 var body=null;try{body=init&&init.body?JSON.parse(init.body):null}catch(e){}
 if(p.indexOf('/auth/v1/token')===0)return Promise.resolve(json(sess()));
 if(p.indexOf('/auth/v1/user')===0)return Promise.resolve(json(USER));
 if(p.indexOf('/auth/v1/logout')===0)return Promise.resolve(new Response(null,{status:204}));
 if(p.indexOf('/rest/v1/rpc/calendar_api')===0)return Promise.resolve(json({connected:false,calendars:[],events:[]}));
 var m=/^\/rest\/v1\/([a-z_]+)$/.exec(p);
 if(!m)return Promise.resolve(json({message:'no encontrado (demo)'},404));
 var t=m[1];
 if(t==='test_questions'&&method==='GET'){var bk=(u.searchParams.get('bank')||'').replace(/^eq\./,'');var qs=[];for(var i=1;i<=100;i++)qs.push({id:'demo-q-'+bk+'-'+i,bank:bk,subject:bk.split(' ')[0],ord:i,qid:'D'+i,question:'Pregunta de ejemplo '+i+' (ficticia)',options:['Opcion A','Opcion B','Opcion C','Opcion D'],correct:i%4,explanation:'Explicacion ficticia de demostracion.',complementary:false});return Promise.resolve(json(qs))}
 DB[t]=DB[t]||[];
 var single=(hd.get('Accept')||'').indexOf('vnd.pgrst.object')>=0;
 if(method==='GET'){var rows=filt(DB[t],u.searchParams);return Promise.resolve(json(single?(rows[0]||null):rows))}
 if(method==='POST'){var arr=Array.isArray(body)?body:[body];var made=arr.map(function(b){var row=Object.assign({id:id(),created_at:new Date().toISOString()},b);if(t==='kana_stats'){DB[t]=DB[t].filter(function(x){return x.kana!==row.kana})}DB[t].push(row);return row});return Promise.resolve(json(single?made[0]:made,201))}
 if(method==='PATCH'){filt(DB[t],u.searchParams).forEach(function(x){Object.assign(x,body)});return Promise.resolve(new Response(null,{status:204}))}
 if(method==='DELETE'){var del=filt(DB[t],u.searchParams);DB[t]=DB[t].filter(function(x){return del.indexOf(x)<0});return Promise.resolve(new Response(null,{status:204}))}
 return Promise.resolve(json([]));
};
document.addEventListener('DOMContentLoaded',function(){var b=document.createElement('div');b.textContent='PRUEBA V1.0.0 - datos ficticios, nada se guarda';b.style.cssText='position:fixed;top:0;left:0;right:0;z-index:99999;background:#b45309;color:#fff;font:600 11px system-ui;text-align:center;padding:3px;pointer-events:none';document.body.appendChild(b)});
})();
