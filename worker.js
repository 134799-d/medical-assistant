addEventListener('fetch', event => {
  event.respondWith(handleRequest(event.request))
})

const API_KEY = '***';
const PASSWORD = '***';

const SYS = {outpatient:'按标准门诊病历：主诉、现病史、既往史、体格检查、辅助检查、初步诊断、治疗意见。',admission:'按入院记录：一般项目、主诉、现病史、既往史、个人史、家族史、体格检查、辅助检查、初步诊断、诊疗计划。',rounds:'按日常查房记录：今日主诉、查体、检查结果、目前诊断、治疗方案调整。',preoperative:'按术前讨论：基本情况、诊断、手术指征、拟行手术、麻醉方式、术前准备、术中注意、术后处理。',postoperative:'按术后病程：手术名称、经过、术后诊断、当前状态、处理措施、注意事项。',discharge:'按出院小结：入院日期、出院日期、入院诊断、出院诊断、入院情况、诊疗经过、出院情况、出院医嘱。',death:'按死亡记录：基本信息、入院日期、死亡日期、入院诊断、死亡诊断、诊疗经过、死亡原因、死亡时间。',prescription:'开处方：药品名称、剂型、规格、用法用量、疗程。说明理由。'};

async function handleRequest(request) {
  const cors = {'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST,GET,OPTIONS','Access-Control-Allow-Headers':'Content-Type'};
  if (request.method === 'OPTIONS') return new Response(null, {status:204, headers:cors});
  const url = new URL(request.url);
  if (request.method === 'GET' && url.pathname === '/') {
    return new Response(getHTML(PASSWORD), {headers:{'Content-Type':'text/html;charset=utf-8',...cors}});
  }
  if (request.method === 'POST' && url.pathname === '/api/medical') {
    try {
      const d = await request.json();
      if (d.password !== PASSWORD) return new Response(JSON.stringify({error:'密码错误'}),{status:403,headers:{'Content-Type':'application/json',...cors}});
      const m = d.mode||'outpatient', c = (d.content||'').trim();
      if (!c) return new Response(JSON.stringify({error:'内容为空'}),{status:400,headers:{'Content-Type':'application/json',...cors}});
      const r = await fetch('https://api.deepseek.com/v1/chat/completions', {method:'POST', headers:{'Content-Type':'application/json','Authorization':'***'+API_KEY}, body:JSON.stringify({model:'deepseek-chat', messages:[{role:'system',content:'你是专业内科全科医生助手。直接、专业、符合临床规范。不用客套话。'},{role:'user',content:(SYS[m]||SYS.outpatient)+'\n\n'+c}],temperature:0.3,max_tokens:2000})});
      if (!r.ok) throw new Error('API '+r.status);
      const j = await r.json();
      return new Response(JSON.stringify({reply:j.choices[0].message.content}),{headers:{'Content-Type':'application/json',...cors}});
    } catch(e) { return new Response(JSON.stringify({error:e.message}),{status:500,headers:{'Content-Type':'application/json',...cors}}); }
  }
  return new Response('Not found',{status:404});
}

