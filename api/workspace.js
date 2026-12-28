import {endpoint,requireMethod,checkOrigin,body,respond,fail} from '../server/http.js';
import {currentUser} from '../server/auth.js';
import {database} from '../server/db.js';
import {validateWorkspace,emptyWorkspace} from '../public/src/model.js';
export default endpoint(async(req,res)=>{
 requireMethod(req,'GET','PUT');checkOrigin(req);const user=await currentUser(req),db=await database(),collection=db.collection('workspaces');
 if(req.method==='GET'){const record=await collection.findOne({_id:user._id});return respond(res,200,{revision:record?.revision||0,workspace:record?.workspace||emptyWorkspace()})}
 const {workspace,revision}=await body(req);
 if(!Number.isSafeInteger(revision)||revision<0||!validateWorkspace(workspace))fail(400,'Invalid workspace');
 try{const result=await collection.updateOne({_id:user._id,revision},{$set:{workspace,updatedAt:new Date()},$inc:{revision:1}},{upsert:revision===0});if(!result.matchedCount&&!result.upsertedCount)fail(409,'Another device saved changes. Reload before editing.')}catch(e){if(e.code===11000)fail(409,'Another device saved changes. Reload before editing.');throw e}
 respond(res,200,{revision:revision+1})
});
