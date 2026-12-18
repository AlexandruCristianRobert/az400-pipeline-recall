import test from 'node:test'
import assert from 'node:assert/strict'
import {parse} from 'yaml'
import {library,questions,concepts,byId,choicesFor,modes,topics} from '../src/bank.js'
import {restore,initialData,grade,record,filterBank,makeSession,defaults,evaluate,streak,day} from '../src/study.js'

test('all references have unique IDs, official sources and parseable YAML',()=>{
  assert.equal(library.length,81)
  assert.equal(Object.keys(concepts).length,library.length)
  for(const item of library){
    const snippet=parse(item.code)
    assert.ok(['github.com','learn.microsoft.com','docs.github.com'].includes(new URL(item.url).host))
    assert.ok(item.summary && item.tip && item.prompt)
    if(item.fn)assert.ok(item.code.includes(item.fn+'('))
    else{
      assert.equal(snippet.length,1)
      const {task,uses,inputs,with:args}=snippet[0]
      assert.equal(task||uses,item.name)
      assert.deepEqual(Object.keys(inputs||args),item.fields.map(f=>f[0]))
    }
  }
})
test('every prompt has one answer and excludes accepted aliases as distractors',()=>{
  assert.equal(questions.length,387)
  assert.equal(Object.keys(byId).length,questions.length)
  for(const q of questions){
    assert.ok(concepts[q.ref] && q.answer && q.prompt,q.id)
    if(q.type==='flash') continue
    for(let i=0;i<8;i++){
      const choices=choicesFor(q)
      assert.equal(choices.length,4,q.id)
      assert.equal(new Set(choices.map(c=>c.toLowerCase())).size,4,q.id)
      assert.equal(choices.filter(x=>evaluate(q,x,false)).length,1,q.id)
      assert.ok(!choices.includes(q.alias))
    }
    if(['input','syntax'].includes(q.type)){
      assert.equal(q.snippet.replace('_____',q.answer),concepts[q.ref].code)
      assert.ok(evaluate(q,' '+q.answer+(q.type==='syntax'?'()':':')+' ',true))
      if(q.alias)assert.ok(evaluate(q,q.alias,true))
      assert.ok(!evaluate(q,'',true))
    }
  }
  assert.ok(evaluate(byId['PublishPipelineArtifact@1/input:artifact'],'artifactName',true))
})
test('mastered checks stay in the library only, including in generated choices',()=>{
  for(const id of ['az:succeeded','az:failed','az:always','gh:success','gh:failure','gh:always']){
    assert.ok(concepts[id])
    assert.ok(!questions.some(q=>q.ref===id))
  }
  const status=/\b(?:succeeded|failed|always|failure|success)\s*\(/i
  for(const q of questions){
    const item=concepts[q.ref]
    assert.doesNotMatch([q.prompt,q.snippet,q.answer,q.why,item.code,item.tip,...choicesFor(q)].join(' '),status)
  }
  for(const id of ['az:and','az:startsWith','az:eq','az:canceled','gh:cancelled','gh:contains']){
    assert.ok(byId[id+'/syntax'])
  }
  for(const id of ['az:and/case0','az:succeededOrFailed/case0','gh:cancelled/case0','gh:failure/case0']){
    assert.equal(byId[id],undefined)
  }
})
test('restoring old sessions skips retired cards and keeps unrelated history and position',()=>{
  const prior=grade(initialData(),'PublishTestResults@2')
  prior.saved=['az:succeeded','Cache@2']
  prior.dark=true
  const answered=prior.sessions.mix.items[0]
  const next={id:'az:eq/syntax',choices:['eq','or','succeeded','ne'],typed:false}
  prior.sessions.mix={config:defaults,index:2,items:[{id:'az:always/name'},answered,{id:'az:and/case0'},next]}
  prior.sessions.flash={config:defaults,index:0,items:[{id:'gh:failure/flash'}]}
  const data=restore(JSON.stringify(prior))
  assert.deepEqual(data.stats,prior.stats)
  assert.deepEqual(data.saved,prior.saved)
  assert.deepEqual(data.days,prior.days)
  assert.equal(data.dark,true)
  assert.equal(data.sessions.mix.index,1)
  assert.deepEqual(data.sessions.mix.items[0],answered)
  assert.equal(data.sessions.mix.items[1].id,next.id)
  assert.ok(!data.sessions.mix.items[1].choices.includes('succeeded'))
  assert.ok(!data.sessions.flash?.items.some(row=>row.id==='gh:failure/flash'))
  prior.mode='flash'
  const fresh=restore(JSON.stringify(prior))
  assert.equal(fresh.mode,'flash')
  assert.ok(fresh.sessions.flash.items.length>0)
  assert.ok(fresh.sessions.flash.items.every(row=>byId[row.id]?.type==='flash'))
  assert.deepEqual(fresh.stats,prior.stats)
})
test('mixed practice interleaves platforms, recall and application, with distinct concepts',()=>{
  const data=initialData()
  const s=data.sessions.mix
  assert.equal(s.items.length,10)
  assert.equal(s.items[0].id,'PublishTestResults@2/name')
  assert.equal(s.items[0].choices[1],'PublishTestResults@2')
  const qs=s.items.map(i=>byId[i.id])
  assert.equal(new Set(qs.map(q=>q.ref)).size,10)
  assert.equal(new Set(qs.map(q=>concepts[q.ref].platform)).size,2)
  assert.deepEqual(new Set(qs.map(q=>q.type)),new Set(['name','input','syntax','case']))
})
test('each mode respects filters, small pools, and empty scopes',()=>{
  const data=initialData()
  for(const mode of Object.keys(modes))for(const platform of ['az','gh'])for(const topic of topics){
    const config={platform,topic,scope:'all',size:5}
    const s=makeSession(data,mode,config)
    assert.ok(s.items.length<=5)
    assert.equal(new Set(s.items.map(x=>x.id)).size,s.items.length)
    for(const {id,typed} of s.items){
      const q=byId[id]
      assert.equal(concepts[q.ref].platform,platform)
      assert.equal(concepts[q.ref].topic,topic)
      if(mode==='exam')assert.equal(q.type,'case')
      if(mode==='flash')assert.equal(q.type,'flash')
      if(mode==='yaml')assert.ok(typed && q.snippet)
    }
  }
  const options={...defaults,scope:'saved'}
  assert.equal(filterBank(data,'mix',options).length,0)
  assert.equal(filterBank({...data,saved:['Cache@2']},'flash',options)[0].id,'Cache@2/flash')
})
test('grading is idempotent and restores shuffled choices and feedback',()=>{
  const data=initialData()
  const saved=grade(data,'PublishTestResults@2')
  assert.deepEqual(grade(saved,'VSTest@3'),saved)
  assert.deepEqual(restore(JSON.stringify(saved)),saved)
  assert.equal(saved.sessions.mix.items[0].ok,true)
  assert.equal(saved.stats['PublishTestResults@2/name'].count,1)
  assert.ok(restore('{').sessions.mix.items.length)
})
test('review intervals are per prompt, and misses are prioritized',()=>{
  let data=initialData()
  const id='Cache@2/input:key'
  for(const interval of [1,3,7,14,30,30]){
    data=record(data,id,true,100)
    assert.equal(data.stats[id].due,100+interval)
  }
  assert.equal(filterBank(data,'mix',{...defaults,scope:'due'},129).length,0)
  assert.equal(filterBank(data,'mix',{...defaults,scope:'due'},130).length,1)
  data=record(data,id,false,131)
  assert.equal(data.stats[id].due,131)
  assert.equal(makeSession(data,'mix').items[0].id,id)
  assert.deepEqual(filterBank(data,'mix',{...defaults,scope:'missed'}).map(q=>q.id),[id])
  assert.equal(record(data,id,true,132).stats[id].due,133)
  assert.deepEqual(makeSession(data,'mix',defaults,[id]).items.map(x=>x.id),[id])
})
test('streak permits today to be pending and counts local calendar days',()=>{
  assert.equal(streak([5,7,8],9),2)
  assert.equal(streak([5,7,8],10),0)
  assert.equal(day(new Date(2026,2,30,0))-day(new Date(2026,2,29,23)),1)
})
