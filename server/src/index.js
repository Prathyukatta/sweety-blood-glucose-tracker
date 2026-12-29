require('dotenv').config({path:require('path').join(__dirname,'../../.env')});
const app=require('./app'); const store=require('./db/store');
const port=process.env.PORT||5000;
store.init().then(()=>app.listen(port,()=>console.log(
  `Sweety API on http://localhost:${port} (${store.usingPostgres()?'PostgreSQL':'in-memory demo store'})`)))
 .catch(e=>{console.error('Database connection failed:',e.message);process.exit(1);});
