const colors=['#006758','#7343ac','#ac4600','#2865a2','#825f17','#555'];
function graph(title,rows,labels,unit){
  const values=rows.flatMap(r=>r.slice(1)).filter(Number.isFinite);
  if(!values.length)return '';
  const max=unit==='%'?100:Math.max(1,...values);
  const x=i=>84+486*i/Math.max(1,rows.length-1),y=v=>170-148*v/max;
  const lines=labels.map((_,k)=>{
    let d='',pen=false;
    rows.forEach((row,i)=>{
      const v=row[k+1];
      if(!Number.isFinite(v)){pen=false;return;}
      d+=(pen?'L':'M')+x(i)+' '+y(v);pen=true;
    });
    return '<path fill="none" stroke="'+colors[k]+'" stroke-width="2.5" d="'+d+'"/>';
  }).join('');
  const band=labels.length===6?[[1,5],[2,4]].map(([a,b])=>{
    const v=rows.filter(r=>Number.isFinite(r[a]));
    return '<polygon fill="#006758" opacity=".10" points="'+v.map((r,i)=>x(i)+','+y(r[a])).concat(v.map((r,i)=>x(i)+','+y(r[b])).reverse()).join(' ')+'"/>';
  }).join(''):'';
  return '<figure style="margin:1rem 0"><figcaption><strong>'+title+'</strong><br>'+labels.map((l,i)=>'<span style="color:'+colors[i]+'">━ '+l+'</span>').join(' · ')+'</figcaption>'+
    '<svg role="img" aria-label="'+title+'. Datos en las tablas por edad" viewBox="0 0 600 205" width="100%"><path d="M84 22V170H570" fill="none" stroke="gray"/>'+
    '<text x="79" y="23" text-anchor="end">'+max.toLocaleString('es-ES',{notation:'compact'})+unit+'</text><text x="70" y="172">0</text>'+
    '<text x="84" y="195">'+rows[0][0]+' años</text><text x="570" text-anchor="end" y="195">'+rows.at(-1)[0]+' años</text>'+band+lines+'</svg></figure>';
}
export function riskCharts(sheets,escape){
  let start=0;
  return sheets.Estrategias.slice(1).map(([name,label])=>{
    const all=sheets.RiesgoEdad;
    let end=start+1;
    while(end+1<all.length&&all[end+1][2]>all[end][2])end++;
    const rows=all.slice(start+1,end+1).map(r=>r.slice(2)),s=sheets.Supervivencia.slice(start+1,end+1);
    start=end;
    return '<details><summary>'+escape(name)+' · '+escape(label)+' · evolución por edad</summary>'+
      graph('Saldo entre supervivientes',rows,['P5','P25','P50','P75','P95','Fija sin choques'],'€')+
      graph('Ingresos medios al mes entre supervivientes',s.map(r=>[r[2],r[7],r[8],r[12],r[13],r[14],r[15]]),['Ingreso','Meta','Externa','Vitalicia','Cuenta','Brecha'],'€')+
      graph('Supervivencia y riesgo',s.map(r=>[r[2],r[3],r[4],r[5],r[6],r[10],r[11]]),['Vivos del total','Vivos con cuenta agotada del total','Déficit previo entre vivos','Con saldo entre vivos','Agotamiento acumulado del total','Déficit anual entre vivos'],'%')+'</details>';
  }).join('');
}