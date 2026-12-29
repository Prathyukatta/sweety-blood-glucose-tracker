const router=require('express').Router();
const store=require('../db/store'); const auth=require('../middleware/auth');
const {validateReading}=require('../utils/validation');
router.use(auth);
async function checkRules(userId,date,slot,excludeId){
  const sameDay=await store.readingsOn(userId,date);
  const others=sameDay.filter(r=>r.id!==Number(excludeId));
  if(others.some(r=>r.slot===slot)) return `You already have an ${slot} reading for this date.`;
  if(others.length>=4) return 'You can add only 4 readings per day.';
  return null;
}
router.get('/',async(req,res)=>res.json(await store.listReadings(req.user.id,
  {page:Number(req.query.page)||1,limit:Number(req.query.limit)||20})));
router.post('/',async(req,res)=>{
  const {date,slot,value}=req.body||{};
  const err=validateReading({date,slot,value}); if(err) return res.status(400).json({message:err});
  const rule=await checkRules(req.user.id,date,slot); if(rule) return res.status(409).json({message:rule});
  res.status(201).json(await store.createReading(req.user.id,date,slot,Number(value)));
});
router.put('/:id',async(req,res)=>{
  const existing=await store.getReading(req.params.id,req.user.id);
  if(!existing) return res.status(404).json({message:'Reading not found.'});
  const {date,slot,value}=req.body||{};
  const err=validateReading({date,slot,value}); if(err) return res.status(400).json({message:err});
  const rule=await checkRules(req.user.id,date,slot,req.params.id); if(rule) return res.status(409).json({message:rule});
  res.json(await store.updateReading(req.params.id,req.user.id,date,slot,Number(value)));
});
router.delete('/:id',async(req,res)=>{
  if(!(await store.deleteReading(req.params.id,req.user.id)))
    return res.status(404).json({message:'Reading not found.'});
  res.json({message:'Reading deleted.'});
});
module.exports=router;
