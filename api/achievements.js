import {randomBytes,randomUUID,createHash} from 'node:crypto';
import {endpoint,requireMethod,checkOrigin,body,respond,fail} from '../server/http.js';
import {currentUser} from '../server/auth.js';import {database} from '../server/db.js';
const hash=x=>createHash('sha256').update(x).digest('hex'),text=(s,n)=>typeof s==='string'?s.trim().slice(0,n):'';
const publicView=a=>({id:a._id,title:a.title,description:a.description,date:a.date,owner:a.ownerName,references:(a.references||[]).filter(r=>r.approved).map(r=>({name:r.name,comment:r.comment,date:r.date}))});
export default endpoint(async(req,res)=>{
 requireMethod(req,'GET','POST');checkOrigin(req);const db=await database(),collection=db.collection('achievements'),url=new URL(req.url,'http://localhost');
 if(req.method==='GET'&&url.searchParams.has('id')){const a=await collection.findOne({_id:url.searchParams.get('id'),published:true});if(!a)fail(404,'Achievement is not public');return respond(res,200,publicView(a))}
 const user=await currentUser(req);
 if(req.method==='GET'){const all=await collection.find({ownerId:user._id}).sort({createdAt:-1}).limit(100).toArray();return respond(res,200,{achievements:all.map(a=>({...a,invitations:a.invitations.map(({token,...i})=>i)}))})}
 const d=await body(req);
 if(d.action==='create'){const title=text(d.title,150),description=text(d.description,3000),date=text(d.date,10);if(!title||!description||!/^\d{4}-\d\d-\d\d$/.test(date))fail(400,'Title, date and evidence summary required');if(await collection.countDocuments({ownerId:user._id})>=100)fail(400,'Achievement limit reached');const a={_id:randomUUID(),ownerId:user._id,ownerName:user.name,title,description,date,published:false,invitations:[],references:[],createdAt:new Date()};await collection.insertOne(a);return respond(res,201,{id:a._id})}
 const id=text(d.id,100),a=await collection.findOne({_id:id});if(!a)fail(404,'Achievement not found');
 if(d.action==='comment'){
  const token=typeof d.token==='string'&&/^[a-f0-9]{64}$/.test(d.token)?hash(d.token):'';
  const invite=a.invitations.find(i=>i.token===token&&i.email===user.email&&!i.used&&i.expiresAt>new Date());const comment=text(d.comment,2000);
  if(!invite||!comment||a.ownerId===user._id)fail(403,'Invitation invalid, expired, used, or belongs to another account');
  const result=await collection.updateOne({_id:id,'invitations':{$elemMatch:{id:invite.id,used:false}}},{$set:{'invitations.$.used':true},$push:{references:{id:randomUUID(),name:user.name,comment,date:new Date().toISOString().slice(0,10),approved:false}}});if(!result.modifiedCount)fail(409,'Invitation already used');return respond(res,200,{ok:true})
 }
 if(a.ownerId!==user._id)fail(403,'Not permitted');
 if(d.action==='publish'){await collection.updateOne({_id:id},{$set:{published:d.published===true}});return respond(res,200,{ok:true})}
 if(d.action==='invite'){const email=text(d.email,254).toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email===user.email||a.invitations.length>=30||!a.published)fail(400,'Publish the achievement first and enter a valid reviewer email (maximum 30 invitations).');const token=randomBytes(32).toString('hex');await collection.updateOne({_id:id},{$push:{invitations:{id:randomUUID(),email,token:hash(token),used:false,expiresAt:new Date(Date.now()+7*86400000)}}});return respond(res,200,{token})}
 if(d.action==='revoke'){await collection.updateOne({_id:id},{$pull:{invitations:{id:text(d.invitationId,100),used:false}}});return respond(res,200,{ok:true})}
 if(d.action==='approve'){await collection.updateOne({_id:id,'references.id':text(d.referenceId,100)},{$set:{'references.$.approved':d.approved===true}});return respond(res,200,{ok:true})}
 if(d.action==='delete'){await collection.deleteOne({_id:id,ownerId:user._id});return respond(res,200,{ok:true})}
 fail(400,'Invalid action')
});
