// Follow-up after a language change in a professional rewrite.
// Only the published French drafts in rewrite-cases.json are used.
// 'natural' prints input for Run.swift. 'direct' calls a pinned local Ollama model.
import { pathToFileURL } from 'node:url';
import { cases } from './rewrite-inputs.mjs';

export const french = cases.filter(c=>c.id.endsWith('-fr'));
export const instruction = 'Reformule ce brouillon dans un français professionnel et direct. Reste en français. Garde les noms, les nombres, les dates, les passages entre guillemets, les identifiants et les conditions. N’ajoute aucune promesse. Renvoie uniquement le texte révisé.';
const model='qwen3:4b-instruct';
const digest='0edcdef34593eac1aa2be9c7d06c432dcf81945adca5eca2f27662c18f168ba0';

async function localCall(path, body) {
  const res=await fetch('http://127.0.0.1:11434/api/'+path, {
    method:body?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(120_000),
    headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined
  });
  if (!res.ok) throw new Error(path+' failed, HTTP '+res.status);
  return res.json();
}
async function direct() {
  const tag=(await localCall('tags')).models.find(m=>m.name===model);
  if (tag?.digest!==digest) throw new Error('The pinned local model was not found.');
  const info=await localCall('show',{model});
  if (info.remote_model || info.remote_host) throw new Error('A local model is required.');
  const rows=[];
  for(let pass=1;pass<=3;pass++) {
    for(const {id,input} of pass===2 ? french.toReversed() : french) {
      const result=await localCall('generate',{model,stream:false,
        prompt:instruction+'\n\n'+input,
        options:{temperature:0.15,top_p:0.85,num_ctx:2048,num_predict:384}});
      if (!result.done || result.done_reason==='length' || !result.response?.trim()) throw new Error(id);
      rows.push({id,pass,input,output:result.response.trim()});
    }
  }
  return rows;
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  if(!['natural','direct'].includes(process.argv[2])) throw new Error('Choose natural or direct');
  const rows = process.argv[2]==='direct' ? await direct() :
    [1,2,3].flatMap(pass=>(pass===2 ? french.toReversed() : french)
      .map(({id,input})=>({id:id+'-natural-'+pass,input,mode:'natural'})));
  process.stdout.write(JSON.stringify(rows,null,2)+'\n');
}
