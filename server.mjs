import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {randomBytes,scryptSync,timingSafeEqual,createHash} from 'node:crypto';
import pg from 'pg';
const db=new pg.Pool({connectionString:process.env.DATABASE_URL,connectionTimeoutMillis:10000});
const seed=(await readFile('products.js','utf8')).trim().slice(21,-1);
await db.query(`CREATE TABLE IF NOT EXISTS shop (id int PRIMARY KEY,password text,products jsonb NOT NULL,rev int NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS sessions (token text PRIMARY KEY,expires timestamptz NOT NULL)`);
await db.query('INSERT INTO shop VALUES (1,NULL,$1,0) ON CONFLICT DO NOTHING',[seed]);
const digest=value=>createHash('sha256').update(value).digest('hex');
const equal=(a,b)=>timingSafeEqual(Buffer.from(digest(a)),Buffer.from(digest(b)));
const hash=(password,salt)=>scryptSync(password,salt,64).toString('hex');
const attempts=new Map();
const routes={'/admin.html':'text/html','/admin.js':'text/javascript','/style.css':'text/css'};
const categories=new Set(['sarees','dresses','bangles','fabrics','dupattas']);
function json(res,status,data,headers={}){
  res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers});
  res.end(JSON.stringify(data));
}
async function readBody(req){
  let size=0;
  const chunks=[];
  for await(const chunk of req){
    size+=chunk.length;
    if(size>1000000) throw Error('Request too large');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks));
}
function valid(item){
  return item && typeof item.id==='string' && /^[a-f0-9-]{36}$/.test(item.id)
    && categories.has(item.category) && typeof item.name==='string' && item.name.trim() && item.name.length<=100
    && typeof item.description==='string' && item.description.trim() && item.description.length<=500
    && Number.isFinite(item.price) && item.price>=1 && item.price<=1000000
    && typeof item.photo==='string' && /^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(item.photo);
}
async function login(req,res){
  const now=Date.now();
  for(const [key,item] of attempts) if(item.until<=now) attempts.delete(key);
  const key=req.socket.remoteAddress;
  const attempt=attempts.get(key)||{count:0,until:now+600000};
  if(attempt.count>=20) return json(res,429,{error:'Too many attempts. Try again in 10 minutes.'});
  attempt.count++;
  attempts.set(key,attempt);
  const {username,password,setupCode}=await readBody(req);
  if(username!=='admin'||typeof password!=='string'||password.length<12||password.length>128) return json(res,401,{error:'Check your username and password. Use at least 12 characters.'});
  const {rows:[shop]}=await db.query('SELECT password FROM shop WHERE id=1');
  if(shop.password){
    const [salt,expected]=shop.password.split(':');
    if(!equal(hash(password,salt),expected)) return json(res,401,{error:'Incorrect username or password.'});
  }else{
    if(typeof setupCode!=='string'||!process.env.SETUP_CODE||!equal(setupCode,process.env.SETUP_CODE)) return json(res,401,{error:'Enter the one-time setup code.'});
    const salt=randomBytes(16).toString('hex');
    const update=await db.query('UPDATE shop SET password=$1 WHERE id=1 AND password IS NULL',[salt+':'+hash(password,salt)]);
    if(!update.rowCount) return json(res,409,{error:'Setup already completed. Sign in with your password.'});
  }
  const token=randomBytes(32).toString('hex');
  await db.query('DELETE FROM sessions WHERE expires<=now()');
  await db.query("INSERT INTO sessions VALUES ($1,now()+interval '8 hours')",[digest(token)]);
  attempts.delete(key);
  return json(res,200,{ok:true},{'Set-Cookie':'shop_session='+token+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=28800'});
}
http.createServer(async(req,res)=>{
  try{
    const path=new URL(req.url,'https://example.invalid').pathname;
    if(req.method==='GET'&&Object.hasOwn(routes,path)){
      const asset=await readFile('.'+path);
      res.writeHead(200,{'Content-Type':routes[path]+'; charset=utf-8','X-Robots-Tag':'noindex','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"});
      return res.end(asset);
    }
    if(req.method==='GET'&&path==='/health') return json(res,200,{ok:true});
    if(req.method==='GET'&&path==='/api/setup'){
      const {rows:[shop]}=await db.query('SELECT password IS NULL AS setup FROM shop WHERE id=1');
      return json(res,200,shop);
    }
    if(req.method==='GET'&&path==='/store-products.js'){
      const {rows:[shop]}=await db.query('SELECT products FROM shop WHERE id=1');
      res.writeHead(200,{'Content-Type':'text/javascript','Cache-Control':'public, max-age=30','X-Content-Type-Options':'nosniff'});
      return res.end('globalThis.liveShopProducts='+JSON.stringify(shop.products)+';');
    }
    if(req.method!=='GET'&&req.headers.origin!==process.env.ADMIN_ORIGIN) return json(res,403,{error:'Request origin denied.'});
    if(req.method==='POST'&&path==='/api/login') return await login(req,res);
    const token=req.headers.cookie?.match(/(?:^|; )shop_session=([0-9a-f]{64})(?:;|$)/)?.[1];
    if(!token||!(await db.query('SELECT 1 FROM sessions WHERE token=$1 AND expires>now()',[digest(token)])).rowCount) return json(res,401,{error:'Sign in to continue.'});
    if(req.method==='POST'&&path==='/api/logout'){
      await db.query('DELETE FROM sessions WHERE token=$1',[digest(token)]);
      return json(res,200,{ok:true},{'Set-Cookie':'shop_session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0'});
    }
    if(path==='/api/products'&&req.method==='GET'){
      const {rows:[shop]}=await db.query('SELECT products,rev FROM shop WHERE id=1');
      return json(res,200,shop);
    }
    if(path==='/api/products'&&req.method==='PUT'){
      const {products,rev}=await readBody(req);
      if(!Number.isInteger(rev)||!Array.isArray(products)||!products.every(valid)) return json(res,400,{error:'Check the product details and photo.'});
      const {rows:[shop]}=await db.query('UPDATE shop SET products=$1,rev=rev+1 WHERE id=1 AND rev=$2 RETURNING rev',[JSON.stringify(products),rev]);
      return shop?json(res,200,shop):json(res,409,{error:'Products changed in another tab. Reload before saving.'});
    }
    return json(res,404,{error:'Page not found.'});
  }catch{
    if(!res.headersSent) json(res,500,{error:'Unable to complete the request. Please try again.'});
    else res.end();
  }
}).listen(process.env.PORT||10000);