function getHTML(p) {
return `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0,maximum-scale=1.0,user-scalable=no"><title>🏥 内科全科助手</title><style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:-apple-system,PingFang SC,Microsoft YaHei,sans-serif;background:linear-gradient(135deg,#e8f4f8,#f0f4f8);padding:12px;min-height:100vh;display:flex;flex-direction:column;max-width:800px;margin:0 auto}#lockScreen{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:80vh;text-align:center}#lockScreen .lock-icon{font-size:64px}#lockScreen h2{font-size:20px;color:#2d3748;margin:8px 0}#lockScreen p{font-size:13px;color:#718096;margin-bottom:20px}#lockInput{padding:12px 16px;border:2px solid #e2e8f0;border-radius:10px;font-size:16px;width:220px;text-align:center;outline:none}#lockInput:focus{border-color:#3182ce}#lockBtn{margin-top:12px;padding:10px 32px;background:#3182ce;color:#fff;border:none;border-radius:10px;font-size:15px;cursor:pointer}#app{display:none}#app.show{display:block}h1{text-align:center;color:#2d3748;padding:16px 0 8px}.mode-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:16px}.mode-btn{padding:12px 4px;border:2px solid #e2e8f0;border-radius:10px;background:#fff;font-size:13px;cursor:pointer;text-align:center;color:#4a5568}.mode-btn.active{border-color:#3182ce;background:#ebf8ff;color:#2b6cb0;font-weight:600}#inputBox{width:100%;min-height:120px;padding:14px;border:2px solid #e2e8f0;border-radius:12px;font-size:15px;line-height:1.6;resize:vertical;outline:none;font-family:inherit}#inputBox:focus{border-color:#3182ce}#sendBtn{display:block;width:100%;padding:14px;background:#3182ce;color:#fff;border:none;border-radius:12px;font-size:16px;cursor:pointer;font-weight:600;margin-top:8px}#sendBtn:disabled{opacity:.5}#resultArea{background:#fff;border:2px solid #e2e8f0;border-radius:12px;padding:16px;min-height:80px;white-space:pre-wrap;font-size:14px;line-height:1.7;display:none;margin-top:12px}#resultArea.show{display:block}#errMsg{background:#fff5f5;border:1px solid #feb2b2;border-radius:8px;padding:12px;font-size:13px;color:#c53030;white-space:pre-wrap;display:none;margin-top:8px}#copyBtn{margin-top:8px;padding:8px 20px;background:#fff;border:2px solid #e2e8f0;border-radius:8px;font-size:13px;cursor:pointer;display:none}#copyBtn.show{display:inline-block}.hint{font-size:12px;color:#a0aec0;text-align:center;padding:16px 0}</style></head><body><div id="lockScreen"><div class="lock-icon">🔒</div><h2>内科全科助手</h2><p>请输入密码</p><input type="password" id="lockInput" placeholder="密码"><br><button id="lockBtn">解锁</button></div><div id="app"><h1>🏥 内科全科助手</h1><div class="mode-grid"><button class="mode-btn" data-mode="outpatient">📋门诊</button><button class="mode-btn" data-mode="admission">📝入院</button><button class="mode-btn" data-mode="rounds">🩺查房</button><button class="mode-btn" data-mode="preoperative">🔪术前</button><button class="mode-btn" data-mode="postoperative">🩹术后</button><button class="mode-btn" data-mode="discharge">🏡出院</button><button class="mode-btn" data-mode="death">⚪死亡</button><button class="mode-btn" data-mode="prescription">💊处方</button></div><textarea id="inputBox" placeholder="输入病历信息...\n例如：患者张三，男，65岁，反复胸闷1年加重3天"></textarea><button id="sendBtn">🚀 发送给助手</button><div id="resultArea"><div id="resultText"></div></div><div id="errMsg"></div><button id="copyBtn">📋 复制结果</button><div class="hint">选模式→输入→发送→AI生成→复制到病历系统</div></div><script>
var p='${p}';
var B=window.location.origin;var m='outpatient';
document.getElementById('lockBtn').onclick=function(){if(document.getElementById('lockInput').value===p){document.getElementById('lockScreen').style.display='none';document.getElementById('app').classList.add('show')}};
document.getElementById('lockInput').onkeydown=function(e){if(e.key==='Enter')document.getElementById('lockBtn').click()};
document.querySelectorAll('.mode-btn').forEach(function(b){b.onclick=function(){var a=document.querySelector('.mode-btn.active');if(a)a.classList.remove('active');b.classList.add('active');m=b.dataset.mode}});
document.querySelector('.mode-btn').classList.add('active');
document.getElementById('sendBtn').onclick=async function(){var t=document.getElementById('inputBox').value.trim();if(!t)return;var btn=document.getElementById('sendBtn');btn.disabled=true;btn.textContent='⏳';try{var r=await fetch(B+'/api/medical',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:p,mode:m,content:t})});var d=await r.json();if(!r.ok)throw new Error(d.error);document.getElementById('resultText').textContent=d.reply;document.getElementById('resultArea').classList.add('show');document.getElementById('copyBtn').classList.add('show')}catch(e){document.getElementById('errMsg').textContent='❌'+e.message;document.getElementById('errMsg').style.display='block'}finally{btn.disabled=false;btn.textContent='🚀发送'}};
document.getElementById('copyBtn').onclick=function(){navigator.clipboard.writeText(document.getElementById('resultText').textContent)};
</script></body></html>`;
}
