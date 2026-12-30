// Lõi tạo mã VietQR, không phụ thuộc thư viện nào. Dùng được trong trình duyệt và Node. Cách dùng: xem README.md.
// ---------- Ngân hàng: [mã BIN, tên hiển thị, các cách viết khác] (nguồn: api.vietqr.io/v2/banks) ----------
const BANKS=[
["970436","Vietcombank","VCB|VIETCOM|NGOAI THUONG"],["970415","VietinBank","ICB|CTG|VIETIN|VIETTIN|VIETTINBANK|CONG THUONG"],
["970418","BIDV","DAU TU VA PHAT TRIEN"],["970405","Agribank","VBA|AGR|AGRI|NONG NGHIEP"],
["970407","Techcombank","TCB|TECHCOM|KY THUONG"],["970422","MB Bank","MB|QUAN DOI"],["970416","ACB","A CHAU"],
["970432","VPBank","VPB|VIET NAM THINH VUONG"],["970423","TPBank","TPB|TIEN PHONG"],["970403","Sacombank","STB|SACOM|SAI GON THUONG TIN|SAI GON TAI LOC"],
["970437","HDBank","HDB|PHAT TRIEN THANH PHO HO CHI MINH|PHAT TRIEN TP HO CHI MINH|PHAT TRIEN TP HCM"],["970441","VIB","QUOC TE"],["970443","SHB","SAI GON HA NOI"],["970431","Eximbank","EIB|XUAT NHAP KHAU"],
["970426","MSB","MARITIME|MARITIMEBANK|HANG HAI"],["970448","OCB","PHUONG DONG"],["970440","SeABank","SEAB|SSB|DONG NAM A"],
["970449","LPBank","LPB|LIENVIETPOSTBANK|LIEN VIET|LOC PHAT"],["970428","Nam A Bank","NAB|NAM A"],["970409","Bac A Bank","BAB|BAC A"],
["970425","ABBANK","ABB|AN BINH"],["970427","VietABank","VAB|VIET A"],["970433","VietBank","VIET NAM THUONG TIN"],
["970454","BVBank (Bản Việt)","BVBANK|VCCB|VIETCAPITALBANK|BAN VIET"],["970438","BaoViet Bank","BVB|BAO VIET"],
["970412","PVcomBank","PVCB|DAI CHUNG"],["970419","NCB","QUOC DAN"],["970429","SCB",""],["970452","KienlongBank","KLB|KIEN LONG"],
["970400","SaigonBank","SGICB|SGB|SAI GON CONG THUONG"],["970430","PGBank","PGB|THINH VUONG VA PHAT TRIEN"],["970414","MBV (OceanBank cũ)","MBV|OCEANBANK|VIET NAM HIEN DAI"],
["970444","VCBNeo (CBBank cũ)","VCBNEO|CBB|CBBANK"],["970446","Co-opBank","HOP TAC XA"],["970424","Shinhan Bank","SHBVN|SHINHAN"],
["970457","Woori Bank","WVN|WOORI"],["970434","Indovina Bank","IVB|INDOVINA"],["422589","CIMB",""],["668888","KBank","KASIKORN"],
["970462","Kookmin Hà Nội","KBHN"],["970463","Kookmin TP.HCM","KBHCM"],["963388","Timo",""],["546034","CAKE",""],["546035","Ubank",""],
["970406","Vikki (DongA cũ)","VIKKI|DONGABANK|DONG A",0],["970408","GPBank","GPB",0],["970442","Hong Leong","HLBVN",0],["458761","HSBC","",0],
["970410","Standard Chartered","SCVN",0],["970439","Public Bank","PBVN",0],["970458","UOB","",0],["970421","VRB","",0]];

const plain=s=>String(s??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/Đ/g,"D");
const key=s=>plain(s).toUpperCase().replace(/[^A-Z0-9]/g,"");
const ALIAS=BANKS.flatMap(b=>[b[0],b[1].replace(/\(.*\)/,""),...b[2].split("|")].filter(Boolean).map(a=>[key(a),b[0]]));
const bankOf=bin=>BANKS.find(b=>b[0]===bin);

