import http from 'http';

const PASSWORD = '18999';
const PORT = 18999;

// 各模式的系统提示词（从HTML里搬过来的）
const MODE_PROMPTS = {
  outpatient: '你是一名内科门诊医生。根据以下患者主诉和现病史，按标准门诊病历格式输出：主诉、现病史、既往史、体格检查（关键项）、辅助检查、初步诊断、治疗意见。语言简洁专业。',
  admission: '你是一名内科住院医师。根据以下信息，按入院记录格式输出：一般项目、主诉、现病史、既往史、个人史、家族史、体格检查、辅助检查、初步诊断、诊疗计划。',
  rounds: '你是一名内科主治医师。根据以下患者今日情况，按日常查房记录格式输出：今日主诉、查体（重点）、今日检查结果、目前诊断、治疗方案调整意见。',
  preoperative: '你是一名外科/内科医师。根据以下患者信息，按术前讨论记录格式输出：患者基本情况、诊断、手术指征、拟行手术、麻醉方式、术前准备、术中注意事项、术后处理要点。',
  postoperative: '你是一名外科/内科医师。根据以下患者术后情况，按术后病程记录格式输出：手术名称、手术经过、术后诊断、患者当前状态（生命体征等）、术后处理措施、注意事项。',
  discharge: '你是一名内科医师。根据以下患者住院信息，按出院小结格式输出：入院日期、出院日期、入院诊断、出院诊断、入院情况、诊疗经过、出院情况、出院医嘱。',
  death: '你是一名内科医师。根据以下信息，按死亡记录格式输出：患者基本信息、入院日期、死亡日期、入院诊断、死亡诊断、诊疗经过（重点）、死亡原因、死亡时间。',
  prescription: '你是一名内科医师。根据以下患者诊断和情况，开具处方：包括药品名称、剂型、规格、用法用量、疗程。说明用药理由和注意事项。'
};

const MODE_NAMES = {
  outpatient: '门诊记录',
  admission: '入院记录',
  rounds: '日常查房',
  preoperative: '术前讨论',
  postoperative: '术后病程',
  discharge: '出院小结',
  death: '死亡记录',
  prescription: '处方'
};

function needDeepSeek(mode, content) {
  // 简单意图理解：如果内容明确表示不需要AI处理
  const noAITriggers = ['状态检查', 'ping', 'test'];
  return !noAITriggers.some(t => content.trim().toLowerCase() === t.toLowerCase());
}

async function callDeepSeek(mode, content) {
  const systemPrompt = MODE_PROMPTS[mode] || MODE_PROMPTS.outpatient;
  const fullPrompt = systemPrompt + '\n\n' + content;

  const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer sk-15ea56a949c24a38901591cb86cf6b35'
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: '你是一个专业的内科全科医生助手。回答直接、专业、符合临床规范。不使用客套话。严格按照要求的格式输出。' },
        { role: 'user', content: fullPrompt }
      ],
      temperature: 0.3,
      max_tokens: 2000
    })
  });

  if (!response.ok) {
    throw new Error(`DeepSeek API ${response.status}: ${response.statusText}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || '（无返回结果）';
}

const server = http.createServer(async (req, res) => {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // 静态文件 - 直接返回HTML页面
  if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
    const fs = await import('fs');
    const path = await import('path');
    const htmlPath = path.join(import.meta.dirname, '内科全科助手.html');
    try {
      const html = fs.readFileSync(htmlPath, 'utf-8');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
    } catch {
      res.writeHead(404);
      res.end('Page not found');
    }
    return;
  }

  // API - 处理病历请求
  if (req.method === 'POST' && req.url === '/api/medical') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const data = JSON.parse(body);

        // 密码验证
        if (data.password !== PASSWORD) {
          res.writeHead(403, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: '密码错误' }));
          return;
        }

        const mode = data.mode || 'outpatient';
        const content = data.content || '';

        if (!content.trim()) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: '内容不能为空' }));
          return;
        }

        console.log(`\n=== ${new Date().toLocaleString('zh-CN')} ===`);
        console.log(`模式: ${MODE_NAMES[mode] || mode}`);
        console.log(`内容: ${content.slice(0, 200)}${content.length > 200 ? '...' : ''}`);
        console.log('--- 正在调DeepSeek... ---');

        const reply = await callDeepSeek(mode, content);

        console.log('--- 回复 ---');
        console.log(reply.slice(0, 300) + (reply.length > 300 ? '...' : ''));
        console.log('==================\n');

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ reply }));
      } catch (err) {
        console.error('处理失败:', err.message);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // 404
  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🏥 内科全科助手服务器已启动`);
  console.log(`📡 http://0.0.0.0:${PORT}`);
  console.log(`🔑 密码: ${PASSWORD}`);
  console.log(`🌐 内网电脑访问: http://192.168.3.9:${PORT}\n`);
});
