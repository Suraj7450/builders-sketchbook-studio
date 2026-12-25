const $=id=>document.getElementById(id);
let model=null, sequence=0;
const el=(tag,className,text)=>{const e=document.createElement(tag);if(className)e.className=className;if(text!=null)e.textContent=String(text);return e;};
const fmt=d=>new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(d+'T00:00:00Z'));
function valid(data){return !!data&&Array.isArray(data.sets)&&data.sets.length>0&&data.sets.every(r=>Number.isInteger(r.set_number)&&typeof r.concept==='string'&&typeof r.set_name==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(r.target_date)&&Number.isFinite(Date.parse(r.target_date)))&&Array.isArray(data.confirmed_completed_set?.concepts);}
function group(data){const sets=new Map();for(const r of data.sets){if(!sets.has(r.set_number))sets.set(r.set_number,{number:r.set_number,name:r.set_name,rows:[]});sets.get(r.set_number).rows.push(r);}return [...sets.values()].sort((a,b)=>a.number-b.number);}
function render(){
 const data=model;if(!data)return;const groups=group(data),completed=data.confirmed_completed_set,first=data.sets[0],last=data.sets.at(-1);
 $('cal-next').textContent=first.concept;$('cal-next-date').textContent=fmt(first.target_date)+' · Set '+String(first.set_number).padStart(2,'0')+' · '+first.set_name;
 $('cal-count-sets').textContent=groups.length;$('cal-count-days').textContent=data.sets.length;$('cal-count-posts').textContent=completed.publications??0;
 $('cal-range').textContent=fmt(first.target_date)+' – '+fmt(last.target_date)+' · '+data.sets.length+' concepts';
 const search=$('cal-search').value.trim().toLocaleLowerCase(),filter=$('cal-filter').value,root=$('cal-list');root.replaceChildren();
 function appendSet(s,done=false,upNext=false){
  const names=s.rows.map(r=>r.concept);if(search&&!([s.name,...names].join(' ').toLocaleLowerCase().includes(search)))return;
  if(filter==='planned'&&done||filter==='complete'&&!done)return;
  const detail=el('details','cal-set');detail.open=upNext||!!search;
  const summary=el('summary');summary.append(el('span','cal-num',String(s.number).padStart(2,'0')));
  const label=el('span','cal-set-name');label.append(el('b','',s.name),el('small','',done?s.rows.length+' concepts · '+fmt(s.rows[0].target_date):fmt(s.rows[0].target_date)+' – '+fmt(s.rows.at(-1).target_date)+' · '+s.rows.length+' concepts'));summary.append(label,el('span','cal-status '+(done?'ok':upNext?'next':''),done?'Published':upNext?'Up next':'Planned'),el('span','cal-chevron','›'));detail.append(summary);
  const days=el('div','cal-days');
  for(const r of s.rows){
   const row=el('div','cal-day'),concept=el('div','cal-concept');concept.append(el('b','',r.concept),el('small','',done?'Verified published':r.readiness||'Awaiting quality checks'));
   row.append(el('span','cal-date',fmt(r.target_date)),concept);
   for(const [title,description] of [[done?'Video':'10:00 AM',done?'Short + Reel':'YouTube Short + Instagram Reel'],[done?'Artwork':'7:00 PM',done?'Both platforms':'YouTube + Instagram art']]){
    const slot=el('div','cal-day-slot');slot.append(el('b','',title),el('small','',description));row.append(slot);
   }
   days.append(row);
  }
  detail.append(days);root.append(detail);
 }
 appendSet({number:completed.set_number,name:completed.name,rows:completed.concepts.map(concept=>({concept,target_date:completed.date_ist}))},true);
 groups.forEach((s,i)=>appendSet(s,false,i===0));
 if(!root.childElementCount)root.append(el('div','panel cal-message','No matching sets. Try another search.'));
}
export function clearReleaseCalendar(){sequence++;model=null;$('cal-content').hidden=true;$('cal-list').replaceChildren();$('cal-message').hidden=false;$('cal-message').textContent='Checking calendar access…';}
export async function loadReleaseCalendar(){
 const version=++sequence;$('cal-message').hidden=false;$('cal-message').textContent='Loading release calendar…';$('cal-content').hidden=true;$('cal-list').replaceChildren();
 try {
  const res=await fetch('/api/release-calendar',{credentials:'same-origin',cache:'no-store'});
  if(version!==sequence)return;
  if(!res.ok){$('cal-message').textContent=res.status===401?'Sign in using your Studio owner account to view the private calendar.':res.status===403?'This calendar is private to the Studio owner.':'Calendar unavailable. Refresh to try again.';return;}
  const data=await res.json();if(version!==sequence)return;if(!valid(data))throw Error();
  model=data;render();$('cal-content').hidden=false;$('cal-message').hidden=true;
 }catch{if(version===sequence)$('cal-message').textContent='Calendar unavailable. Refresh to try again.';}
}
$('cal-refresh').addEventListener('click',loadReleaseCalendar);$('cal-search').addEventListener('input',render);$('cal-filter').addEventListener('change',render);
