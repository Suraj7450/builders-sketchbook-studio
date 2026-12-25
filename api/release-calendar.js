'use strict';
const x=require('../lib/platform');
module.exports=async(req,res)=>{
 try {
  if(req.method!=='GET')return x.json(res,405,{error:'Method not allowed.'});
  const c=x.config(),u=await x.requireUser(req,c);
  const owner=process.env.SKETCHBOOK_RELEASE_OWNER_ID;
  if(!owner||u.id!==owner)return x.json(res,403,{error:'This calendar is private to the studio owner.'});
  let data;
  try {data=JSON.parse(process.env.SKETCHBOOK_RELEASE_CALENDAR_JSON||'null');}catch{}
  if(!data||!Array.isArray(data.sets)||!data.confirmed_completed_set)return x.json(res,503,{error:'Release calendar has not been configured.'});
  // Only publishing metadata, never private media URLs or the full manifest.
  const fields=['set_number','set_name','target_date','concept','category','readiness','posting_status'];
  const rows=data.sets.map(r=>Object.fromEntries(fields.map(k=>[k,r[k]])));
  const completed=data.confirmed_completed_set;
  return x.json(res,200,{as_of_ist:data.as_of_ist,sets:rows,confirmed_completed_set:{set_number:completed.set_number,name:completed.name,date_ist:completed.date_ist,concepts:completed.concepts,publications:completed.publications,status:completed.status}});
 }catch(e){return x.fail(res,e);}
};
