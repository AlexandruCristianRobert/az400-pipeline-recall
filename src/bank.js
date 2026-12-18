import { azure } from './azure.js'
import { github } from './github.js'
import { functions } from './functions.js'
import { scenarios } from './scenarios.js'

export const platforms = {az:'Azure Pipelines', gh:'GitHub Actions'}
export const modes = {
  mix: ['Mixed practice','All question types'],
  flash: ['Flashcards','Recall and self-rate'],
  yaml: ['YAML drills','Fill in the blanks'],
  exam: ['Exam scenarios','Apply what you know']
}
function command(platform, name, url, topic, prompt, summary, tip, fields) {
  const title = platform === 'az' ? '- task: '+name+'\n  inputs:' : '- uses: '+name+'\n  with:'
  const lines = fields.map(([key,value])=>'    '+key+': '+value)
  return {id:name, platform, name, topic, prompt, summary, tip, fields, url, code:[title,...lines].join('\n')}
}

// Keep mastered status checks searchable without using them in quizzes or answer options.
const referenceOnly = new Set(['failed','succeeded','always','failure','success'])
export const library = [
  ...azure.map(([name,slug,...rest])=>command('az',name,
    'https://learn.microsoft.com/en-us/azure/devops/pipelines/tasks/reference/'+slug+'?view=azure-pipelines',...rest)),
  ...github.map(([name,...rest])=>{
    const [path,version] = name.split('@')
    const [owner,repo,...parts] = path.split('/')
    const url = 'https://github.com/'+owner+'/'+repo+'/tree/'+version+(parts.length?'/'+parts.join('/'):'')
    return command('gh',name,url,...rest)
  }),
  ...functions.map(([platform,fn,prompt,summary,tip,code])=>({
    id:platform+':'+fn, platform, fn, name:fn+'()', topic:'Expressions', prompt, summary, tip, code, fields:[],
    referenceOnly:referenceOnly.has(fn),
    url:platform==='az'?'https://learn.microsoft.com/en-us/azure/devops/pipelines/process/expressions?view=azure-devops#'+fn.toLowerCase():
      'https://docs.github.com/en/actions/reference/workflows-and-actions/expressions#'+fn.toLowerCase()
  }))
]
export const concepts = Object.fromEntries(library.map(x=>[x.id,x]))
const practiceItems = library.filter(item=>!item.referenceOnly)
export const topics = [...new Set(library.map(x=>x.topic))].sort()

// Hand-picked confusions where a random alternative would make the question too easy.
const related = {
  'PublishTestResults@2':['VSTest@3','PublishCodeCoverageResults@2','DotNetCoreCLI@2'],
  'AzureAppServiceManage@0':['AzureWebApp@1','AzureFunctionApp@2','AzureResourceManagerTemplateDeployment@3'],
  'AzureWebApp@1':['AzureAppServiceManage@0','AzureFunctionApp@2','AzureResourceManagerTemplateDeployment@3'],
  'Cache@2':['PublishPipelineArtifact@1','DownloadPipelineArtifact@2','PublishBuildArtifacts@1'],
  'actions/cache@v5':['actions/upload-artifact@v7','actions/download-artifact@v8','actions/checkout@v6'],
  'azure/login@v2':['azure/cli@v2','azure/powershell@v2','azure/webapps-deploy@v3'],
  'azure/webapps-deploy@v3':['azure/arm-deploy@v2','azure/login@v2','azure/cli@v2']
}
const nearby = {
  azureSubscription:['subscriptionId','azureResourceManagerConnection','containerRegistry','subscription'],
  scriptType:['scriptPath','arguments','shell'], inlineScript:['scriptPath','arguments','workingDirectory'],
  testResultsFiles:['searchFolder','summaryFileLocation','testAssemblyVer2'],
  summaryFileLocation:['testResultsFiles','searchFolder','targetPath'],
  artifact:['name','artifactId','PathtoPublish'], cacheHitVar:['cache-hit','hitVariable','cacheResult'],
  'restore-keys':['restoreKeys','fallback-keys','cache-key'], 'fetch-depth':['fetch-tags','depth','ref-depth'],
  'node-version':['version','versionSpec','node-version-file'], 'client-id':['object-id','application-id','identity'],
  'slot-name':['slotName','target-slot','deployment-slot'], 'app-name':['appName','webapp-name','name'],
  RunAsPreJob:['runBefore','preJob','runAtStart'], SecretsFilter:['secretNames','secrets','filter'],
  'retention-days':['expire-in','retention','days-to-keep'],path:['targetPath','directory','file-path']
}

