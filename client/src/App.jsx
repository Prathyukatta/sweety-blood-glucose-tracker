import {useEffect,useState} from 'react';
import {api} from './api.js';
const SLOTS=['Morning','After breakfast','After lunch','After dinner'];
const today=()=>new Date().toISOString().slice(0,10);
function Chart({rows}){
  if(rows.length<2) return <p className="muted">Add readings on more days to see the trend chart.</p>;
  const pts=[...rows].sort((a,b)=>a.reading_date.localeCompare(b.reading_date));
  const max=Math.max(...pts.map(r=>r.value),180), min=Math.min(...pts.map(r=>r.value),70);
  const xy=pts.map((r,i)=>[20+i*(560/(pts.length-1)),150-((r.value-min)/(max-min||1))*120]);
  return <svg viewBox="0 0 600 170" className="chart" role="img" aria-label="Glucose trend chart">
    <polyline fill="none" stroke="#e75480" strokeWidth="3" points={xy.map(p=>p.join(',')).join(' ')}/>
    {xy.map((p,i)=><circle key={i} cx={p[0]} cy={p[1]} r="4" fill="#7c3aed"><title>{pts[i].reading_date} {pts[i].slot}: {pts[i].value} mg/dl</title></circle>)}
  </svg>;
}
function ReportCard({title,report,showList}){
  return <section className="card"><h3>{title}</h3>
    <p className="muted">{report.from} to {report.to}</p>
    {report.count===0?<p>No readings in this period yet. Add your first reading above 💗</p>:
    <><div className="stats">
      <div><b>{report.count}</b><span>Readings</span></div>
      <div><b>{report.highest}</b><span>Highest mg/dl</span></div>
      <div><b>{report.lowest}</b><span>Lowest mg/dl</span></div>
      <div><b>{report.average}</b><span>Average mg/dl</span></div></div>
    {showList&&<ul>{report.readings.map(r=><li key={r.id}>{r.slot}: <b>{r.value} mg/dl</b></li>)}</ul>}</>}
  </section>;
}
export default function App(){
  const [user,setUser]=useState(()=>JSON.parse(localStorage.getItem('sweety-user')||'null'));
  const [mode,setMode]=useState('login');
  const [form,setForm]=useState({name:'',email:'demo@sweety.app',password:''});
  const [date,setDate]=useState(today());
  const [reading,setReading]=useState({date:today(),slot:'Morning',value:''});
  const [editing,setEditing]=useState(null);
  const [list,setList]=useState({data:[],page:1,total:0});
  const [reports,setReports]=useState(null);
  const [error,setError]=useState(''); const [notice,setNotice]=useState('');
  async function load(page=1){
    const [l,r]=await Promise.all([api(`/readings?page=${page}&limit=10`),api(`/reports?date=${date}`)]);
    setList(l); setReports(r);
  }
  useEffect(()=>{ if(user) load().catch(e=>setError(e.message)); },[user,date]);
  // ?demo=1 auto-logs in the seeded demo user (handy for reviewers/screenshots).
  useEffect(()=>{ if(!user&&new URLSearchParams(location.search).get('demo'))
    api('/auth/login',{method:'POST',body:JSON.stringify({email:'demo@sweety.app',password:'Demo@123'})})
      .then(d=>{localStorage.setItem('sweety-token',d.token);localStorage.setItem('sweety-user',JSON.stringify(d.user));setUser(d.user);})
      .catch(e=>setError(e.message)); },[]);
  async function auth(e){e.preventDefault();setError('');
    try{const d=await api('/auth/'+mode,{method:'POST',body:JSON.stringify(form)});
      localStorage.setItem('sweety-token',d.token);localStorage.setItem('sweety-user',JSON.stringify(d.user));setUser(d.user);
    }catch(err){setError(err.message);}}
  async function save(e){e.preventDefault();setError('');setNotice('');
    if(reading.value===''){setError('Please enter a glucose value.');return;}
    const v=Number(reading.value);
    if(!Number.isInteger(v)||v<40||v>600){setError('Value must be between 40 and 600 mg/dl.');return;}
    if(reading.date>today()){setError('Date cannot be in the future.');return;}
    try{
      if(editing) await api('/readings/'+editing,{method:'PUT',body:JSON.stringify({...reading,value:v})});
      else await api('/readings',{method:'POST',body:JSON.stringify({...reading,value:v})});
      setNotice(editing?'Reading updated.':'Reading added.');setEditing(null);
      setReading({date,slot:'Morning',value:''});await load(list.page);
    }catch(err){setError(err.message);}}
  async function remove(id){ if(!confirm('Delete this reading?'))return;
    await api('/readings/'+id,{method:'DELETE'}); setNotice('Reading deleted.'); load(list.page); }
  function logout(){localStorage.removeItem('sweety-token');localStorage.removeItem('sweety-user');setUser(null);}
  if(!user) return <main className="auth"><h1>🍬 Sweety</h1><p>Blood glucose tracker — up to 4 readings a day.</p>
    <form onSubmit={auth} className="card">
      <h2>{mode==='login'?'Log in':'Sign up'}</h2>
      {mode==='register'&&<label>Name<input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required/></label>}
      <label>Email<input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} required/></label>
      <label>Password<input type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} required/></label>
      {error&&<p className="error">{error}</p>}
      <button>{mode==='login'?'Log in':'Create account'}</button>
      <button type="button" className="link" onClick={()=>setMode(mode==='login'?'register':'login')}>
        {mode==='login'?'New here? Sign up':'Already have an account? Log in'}</button>
      <p className="muted">Demo (after seeding): demo@sweety.app / Demo@123</p>
    </form></main>;
  return <main>
    <header><h1>🍬 Sweety</h1><div>Hello, {user.name} <button className="link" onClick={logout}>Log out</button></div></header>
    {error&&<p className="error">{error}</p>}{notice&&<p className="notice">{notice}</p>}
    <section className="card"><h2>{editing?'Edit reading':'Add a reading'}</h2>
      <form onSubmit={save} className="row">
        <label>Date<input type="date" max={today()} value={reading.date} onChange={e=>setReading({...reading,date:e.target.value})}/></label>
        <label>Time slot<select value={reading.slot} onChange={e=>setReading({...reading,slot:e.target.value})}>
          {SLOTS.map(s=><option key={s}>{s}</option>)}</select></label>
        <label>Value (mg/dl)<input type="number" value={reading.value} placeholder="e.g. 120"
          onChange={e=>setReading({...reading,value:e.target.value})}/></label>
        <button>{editing?'Save changes':'Add reading'}</button>
        {editing&&<button type="button" className="link" onClick={()=>setEditing(null)}>Cancel</button>}
      </form></section>
    <section className="card"><h2>Reports</h2>
      <label>Selected date <input type="date" max={today()} value={date} onChange={e=>{setDate(e.target.value);setReading(r=>({...r,date:e.target.value}));}}/></label>
      {reports&&<><div className="grid">
        <ReportCard title="Daily report" report={reports.daily} showList/>
        <ReportCard title="Month-to-date" report={reports.monthToDate}/>
        <ReportCard title="Monthly (previous month)" report={reports.monthly}/>
      </div><h3>Trend (month-to-date)</h3><Chart rows={reports.monthToDate.readings}/></>}
    </section>
    <section className="card"><h2>My readings ({list.total})</h2>
      {list.data.length===0?<p>No readings yet. Add your first one above 💗</p>:
      <table><thead><tr><th>Date</th><th>Slot</th><th>Value</th><th></th></tr></thead>
      <tbody>{list.data.map(r=><tr key={r.id}><td>{r.reading_date}</td><td>{r.slot}</td><td>{r.value} mg/dl</td>
        <td><button className="link" onClick={()=>{setEditing(r.id);setReading({date:r.reading_date,slot:r.slot,value:r.value});}}>Edit</button>
        <button className="link danger" onClick={()=>remove(r.id)}>Delete</button></td></tr>)}</tbody></table>}
      <div className="row">
        <button disabled={list.page<=1} onClick={()=>load(list.page-1)}>Previous</button>
        <span>Page {list.page}</span>
        <button disabled={list.page*10>=list.total} onClick={()=>load(list.page+1)}>Next</button>
      </div></section>
  </main>;
}
