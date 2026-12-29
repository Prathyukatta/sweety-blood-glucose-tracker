const fs=require('fs'); const path=require('path');
let pool=null;
if(process.env.DATABASE_URL){const {Pool}=require('pg');pool=new Pool({connectionString:process.env.DATABASE_URL});}
// In-memory fallback lets the demo/tests run without PostgreSQL.
// Set DATABASE_URL (see .env.example / docker-compose) for real persistence.
const mem={users:[],readings:[],uid:1,rid:1};
async function init(){ if(pool) await pool.query(fs.readFileSync(path.join(__dirname,'schema.sql'),'utf8')); }
const fmt=r=>r?{...r,reading_date:r.reading_date instanceof Date?r.reading_date.toISOString().slice(0,10):String(r.reading_date).slice(0,10),value:Number(r.value)}:r;
module.exports={
  init, usingPostgres:()=>!!pool,
  async createUser(name,email,hash){
    if(pool){const {rows}=await pool.query('INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) RETURNING id,name,email',[name,email,hash]);return rows[0];}
    if(mem.users.some(u=>u.email===email)){const e=new Error('duplicate');e.code='23505';throw e;}
    const u={id:mem.uid++,name,email,password_hash:hash};mem.users.push(u);return {id:u.id,name,email};
  },
  async userByEmail(email){
    if(pool){const {rows}=await pool.query('SELECT * FROM users WHERE email=$1',[email]);return rows[0]||null;}
    return mem.users.find(u=>u.email===email)||null;
  },
  async listReadings(userId,{page=1,limit=20}={}){
    page=Math.max(1,page);limit=Math.min(100,Math.max(1,limit));
    if(pool){
      const total=(await pool.query('SELECT COUNT(*)::int c FROM readings WHERE user_id=$1',[userId])).rows[0].c;
      const {rows}=await pool.query('SELECT * FROM readings WHERE user_id=$1 ORDER BY reading_date DESC, id DESC LIMIT $2 OFFSET $3',[userId,limit,(page-1)*limit]);
      return {data:rows.map(fmt),page,limit,total};
    }
    const all=mem.readings.filter(r=>r.user_id===userId).sort((a,b)=>b.reading_date.localeCompare(a.reading_date)||b.id-a.id);
    return {data:all.slice((page-1)*limit,page*limit).map(fmt),page,limit,total:all.length};
  },
  async readingsOn(userId,date){
    if(pool){const {rows}=await pool.query('SELECT * FROM readings WHERE user_id=$1 AND reading_date=$2 ORDER BY id',[userId,date]);return rows.map(fmt);}
    return mem.readings.filter(r=>r.user_id===userId&&r.reading_date===date);
  },
  async readingsBetween(userId,from,to){
    if(pool){const {rows}=await pool.query('SELECT * FROM readings WHERE user_id=$1 AND reading_date BETWEEN $2 AND $3 ORDER BY reading_date,id',[userId,from,to]);return rows.map(fmt);}
    return mem.readings.filter(r=>r.user_id===userId&&r.reading_date>=from&&r.reading_date<=to)
      .sort((a,b)=>a.reading_date.localeCompare(b.reading_date)||a.id-b.id);
  },
  async createReading(userId,date,slot,value){
    if(pool){const {rows}=await pool.query('INSERT INTO readings(user_id,reading_date,slot,value) VALUES($1,$2,$3,$4) RETURNING *',[userId,date,slot,value]);return fmt(rows[0]);}
    const r={id:mem.rid++,user_id:userId,reading_date:date,slot,value};mem.readings.push(r);return r;
  },
  async updateReading(id,userId,date,slot,value){
    if(pool){const {rows}=await pool.query('UPDATE readings SET reading_date=$1,slot=$2,value=$3 WHERE id=$4 AND user_id=$5 RETURNING *',[date,slot,value,id,userId]);return rows[0]?fmt(rows[0]):null;}
    const r=mem.readings.find(x=>x.id===Number(id)&&x.user_id===userId);if(!r)return null;
    Object.assign(r,{reading_date:date,slot,value});return r;
  },
  async deleteReading(id,userId){
    if(pool){const r=await pool.query('DELETE FROM readings WHERE id=$1 AND user_id=$2',[id,userId]);return r.rowCount>0;}
    const i=mem.readings.findIndex(x=>x.id===Number(id)&&x.user_id===userId);
    if(i<0)return false;mem.readings.splice(i,1);return true;
  },
  async getReading(id,userId){
    if(pool){const {rows}=await pool.query('SELECT * FROM readings WHERE id=$1 AND user_id=$2',[id,userId]);return rows[0]?fmt(rows[0]):null;}
    return mem.readings.find(x=>x.id===Number(id)&&x.user_id===userId)||null;
  }
};
