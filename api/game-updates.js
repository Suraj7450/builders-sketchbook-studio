'use strict';
const source='https://supercell.com/en/games/clashofclans/blog/';
const accepted=/^\/en\/games\/clashofclans\/blog\/(?:release-notes|news|game-updates)\/[a-z0-9-]+\/$/;
function decode(input) {
 return input.replace(/<[^>]{0,250}>/g,' ').replace(/&(amp|quot|apos|lt|gt|nbsp|#39|#x27);/gi,(_,x)=>({amp:'&',quot:'"',apos:"'",lt:'<',gt:'>',nbsp:' ','#39':"'",'#x27':"'"})[x.toLowerCase()]).replace(/\s+/g,' ').trim();
}
function parse(html){
 const entries=[],seen=new Set();
 const re=/<a\b([^>]{0,1000})>([^<]{1,300}|(?:(?!<\/a>)[\s\S]){1,700})<\/a>/gi;
 for(const a of html.matchAll(re)){
  if(!/\barchivedArticles_titleLink__[a-z0-9_-]+\b/i.test(a[1]))continue;
  const path=a[1].match(/\bhref=["']([^"']+)["']/i)?.[1];
  if(!path||!accepted.test(path)||seen.has(path))continue;
  const title=decode(a[2]);if(!title)continue;
  seen.add(path);entries.push({title,url:new URL(path,source).href});
  if(entries.length===6)break;
 }
 return entries;
}
async function read(response){
 const reader=response.body.getReader(),limit=1_500_000,dec=new TextDecoder();let html='',bytes=0;
 for(;;){
  const {done,value}=await reader.read();if(done)return html+dec.decode();
  bytes+=value.byteLength;if(bytes>limit){await reader.cancel();throw Error('Archive exceeded size limit');}
  html+=dec.decode(value,{stream:true});
 }
}
async function handler(req,res){
 if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({error:'Method not allowed'});}
 try {
  const response=await fetch(source,{redirect:'error',signal:AbortSignal.timeout(6000),headers:{Accept:'text/html'}});
  if(!response.ok||!response.body)throw Error('Archive unavailable');
  const items=parse(await read(response));
  if(items.length===0)throw Error('Archive format changed');
  res.setHeader('Cache-Control','public, max-age=300, s-maxage=21600, stale-while-revalidate=43200');
  return res.status(200).json({items,checkedAt:new Date().toISOString()});
 }catch{
  res.setHeader('Cache-Control','no-store');
  return res.status(503).json({error:'Latest posts are temporarily unavailable.'});
 }
}
module.exports=handler;
module.exports.parse=parse;
