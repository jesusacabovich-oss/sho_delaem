import {createServer} from 'node:http'
import {execFile} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {initializeApp,cert} from 'firebase-admin/app'
import {getAuth} from 'firebase-admin/auth'
import {validate3rd} from '@tma.js/init-data-node'

const bot=Number(process.env.BOT_ID), origin=process.env.APP_ORIGIN
if(!Number.isSafeInteger(bot)||bot<=0||!origin?.startsWith('https://')||new URL(origin).origin!==origin)
 throw Error('Set BOT_ID and APP_ORIGIN')
const options={projectId:'shozadela-773c7'}
if(process.env.FIREBASE_SERVICE_ACCOUNT_JSON){
 const account=JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)
 if(account.project_id!==options.projectId)throw Error('Unexpected Firebase project')
 options.credential=cert(account)
 delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON
}
initializeApp(options)
createServer(async(req,res)=>{
 const end=(status,data={})=>{res.writeHead(status);res.end(JSON.stringify(data))}
 if(req.method==='GET'&&req.url==='/health')return end(200,{ok:true})
 if(req.url!=='/telegram-login'||req.headers.origin!==origin)return end(403)
 res.setHeader('Access-Control-Allow-Origin',origin)
 res.setHeader('Access-Control-Allow-Headers','Content-Type')
 res.setHeader('Access-Control-Allow-Methods','POST')
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Type','application/json')
 if(req.method==='OPTIONS')return end(204)
 if(req.method!=='POST'||req.headers['content-type']!=='application/json')return end(400)
 try{
  let body=''
  req.setEncoding('utf8')
  for await(const part of req){body+=part;if(body.length>16384)return end(413)}
  const {initData,idToken,batch}=JSON.parse(body)
  if(batch){
   const claims=await getAuth().verifyIdToken(idToken)
   const uid=Number(claims.uid.split('-').at(-1))
   if(claims.telegram!==true||claims.firebase.sign_in_provider!=='custom'||
      !Number.isSafeInteger(uid)||uid<=0||claims.uid!=='tg-'+bot+'-'+uid)return end(403)
   const script=fileURLToPath(new URL('../bridge.py',import.meta.url))
   await new Promise((resolve,reject)=>{
    const child=execFile(process.env.PLANNER_PYTHON||'python',[script],
     {timeout:10000,windowsHide:true},err=>err?reject(err):resolve())
    child.stdin.on('error',reject)
    child.stdin.end(JSON.stringify({uid,batch}))
   })
   return end(200,{saved:true})
  }
  if(typeof initData!=='string')return end(400)
  const params=new URLSearchParams(initData)
  if(new Set(params.keys()).size!==params.size)return end(400)
  await validate3rd(initData,bot,{expiresIn:600})
  const id=JSON.parse(params.get('user')).id
  if(!Number.isSafeInteger(id)||id<=0||Number(params.get('auth_date'))>Date.now()/1000+60)return end(403)
  const uid='tg-'+bot+'-'+id
  const token=await getAuth().createCustomToken(uid,{telegram:true})
  end(200,{token,uid})
 }catch{end(403)}
}).listen(Number(process.env.PORT||8788),process.env.RAILWAY_SERVICE_ID?'0.0.0.0':'127.0.0.1')
