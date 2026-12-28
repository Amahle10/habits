const fs=require('node:fs');const path=require('node:path');fs.cpSync(path.join(__dirname,'../web'),path.join(__dirname,'www'),{recursive:true});
