// Loaded only for the FFW workspace; Marine keeps its existing interface.
let ffwPlans=[],ffwRates=[],ffwSelected=null,ffwFilter='prioridad';
async function renderFfwRoutes(){
 shell('Rutas y tarifas','China y conexiones al interior · Sentire Freight Forwarder');
 $('#pageBody').innerHTML=`<style>
 .ffw-wrap{max-width:1280px;margin:auto;color:#183b38}.ffw-hero{background:#153e38;border-radius:18px;padding:27px;color:white;display:flex;justify-content:space-between;gap:20px;align-items:center}.ffw-hero h2{color:white;margin:0 0 9px}.ffw-hero p{margin:0;max-width:690px;color:#d4e4dc;line-height:1.5}.ffw-tag{background:#e9f7e3;color:#286211;border-radius:20px;padding:6px 11px;font-size:12px;white-space:nowrap}.ffw-tabs{display:flex;gap:8px;flex-wrap:wrap;margin:22px 0}.ffw-tabs button,.ffw-card button{cursor:pointer;border:1px solid #d5e0db;background:white;color:#24453f;border-radius:10px;padding:10px 15px}.ffw-tabs button.on{background:#36a511;color:white;border-color:#36a511}.ffw-layout{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(340px,1fr);gap:22px;align-items:start}.ffw-cards{display:grid;gap:12px}.ffw-card,.ffw-editor{border:1px solid #dce6df;border-radius:14px;background:white;padding:20px}.ffw-card.selected{border:2px solid #36a511;padding:19px}.ffw-card h3{margin:8px 0;font-size:18px}.ffw-small{font-size:12px;color:#647971;line-height:1.5}.ffw-card-bottom{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:15px}.ffw-status{font-size:12px;background:#f3f1e8;padding:5px 9px;border-radius:7px;color:#7a641d}.ffw-status.live{background:#e8f4e4;color:#347022}.ffw-editor{position:sticky;top:15px}.ffw-editor h2{margin:4px 0 9px}.ffw-line{border-top:1px solid #e5ece8;padding:15px 0}.ffw-line input,.ffw-line select,.ffw-editor textarea{width:100%;box-sizing:border-box;padding:9px;border:1px solid #ccd9d2;border-radius:7px;background:white;color:#183b38}.ffw-fields{display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:9px;margin-top:10px}.ffw-line label,.ffw-editor>label{font-size:12px;color:#647971}.ffw-save{background:#36a511;color:white;border:0;border-radius:9px;padding:12px 20px;cursor:pointer;font-weight:600}.ffw-muted-btn{background:white;border:1px solid #ccd9d2;border-radius:8px;padding:9px 13px;cursor:pointer}.ffw-editor details{margin-top:15px}.ffw-empty{padding:35px;color:#647971}.ffw-search{width:100%;box-sizing:border-box;padding:12px;border:1px solid #ccd9d2;border-radius:10px;margin-bottom:14px}.ffw-calc{background:#eff6f0;border-radius:10px;padding:14px;margin-bottom:14px}.ffw-error{color:#a33124;margin-top:12px}
 @media(max-width:850px){.ffw-layout{grid-template-columns:1fr}.ffw-editor{position:static}.ffw-hero{align-items:flex-start;flex-direction:column}.ffw-fields{grid-template-columns:1fr 1fr}.ffw-fields label:first-child{grid-column:1/-1}.ffw-card-bottom{flex-wrap:wrap}}
 </style><div class="ffw-wrap"><div class="ffw-hero"><div><h2>Una ruta para cada campaña</h2><p>Elegí el destino, revisá la entrada y cargá los gastos de cada tramo. Las rutas sin tarifa confirmada quedan pendientes de cotización.</p></div><div><span class="ffw-tag">Tarifas en USD · Sin vencimiento obligatorio</span><p style="margin-top:15px"><button class="ffw-muted-btn" onclick="renderBusiness(true)">Cotizar manualmente / ver PDF</button></p></div></div>${state.hubAuthenticated?'<p><button class="ffw-save" onclick="ffwNewRoute()">+ Nueva ruta</button></p>':''}<div class="ffw-tabs" id="ffwTabs"></div><div class="ffw-layout"><section><input class="ffw-search" id="ffwSearch" placeholder="Buscar ciudad, puerto o modalidad" oninput="ffwDrawCards()"><div class="ffw-small" id="ffwCount"></div><div class="ffw-cards" id="ffwCards">Cargando rutas…</div></section><section class="ffw-editor" id="ffwEditor"><h2>Elegí una ruta</h2><p class="ffw-small">El detalle y los conceptos aparecerán acá. Las tres tarifas ya confirmadas se mantienen separadas de las rutas pendientes.</p></section></div></div>`;
 try{const [p,r]=await Promise.all([api('/api/business/route-plans'),api('/api/business/rates')]);ffwPlans=p.items;ffwRates=r.items;ffwDrawTabs();ffwDrawCards();}catch(e){$('#ffwCards').textContent=e.message;}
}
function ffwDrawTabs(){const tabs=[['prioridad','Publicidad'],['Córdoba','Córdoba'],['Santa Fe','Santa Fe / Rafaela / Rosario'],['Neuquén','Neuquén'],['todas','Todas las rutas']];$('#ffwTabs').innerHTML=tabs.map(([v,t])=>`<button class="${ffwFilter===v?'on':''}" onclick="ffwSetFilter('${v}')">${t}</button>`).join('');}
function ffwSetFilter(v){ffwFilter=v;ffwDrawTabs();ffwDrawCards();}
// Current publicity routes, ordered as the five FCL 40HQ creatives. Prices are read from live rates, never from this list.
const ffwAdvertisingRoutes=[
 ['China','Buenos Aires','Buenos Aires'],
 ['China (puertos base)','Montevideo','Montevideo'],
 ['Tianjin','San Vicente','San Vicente'],
 ['Tianjin','San Antonio','San Antonio'],
 ['Tianjin','Mejillones','Mejillones']
];
function ffwAdvertisingOrder(r){
 if(r.mode!=='FCL'||r.equipment!=='40HQ')return -1;
 return ffwAdvertisingRoutes.findIndex(([origin,port,destination])=>r.origin===origin&&r.entryPort===port&&r.destination===destination);
}
function ffwAdvertisingFreight(rate){
 if(!rate?.active||rate.currency!=='USD')return '';
 const lines=(rate.lines||[]).filter(l=>/^FLETE MARITIMO(?:\s+FCL)?$/i.test(String(l.description||'').normalize('NFD').replace(/\p{M}/gu,'').trim()));
 const line=lines[0];
 if(lines.length!==1||line.basis!=='container'||line.vatPct!==0||!Number.isFinite(line.unitPrice)||line.unitPrice<=0)return '';
 return 'Solo flete marítimo: USD '+line.unitPrice.toLocaleString('es-AR',{maximumFractionDigits:2})+' / 40HQ';
}
function ffwDrawCards(){const query=($('#ffwSearch')?.value||'').toLocaleLowerCase();const items=ffwPlans.filter(r=>(ffwFilter==='todas'||(ffwFilter==='prioridad'?ffwAdvertisingOrder(r)>=0:r.province===ffwFilter))&&[r.origin,r.entryPort,r.destination,r.mode].join(' ').toLocaleLowerCase().includes(query));if(ffwFilter==='prioridad')items.sort((a,b)=>ffwAdvertisingOrder(a)-ffwAdvertisingOrder(b));$('#ffwCount').textContent=items.length+' rutas · '+ffwPlans.length+' en el catálogo';$('#ffwCards').innerHTML=items.map(r=>{const live=ffwRates.find(x=>x.id===r.liveRateId),active=live?.active;return `<article class="ffw-card ${ffwSelected===r.id?'selected':''}"><div class="ffw-small">${esc(r.province)} · ${esc(r.mode)} · ${esc(r.equipment)}</div><h3>${esc(r.origin)} → ${esc(r.destination)}</h3><div>Vía ${esc(r.entryPort)}</div>${ffwFilter==='prioridad'&&ffwAdvertisingFreight(live)?`<p><strong>${esc(ffwAdvertisingFreight(live))}</strong></p>`:''}<div class="ffw-card-bottom"><span class="ffw-status ${active?'live':''}">${active?'Tarifa activa · piloto':r.status==='ready_for_review'?'Lista para revisar':'Pendiente de tarifa'}</span><button onclick="ffwOpenRoute('${r.id}')">${live?'Ver tarifa':'Cargar precios'}</button></div></article>`;}).join('')||'<div class="ffw-empty">No hay rutas con ese filtro.</div>';}
function ffwOpenRoute(id){ffwSelected=id;ffwDrawCards();const route=ffwPlans.find(x=>x.id===id),live=ffwRates.find(x=>x.id===route.liveRateId),data=live||route;
 $('#ffwEditor').innerHTML=`<div class="ffw-small">${esc(route.mode)} · ${esc(route.equipment)}</div><h2>${esc(route.origin)} → ${esc(route.destination)}</h2><p>Vía <b>${esc(route.entryPort)}</b></p>${live?'<div class="ffw-calc">Esta es una tarifa operativa. Los cambios se aplican a cotizaciones nuevas; los PDF ya emitidos conservan sus importes.</div>':'<div class="ffw-calc">Completá importes, IVA y qué gastos se incluyen. Primero guardá y revisá el PDF de prueba. Después podés activar esta tarifa para el bot.</div>'}<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="ffw-save" onclick="ffwSaveRoute()">${live?'Guardar tarifa':'Guardar ruta'}</button> <button class="ffw-muted-btn" onclick="ffwPreviewRoute()">Generar PDF de prueba</button> ${!live?'<button class="ffw-save" onclick="ffwActivateRoute()">Activar tarifa para el bot</button>':''}<p class="ffw-small">La activación habilita esta ruta dentro del piloto actual. No cambia quiénes pueden hablar con el bot.</p></div><div id="ffwRouteLines">${data.lines.map((l,n)=>ffwLine(l,n,!!live)).join('')}</div>${!live?'<button class="ffw-muted-btn" onclick="ffwAddLine()">+ Agregar gasto</button>':''}<p><label>Condiciones, inclusiones y exclusiones<textarea id="ffwNotes" rows="4">${esc(data.notes||'')}</textarea></label></p>${live?`<p><label><input type="checkbox" id="ffwActive" ${live.active?'checked':''}> Tarifa activa</label></p>`:''}<div id="ffwSaveResult" role="status"></div><details><summary class="ffw-small">Referencia de la planilla</summary><p class="ffw-small">${esc(route.sourceSheet)}. Los precios de ejemplo no se cargan como tarifas confirmadas.</p><a href="https://docs.google.com/spreadsheets/d/12IAadiPtazD2pIDHD8RKBzXYk_m-tauS/edit" target="_blank" rel="noopener">Abrir planilla</a></details>`;
 if(window.innerWidth<850)$('#ffwEditor').scrollIntoView({behavior:'smooth',block:'start'});
}
function ffwLine(l,n,live){return `<div class="ffw-line"><input aria-label="Concepto ${n+1}" data-field="description" value="${esc(l.description)}"><div class="ffw-fields"><label>Unidad<select data-field="basis">${[['container','Por contenedor'],['shipment','Por operación'],['cbm','Por m³'],['kg','Por kg']].map(([v,t])=>`<option value="${v}" ${l.basis===v?'selected':''}>${t}</option>`).join('')}</select></label><label>Importe USD<input aria-label="Importe ${n+1}" data-field="unitPrice" type="number" min="0" step="0.01" placeholder="Pendiente" value="${esc(l.unitPrice??'')}"></label><label>IVA %<input aria-label="IVA ${n+1}" data-field="vatPct" type="number" min="0" max="100" step="0.01" placeholder="Pendiente" value="${esc(l.vatPct??'')}"></label></div>${live?'':`<p><label>Alcance <select data-field="scope">${[['pending','A confirmar'],['included','Incluido en la cotización'],['excluded','No incluido']].map(([v,t])=>`<option value="${v}" ${l.scope===v?'selected':''}>${t}</option>`).join('')}</select></label> <button class="ffw-muted-btn" onclick="this.closest('.ffw-line').remove()">Quitar</button></p>`}</div>`;}
function ffwAddLine(){$('#ffwRouteLines').insertAdjacentHTML('beforeend',ffwLine({basis:'container',scope:'pending'},document.querySelectorAll('.ffw-line').length,false));}
async function ffwSaveRoute(){const route=ffwPlans.find(x=>x.id===ffwSelected),live=ffwRates.find(x=>x.id===route.liveRateId),result=$('#ffwSaveResult');try{result.className='';const lines=[...document.querySelectorAll('.ffw-line')].map(row=>Object.fromEntries([...row.querySelectorAll('[data-field]')].map(el=>[el.dataset.field,['unitPrice','vatPct'].includes(el.dataset.field)?el.value===''?null:Number(el.value):el.value])));const notes=$('#ffwNotes').value;
 if(live){if(lines.some(l=>l.unitPrice===null||l.vatPct===null))throw Error('Completá importe e IVA de todos los conceptos.');const saved=await api('/api/business/rates/'+encodeURIComponent(live.id),{method:'PUT',body:{...live,lines,notes,active:$('#ffwActive').checked}});ffwRates=ffwRates.map(x=>x.id===saved.id?saved:x);result.textContent='Tarifa guardada. Se usará en las nuevas cotizaciones.';}
 else{const saved=await api('/api/business/route-plans/'+encodeURIComponent(route.id),{method:'PUT',body:{version:route.version,lines,notes}});ffwPlans=ffwPlans.map(x=>x.id===saved.id?saved:x);result.textContent=saved.status==='ready_for_review'?'Guardada. Falta revisar y habilitar la tarifa para el bot.':'Ruta guardada con los conceptos pendientes.';}
 ffwDrawCards();return true;}catch(e){result.className='ffw-error';result.textContent=e.message;return false;}}

