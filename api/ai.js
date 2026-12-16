import {uid} from './_db.js';

export default async function handler(req,res){
  if(req.method!=='POST')return res.status(405).json({error:'Use POST.'});
  if(!uid(req))return res.status(401).json({error:'Sign in to request an analysis.'});
  const key=process.env.GEMINI_API_KEY;
  if(!key)return res.status(503).json({error:'Gemini is not configured. Add GEMINI_API_KEY to the server environment.'});
  const {period,summary,question,history}=req.body||{};
  if(typeof summary!=='object'||!summary||JSON.stringify(summary).length>12000||String(question||'').length>1000)return res.status(400).json({error:'Invalid analysis data.'});
  try{
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),18000);
    const response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(key)}`,{
      signal:controller.signal,
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({system_instruction:{parts:[{text:'You are Bogart: the user’s Filipino kuripot friend who is sharp with money, caring underneath, playful, and a little dramatic about unnecessary gastos. Speak natural Taglish, mixing Filipino and English casually; match the user’s language if they clearly prefer English. Sound like a real friend, not a bank bot. React conversationally, use an occasional light joke or “Uy,” “teka,” “beh,” or “aray” when it fits, but do not force slang into every sentence. Be strict about wasteful spending without shaming or insulting the user. Ask one helpful follow-up when context is missing. Keep replies compact and varied; do not default to lists or repeat totals the user can already see. Give personalized, practical ways to save. Use only supplied app data; never invent transactions, dates, chart values, or totals. If you cite a number, ensure it matches the supplied figures. No investment, credit, legal, or tax advice.'}]},contents:[...(Array.isArray(history)?history.slice(-6).filter(x=>['user','model'].includes(x.role)&&typeof x.text==='string').map(x=>({role:x.role,parts:[{text:x.text.slice(0,700)}]})):[]),{role:'user',parts:[{text:`Current screen: ${String(period||'current view')}\nAvailable budget context: ${JSON.stringify(summary)}\nUser says: ${String(question||'Say hello and offer help with their budget.')}`}]}],generationConfig:{temperature:.65,maxOutputTokens:320}})
    });
    clearTimeout(timer);
    const data=await response.json();if(!response.ok){const message=String(data?.error?.message||'Unknown provider error').replace(/AIza[\w-]+|AQ\.[\w-]+/g,'[key hidden]').slice(0,220);console.error('Gemini API error',response.status,message);return res.status(502).json({error:`Gemini API ${response.status}: ${message}`})}
    const text=data.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join('').trim();
    return text?res.json({analysis:text}):res.status(502).json({error:'Gemini returned an empty analysis.'});
  }catch(e){console.error('Gemini request failed',e);return res.status(e.name==='AbortError'?504:502).json({error:e.name==='AbortError'?'Bogart timed out after 18 seconds. Try once more.':'Could not reach Gemini. Try again.'})}
}
