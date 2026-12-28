import {fail} from './http.js';
let pending;
export async function database(){
 if(!process.env.MONGODB_URI)fail(503,'MongoDB is not configured. Use the local demo or configure MONGODB_URI.');
 if(!pending)pending=(async()=>{
  const {MongoClient}=await import('mongodb');
  let client;
  try {
   client=new MongoClient(process.env.MONGODB_URI,{maxPoolSize:5,serverSelectionTimeoutMS:8000});
   await client.connect();
   const db=client.db(process.env.MONGODB_DB||'become');
   await Promise.all([db.collection('users').createIndex({email:1},{unique:true}),db.collection('sessions').createIndex({expiresAt:1},{expireAfterSeconds:0}),db.collection('attempts').createIndex({expiresAt:1},{expireAfterSeconds:0})]);
   return db;
  }catch(error){
   console.error('Database connection/index initialization failed:',error.name,'code:',error.code??error.cause?.code??'unknown');
   if(client)await client.close().catch(()=>{});
   throw error;
  }
 })().catch(e=>{pending=null;throw e});
 return pending;
}
