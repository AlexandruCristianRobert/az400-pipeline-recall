import React,{useEffect,useRef,useState} from 'react'
import {Bookmark,ExternalLink,X,Check,CircleCheck,CircleX,Lightbulb,ArrowRight,CornerDownLeft,Shuffle,Layers,Braces,ListChecks,RotateCcw,ChevronDown,ChevronRight,BookOpen} from 'lucide-react'
import {concepts,platforms,modes,byId,topics,lookupChoice} from './bank.js'
import {day,filterBank} from './study.js'

export const modeIcons={mix:Shuffle,flash:Layers,yaml:Braces,exam:ListChecks}
export function Platform({id}){
  return <span className={'platform '+id}>
    {id==='az'?<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M2 19.8 8.3 2h7L9 21.7H3.5q-2.1 0-1.5-1.9" fill="#087ac4"/>
      <path d="m8.2 2 7.1 19.7h5.2q2.1 0 1.5-2L15.6 2Z" fill="#16a8f4"/>
      <path d="m7.5 13.7 8 8h5q1 0 1.4-.8L19.3 13H8q-1 0-.5.7" fill="#075ba8"/>
    </svg>:<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .7a11.6 11.6 0 0 0-3.66 22.6c.58.1.8-.25.8-.56v-2.17c-3.25.71-3.94-1.38-3.94-1.38-.52-1.36-1.29-1.72-1.29-1.72-1.06-.72.08-.71.08-.71 1.17.08 1.79 1.21 1.79 1.21 1.04 1.8 2.73 1.28 3.4.98.11-.76.41-1.28.74-1.57-2.59-.3-5.31-1.3-5.31-5.75 0-1.27.45-2.31 1.2-3.12-.12-.29-.52-1.48.11-3.08 0 0 .99-.32 3.2 1.19a11 11 0 0 1 5.85 0c2.22-1.51 3.19-1.19 3.19-1.19.64 1.6.24 2.79.12 3.08.75.81 1.2 1.85 1.2 3.12 0 4.46-2.73 5.45-5.33 5.74.42.37.79 1.07.79 2.16v3.21c0 .31.21.67.81.56A11.6 11.6 0 0 0 12 .7Z"/></svg>}
    {platforms[id]}
  </span>
}

export function BookmarkButton({item,data,save}){
  const on=data.saved.includes(item.id)
  const title=on?'Remove bookmark':'Bookmark for review'
  return <button className={'icon '+(on?'active':'')} aria-label={title} aria-pressed={on} title={title} onClick={()=>save(item.id)}>
    <Bookmark fill={on?'currentColor':'none'}/>
  </button>
}

export function Code({code}){
  return <pre><code>{code.split(/(_____|^[ \t-]*[A-Za-z][A-Za-z0-9_-]*:|\$\{\{|\}\}|\$\[|\b(?:true|false)\b)/gm).map((part,i)=>
    part==='_____'?<mark key={i}>{part}</mark>:i%2?<b key={i}>{part}</b>:part)}</code></pre>
}

export function Reference({item}){
  return <div className="reference">
    <h3 className="mono">{item.name}</h3>
    <p>{item.summary}</p>
    <Code code={item.code}/>
    {item.fields.length>0 && <dl>{item.fields.map(([key,,role])=><div key={key}><dt>{key}</dt><dd>{role}</dd></div>)}</dl>}
    <p>{item.tip}</p>
    <a target="_blank" rel="noopener noreferrer" href={item.url}>{item.platform==='az'?'Microsoft Learn':item.fn?'GitHub Docs':'Action documentation'} <ExternalLink size={15}/></a>
  </div>
}
export function Modal({title,close,children}){
  const dialog=useRef(null)
  useEffect(()=>{
    const d=dialog.current
    d.showModal()
    return ()=>d.close()
  },[])
  return <dialog ref={dialog} onCancel={close} aria-label={title} onClick={e=>{if(e.target===dialog.current)close()}}>
    <div className="modal-body">
      <div className="spread"><h2>{title}</h2><button className="icon" aria-label="Close" onClick={close}><X/></button></div>
      {children}
    </div>
  </dialog>
}
export function Select({label,value,options,change}){
  return <label className="select">{label}<span><select value={value} onChange={e=>change(e.target.value)}>
    {Object.entries(options).map(([v,label])=><option key={v} value={v}>{label}</option>)}
  </select><ChevronDown size={16}/></span></label>
}
export const topicOptions={all:'All topics',...Object.fromEntries(topics.map(t=>[t,t]))}
export const platformOptions={all:'All platforms',...platforms}
export function Settings({data,session,start,close}){
  const [config,set]=useState({...session.config,scope:session.config.scope==='custom'?'all':session.config.scope})
  const count=filterBank(data,data.mode,config).length
  const picker=(label,key,options)=><Select {...{label,options}} value={config[key]} change={value=>set({...config,[key]:value})}/>
  return <Modal title="Session settings" close={close}>
    <p>{modes[data.mode][0]} gives priority to missed and due items.</p>
    <div className="fields">
      {picker('Platform','platform',platformOptions)}
      {picker('Topic','topic',topicOptions)}
      {picker('Include','scope',{all:'All items',missed:'Missed answers',due:'Due for review',saved:'Bookmarked topics'})}
      <fieldset><legend>Session length</legend><div className="length">
        {[5,10,15,20].map(n=><button key={n} aria-pressed={config.size===n} onClick={()=>set({...config,size:n})}>{n}</button>)}
      </div></fieldset>
    </div>
    <p className="small">{count?count+' available. Starting replaces this session and keeps your study history.':'No matches. Try another topic, filter or mode.'}</p>
    <button className="primary full" disabled={!count} onClick={()=>start(data.mode,config)}>Start session {count>0?'('+Math.min(config.size,count)+')':''}<ArrowRight/></button>
  </Modal>
}

export function SessionPanel({session}){
  const {items,index}=session
  const hits=items.filter(i=>i.ok).length
  const misses=items.filter(i=>i.ok===false).length
  return <section className="score" aria-label="Session progress">
    <img alt="" src="./pipeline.svg"/>
    <div className="score-label">{index===items.length?'Complete':'Question'}</div>
    <div className="big">{Math.min(index+1,items.length)} <span>/ {items.length}</span></div>
    <div className="track">{items.map((row,i)=><i key={i} className={row.ok?'right':row.ok===false?'wrong':i===index?'now':''}/>)}</div>
    <div className="stats"><span><CircleCheck/>{hits} correct</span><span><CircleX/>{misses} incorrect</span></div>
  </section>
}

export function ModePicker({mode,change}){
  return <section className="modes panel">
    <h2>Practice mode</h2>
    {Object.entries(modes).map(([key,[name,subtitle]])=>{
      const Icon=modeIcons[key]
      return <button key={key} aria-pressed={key===mode} onClick={()=>change(key)}>
        <Icon/><span>{name}<small>{subtitle}</small></span><i/>
      </button>
    })}
  </section>
}

function Feedback({row,q,item,view}){
  const wrong=!row.ok && lookupChoice(q,row.chosen)
  const correctInput=item.fields.find(([key])=>key===q.answer)
  const role=correctInput && correctInput[2]
  return <div className="feedback" aria-live="polite">
    <h3 className={row.ok?'green':'red'}>{row.ok?<CircleCheck/>:<CircleX/>}{row.ok?'Correct':'Not quite'}</h3>
    {!row.ok && <p>Correct answer <strong className={q.type==='case'?'':'mono'}>{q.answer}</strong></p>}
    <p>{q.why || (role?<><b className="mono">{q.answer}</b> {role}. {item.tip}</>:item.tip)}</p>
    {q.alias && <p className="muted">This input also accepts <strong className="mono">{q.alias}</strong>.</p>}
    {wrong && <p className="muted"><strong>{wrong.name}</strong> — {wrong.summary}</p>}
    <details>
      <summary><Braces/> Worked YAML <ChevronDown/></summary>
      <Code code={item.code}/>
    </details>
    <button className="text-button" onClick={()=>view(item)}><BookOpen/> Full reference <ChevronRight/></button>
  </div>
}

export function Question({session,data,update,save,submit,next,view}){
  const row=session.items[session.index]
  const q=byId[row.id]
  const item=concepts[q.ref]
  const flash=q.type==='flash'
  const answered=row.ok!==undefined
  const reveal=flash && row.revealed
  const [entry,setEntry]=useState('')
  const [hint,setHint]=useState(false)
  const [error,setError]=useState(false)
  const selected=row.typed?entry:row.chosen
  const action=()=>{
    if(answered) return next()
    if(flash) return reveal?undefined:update({revealed:true})
    if(!selected?.trim()) return setError(true)
    submit(selected)
  }
  useEffect(()=>{
    const listen=e=>{
      if(e.metaKey||e.ctrlKey||e.altKey||e.repeat||document.querySelector('dialog[open]'))return
      if(e.key==='Enter' && !e.target.closest('button,a,summary,select')){
        e.preventDefault()
        action()
      }
      if(e.target.closest('input,textarea,select'))return
      if(e.key==='Enter' && e.target.closest('.option')){e.preventDefault();action()}
      if(e.key.toLowerCase()==='s')save(item.id)
      if(!answered && !row.typed && !flash && /^[a-d1-4]$/i.test(e.key)){
        document.querySelector('main')?.focus({preventScroll:true})
        setError(false)
        update({chosen:row.choices['abcd1234'.indexOf(e.key.toLowerCase())%4]})
      }
      if(flash && reveal && ['1','2'].includes(e.key))submit(e.key==='1'?'Again':'Got it')
      if(e.key===' ' && flash && !reveal && e.target===document.body){e.preventDefault();action()}
    }
    window.addEventListener('keydown',listen)
    return ()=>window.removeEventListener('keydown',listen)
  })
  const hintText = q.type==='case'?item.summary:q.type==='input'||q.type==='syntax'?
    'The name starts with “'+q.answer[0]+'” and has '+q.answer.length+' characters.':
    item.summary
  return <div>
    <section className="panel quiz">
      <div className="question-body">
        <div className="spread"><div className="metadata"><Platform id={item.platform}/><i/>{q.label}</div><BookmarkButton {...{item,data,save}}/></div>
        <h2>{q.prompt}</h2>
        {q.snippet && <Code code={q.snippet}/>}
        {flash && !reveal && <div className="recall"><Layers/><span>Say the name from memory, then reveal it.</span></div>}
        {reveal && <Reference item={item}/>}
        {!flash && (row.typed ? <div className="entry">
          <label htmlFor="entry">{q.type==='syntax'?'Function name':'Input name (match the casing)'}</label>
          <input autoFocus id="entry" autoComplete="off" autoCapitalize="off" spellCheck={false} value={answered?row.chosen:entry}
            placeholder="Type the missing name" readOnly={answered} onChange={e=>{setEntry(e.target.value);setError(false)}}/>
          {!answered && <button className="text-button" onClick={()=>{update({typed:false});setError(false)}}>Show choices</button>}
        </div> : <div className="options">
          {row.choices.map((choice,i)=>{
            const on=choice===row.chosen
            const status=answered?(choice===q.answer?'correct':on?'incorrect':''):on?'selected':''
            return <button key={choice} aria-pressed={on} className={'option '+status} disabled={answered}
              onClick={()=>{setError(false);update({chosen:choice})}}>
              <span className="key">{'ABCD'[i]}</span><span className={q.type==='case'?'':'mono'}>{choice}</span>
              {status==='correct'?<CircleCheck/>:status==='incorrect'?<CircleX/>:status==='selected'?<Check/>:null}
            </button>
          })}
        </div>)}
        {hint && !answered && !reveal && <div className="tip"><Lightbulb/>{hintText}</div>}
        {error && !answered && <p role="alert" className="red small">{row.typed?'Enter a name or show the choices.':'Choose an answer to check it.'}</p>}
        {answered && <Feedback {...{row,q,item,view}}/>}
      </div>
      <div className="actions">
        {reveal ? <>
          <button className="secondary" onClick={()=>submit('Again')}><RotateCcw/>Again</button>
          <button className="primary" onClick={()=>submit('Got it')}><Check/>Got it</button>
        </> : <>
          {answered?<span className="small">{row.ok?'Review in '+(data.stats[q.id].due-day())+' day'+(data.stats[q.id].due-day()===1?'':'s'):'Added to review'}</span>:
          <button className="hint" aria-expanded={hint} onClick={()=>setHint(!hint)}><Lightbulb/>{hint?'Hide hint':'Show hint'}</button>}
          <button className="primary" onClick={action}>
            {answered?(session.index===session.items.length-1?'See results':'Next question'):flash?'Reveal answer':'Check answer'}
            {answered?<ArrowRight/>:<kbd><CornerDownLeft size={14}/></kbd>}
          </button>
        </>}
      </div>
    </section>
    <div className="keytips">{flash?reveal?<><kbd>1</kbd><kbd>2</kbd> Rate card</>:<><kbd>Space</kbd> Reveal</>:<>
      {!row.typed && !answered && <><kbd>A</kbd>–<kbd>D</kbd> Select<span/></>}
      <kbd>Enter</kbd> {answered?'Continue':'Check answer'}</>}<span/><kbd>S</kbd> Bookmark</div>
  </div>
}
