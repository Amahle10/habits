import {randomBytes,scrypt as scryptCb,timingSafeEqual,createHash} from 'node:crypto';
import {promisify} from 'node:util';
import {database} from './db.js';
import {fail} from './http.js';
const scrypt=promisify(scryptCb), cookie='become_session', seconds=60*60*24*14;
const digest=x=>createHash('sha256').update(x).digest('hex');
export function passwordValid(value){return typeof value==='string'&&value.length>=12&&value.length<=128}
export async function hashPassword(password){const salt=randomBytes(16).toString('hex');return salt+':'+(await scrypt(password,salt,64)).toString('hex')}
export async function verifyPassword(password,stored){if(typeof password!=='string'||password.length>128)return false;const [salt,key]=stored.split(':');const expected=Buffer.from(key,'hex'),actual=await scrypt(password,salt,64);return expected.length===actual.length&&timingSafeEqual(expected,actual)}
function token(req){const match=String(req.headers.cookie||'').match(/(?:^|;\s*)become_session=([a-f0-9]{64})(?:;|$)/);return match?.[1]}
function setCookie(req,res,value,maxAge){const secure=process.env.VERCEL||req.headers['x-forwarded-proto']==='https';res.setHeader('Set-Cookie',cookie+'='+value+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+maxAge+(secure?'; Secure':''))}
export async function newSession(req,res,user){const db=await database(),raw=randomBytes(32).toString('hex');await db.collection('sessions').insertOne({_id:digest(raw),userId:user._id,expiresAt:new Date(Date.now()+seconds*1000)});setCookie(req,res,raw,seconds)}
export async function endSession(req,res){const raw=token(req);if(raw){const db=await database();await db.collection('sessions').deleteOne({_id:digest(raw)})}setCookie(req,res,'',0)}
export async function currentUser(req){const raw=token(req);if(!raw)fail(401,'Please sign in');const db=await database(),session=await db.collection('sessions').findOne({_id:digest(raw),expiresAt:{$gt:new Date()}});if(!session)fail(401,'Session expired');const user=await db.collection('users').findOne({_id:session.userId},{projection:{password:0}});if(!user)fail(401,'Please sign in');return user}
export async function limitAttempts(req,email){const db=await database(),windowId=Math.floor(Date.now()/900000),ip=String(req.headers['x-real-ip']||req.headers['x-forwarded-for']||req.socket?.remoteAddress||'unknown').split(',')[0].slice(0,100);for(const [key,max] of [[ip,30],[email,10]]){const doc=await db.collection('attempts').findOneAndUpdate({_id:digest(key+':'+windowId)},{ $inc:{count:1},$setOnInsert:{expiresAt:new Date((windowId+2)*900000)}},{upsert:true,returnDocument:'after'});if(doc.count>max)fail(429,'Too many attempts. Try again in 15 minutes.')}}
