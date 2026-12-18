import React,{useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {ArrowRight,BookOpen,Bookmark,ChartNoAxesColumn,ChevronRight,CircleCheck,CircleX,Flame,Keyboard,Moon,RotateCcw,Search,SlidersHorizontal,Sun,Target} from 'lucide-react'
import '@fontsource-variable/manrope'
import './styles.css'
import './responsive.css'
import {library,platforms,concepts,questions,byId,topics} from './bank.js'
import {day,defaults,filterBank,grade,initialData,makeSession,restore,storageKey,streak,updateItem} from './study.js'
import {Platform,BookmarkButton,Reference,ModePicker,Question,SessionPanel,Select,Settings,Modal,topicOptions,platformOptions} from './components.jsx'

const tabs={practice:['Practice',Target],library:['Library',BookOpen],progress:['Progress',ChartNoAxesColumn]}
function Header({data,tab,toggle,help}){
  const count=streak(data.days)
  return <header><div className="top">
    <a className="brand" href="#practice"><img src="./mark.svg" alt=""/>Pipeline Recall <b>AZ-400</b></a>
    <nav>{Object.entries(tabs).map(([id,[label,Icon]])=><a key={id} href={'#'+id} aria-current={tab===id?'page':undefined}><Icon/>{label}</a>)}</nav>
    <div className="tools">
      <span className="streak" title="Consecutive days of practice"><Flame/>{count} {count===1?'day':'days'}</span>
      <button className="icon keyboard" aria-label="Keyboard shortcuts" title="Keyboard shortcuts" onClick={help}><Keyboard/></button>
      <button className="icon" aria-label={data.dark?'Use light theme':'Use dark theme'} onClick={toggle}>{data.dark?<Sun/>:<Moon/>}</button>
    </div>
  </div></header>
}
function Library({data,view,save}){
  const [query,search]=useState('')
  const [platform,setPlatform]=useState('all')
  const [topic,setTopic]=useState('all')
  const [saved,toggle]=useState(false)
  const list=library.filter(x=>(!saved || data.saved.includes(x.id)) && (platform==='all'||platform===x.platform) &&
    (topic==='all'||topic===x.topic) && [x.name,x.summary,x.code,x.tip,x.topic,x.fields.flat().join(' ')].join(' ').toLowerCase().includes(query.toLowerCase().trim()))
  return <>
    <div className="heading"><h1>Library</h1><button aria-pressed={saved} className="secondary" onClick={()=>toggle(!saved)}><Bookmark/>Saved ({data.saved.length})</button></div>
    <div className="filters">
      <label className="search"><Search/><input placeholder="Search tasks, actions, functions or inputs" aria-label="Search library" type="search" value={query} onChange={e=>search(e.target.value)}/></label>
      <Select label="Platform" value={platform} change={setPlatform} options={platformOptions}/>
      <Select label="Topic" value={topic} change={setTopic} options={topicOptions}/>
    </div>
    <p className="small">{list.length} of {library.length} references</p>
    <div className="panel list">
      {list.map(item=><div key={item.id} className="list-row">
        <button onClick={()=>view(item)}><Platform id={item.platform}/><div><h3 className="mono">{item.name}</h3><span>{item.summary}</span></div></button>
        <BookmarkButton {...{item,data,save}}/>
      </div>)}
      {!list.length && <p>{saved?'Bookmark items as you study, or turn off the saved filter.':'Try a different search or filter.'}</p>}
    </div>
  </>
}
function Results({session,data,retry,start,view,settings}){
  const missed=session.items.filter(r=>!r.ok)
  const available=filterBank(data,data.mode,session.config).length
  return <section className="panel results">
    <h2>{session.items.length-missed.length} of {session.items.length} {data.mode==='flash'?'recalled':'correct'}</h2>
    <p>{missed.length?'Revisit these answers, then try them again.':'You’re ready for a fresh set. These items will return for spaced review.'}</p>
    {missed.map(r=>{
      const q=byId[r.id]
      return <button key={r.id} className="miss" onClick={()=>view(concepts[q.ref])}>
        <span>{q.prompt}<b>{q.answer}</b></span><ChevronRight/>
      </button>
    })}
    <div className="result-actions">
      {missed.length>0 && <button className="primary" onClick={()=>retry(missed.map(r=>r.id),data.mode)}><RotateCcw/>Retry missed</button>}
      <button className={missed.length?'secondary':'primary'} onClick={()=>available && session.config.scope!=='custom'?start(data.mode,session.config):settings()}>New session<ArrowRight/></button>
    </div>
  </section>
}
function Progress({data,retry,view}){
  const stats=Object.entries(data.stats).filter(([id])=>byId[id])
  const due=stats.filter(([,v])=>v.due<=day()).sort((a,b)=>a[1].level-b[1].level)
  const missed=due.filter(([,v])=>!v.level)
  const counts=entries=>entries.reduce(([attempts,hits],[,v])=>[attempts+v.count,hits+v.hits],[0,0])
  const [attempts,hits]=counts(stats)
  const rate=n=>n?Math.round(100*n)+'%':'0%'
  return <>
    <div className="heading"><h1>Progress</h1><button className="primary" disabled={!due.length} onClick={()=>retry(due.slice(0,10).map(([id])=>id),'mix')}>Review due ({due.length})<ArrowRight/></button></div>
    <section className="panel totals">
      {[[attempts,'Answers'],[attempts?rate(hits/attempts):'—','Accuracy'],[missed.length,'Missed items'],[data.days.length,'Study days']].map(([value,label])=><div key={label}><b>{value}</b>{label}</div>)}
    </section>
    <div className="progress-grid">
      <section className="panel section"><h2>Accuracy by topic</h2>
        {topics.map(topic=>{
          const [all,right]=counts(stats.filter(([id])=>concepts[byId[id].ref].topic===topic))
          return <div key={topic} className="bar-row"><div className="spread">{topic}<span>{all?right+' / '+all:'No answers'}</span></div><div><i style={{width:all?rate(right/all):0}}/></div></div>
        })}
      </section>
      <section className="panel section"><h2>Spaced review</h2>
        <p>Missed items return immediately. Correct answers come back after 1, 3, 7, 14 and 30 days. Flashcard ratings count as answers.</p>
        {!due.length && <div className="tip"><CircleCheck/>{stats.length?'All caught up for today.':'Start a practice session to build your review queue.'}</div>}
        {due.slice(0,10).map(([id,v])=>{
          const q=byId[id],item=concepts[q.ref]
          return <button className="miss" key={id} onClick={()=>view(item)}>
            {v.level?<RotateCcw/>:<CircleX className="red"/>}<span>{item.name}<small>{q.label}{q.type==='input'?' · '+q.answer:''}</small></span><ChevronRight/>
          </button>
        })}
        {due.length>10 && <p className="small">{due.length-10} more in the queue</p>}
        {missed.length>0 && <button className="secondary full" onClick={()=>retry(missed.slice(0,10).map(([id])=>id),'mix')}>Retry missed ({Math.min(10,missed.length)})</button>}
      </section>
    </div>
    <p className="small">Progress is stored in this browser on this device. Clearing site data removes it.</p>
  </>
}
function currentTab(){return Object.hasOwn(tabs,location.hash.slice(1))?location.hash.slice(1):'practice'}
function App(){
  const [data,set]=useState(()=>{try{return restore(localStorage.getItem(storageKey))}catch{return initialData()}})
  const [warning,warn]=useState(false)
  const [tab,nav]=useState(currentTab)
  const [modal,open]=useState(null)
  const [generation,bump]=useState(0)
  const anchor=useRef(null)
  const {mode,sessions}=data
  const session=sessions[mode]
  const {index,items,config}=session
  const view=item=>open({item})
  const close=()=>open(null)
  const settings=()=>open('settings')
  const save=id=>set(old=>({...old,saved:old.saved.includes(id)?old.saved.filter(x=>x!==id):[...old.saved,id]}))
  const top=()=>{window.scrollTo(0,0);anchor.current?.focus({preventScroll:true})}
  useEffect(()=>{
    try{localStorage.setItem(storageKey,JSON.stringify(data))}catch{warn(true)}
    document.documentElement.dataset.theme=data.dark?'dark':'light'
  },[data])
  useEffect(()=>{
    const onHash=()=>{nav(currentTab());close();top()}
    window.addEventListener('hashchange',onHash)
    return ()=>window.removeEventListener('hashchange',onHash)
  },[])
  function start(nextMode,options,exact){
    const nextSession=makeSession(data,nextMode,options,exact)
    if(!nextSession.items.length)return
    set({...data,mode:nextMode,sessions:{...sessions,[nextMode]:nextSession}})
    bump(x=>x+1)
    if(tab!=='practice')location.hash='practice'
    close()
    top()
  }
  function change(nextMode){
    if(mode===nextMode)return
    if(!sessions[nextMode]){
      const options={...config,scope:'all'}
      start(nextMode,filterBank(data,nextMode,options).length?options:defaults)
    }else{
      set({...data,mode:nextMode})
      top()
    }
  }
  const retry=(ids,nextMode)=>start(nextMode,{...defaults,scope:'custom'},ids)
  const next=()=>{
    set(old=>({...old,sessions:{...old.sessions,[mode]:{...old.sessions[mode],index:index+1}}}))
    top()
  }
  const submit=answer=>{
    set(old=>grade(old,answer))
    if(byId[items[index].id].type==='flash')next()
    else requestAnimationFrame(()=>{
      anchor.current?.focus({preventScroll:true})
      document.querySelector('.quiz .actions')?.scrollIntoView({block:'nearest'})
    })
  }
  const filters=[platforms[config.platform],config.topic!=='all' && config.topic,
    {custom:'Review',saved:'Saved',due:'Due',missed:'Missed'}[config.scope]].filter(Boolean).join(' · ')
  return <>
    <Header {...{data,tab}} help={()=>open('keys')} toggle={()=>set({...data,dark:!data.dark})}/>
    <main tabIndex="-1" ref={anchor}>
      {warning && <p role="alert">Browser storage is unavailable. Progress will only last for this visit.</p>}
      {tab==='practice'?<>
        <div className="heading">
          <div><h1>Practice session</h1>{filters && <span className="small">{filters}</span>}</div>
          <button className="secondary" onClick={settings} aria-label="Session settings"><SlidersHorizontal/><span>Session settings</span></button>
        </div>
        <div className="workspace">
          <div className="exercise">
            {index===items.length?<Results {...{session,data,retry,start,view,settings}}/>:
              <Question key={mode+'-'+index+'-'+generation} {...{session,data,save,view,submit,next}} update={patch=>set(old=>updateItem(old,patch))}/>}
          </div>
          <SessionPanel session={session}/>
          <ModePicker {...{mode,change}}/>
        </div>
      </>:tab==='library'?<Library {...{data,view,save}}/>:<Progress {...{data,retry,view}}/>}
    </main>
    {modal==='keys' && <Modal title="Keyboard shortcuts" close={close}>
      {[['A – D or 1 – 4','Select an answer'],['Enter','Check or continue'],['S','Toggle bookmark'],['Space','Reveal a flashcard'],['1 or 2','Again or Got it'],['Esc','Close a dialog']].map(([key,title])=><div className="keyline spread" key={key}>{title}<kbd>{key}</kbd></div>)}
    </Modal>}
    {modal==='settings' && <Settings {...{data,session,start,close}}/>}
    {modal?.item && <Modal title="Reference" close={close}>
      <div className="spread ref-top"><Platform id={modal.item.platform}/><BookmarkButton {...{data,save}} item={modal.item}/></div>
      <Reference item={modal.item}/>
      {!modal.item.referenceOnly && <button className="primary full" onClick={()=>{
        const ids=questions.filter(q=>q.ref===modal.item.id && q.type!=='flash').map(q=>q.id)
        retry(ids,'mix')
      }}>Practice this item<ArrowRight/></button>}
    </Modal>}
  </>
}
createRoot(document.getElementById('root')).render(<App/>)
