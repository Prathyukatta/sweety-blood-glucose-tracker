const router=require('express').Router();
const store=require('../db/store'); const auth=require('../middleware/auth');
const {summarize,ranges}=require('../utils/reports');
router.use(auth);
router.get('/',async(req,res)=>{
  const date=req.query.date||new Date().toISOString().slice(0,10);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({message:'Please enter a valid date.'});
  const r=ranges(date); const out={selectedDate:date};
  for(const [key,range] of Object.entries(r))
    out[key]={...range,...summarize(await store.readingsBetween(req.user.id,range.from,range.to))};
  res.json(out);
});
module.exports=router;