// Trả về BIN, hoặc "" nếu không nhận ra / có nhiều hơn một khả năng (không đoán bừa).
function findBank(text){
  const k=key(text); if(!k) return "";
  const exact=new Set(ALIAS.filter(a=>a[0]===k).map(a=>a[1]));
  if(exact.size===1) return [...exact][0];
  const words=new Set(plain(text).toUpperCase().split(/[^A-Z0-9]+/));
  const hit=new Set(ALIAS.filter(([a])=>words.has(a)||(a.length>=5&&k.includes(a))).map(a=>a[1]));
  return hit.size===1?[...hit][0]:"";
}
// Chỉ nhận số nguyên hoặc số có dấu ngăn cách hàng nghìn; còn lại trả null.
function parseAmount(t){
  let s=String(t??"").trim().replace(/\s*(vnđ|vnd|đồng|đ|₫)\.?$/i,"").trim();
  s=s.replace(/^(\d{1,3}(?:([.,])\d{3})(?:\2\d{3})*)(?!\2)[.,]00$/,"$1");
  if(/^\d{1,3}([., ]\d{3})(?:[., ]\d{3})*$/.test(s)&&new Set(s.replace(/\d/g,"")).size===1) s=s.replace(/\D/g,"");
  return /^\d{1,13}$/.test(s)&&+s>0?+s:null;
}
const cleanAcct=t=>String(t??"").trim().replace(/^'/,"").replace(/[\s.\-]/g,"");
const okAcct=a=>/^[A-Za-z0-9]{4,19}$/.test(a);
const cleanMemo=t=>plain(t).replace(/[^A-Za-z0-9 .\-\/]/g," ").replace(/\s+/g," ").trim();

function parseTable(text){
  const out=[];let row=[],cell="",q=false;
  text=text.replace(/\r\n?/g,"\n");
  for(let i=0;i<text.length;i++){const c=text[i];
    if(q){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++}else q=false}else cell+=c==="\n"?" ":c}
    else if(c==='"'&&cell==="") q=true;
    else if(c==="\t"){row.push(cell.trim());cell=""}
    else if(c==="\n"){row.push(cell.trim());out.push(row);row=[];cell=""}
    else cell+=c}
  row.push(cell.trim());out.push(row);
  return out.filter(r=>r.some(Boolean));
}
function readPaste(text){
  const t=parseTable(text);if(!t.length) return {items:[],error:"Chưa có dữ liệu để thêm."};
  const rules={src:/^NGUON$/,hint:/^LUUY$/,acct:/SOTAIKHOAN|SOTK|STK|^TAIKHOAN$/,bank:/NGANHANG|^BANK/,amount:/SOTIEN|THANHTIEN|^TIEN/,memo:/NOIDUNG|DIENGIAI|GHICHU/,name:/TEN|NGUOINHAN|NHACUNGCAP|^NCC|THUHUONG/};
  let map={name:0,bank:1,acct:2,amount:3,memo:4};
  const head=t[0].map(key),found={};
  for(const f in rules) for(let i=0;i<head.length;i++) if(!(f in found)&&!Object.values(found).includes(i)&&rules[f].test(head[i])) found[f]=i;
  if(!t[0].some(c=>/\d{4}/.test(c))&&"acct" in found){
    const miss=["bank","amount","name"].filter(f=>!(f in found));
    if(miss.length) return {items:[],error:"Dòng tiêu đề thiếu cột: "+miss.map(f=>({bank:"Ngân hàng",amount:"Số tiền",name:"Tên người nhận"})[f]).join(", ")+"."};
    map=found;t.shift();
  }
  if(!t.length) return {items:[],error:"Mới có dòng tiêu đề, chưa có khoản nào."};
  if(t.some(r=>r.length<4)) return {items:[],error:"Có dòng thiếu cột. Hãy copy thẳng các ô từ Excel, đủ ít nhất 4 cột đầu."};
  return {items:t.map(r=>({name:r[map.name]||"",bankText:r[map.bank]||"",bin:findBank(r[map.bank]),acct:cleanAcct(r[map.acct]),amount:r[map.amount]||"",memo:map.memo===undefined?"":r[map.memo]||"",src:map.src===undefined?"":r[map.src]||"",hint:map.hint===undefined?"":r[map.hint]||""}))};
}

// Hóa đơn thường không ghi đủ tài khoản: lấy lại từ lần trả trước nếu chỉ có đúng một khả năng.
function fillFromBook(it,book){
  const known=(book[key(it.name)]||[]).map(k=>k.split("|")).filter(([b,a])=>(!it.acct||a===it.acct)&&(!it.bin||b===it.bin)&&(!it.bankText||it.bin||it.acct));
  if((!it.acct||!it.bin)&&known.length===1){[it.bin,it.acct]=known[0];it.fromBook=true}
  return it;
}

