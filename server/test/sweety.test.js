const test=require('node:test'); const assert=require('node:assert');
const {validateReading}=require('../src/utils/validation');
const {summarize,ranges}=require('../src/utils/reports');
test('validation messages match the assignment',()=>{
  assert.equal(validateReading({date:'2026-10-15',slot:'Morning',value:''}),'Please enter a glucose value.');
  assert.equal(validateReading({date:'2026-10-15',slot:'Morning',value:39}),'Value must be between 40 and 600 mg/dl.');
  assert.equal(validateReading({date:'2026-10-15',slot:'Morning',value:120.5}),'Value must be between 40 and 600 mg/dl.');
  assert.equal(validateReading({date:'2999-01-01',slot:'Morning',value:120}),'Date cannot be in the future.');
  assert.equal(validateReading({date:'2026-10-15',slot:'Morning',value:120}),null);
});
test('report summary: highest, lowest, average to 1 decimal',()=>{
  const s=summarize([{value:100},{value:141},{value:120}]);
  assert.deepEqual([s.count,s.highest,s.lowest,s.average],[3,141,100,120.3]);
  assert.equal(summarize([]).count,0);
});
test('report ranges for 15 Oct 2026',()=>{
  const r=ranges('2026-10-15');
  assert.deepEqual(r.daily,{from:'2026-10-15',to:'2026-10-15'});
  assert.deepEqual(r.monthToDate,{from:'2026-10-01',to:'2026-10-15'});
  assert.deepEqual(r.monthly,{from:'2026-09-01',to:'2026-09-30'});
});
test('API: register, add reading, duplicate slot rejected, report works',async()=>{
  const app=require('../src/app');
  const server=app.listen(0); const base=`http://127.0.0.1:${server.address().port}/api`;
  try{
    const reg=await (await fetch(base+'/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({name:'Test',email:'test@sweety.app',password:'secret1'})})).json();
    const h={Authorization:'Bearer '+reg.token,'Content-Type':'application/json'};
    const today=new Date().toISOString().slice(0,10);
    const add=await fetch(base+'/readings',{method:'POST',headers:h,
      body:JSON.stringify({date:today,slot:'After lunch',value:145})});
    assert.equal(add.status,201);
    const dup=await fetch(base+'/readings',{method:'POST',headers:h,
      body:JSON.stringify({date:today,slot:'After lunch',value:150})});
    assert.equal(dup.status,409);
    assert.match((await dup.json()).message,/already have an After lunch/);
    const report=await (await fetch(base+'/reports?date='+today,{headers:h})).json();
    assert.equal(report.daily.count,1); assert.equal(report.daily.average,145);
  }finally{server.close();}
});