// Task metadata accepts aliases for some inputs. They are valid typed answers
// and must never be shown as distractors for the corresponding input.
const aliases={
  'PublishTestResults@2':{testResultsFormat:'testRunner'},
  'PublishPipelineArtifact@1':{targetPath:'path',artifact:'artifactName',publishLocation:'artifactType'},
  'DownloadPipelineArtifact@2':{buildType:'source',artifactName:'artifact',itemPattern:'patterns',targetPath:'path'},
  'PublishBuildArtifacts@1':{publishLocation:'ArtifactType'},
  'AzureResourceManagerTemplateDeployment@3':{azureResourceManagerConnection:'ConnectedServiceName',subscriptionId:'subscriptionName'},
  'AzureCLI@2':{azureSubscription:'connectedServiceNameARM'},
  'AzureKeyVault@2':{azureSubscription:'ConnectedServiceName'},
  'AzureAppServiceManage@0':{azureSubscription:'ConnectedServiceName'},
  'AzurePowerShell@5':{azureSubscription:'ConnectedServiceNameARM',azurePowerShellVersion:'TargetAzurePs'},
  'AzureFunctionApp@2':{azureSubscription:'connectedServiceNameARM'},
  'AzureLoadTest@1':{azureSubscription:'connectedServiceNameARM'},
  'SqlAzureDacpacDeployment@1':{azureSubscription:'ConnectedServiceNameARM',deployType:'TaskNameSelector'},
  'HelmDeploy@1':{kubernetesServiceConnection:'kubernetesServiceEndpoint'},
  'KubernetesManifest@1':{kubernetesServiceConnection:'kubernetesServiceEndpoint'},
  'UniversalPackages@0':{vstsFeedPublish:'feedListPublish',vstsFeedPackagePublish:'packageListPublish',versionOption:'versionPublishSelector'}
}

export function shuffle(items) {
  const result = items.slice()
  for(let i=result.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[result[i],result[j]]=[result[j],result[i]]
  }
  return result
}
function alternatives(item) {
  if (related[item.id]) return related[item.id]
  const similar = practiceItems.filter(x=>x!==item && x.platform===item.platform && Boolean(x.fn)===Boolean(item.fn))
  let priority = similar.filter(x=>x.topic===item.topic)
  if(item.fn){
    const families = [['succeededOrFailed','canceled','cancelled'],
      ['startsWith','contains','endsWith','in','eq','ne'],['toJSON','fromJSON','join','format','hashFiles','counter','coalesce'],
      ['and','or','not','in','eq']]
    const group = families.find(g=>g.includes(item.fn))
    priority = similar.filter(x=>group?.includes(x.fn))
  }
  return [...new Set([...shuffle(priority),...shuffle(similar)])].slice(0,3).map(x=>x.name)
}
function inputChoices(item,answer){
  const rest = library.filter(x=>x.platform===item.platform && x!==item)
  const keys = list=>list.flatMap(x=>x.fields.map(f=>f[0]))
  const used = new Set([...item.fields.map(f=>f[0]),...Object.values(aliases[item.id]||{})].map(k=>k.toLowerCase()))
  const choices = [...nearby[answer]||[],...shuffle(keys(rest.filter(x=>x.topic===item.topic))),...shuffle(keys(rest))]
  return choices.filter(k=>{
    const key=k.toLowerCase()
    if(used.has(key)) return false
    used.add(key)
    return true
  }).slice(0,3)
}
export const questions = []
for(const item of practiceItems) {
  const {id,platform,fn,prompt,name,code,fields} = item
  const label = fn?'Function':platform==='az'?'Task':'Action'
  questions.push({id:id+'/name',ref:id,type:'name',label:label+' selection',prompt,answer:name})
  questions.push({id:id+'/flash',ref:id,type:'flash',label:'Flashcard',prompt,answer:name})
  for(const [key,,role] of fields){
    questions.push({id:id+'/input:'+key,ref:id,type:'input',label:'Input recall',answer:key,
      alias:aliases[id]?.[key],prompt:'Which input '+role+'?',snippet:code.replace('    '+key+':','    _____:')})
  }
  if(fn) questions.push({id:id+'/syntax',ref:id,type:'syntax',label:'Function recall',answer:fn,
    prompt,snippet:code.replace(fn+'(','_____(')})
}
for(const [ref,prompt,options,why,snippet] of scenarios) {
  const index = questions.filter(x=>x.ref===ref && x.type==='case').length
  questions.push({id:ref+'/case'+index,ref,type:'case',label:'Exam scenario',prompt,answer:options[0],options,why,snippet})
}
export const byId = Object.fromEntries(questions.map(x=>[x.id,x]))
export function outdatedChoice(q,choice){
  if(q.options) return !q.options.includes(choice)
  return concepts[q.ref].fn && referenceOnly.has(choice.replace(/\(\)$/,''))
}
export function choicesFor(q){
  if(q.type==='flash') return []
  if(q.options) return shuffle(q.options)
  const item = concepts[q.ref]
  const distractors = q.type==='input'?inputChoices(item,q.answer):alternatives(item)
  return shuffle([q.answer,...distractors.map(s=>q.type==='syntax'?s.replace('()',''):s)])
}
export function lookupChoice(q,chosen){
  const item = concepts[q.ref]
  if(q.type==='input'||q.type==='case') return
  return library.find(x=>x.platform===item.platform && x.name===(q.type==='syntax'?chosen+'()':chosen))
}
