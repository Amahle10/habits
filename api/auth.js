import {randomUUID} from 'node:crypto';
import {endpoint,requireMethod,checkOrigin,body,respond,fail} from '../server/http.js';
import {database} from '../server/db.js';
import {currentUser,newSession,endSession,hashPassword,verifyPassword,passwordValid,limitAttempts} from '../server/auth.js';
export default endpoint(async(req,res)=>{
 requireMethod(req,'GET','POST');checkOrigin(req);
 if(req.method==='GET'){const u=await currentUser(req);return respond(res,200,{name:u.name,email:u.email})}
 const data=await body(req);
 if(data.action==='logout'){await endSession(req,res);return respond(res,200,{ok:true})}
 if(!['register','login'].includes(data.action))fail(400,'Invalid action');
 const email=typeof data.email==='string'?data.email.trim().toLowerCase():'';
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||typeof data.password!=='string'||data.password.length>128)fail(400,'Enter a valid email and password');
 await limitAttempts(req,email);const db=await database();let user;
 if(data.action==='register'){
  if(process.env.ALLOW_REGISTRATION==='false')fail(403,'Registration is closed');
  const name=typeof data.name==='string'?data.name.trim():'';
  if(!name||name.length>80||!passwordValid(data.password))fail(400,'Name and a password of 12–128 characters required');
  user={_id:randomUUID(),name,email,password:await hashPassword(data.password),createdAt:new Date()};
  try{await db.collection('users').insertOne(user)}catch(e){if(e.code===11000)fail(409,'Account unavailable. Try signing in.');throw e}
 }else{
  user=await db.collection('users').findOne({email});
  const ok=await verifyPassword(data.password,user?.password||'00000000000000000000000000000000:'+ '00'.repeat(64));
  if(!user||!ok)fail(401,'Incorrect email or password');
 }
 await newSession(req,res,user);respond(res,200,{name:user.name,email:user.email})
});
