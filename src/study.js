import {questions,byId,choicesFor,shuffle,concepts,outdatedChoice} from './bank.js'

export const storageKey='pipeline-recall.v1'
export const defaults={platform:'all', topic:'all', size:10, scope:'all'}
const intervals=[0,1,3,7,14,30]
export const isYaml=q=>q.type==='input'||q.type==='syntax'
export function day(date=new Date()){
  return Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000)
}
export function streak(days,today=day()){
  let current = days.includes(today)?today:today-1
  let count=0
  while(days.includes(current--)) count++
  return count
}
export function record(data,id,ok,today=day()){
  const prev=data.stats[id]
  const level=ok?Math.min((prev?.level||0)+1,intervals.length-1):0
  const result={level, count:(prev?.count||0)+1, hits:(prev?.hits||0)+Number(ok), due:today+intervals[level]}
  return {...data,stats:{...data.stats,[id]:result},days:[...new Set([...data.days,today])]}
}
export function filterBank(data,mode,config,today=day()){
  const {platform,topic,scope}=config
  return questions.filter(q=>{
    const item=concepts[q.ref]
    if(platform!=='all' && item.platform!==platform || topic!=='all' && item.topic!==topic) return false
    if(mode==='mix' && q.type==='flash' || mode==='exam' && q.type!=='case' ||
       mode==='flash' && q.type!=='flash' || mode==='yaml' && !isYaml(q)) return false
    const stat=data.stats[q.id]
    switch(scope){
      case 'saved':return data.saved.includes(q.ref)
      case 'missed':return stat?.level===0
      case 'due':return stat?.due<=today
      default:return true
    }
  })
}
export function makeSession(data,mode,config=defaults,exact=null,today=day()){
  let pool=shuffle(exact?exact.map(id=>byId[id]).filter(Boolean):filterBank(data,mode,config,today))
  const items=[]
  const seen=new Set()
  const rank=q=>{
    const stat=data.stats[q.id]
    if(!stat) return 2
    if(!stat.level) return 0
    return stat.due<=today?1:3
  }
  // Alternate platforms and recall styles within the same review priority.
  // Show different concepts before testing a second input of the same task.
  const cycle=['name','input','case','syntax','input','name','case','input','syntax','name']
  const firstPlatform=Math.random()<0.5?'az':'gh'
  const firstVisit=!Object.keys(data.stats).length && mode==='mix' && !exact && config.scope==='all'
  while(pool.length && items.length<(exact?.length||config.size)){
    const pos=items.length
    const platform=pos%2?firstPlatform==='az'?'gh':'az':firstPlatform
    const score=q=>{
      if(firstVisit && !pos && q.id==='PublishTestResults@2/name')return -1
      return rank(q)*10 + (seen.has(q.ref)?5:0) + (mode==='mix' && q.type!==cycle[pos%10]?2:0)
        + (concepts[q.ref].platform===platform?0:1)
    }
    const best=pool.reduce((a,b)=>score(a)<=score(b)?a:b)
    seen.add(best.ref)
    let choices=choicesFor(best)
    if(firstVisit && !pos && best.id==='PublishTestResults@2/name')
      choices=['VSTest@3','PublishTestResults@2','PublishCodeCoverageResults@2','DotNetCoreCLI@2']
    items.push({id:best.id,choices,typed:mode==='yaml' && !exact})
    pool.splice(pool.indexOf(best),1)
  }
  return {config,items,index:0}
}
export function initialData(){
  const data={stats:{},saved:[],days:[],sessions:{},mode:'mix',dark:false}
  data.sessions.mix=makeSession(data,'mix')
  return data
}
export function restore(raw){
  try{
    const data=JSON.parse(raw)
    if(!data?.sessions?.[data.mode]?.items.length || !data.stats || !data.saved || !data.days)return initialData()
    // Older sessions can include retired prompts and choices. Preserve the current
    // position among the surviving questions, including completed sessions.
    for(const [mode,session] of Object.entries(data.sessions)){
      const keep=row=>byId[row.id]
      session.index=session.items.slice(0,session.index).filter(keep).length
      session.items=session.items.filter(keep)
      for(const row of session.items){
        const q=byId[row.id]
        if(row.choices.some(choice=>outdatedChoice(q,choice))){
          row.choices=choicesFor(q)
          if(!row.typed && !row.choices.includes(row.chosen))delete row.chosen
        }
      }
      if(!session.items.length){
        const options={...session.config,scope:'all'}
        data.sessions[mode]=makeSession(data,mode,filterBank(data,mode,options).length?options:defaults)
      }
    }
    return data
  }catch{}
  return initialData()
}
export function evaluate(q,chosen,typed){
  if(q.type==='flash')return chosen==='Got it'
  if(!typed)return chosen===q.answer
  const text=chosen.trim()
  return q.type==='syntax'?text.replace(/\(\)$/,'').toLowerCase()===q.answer.toLowerCase():
    [q.answer,q.alias].includes(text.replace(/:$/,''))
}
export function updateItem(data,patch){
  const session=data.sessions[data.mode]
  const items=session.items.map((row,i)=>i===session.index?{...row,...patch}:row)
  return {...data,sessions:{...data.sessions,[data.mode]:{...session,items}}}
}
export function grade(data,chosen){
  const session=data.sessions[data.mode]
  const row=session.items[session.index]
  if(!row || row.ok!==undefined)return data
  const ok=evaluate(byId[row.id],chosen,row.typed)
  return updateItem(record(data,row.id,ok),{chosen,ok})
}
