import {endpoint,requireMethod,respond,fail} from '../server/http.js';
const feeds={world:'https://feeds.bbci.co.uk/news/world/rss.xml',business:'https://feeds.bbci.co.uk/news/business/rss.xml',technology:'https://feeds.bbci.co.uk/news/technology/rss.xml'};
const cache=new Map();
export default endpoint(async(req,res)=>{
 requireMethod(req,'GET');const key=new URL(req.url,'http://localhost').searchParams.get('topic')||'world';if(!feeds[key])fail(400,'Unknown topic');
 const old=cache.get(key);if(old&&Date.now()-old.time<300000)return respond(res,200,old.data);
 try{
  const response=await fetch(feeds[key],{signal:AbortSignal.timeout(7000),redirect:'error'});if(!response.ok)throw Error();
  const xml=await response.text();if(xml.length>2_000_000)throw Error();
  const {XMLParser,XMLValidator}=await import('fast-xml-parser');if(/<!DOCTYPE|<!ENTITY/i.test(xml)||XMLValidator.validate(xml)!==true)throw Error();
  const parsed=new XMLParser({processEntities:true,parseTagValue:false}).parse(xml);const items=parsed.rss?.channel?.item||[];
  const data={articles:(Array.isArray(items)?items:[items]).slice(0,15).filter(x=>typeof x.title==='string'&&typeof x.link==='string'&&x.link.startsWith('https://')).map(x=>({title:x.title,url:x.link,date:x.pubDate||'',source:'BBC News'}))};
  cache.set(key,{time:Date.now(),data});respond(res,200,data)
 }catch{if(old)return respond(res,200,{...old.data,stale:true});fail(503,'Headlines are unavailable. Open the source links or save an article manually.')}
});