async function ffwPreviewRoute(){
 if(!await ffwSaveRoute())return;const route=ffwPlans.find(x=>x.id===ffwSelected),result=$('#ffwSaveResult');
 try{const r=await fetch('/api/business/route-plans/'+encodeURIComponent(route.id)+'/preview.pdf',{method:'POST',headers:{'content-type':'application/json','x-tenant-id':state.tenantId},body:JSON.stringify({version:route.version})});if(!r.ok){const e=await r.json();throw Error(e.error||'No se pudo generar el PDF.');}const url=URL.createObjectURL(await r.blob()),a=document.createElement('a');a.href=url;a.download='FFW-PRUEBA-'+route.destination+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);result.textContent='PDF de prueba generado. No se envió al cliente.';}catch(e){result.className='ffw-error';result.textContent=e.message;}
}
async function ffwActivateRoute(){
 if(!await ffwSaveRoute())return;const route=ffwPlans.find(x=>x.id===ffwSelected),result=$('#ffwSaveResult');
 try{const saved=await api('/api/business/route-plans/'+encodeURIComponent(route.id)+'/activate',{method:'POST',body:{version:route.version}});ffwPlans=ffwPlans.map(x=>x.id===saved.route.id?saved.route:x);ffwRates=[...ffwRates.filter(x=>x.id!==saved.rate.id),saved.rate];ffwOpenRoute(route.id);$('#ffwSaveResult').textContent='Tarifa activada para el bot dentro del piloto actual.';}catch(e){result.className='ffw-error';result.textContent=e.message;}
}