// ---------- Đọc tin nhắn tự do (Zalo) ----------
// Số tiền viết tắt: 5tr, 1tr5, 1,5 triệu, 12tr500, 500k, 1 tỷ 200 triệu, 2 triệu rưỡi. Trả [{value,start,end,short}].
const UNIT={ty:1e9,ti:1e9,trieu:1e6,tr:1e6,nghin:1e3,ngan:1e3,k:1e3};
function findMoney(f){
  const out=[],N="\\d{1,3}(?:[.,]\\d{3})+|\\d+(?:[.,]\\d{1,2})?",U="(?:tram\\s*)?(?:trieu|tr|ty|ti|nghin|ngan(?! hang)|k)(?![a-z])",U2="(?:trieu|tr|ty|ti)(?=\\d)";
  const re=new RegExp(`(?<![\\d.,/a-z])(?:(?:${N})\\s*(?:${U}|${U2})\\s*)+(?:(?<=[a-z])\\d{1,3}(?![\\d.,/a-z])|\\d{1,3}(?=\\s*(?:[,;.\\n]|$)))?(?:ruoi(?![a-z]))?`,"g");
  for(const m of f.matchAll(re)){
    let v=0,last=0,bad=false,rest=m[0];
    for(const p of m[0].matchAll(new RegExp(`(${N})\\s*(tram\\s*)?(trieu|tr|ty|ti|nghin|ngan(?! hang)|k)`,"g"))){
      const u=UNIT[p[3]]*(p[2]?100:1);let n;
      if(/^\d{1,3}([.,]\d{3})+$/.test(p[1])){if(u>=1e6)bad=true;n=+p[1].replace(/\D/g,"")}else n=+p[1].replace(",",".");
      if(last&&u>=last)bad=true;v+=n*u;last=u;rest=m[0].slice(p.index+p[0].length);
    }
    const tail=rest.match(/\d+/);if(tail)v+=+("0."+tail[0])*last;if(/ruoi/.test(rest))v+=last/2;
    if(!bad)out.push({value:Math.round(v),start:m.index,end:m.index+m[0].trimEnd().length,short:true});
  }
  for(const m of f.matchAll(/(?<![\d.,\/a-z])[1-9]\d{0,2}(?:([., ])\d{3})(?:\1\d{3})*(?:[.,]00)?(?![\d%]|[.,]\d)(?:\s*(?:vnd|dong|d)(?![a-z]))?|(?<![\d.,\/a-z])[1-9]\d{3,12}\s*(?:vnd|dong|d)(?![a-z])/g)){
    if(m[1]===" "&&!/[a-z]$/.test(m[0])) continue; // "190 333 444" có thể là số tài khoản
    if(out.some(o=>m.index<o.end&&o.start<m.index+m[0].length)) continue;
    out.push({value:+m[0].replace(/[.,]00(?=\D*$)(?<=[.,]\d{3}[.,]00)/,"").replace(/\D/g,""),start:m.index,end:m.index+m[0].length});
  }
  return out.sort((a,b)=>a.start-b.start);
}
// Ô nhập tay: nhận cả số đầy đủ lẫn viết tắt.
function readAmount(t){
  const a=parseAmount(t);if(a!==null) return a;
  const f=plain(t).toLowerCase().trim(),m=findMoney(f);
  return m.length===1&&m[0].start===0&&m[0].end===f.length&&m[0].value>0?m[0].value:null;
}
// Trong tin nhắn chỉ tin tên thương hiệu/mã ngân hàng; tên chung như "Quốc tế", "Á Châu" phải đi sau chữ "ngân hàng".
function findBankChat(text){
  const t=" "+plain(text).toUpperCase().replace(/[^A-Z0-9]+/g," ")+" ",hit=new Map();
  for(const b of BANKS) for(const a of [b[1].replace(/\(.*\)/,"").toUpperCase(),...b[2].split("|")].map(s=>s.trim()).filter(Boolean)){
    const w=a.replace(/[^A-Z0-9]+/g," "),strong=!w.includes(" ")||w.includes("BANK");
    const forms=[w];if(/BANK$/.test(w)){forms.push(w.replace(/ ?BANK$/," BANK"),w.replace(/ /g,""))}
    for(const x of forms){const i=t.indexOf(" "+x+" ");if(i<0)continue;
      if(strong||/ (NGAN HANG|NH|TMCP)( [A-Z]+){0,3} $/.test(t.slice(0,i+1))) hit.set(b[0],Math.max(hit.get(b[0])||0,x.length))}
  }
  return hit.size===1?[...hit.keys()][0]:"";
}
function readChat(raw){
  let o=raw.normalize("NFC").replace(/\r\n?/g,"\n").replace(/[\u00a0\u200b\ufeff]/g," ").split("\n").map(l=>l.replace(/^\s*\[[^\]]*\d[^\]]*\]\s*[^:\n]{1,40}:\s*/,"")).join("\n");
  let f=plain(o).toLowerCase();const hints=[];
  if(f.length!==o.length){o=plain(o);f=o.toLowerCase()}
  const wipe=(a,b)=>{const s=f.slice(a,b).replace(/[^\n]/g,"\u0001");f=f.slice(0,a)+s+f.slice(b)};
  const it={name:"",bankText:"",bin:"",acct:"",amount:"",memo:"",src:"",hint:""};
  const ACC="(?:so tai khoan|so tk|stk|tai khoan|tk|account(?: no| number)?|acc)";
  const NEXT=`(?=\\s*[,;.|\\-]?\\s*(?:\\b${ACC}\\b(?: so)?\\s*(?:[:=]|\\d)|\\b(?:so tien|ngan hang|chu tk|chu tai khoan|ctk|nguoi nhan|ten tk|ten tai khoan)\\b\\s*:?|\\bnh\\s*:|\\n|$))`;
  // Nội dung chuyển khoản lấy trước, để số trong đó không bị hiểu là tiền hay tài khoản.
  let m=new RegExp(`(?:\\b(?:noi dung|nd)(?: ck| chuyen khoan| chuyen tien| thanh toan)?|\\bndck|\\bloi nhan|\\bghi chu)(?: la| ghi)?(?![a-z])[ \\t]*[:=\\-]?\\s*([^\\n]+?)${NEXT}`).exec(f);
  if(m){const s=m.index+m[0].lastIndexOf(m[1]);it.memo=o.slice(s,s+m[1].length).trim().replace(/^["'“”]+|["'“”]+$/g,"");wipe(m.index,m.index+m[0].length)}
  // Tên có nhãn
  m=new RegExp(`\\b(?:chu tk|chu tai khoan|ctk|ten tk|ten tai khoan|ten chu tk|ten chu tai khoan|ten nguoi nhan|nguoi nhan|nguoi thu huong|don vi thu huong|thu huong|account name|ten)[ \\t]*(?:[:=\\-]|(?<=(?:tk|khoan|ctk|nhan|huong) ))[ \\t]*([^\\n]+?)${NEXT}`).exec(f);
  if(m){let s=m.index+m[0].lastIndexOf(m[1]),n=m[1].search(/\s*[,;|(]|\s+-\s+|\s+\d{5,}/);n=n<0?m[1].length:n;it.name=o.slice(s,s+n).trim();wipe(m.index,s+n)}
  // Các số không phải tài khoản: điện thoại, mã số thuế, hóa đơn
  for(const x of [...f.matchAll(/\b(?:sdt|so dien thoai|dien thoai|dt|phone|zalo|hotline|tel|lh|lien he|mst|ma so thue|hoa don|so hd|hd|ma don|don hang)\b(?: so)?[ \t]*[:.#]?[ \t]*\+?\d[\d.\- ]*/g)]) wipe(x.index,x.index+x[0].length);
  // Tài khoản có nhãn và viết liền
  const take=(s,len)=>{it.acct=cleanAcct(o.slice(s,s+len));wipe(s,s+len)};
  m=new RegExp(`\\b${ACC}\\b(?: so)?[^\\d\\n]{0,30}?(?<![a-z0-9])((?=[a-z.\\-]*\\d)[a-z0-9]+(?:[.\\-][a-z0-9]+)*)`).exec(f);
  if(m&&cleanAcct(m[1]).length>=8&&/\d{3}/.test(m[1])&&okAcct(cleanAcct(m[1]))) take(m.index+m[0].length-m[1].length,m[1].length);
  let money=findMoney(f);
  const lab=money.filter(x=>/(?:so tien|tong(?: cong| tien)?|can (?:chuyen|thanh toan))[^\d\n]{0,20}$/.test(f.slice(0,x.start)));
  const values=l=>[...new Set(l.map(x=>x.value))];
  let pick=values(money).length===1?money[0]:values(lab).length===1?lab[0]:null;
  if(money.length&&!pick) hints.push("Tin nhắn có nhiều số tiền ("+values(money).map(v=>v.toLocaleString("vi-VN")).join(", ")+"), hãy tự nhập số cần chuyển");
  else if(values(money).length>1) hints.push("Tin nhắn có nhiều số tiền, đang lấy số ghi cạnh chữ \"số tiền\" hoặc \"tổng\"");
  if(pick){it.amount=pick.value.toLocaleString("vi-VN");if(pick.short)hints.push(`Đọc "${o.slice(pick.start,pick.end).trim()}" là ${it.amount} VNĐ`)}
  money.forEach(x=>wipe(x.start,x.end));
  m=/\bso tien\b[^\d\n]{0,12}([1-9]\d{3,12})(?!\d)/.exec(f);
  if(!money.length&&m){it.amount=(+m[1]).toLocaleString("vi-VN");wipe(m.index,m.index+m[0].length);money=[1]}
  // Các dãy số còn lại
  const cand=[];
  for(const x of f.matchAll(/(?<![\d.,\/a-z])\d{3,}(?:[ .\-]\d{2,})*(?![\d\/a-z])/g)){
    let p=x[0].split(/ /);const z=p[p.length-1];
    if(!money.length&&/^[1-9]\d{1,8}000$/.test(z)&&(p.length>1||it.acct)){it.amount=(+z).toLocaleString("vi-VN");money=[1];p.pop()}
    const n=cleanAcct(p.join(""));if(n.length>=6)cand.push({n,s:x.index,l:p.join(" ").length,split:p.length>1});
  }
  if(!money.length){const a=cand.filter(c=>/^[1-9]\d{3,8}000$/.test(c.n)||(/^[1-9]\d{2,8}000$/.test(c.n)));
    if(a.length===1&&(cand.length>1||it.acct)){it.amount=(+a[0].n).toLocaleString("vi-VN");cand.splice(cand.indexOf(a[0]),1);wipe(a[0].s,a[0].s+a[0].l)}}
  if(!it.acct){
    const u=[...new Set(cand.map(c=>c.n))];
    if(u.length===1){if(cand[0].split)hints.push("Số tài khoản ghép từ nhiều nhóm số, hãy so lại");take(cand[0].s,cand[0].l)}
    else if(u.length>1) hints.push("Tin nhắn có nhiều dãy số ("+u.join(", ")+"), hãy tự nhập số tài khoản đúng");
  }else if(cand.some(c=>c.n!==it.acct&&c.n.length>=8)) hints.push("Tin nhắn còn dãy số khác, hãy so lại số tài khoản");
  // Tên không có nhãn: dòng tên công ty, hoặc cụm chữ in hoa từ 2 từ trở lên.
  const left=[...f].map((c,i)=>c==="\u0001"?"\n":o[i]).join("");
  if(!it.name){
    const org=left.split("\n").map(l=>/(?:^|[\s,:\-])((?:công ty|cty|cong ty|hộ kinh doanh|hkd|htx|hợp tác xã|doanh nghiệp)\s[^,;|]+)/i.exec(l)?.[1]).find(Boolean);
    const caps=[...left.matchAll(/(?<!\p{L})\p{Lu}+(?: +\p{Lu}+)+(?!\p{L})/gu)].map(x=>x[0]).filter(x=>!findBankChat(x)&&!/^(STK|SO|SỐ|TK|CK|NGAN HANG|NGÂN HÀNG|CHUYEN|CHUYỂN|ND|NH)\b/.test(x)&&!/BANK/.test(x));
    it.name=(org||caps.sort((a,b)=>b.length-a.length)[0]||"").replace(/\s+-\s.*$/,"").replace(/[\s.\-]+$/,"").trim();
  }
  const zone=it.name?left.replace(it.name," \n "):left;
  it.bin=findBankChat(zone);
  it.hint=hints.join(". ");
  return it;
}

// ---------- Nội dung VietQR (chuẩn EMVCo / NAPAS) ----------
const tlv=(id,v)=>id+String(v.length).padStart(2,"0")+v;
function crc16(s){let c=0xFFFF;for(const ch of s){c^=ch.charCodeAt(0)<<8;for(let i=0;i<8;i++)c=(c&0x8000?(c<<1)^0x1021:c<<1)&0xFFFF}return c.toString(16).toUpperCase().padStart(4,"0")}
function vietqr({bin,acct,amount,memo}){
  const s=tlv("00","01")+tlv("01","12")+tlv("38",tlv("00","A000000727")+tlv("01",tlv("00",bin)+tlv("01",acct))+tlv("02","QRIBFTTA"))
    +tlv("53","704")+tlv("54",String(amount))+tlv("58","VN")+(memo?tlv("62",tlv("08",memo)):"")+"6304";
  return s+crc16(s);
}

// ---------- Bộ mã hóa QR (byte mode, mức sửa lỗi M, version 1-10) ----------
const QRV=[0,[10,[16]],[16,[28]],[26,[44]],[18,[32,32]],[24,[43,43]],[16,[27,27,27,27]],[18,[31,31,31,31]],[22,[38,38,39,39]],[22,[36,36,36,37,37]],[26,[43,43,43,43,44]]];
const ALIGN=[0,[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50]];
function gmul(a,b){let r=0;for(let i=7;i>=0;i--){r=(r<<1)^((r>>7)*0x11D);if((b>>i)&1)r^=a}return r&255}
function rsDiv(n){const p=Array(n).fill(0);p[n-1]=1;let root=1;for(let i=0;i<n;i++){for(let j=0;j<n;j++){p[j]=gmul(p[j],root);if(j+1<n)p[j]^=p[j+1]}root=gmul(root,2)}return p}
function rsRem(d,p){const r=p.map(()=>0);for(const b of d){const f=b^r.shift();r.push(0);p.forEach((c,i)=>r[i]^=gmul(c,f))}return r}
function qrMatrix(text){
  const data=[...new TextEncoder().encode(text)];
  let v=1;for(;v<=10;v++){const cap=QRV[v][1].reduce((a,b)=>a+b);if(data.length*8+4+(v<10?8:16)<=cap*8)break}
  if(v>10) throw new Error("Nội dung quá dài");
  const [ecN,blocks]=QRV[v],cap=blocks.reduce((a,b)=>a+b),bits=[];
  const put=(x,n)=>{for(let i=n-1;i>=0;i--)bits.push((x>>i)&1)};
  put(4,4);put(data.length,v<10?8:16);data.forEach(b=>put(b,8));
  put(0,Math.min(4,cap*8-bits.length));while(bits.length%8)bits.push(0);
  const cw=[];for(let i=0;i<bits.length;i+=8)cw.push(parseInt(bits.slice(i,i+8).join(""),2));
  for(let p=0xEC;cw.length<cap;p^=0xEC^0x11)cw.push(p);
  const div=rsDiv(ecN);let at=0;const D=blocks.map(n=>cw.slice(at,at+=n)),E=D.map(d=>rsRem(d,div)),all=[];
  for(let i=0;i<Math.max(...blocks);i++)D.forEach(d=>{if(i<d.length)all.push(d[i])});
  for(let i=0;i<ecN;i++)E.forEach(e=>all.push(e[i]));
  const N=17+4*v,m=Array.from({length:N},()=>Array(N).fill(0)),fn=Array.from({length:N},()=>Array(N).fill(false));
  const set=(x,y,b)=>{if(x>=0&&y>=0&&x<N&&y<N){m[y][x]=b?1:0;fn[y][x]=true}};
  for(let i=0;i<N;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
  for(const [cx,cy] of [[3,3],[N-4,3],[3,N-4]])for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++){const d=Math.max(Math.abs(x),Math.abs(y));set(cx+x,cy+y,d!==2&&d!==4)}
  const A=ALIGN[v],L=A.length;
  A.forEach((cx,i)=>A.forEach((cy,j)=>{if((i===0&&j===0)||(i===0&&j===L-1)||(i===L-1&&j===0))return;
    for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++)set(cx+x,cy+y,Math.max(Math.abs(x),Math.abs(y))!==1)}));
  const fmt=mask=>{let r=mask;for(let i=0;i<10;i++)r=(r<<1)^((r>>9)*0x537);const b=((mask<<10)|r)^0x5412,g=i=>(b>>i)&1;
    for(let i=0;i<=5;i++)set(8,i,g(i));set(8,7,g(6));set(8,8,g(7));set(7,8,g(8));for(let i=9;i<15;i++)set(14-i,8,g(i));
    for(let i=0;i<8;i++)set(N-1-i,8,g(i));for(let i=8;i<15;i++)set(8,N-15+i,g(i));set(8,N-8,1)};
  fmt(0);
  if(v>=7){let r=v;for(let i=0;i<12;i++)r=(r<<1)^((r>>11)*0x1F25);const b=(v<<12)|r;
    for(let i=0;i<18;i++){const a=N-11+i%3,c=Math.floor(i/3);set(a,c,(b>>i)&1);set(c,a,(b>>i)&1)}}
  let k=0;
  for(let R=N-1;R>=1;R-=2){if(R===6)R=5;for(let t=0;t<N;t++)for(let j=0;j<2;j++){const x=R-j,y=((R+1)&2)===0?N-1-t:t;
    if(!fn[y][x]&&k<all.length*8){m[y][x]=(all[k>>3]>>(7-(k&7)))&1;k++}}}
  const M=[(x,y)=>(x+y)%2,(x,y)=>y%2,(x,y)=>x%3,(x,y)=>(x+y)%3,(x,y)=>((x/3|0)+(y/2|0))%2,(x,y)=>x*y%2+x*y%3,(x,y)=>(x*y%2+x*y%3)%2,(x,y)=>((x+y)%2+x*y%3)%2];
  const flip=i=>{for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(!fn[y][x]&&M[i](x,y)===0)m[y][x]^=1};
  const score=()=>{let s=0,dark=0;
    for(const g of [m,m[0].map((_,x)=>m.map(r=>r[x]))])for(const r of g){let run=1;for(let i=1;i<=N;i++){if(i<N&&r[i]===r[i-1])run++;else{if(run>=5)s+=run-2;run=1}}
      const t=r.join("");for(let i=0;i+11<=N;i++){const w=t.substr(i,11);if(w==="10111010000"||w==="00001011101")s+=40}}
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){dark+=m[y][x];if(x&&y&&m[y][x]===m[y-1][x]&&m[y][x]===m[y][x-1]&&m[y][x]===m[y-1][x-1])s+=3}
    return s+Math.floor(Math.abs(dark*20-N*N*10)/(N*N))*10};
  let best=0,low=Infinity;
  for(let i=0;i<8;i++){fmt(i);flip(i);const s=score();if(s<low){low=s;best=i}flip(i)}
  fmt(best);flip(best);return m;
}

// ---------- Đọc hóa đơn ----------
const foldUp=t=>plain(t).toUpperCase(),tidy=t=>t.replace(/^[\s:.,;\-–|*_/()]+|[\s:.,;\-–|*_/()]+$/g,"");
const amountsIn=f=>[...f.matchAll(/(?<![\d.,])(\d{1,3}([.,])\d{3}(?:\2\d{3})*|\d{4,13})(?:(?!\2)[.,]0{1,2})?(?![\d%]|[.,]\d)/g)].map(m=>+m[1].replace(/\D/g,""));
// "Mười hai triệu năm trăm nghìn đồng" -> 12500000; đọc không trọn thì trả null.
function fromWords(t){
  const D={KHONG:0,MOT:1,HAI:2,BA:3,BON:4,TU:4,NAM:5,LAM:5,NHAM:5,SAU:6,BAY:7,TAM:8,CHIN:9};let total=0,g=0,d=null,seen=false;
  for(const w of foldUp(t).split(/[^A-Z]+/).filter(Boolean)){
    if(w in D){if(d!==null)return null;d=D[w];seen=true;continue}
    if(w==="MUOI"){g+=(d??1)*10;d=null;seen=true}else if(w==="TRAM"){g+=(d??0)*100;d=null}else if(w==="LINH"||w==="LE"){}
    else if(w==="NGHIN"||w==="NGAN"){total+=(g+(d??0))*1e3;g=0;d=null}else if(w==="TRIEU"){total+=(g+(d??0))*1e6;g=0;d=null}
    else if(w==="TY"||w==="TI"){total=(total+g+(d??0))*1e9;g=0;d=null}
    else if(w==="DONG"||w==="CHAN"){const n=total+g+(d??0);return seen&&n>0?n:null}else if(seen)return null}
  return null;
}
function parseInvoice(raw){
  const L=raw.map(x=>x.normalize("NFC").trim()).filter(Boolean),F=L.map(foldUp),n=L.length,v={name:"",bank:"",acct:"",number:"",mst:"",amount:null,hints:[]};
  let buyer=F.findIndex(x=>/NGUOI MUA|DON VI MUA|BEN MUA|KHACH HANG|\bBUYER|CUSTOMER/.test(x));if(buyer<0)buyer=n;
  // Chỉ lấy tài khoản ở phần bên bán hoặc phần hướng dẫn chuyển khoản, không lấy của bên mua.
  const zone=new Set(Array.from({length:buyer},(_,i)=>i));
  for(let i=buyer;i<n;i++)if(/THONG TIN (CHUYEN KHOAN|TAI KHOAN|THANH TOAN)|CHUYEN KHOAN (VAO|DEN|TOI)|THU HUONG|BENEFICIARY/.test(F[i]))for(let j=i;j<Math.min(n,i+6);j++)zone.add(j);
  const Z=[...zone].sort((a,b)=>a-b),org=/^(CONG TY|CTY|HO KINH DOANH|HKD|DOANH NGHIEP|CHI NHANH|HTX|HOP TAC XA|CO SO|CUA HANG|TRUNG TAM|VAN PHONG)\b/;
  const label=/(TEN )?(DON VI|NGUOI|BEN) (BAN( HANG)?|THU HUONG)( \([^)]*\))?\s*[:.]|SELLER\)?\s*:|CHU TAI KHOAN[^:]*:|BENEFICIARY[^:]*:/;let at=-1;
  for(const i of Z){const m=label.exec(F[i]);if(m){const t=tidy(L[i].slice(m.index+m[0].length));if(t.length>3){v.name=t;at=i;break}}}
  if(!v.name)for(const i of Z)if(org.test(F[i])&&!/GIAI PHAP HOA DON|PHAT HANH BOI/.test(F[i])){v.name=tidy(L[i]);at=i;break}
  if(at>=0&&at+1<buyer&&v.name===v.name.toUpperCase()&&L[at+1]===L[at+1].toUpperCase()&&!/[:\d]|HOA DON|INVOICE|DIA CHI/.test(F[at+1])&&!org.test(F[at+1]))v.name+=" "+tidy(L[at+1]);
  const acc=/(?:SO TAI KHOAN|SO TK|\bSTK|TAI KHOAN(?: SO)?|\bTK\b|ACCOUNT(?: NO\.?| NUMBER)?|A\/C)[^\d]{0,40}(\d(?:[ .\-]?\d){5,18})(?!\d)/,found=[];
  for(const i of Z){const m=acc.exec(F[i]);if(!m)continue;const a=m[1].replace(/\D/g,"");
    let b=tidy(L[i].slice(m.index+m[0].length)).replace(/^(mở )?tại\s*:?\s*/i,"");
    if(!/\p{L}/u.test(b)){const j=[i+1,i-1,i+2].find(j=>zone.has(j)&&/NGAN HANG|BANK|TMCP/.test(F[j])&&!acc.test(F[j]));if(j!==undefined)b=tidy(L[j].replace(/^[^:]*:/,""))}
    if(!found.some(x=>x[0]===a))found.push([a,b])}
  if(found.length)[v.acct,v.bank]=found[0];
  if(found.length>1)v.hints.push(`Hóa đơn ghi ${found.length} tài khoản, đang lấy tài khoản đầu tiên`);
  for(const p of [/CON PHAI (THANH TOAN|TRA)|SO TIEN (CAN|PHAI) THANH TOAN/,/TONG.{0,45}THANH TOAN|TOTAL PAYMENT|GRAND TOTAL|TOTAL AMOUNT/,/^TONG CONG|^TONG TIEN\b/]){
    if(v.amount!==null)break;
    for(let i=0;i<n;i++)if(p.test(F[i])&&!/BANG CHU|IN WORDS/.test(F[i])){
      if(/\b(USD|EUR|JPY|CNY)\b/.test(F[i])){v.hints.push("Có thể là ngoại tệ, hãy tự nhập số tiền");break}
      const a=amountsIn(F[i]).at(-1)??(i+1<n&&!F[i+1].includes(":")?amountsIn(F[i+1]).at(-1):undefined);if(a!==undefined){v.amount=a;break}}}
  const w=F.findIndex(x=>/BANG CHU|IN WORDS/.test(x)),t=w<0?"":L.slice(w,w+3).join(" "),num=w<0?null:fromWords(t.slice(t.indexOf(":")+1));
  if(num===null)v.hints.push("Chưa đối chiếu được với số tiền bằng chữ");
  else if(v.amount===null||F.some(x=>amountsIn(x).includes(num)))v.amount=num;
  else if(v.amount!==num)v.hints.push("Số tiền bằng số và bằng chữ không khớp");
  for(const x of F){const m=/(?:^|\s)(?:SO HOA DON|SO)\s*(?:\([^)]*\))?\s*[:.]\s*(\d{1,8})(?!\d)|INVOICE NO\.?\)?\s*[:.]?\s*(\d{1,8})(?!\d)/.exec(x);if(m){v.number=m[1]||m[2];break}}
  for(const i of Z){const m=/(?:MA SO THUE|MST|TAX CODE)[^\d]{0,25}(\d(?: ?\d){9}(?:-\d{3})?)/.exec(F[i]);if(m){v.mst=m[1].replace(/ /g,"");break}}
  return v;
}

// ---------- Kiểm tra một khoản ----------
function check(it,list,book,history,prefix){
  const errors=[],warns=[];let changed=false;
  const amount=readAmount(it.amount),bank=bankOf(it.bin);
  const memo=cleanMemo(it.memo)||cleanMemo(prefix||"Thanh toan");
  if(!bank) errors.push(it.bankText?`Chưa nhận ra ngân hàng "${it.bankText}". Hãy chọn trong danh sách.`:"Chưa chọn ngân hàng.");
  if(!okAcct(it.acct)) errors.push(/E\+|,/i.test(it.acct)?"Excel đã làm hỏng số tài khoản (dạng 1.9E+13). Hãy đổi cột sang Text và nhập lại số.":it.acct?"Số tài khoản sai định dạng.":"Chưa có số tài khoản.");
  if(amount===null) errors.push("Số tiền phải là số nguyên, ví dụ 12.500.000 hoặc 5tr.");
  if(memo.length>70) errors.push("Nội dung quá dài, tối đa 70 ký tự.");
  if(!it.paid){
    if(it.hint) warns.push(it.hint+".");
    if(it.fromBook) warns.push("Tài khoản lấy từ lần trả trước, không phải từ hóa đơn.");
  }
  if(!errors.length&&!it.paid){
    const id=it.bin+"|"+it.acct,known=key(it.name)&&book[key(it.name)];
    if(known&&!known.includes(id)){changed=true;warns.push("Số tài khoản KHÁC lần trả trước cho người nhận này. Gọi số điện thoại bạn vẫn dùng để xác minh, không gọi số ghi trong tin nhắn hay hóa đơn mới.")}
    if(list.some(o=>o!==it&&o.bin===it.bin&&o.acct===it.acct&&readAmount(o.amount)===amount)) warns.push("Trong danh sách có khoản khác cùng tài khoản và cùng số tiền.");
    const old=history.filter(h=>h.to===id&&h.amount===amount&&h.id!==it.id).pop();
    if(old) warns.push(`Đã trả đúng số tiền này cho tài khoản này ngày ${old.date}.`);
    if(!changed&&!Object.values(book).some(l=>l.includes(id))) warns.push("Lần đầu trả vào tài khoản này. Nên gọi xác nhận nếu số tài khoản gửi qua Zalo.");
    if(amount>=500000000) warns.push("Từ 500 triệu trở lên có thể không chuyển nhanh 24/7 được.");
    if(memo.length>50) warns.push("Nội dung dài hơn 50 ký tự, app ngân hàng có thể cắt bớt.");
    if(bank[3]===0) warns.push("Ngân hàng này có thể chưa nhận chuyển tiền qua VietQR.");
  }
  return {errors,warns,changed,amount,memo,bank};
}

// Đọc ngược chuỗi trong mã VietQR. Trả {bin,acct,amount,memo,name}, hoặc {error} nếu không dùng được.
function readVietQR(text){
  const raw=String(text||"").trim(),bytes=Array.from(new TextEncoder().encode(raw),b=>String.fromCharCode(b)).join("");
  if(!raw.startsWith("0002")) return {error:"Mã QR này không phải mã chuyển khoản ngân hàng."};
  if(!/6304[0-9A-F]{4}$/i.test(bytes)||crc16(bytes.slice(0,-4))!==bytes.slice(-4).toUpperCase()) return {error:"Mã QR bị hỏng hoặc thiếu dữ liệu, không dùng được."};
  const split=s=>{const o={};for(let i=0;i<s.length;){const n=s.slice(i+2,i+4),v=s.slice(i+4,i+4+ +n);if(!/^\d\d$/.test(s.slice(i,i+2))||!/^\d\d$/.test(n)||v.length!==+n)return null;o[s.slice(i,i+2)]=v;i+=4+ +n}return o};
  // Độ dài có nơi tính theo chữ, có nơi tính theo byte.
  let t=split(raw),utf=x=>x;
  if(!t){t=split(bytes);utf=x=>new TextDecoder().decode(Uint8Array.from(x,c=>c.charCodeAt(0)))}
  const m=t&&t["38"]&&split(t["38"]),to=m&&m["01"]&&split(m["01"]);
  if(!to||m["00"]!=="A000000727") return {error:"Mã QR này không chứa số tài khoản ngân hàng (có thể là mã ví điện tử hoặc cổng thanh toán)."};
  if(m["02"]==="QRIBFTTC") return {error:"Mã QR này chuyển tới số thẻ, app chỉ hỗ trợ số tài khoản."};
  if(!bankOf(to["00"])) return {error:"Chưa nhận ra ngân hàng trong mã QR (mã "+(to["00"]||"trống")+")."};
  if(!okAcct(to["01"]||"")) return {error:"Số tài khoản trong mã QR sai định dạng."};
  if(t["53"]&&t["53"]!=="704") return {error:"Mã QR này không dùng tiền Việt Nam."};
  const a=t["54"]||"",amount=/^\d{1,13}(\.0{1,2})?$/.test(a)&&parseInt(a)>0?parseInt(a):null,more=t["62"]?split(t["62"])||{}:{};
  return {bin:to["00"],acct:to["01"],amount,memo:utf(more["08"]||"").trim(),name:utf(t["59"]||"").trim()};
}

// Vẽ mã QR thành chuỗi SVG (đã có viền trắng 4 ô theo chuẩn).
function qrSVG(text){
  const m=qrMatrix(text),n=m.length+8;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="Mã VietQR chuyển tiền"><rect width="${n}" height="${n}" fill="#fff"/><path d="${m.map((r,y)=>r.map((b,x)=>b?`M${x+4} ${y+4}h1v1h-1z`:"").join("")).join("")}"/></svg>`;
}
if(typeof module!=="undefined"&&module.exports) module.exports={BANKS,bankOf,findBank,cleanAcct,okAcct,cleanMemo,readAmount,readChat,readPaste,parseInvoice,vietqr,readVietQR,qrMatrix,qrSVG,check};
