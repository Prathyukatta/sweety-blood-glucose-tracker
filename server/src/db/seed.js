require('dotenv').config({path:require('path').join(__dirname,'../../../.env')});
const bcrypt=require('bcryptjs'); const store=require('./store');
const {SLOTS}=require('../utils/validation');
(async()=>{
  await store.init();
  let user=await store.userByEmail('demo@sweety.app');
  if(!user) user=await store.createUser('Demo Patient','demo@sweety.app',await bcrypt.hash('Demo@123',10));
  const existing=await store.listReadings(user.id,{limit:1});
  if(existing.total){console.log('Demo user already has readings; nothing to seed.');process.exit(0);}
  // Sample readings: today, earlier this month, and last month (for all 3 reports).
  const offsets=[0,1,2,5,9,35,40,45];
  for(const off of offsets){
    const d=new Date(); d.setDate(d.getDate()-off);
    const date=d.toISOString().slice(0,10);
    for(let i=0;i<SLOTS.length;i++)
      await store.createReading(user.id,date,SLOTS[i],95+((off*7+i*23)%90));
  }
  console.log('Seeded demo user: demo@sweety.app / Demo@123');
  process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