function ffwNewRoute(){
 const editor=$('#ffwEditor');
 editor.innerHTML=`<h2>Nueva ruta</h2><p>Marítimo · FCL · 40HQ</p>
  <form class="ffw-line">
   <label>Origen<input name="origin" maxlength="160" required></label>
   <label>Puerto de entrada<input name="entryPort" maxlength="160" required></label>
   <label>Destino final<input name="destination" maxlength="160" required></label>
   <label>Provincia del destino<input name="province" maxlength="160" required></label>
   <button class="ffw-save" type="submit">Crear ruta</button>
   <button class="ffw-muted-btn" type="button" onclick="renderFfwRoutes()">Cancelar</button>
   <p role="status"></p>
  </form>`;
 const form=editor.querySelector('form');
 form.elements.origin.focus();
 form.onsubmit=async event=>{
  event.preventDefault();
  const submit=form.querySelector('[type=submit]');
  submit.disabled=true;
  try{
   const route=await api('/api/business/route-plans/new',{method:'PUT',body:Object.fromEntries(new FormData(form))});
   ffwPlans.push(route);
   $('#ffwSearch').value='';
   ffwSetFilter('todas');
   ffwOpenRoute(route.id);
   $('#ffwSaveResult').textContent='Ruta creada. Ahora podés cargar los precios.';
  }catch(error){
   form.querySelector('[role=status]').textContent=error.message;
   submit.disabled=false;
  }
 };
}
