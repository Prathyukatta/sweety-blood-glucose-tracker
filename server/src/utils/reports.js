function summarize(rows){
  if(!rows.length) return {count:0,highest:null,lowest:null,average:null,readings:[]};
  const values=rows.map(r=>Number(r.value));
  return {count:rows.length,highest:Math.max(...values),lowest:Math.min(...values),
    average:Math.round((values.reduce((a,b)=>a+b,0)/values.length)*10)/10,readings:rows};
}
function ranges(dateStr){
  const [y,m]=dateStr.split('-').map(Number);
  const pad=n=>String(n).padStart(2,'0');
  const monthStart=`${y}-${pad(m)}-01`;
  const prev=new Date(Date.UTC(y,m-2,1)), prevEnd=new Date(Date.UTC(y,m-1,0));
  const iso=d=>d.toISOString().slice(0,10);
  return {daily:{from:dateStr,to:dateStr},monthToDate:{from:monthStart,to:dateStr},
    monthly:{from:iso(prev),to:iso(prevEnd)}};
}
module.exports={summarize,ranges};
