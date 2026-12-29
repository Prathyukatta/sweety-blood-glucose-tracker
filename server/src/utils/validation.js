const SLOTS=['Morning','After breakfast','After lunch','After dinner'];
function todayISO(){return new Date().toISOString().slice(0,10)}
function validateReading({date,slot,value}={}){
  if(value===undefined||value===null||value==='') return 'Please enter a glucose value.';
  if(!Number.isInteger(Number(value))||Number(value)<40||Number(value)>600) return 'Value must be between 40 and 600 mg/dl.';
  if(!date) return 'Please select a date.';
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(Date.parse(date))) return 'Please enter a valid date.';
  if(date>todayISO()) return 'Date cannot be in the future.';
  if(!SLOTS.includes(slot)) return 'Please select a valid time slot.';
  return null;
}
module.exports={SLOTS,validateReading,todayISO};
