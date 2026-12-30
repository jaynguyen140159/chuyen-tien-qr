// Máy chủ nhỏ (Cloudflare Worker + D1): nhận webhook giao dịch của SePay, trả danh sách tiền vào cho app.
// Cần cài đặt: DB (D1), SEPAY_SECRET (khóa ký webhook), APP_KEY (khóa quản lý), STAFF_KEY (khóa nhân viên), ORIGIN (địa chỉ trang web).
// Hai khóa app phải khác nhau và dài từ 24 ký tự. STAFF_KEY có thể bỏ trống nếu không có nhân viên dùng.
const hex=h=>/^[0-9a-f]{64}$/i.test(h)?Uint8Array.from(h.match(/../g),x=>parseInt(x,16)):null,enc=new TextEncoder();
async function signed(secret,text,sig){
  const mac=hex((sig||"").replace(/^sha256=/,""));if(!mac)return false;
  const k=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
  return crypto.subtle.verify("HMAC",k,mac,enc.encode(text)); // so sánh trong thời gian cố định
}
async function same(a,b){
  const [x,y]=await Promise.all([a,b].map(async t=>new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(t)))));
  return x.reduce((d,v,i)=>d|(v^y[i]),0)===0;
}
// Đổi tin của nhà cung cấp về một dạng chung. Dùng bên khác thì viết thêm một hàm như thế này và một đường dẫn riêng.
const fromSePay=b=>({id:"sepay:"+b.id,ok:Number.isSafeInteger(b.id)&&Number.isSafeInteger(b.transferAmount)&&b.transferAmount>0,incoming:b.transferType==="in",
  at:String(b.transactionDate||""),bank:String(b.gateway||""),acct:String(b.accountNumber||""),amount:b.transferAmount,content:String(b.content||"").slice(0,500),code:String(b.code||"").slice(0,100)});

export default {
  async fetch(req,env){
    const u=new URL(req.url),cors={"Access-Control-Allow-Origin":env.ORIGIN||"null","Access-Control-Allow-Headers":"Authorization","Vary":"Origin"};
    const out=(status,data)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store",...cors}});
    if(req.method==="OPTIONS") return new Response(null,{status:204,headers:cors});
    if(!env.DB||!env.SEPAY_SECRET||(env.APP_KEY||"").length<24) return out(503,{error:"Máy chủ chưa cài đặt xong."});
    const ready=()=>env.DB.prepare("CREATE TABLE IF NOT EXISTS giao_dich(seq INTEGER PRIMARY KEY AUTOINCREMENT,id TEXT UNIQUE NOT NULL,at TEXT,bank TEXT,acct TEXT,amount INTEGER NOT NULL,content TEXT,code TEXT,tim TEXT)").run();

    if(req.method==="POST"&&u.pathname==="/sepay"){
      const raw=await req.text();
      if(raw.length>20000||!await signed(env.SEPAY_SECRET,req.headers.get("X-SePay-Timestamp")+"."+raw,req.headers.get("X-SePay-Signature"))) return out(401,{success:false});
      let b;try{b=JSON.parse(raw)}catch{}
      if(!b||typeof b!=="object") return out(400,{success:false});
      const g=fromSePay(b);
      if(!g.ok) return out(400,{success:false});
      // Trùng id thì bỏ qua: SePay có thể gửi một giao dịch nhiều lần.
      if(g.incoming){await ready();await env.DB.prepare("INSERT OR IGNORE INTO giao_dich(id,at,bank,acct,amount,content,code,tim) VALUES(?,?,?,?,?,?,?,?)").bind(g.id,g.at,g.bank,g.acct,g.amount,g.content,g.code,(g.content+" "+g.code).toUpperCase().replace(/[^A-Z0-9]/g,"")).run()}
      return out(200,{success:true});
    }
    const key=(req.headers.get("Authorization")||"").replace(/^Bearer /,"");
    const boss=await same(key,env.APP_KEY),staff=!boss&&(env.STAFF_KEY||"").length>=24&&await same(key,env.STAFF_KEY);
    if(!boss&&!staff) return out(401,{error:"Khóa app không đúng."});

    // Nhân viên và hệ thống khác: hỏi từng mã đã nhận bao nhiêu tiền. /kiem-tra?ma=TT2345678,TT...
    if(req.method==="GET"&&u.pathname==="/kiem-tra"){
      const codes=[...new Set((u.searchParams.get("ma")||"").toUpperCase().split(","))];
      if(codes.length>30||!codes.every(c=>/^TT[2-9A-Z]{7}$/.test(c))) return out(400,{error:"Mã cần kiểm tra không đúng dạng."});
      await ready();
      const items=await Promise.all(codes.map(async code=>{const r=(await env.DB.prepare("SELECT COALESCE(SUM(amount),0) AS received,COUNT(*) AS count,MAX(at) AS last FROM giao_dich WHERE instr(tim,?)>0").bind(code).all()).results[0];return {code,...r}}));
      return out(200,{items});
    }
    // Quản lý: xem toàn bộ tiền vào.
    if(req.method==="GET"&&u.pathname==="/giao-dich"){
      if(!boss) return out(403,{error:"Khóa nhân viên chỉ kiểm tra được từng mã.",role:"staff"});
      await ready();
      const r=await env.DB.prepare("SELECT seq,at,bank,acct,amount,content,code FROM giao_dich WHERE seq>? ORDER BY seq LIMIT 200").bind(Math.max(0,parseInt(u.searchParams.get("sau"))||0)).all();
      return out(200,{items:r.results});
    }
    return out(404,{error:"Không có đường dẫn này."});
  }
};
