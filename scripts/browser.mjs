import { strict as assert } from 'node:assert'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright'

const base=process.env.AFTERFALL_SERVER??'http://127.0.0.1:2567'
const out=process.env.SCREENSHOTS
if(out)await mkdir(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined})
const errors=[]
async function shot(page,name){
  if(!out)return
  await page.waitForTimeout(175)
  await page.screenshot({path:join(out,name+'.png')})
}
async function create(path='',mobile=false){
  const page=await browser.newPage(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1}:{viewport:{width:1440,height:900}})
  page.setDefaultTimeout(12000)
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(new URL(path,base).href)
  await page.locator('#loading').waitFor({state:'hidden'})
  await page.locator('#campus canvas').waitFor()
  return page
}
async function visit(page,code){
  await page.click('#radar')
  await page.fill('#search-campus',code)
  await page.locator('#places [data-code="'+code+'"]').click()
  await page.click('#jump')
  await page.locator('#modal').waitFor({state:'hidden'})
  await page.waitForFunction(code=>document.querySelector('#notice').textContent.startsWith(code+' ·'),code)
  await shot(page,(await page.getAttribute('#wide-view','aria-pressed')==='true'?'wide-':'')+code)
}
try{
  const solo=await create()
  await shot(solo,'main-gate')
  assert.equal(await solo.textContent('#destination'),'Central Library')
  await solo.keyboard.press('m')
  assert.equal(await solo.locator('#places button').count(),129)
  await shot(solo,'campus-map')
  await solo.fill('#search-campus','medical library')
  assert.equal(await solo.locator('#places button').first().getAttribute('data-code'),'A11')
  await solo.keyboard.press('Enter')
  await solo.click('#clear-pin')
  await solo.click('#route')
  await solo.waitForFunction(()=>parseInt(document.querySelector('#distance').textContent,10)<40)
  await solo.keyboard.press('Escape')
  await solo.click('#change-mode');await shot(solo,'modes')
  await solo.click('[data-mode="tour"]')
  for(const code of ['C1','E2','H25','F7','A12','A22','G3','G1','G5','G11','P4','T','FG','S1','MP','A19','BOTA'])await visit(solo,code)
  await solo.keyboard.press('z')
  assert.equal(await solo.getAttribute('#wide-view','aria-pressed'),'true')
  for(const code of ['MP','A12','F7','G5','C1','G3','A25','A19','H25','G1','A16','A22','FG','P4','S1','E2'])await visit(solo,code)
  assert.equal(await solo.isVisible('#inventory'),false)
  await solo.close()
  console.log('Desktop map, walking route, mode selection and exterior visits passed')
  const phone=await create('',true)
  await shot(phone,'phone')
  await phone.tap('#radar');await shot(phone,'phone-map')
  await phone.tap('#route');await phone.tap('#run')
  await phone.waitForFunction(()=>parseInt(document.querySelector('#stamina').textContent,10)<95)
  await phone.tap('[data-command="lure"]')
  assert.equal(await phone.locator('[data-command="lure"] b').textContent(),'2')
  await phone.setViewportSize({width:844,height:390})
  await phone.tap('#radar');await shot(phone,'landscape-map');await phone.close()
  console.log('Touch sprint, items, portrait and landscape passed')
  const host=await create('?mode=tour')
  await host.click('#squad');await host.fill('#player-name','Riya');await host.click('[data-command="create-room"]')
  await host.locator('#party button').waitFor()
  const code=(await host.textContent('#party button')).split(' ')[1]
  assert.ok(code);const guests=[]
  for(const name of ['Dev','Mira','Jay']){
    const page=await create('?room='+encodeURIComponent(code)+'&name='+name)
    guests.push(page);await page.locator('#party button').waitFor()
  }
  await host.waitForFunction(()=>document.querySelector('#party button').textContent.includes('4/4'))
  await shot(host,'four-players')
  await host.click('#squad');await shot(host,'room')
  assert.equal(await host.locator('#team-list>div').count(),4)
  await host.click('#go')
  await visit(guests[0],'E2')
  await guests[0].waitForFunction(()=>document.querySelector('#area').textContent.includes('Parul'))
  await guests[0].click('#squad');await guests[0].click('[data-command="leave"]')
  await host.waitForFunction(()=>document.querySelector('#party button').textContent.includes('3/4'))
  for(const page of [host,...guests.slice(1)]){
    await page.click('#squad');await page.click('[data-command="leave"]')
  }
  await Promise.all([host,...guests].map(p=>p.close()))
  console.log('Four browser clients, code invitations, names, travel and leave passed')
  assert.deepEqual(errors,[])
} catch(error){
  console.error('Browser errors',errors)
  for(const [i,ctx] of browser.contexts().entries())for(const page of ctx.pages()){
    console.error(i,await page.locator('body').innerText().then(s=>s.slice(0,430)).catch(()=>''))
    await shot(page,'failure-'+i).catch(()=>{})
  }
  throw error
}finally{await browser.close()}
