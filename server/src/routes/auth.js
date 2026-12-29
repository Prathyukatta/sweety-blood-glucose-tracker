const router=require('express').Router();
const bcrypt=require('bcryptjs'); const jwt=require('jsonwebtoken');
const store=require('../db/store');
const sign=u=>jwt.sign({id:u.id,name:u.name,email:u.email},process.env.JWT_SECRET||'dev-secret',{expiresIn:'7d'});
router.post('/register',async(req,res)=>{
  const {name,email,password}=req.body||{};
  if(!name||!email||!password) return res.status(400).json({message:'Name, email and password are required.'});
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({message:'Please enter a valid email.'});
  if(password.length<6) return res.status(400).json({message:'Password must be at least 6 characters.'});
  try{
    const user=await store.createUser(name.trim(),email.toLowerCase(),await bcrypt.hash(password,10));
    res.status(201).json({token:sign(user),user});
  }catch(e){ if(e.code==='23505') return res.status(409).json({message:'An account with this email already exists.'}); throw e; }
});
router.post('/login',async(req,res)=>{
  const {email,password}=req.body||{};
  const user=email&&await store.userByEmail(email.toLowerCase());
  if(!user||!(await bcrypt.compare(password||'',user.password_hash)))
    return res.status(401).json({message:'Invalid email or password.'});
  const safe={id:user.id,name:user.name,email:user.email};
  res.json({token:sign(safe),user:safe});
});
module.exports=router;
