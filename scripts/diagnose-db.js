// Run with: node --env-file-if-exists=.env.local scripts/diagnose-db.js
import {MongoClient} from 'mongodb';
const uri=process.env.MONGODB_URI;
if(!uri||!/^mongodb(?:\+srv)?:\/\//.test(uri)||/\<(?:[^>]+)\>/.test(uri)){
 console.error('MONGODB_URI is missing, malformed or contains a placeholder. Check .env.local privately.');
 process.exit(1);
}
let client;
try{
 client=new MongoClient(uri,{serverSelectionTimeoutMS:10000});
 await client.connect();
 const db=client.db(process.env.MONGODB_DB||'become');
 await db.command({ping:1});
 console.log('MongoDB reachable; authentication successful.');
 await db.collection('users').findOne({},{projection:{_id:1}});
 console.log('Database read permission confirmed.');
 await db.collection('users').createIndex({email:1},{unique:true});
 await db.collection('sessions').createIndex({expiresAt:1},{expireAfterSeconds:0});
 await db.collection('attempts').createIndex({expiresAt:1},{expireAfterSeconds:0});
 console.log('Required indexes ready.');
}catch(e){
 console.error('Database test failed:',e.name,'code:',e.code??e.cause?.code??'unknown');
 if(e.name==='MongoServerSelectionError')console.error('Check Atlas cluster state, network access rules, DNS and outbound TLS connectivity.');
 else if(e.code===18||e.code===8000)console.error('Check your database username/password and URL-encode password special characters.');
 else if(e.code===13)console.error('Check database user permissions for the chosen database.');
 process.exitCode=1;
}finally{if(client)await client.close().catch(()=>{})}
