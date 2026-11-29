"""Extension of Master 01 verify.py; run both. No runtime or physical-device claims."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys
root=Path(__file__).parent
html=(root/'interface.html').read_text()
checks=[]
mode=sys.argv[1] if len(sys.argv)>1 else "all"
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 for w,h in ([] if mode=="negative" else [(360,740),(390,844),(420,900),(780,900),(1280,800)]):
  for theme in ['dark','light']:
   page=b.new_page(viewport={'width':w,'height':h}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_default_timeout(3500);page.set_content(html)
   click=lambda n:page.locator(f'[data-panel={n}]').click()
   click('Settings');page.locator(f'[data-theme-choice={theme}]').click();page.locator('#left-hand').check();page.locator('#opacity').fill('90');assert page.evaluate("getComputedStyle(document.getElementById('sheet')).backgroundColor").endswith(' / 0.9)');page.locator('#close').click()
   layout=page.evaluate('''()=>{const r=id=>document.getElementById(id).getBoundingClientRect(),a=r('actions');return r('move').right<=a.left && r('camera').left>=a.right && document.getElementById('camera').getAttribute('aria-label').startsWith('Camera') && document.getElementById('move').getAttribute('aria-label').startsWith('Crab movement')}''');assert layout
   click('Places');page.wait_for_timeout(180);page.locator('#drag').focus();page.keyboard.press('ArrowLeft');page.keyboard.press('Shift+ArrowUp');r1=page.locator('#sheet').bounding_box();page.keyboard.press('Escape');click('Places');page.wait_for_timeout(180);r2=page.locator('#sheet').bounding_box();assert all(abs(r1[k]-r2[k])<1 for k in r1)
   page.set_viewport_size({'width':360,'height':740});page.wait_for_timeout(80); assert page.evaluate('''()=>{const r=document.getElementById('sheet').getBoundingClientRect(),d=document.querySelector('.dock').getBoundingClientRect(),t=document.querySelector('.top').getBoundingClientRect();return r.left>=7&&r.right<=innerWidth-7&&r.top>=t.bottom&&r.bottom<=d.top}'''),(w,theme,page.locator('#sheet').bounding_box(),page.locator('.dock').bounding_box(),page.locator('.top').bounding_box());page.set_viewport_size({'width':w,'height':h});page.keyboard.press('Escape')
   # Outside click closes only Places. Inject protected content to exercise the fail-closed guard.
   def outside():page.mouse.click(6, int(page.locator('.top').bounding_box()['height']+50))
   click('Places');outside();assert page.locator('#sheet').is_hidden()
   click('Places');page.locator('#body').evaluate("e=>e.insertAdjacentHTML('beforeend','<div role=alert>Important error</div>')");outside();assert page.locator('#sheet').is_visible();page.keyboard.press('Escape')
   for n in ['Chat','Tutorial','Events','Settings','Interact','Army','Crab']:
    click(n);outside();assert page.locator('#sheet').is_visible();page.keyboard.press('Escape')
   # Long press and keyboard help do not invoke the main action.
   control=page.locator('[data-panel=Chat]'); box=control.bounding_box();page.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2);page.mouse.down();page.wait_for_timeout(620);page.mouse.up();assert page.locator('#panel-help').is_visible() and page.locator('#sheet').is_hidden();page.keyboard.press('Escape');assert control.evaluate('(e)=>e===document.activeElement');control.press('F1');assert page.locator('#panel-help').is_visible();page.keyboard.press('Escape')
   # No physical vibration claimed; exercise adapter contract with explicit spy.
   page.evaluate('''()=>{window.hapticCalls=[];window.AtlasHaptics={requestTap:k=>window.hapticCalls.push(k)}}''');click('Settings');page.locator('#haptics').check();page.locator('#close').click();click('Chat');assert page.evaluate('window.hapticCalls.length')==1;page.keyboard.press('Escape');click('Settings');page.locator('#secondary').uncheck();page.locator('#close').click();count=page.evaluate('window.hapticCalls.length');click('Chat');assert page.evaluate('window.hapticCalls.length')==count;page.keyboard.press('Escape')
   assert page.evaluate('document.documentElement.dataset.secondary')=='false'
   assert not errors,errors
   print(w,theme,flush=True);checks.append({'width':w,'theme':theme,'left_handed':True,'memory_clamp':True,'protected_outside':True,'long_press_keyboard':True,'haptics_spy_reduced':True,'errors':errors})
   page.close()
 if mode=="layout":
  (root/"master02-layout.json").write_text(json.dumps(checks,indent=2));b.close();sys.exit(0)
 # Palette contrast with the exact alpha floor, against the worst extreme backgrounds.
 def lum(rgb):
  c=[(x/255)/12.92 if x/255<=.04045 else ((x/255+.055)/1.055)**2.4 for x in rgb];return sum(v*w for v,w in zip(c,(.2126,.7152,.0722)))
 def rgbhex(s):return tuple(int(s[i:i+2],16) for i in (0,2,4))
 contrast={}
 for theme,paper,ink,muted in [('dark','20153d','f5efff','d0c4e9'),('light','fdfaff','29203b','554664')]:
  vals=[]
  for fg in (ink,muted):
   for bg in (0,255):
    a=lum(rgbhex(fg));z=lum([.9*c+.1*bg for c in rgbhex(paper)]);vals.append((max(a,z)+.05)/(min(a,z)+.05))
  contrast[theme]=round(min(vals),2);assert min(vals)>=4.5
 # One shared validator for real DOM geometry and negative mutations.
 page=b.new_page(viewport={'width':390,'height':844});page.set_default_timeout(3500);page.set_content(html)
 audit='''()=>{const r=e=>e.getBoundingClientRect(),a=[...document.querySelectorAll('.actions button')],t=[...document.querySelectorAll('.top button')],sticks=[...document.querySelectorAll('.stick')],ids=[...document.querySelectorAll('[id]')].map(x=>x.id),ar=a.map(r),sr=sticks.map(r),n=a.map(x=>x.dataset.panel);const errors=[];if(n.join(',')!=='Interact,Army,Crab,Places')errors.push('actions');if(t.map(x=>x.dataset.panel).join(',')!=='Tutorial,Chat,Audio,Events,Settings')errors.push('top');if(r(document.querySelector('.top')).height>80)errors.push('compact');if(sticks.length!==2||!sr.some(x=>x.right<=ar[0]?.left)||!sr.some(x=>x.left>=ar[3]?.right))errors.push('lateral');if(ar.some(x=>Math.abs(x.y-ar[0].y)>1))errors.push('row');if([...a,...t,...sticks].some(e=>r(e).width<43.99||r(e).height<43.99))errors.push('targets');if(new Set(ids).size!==ids.length)errors.push('duplicate');if(document.documentElement.scrollWidth>innerWidth||[...a,...t,...sticks].some(e=>r(e).right>innerWidth||r(e).left<0))errors.push('overflow');const cs=getComputedStyle(document.documentElement);const palette={dark:['#120c31','#20153d','#f5efff','#b98aff','#3b235e'],light:['#f2edf9','#fdfaff','#29203b','#67419a','#e9dcf8']}[document.documentElement.dataset.theme];if(!palette||['--ground','--paper','--ink','--accent','--selected'].some((k,i)=>cs.getPropertyValue(k).trim()!==palette[i]))errors.push('palette');const lum=c=>{const a=c.match(/\\d+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4});return .2126*a[0]+.7152*a[1]+.0722*a[2]};const rgb=v=>{const e=document.createElement('span');e.style.color=v;document.body.append(e);const c=getComputedStyle(e).color;e.remove();return c};const ratio=(a,b)=>{let x=lum(rgb(a)),y=lum(rgb(b));return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};for(const v of ['--ink','--muted'])for(const bg of ['--paper','--ground','--selected'])if(ratio(cs.getPropertyValue(v),cs.getPropertyValue(bg))<4.5)errors.push('contrast');return [...new Set(errors)]}'''
 assert page.evaluate(audit)==[],page.evaluate(audit)
 page.locator('[data-panel=Settings]').click();page.locator('[data-theme-choice=light]').click();page.locator('#close').click();assert page.evaluate(audit)==[],page.evaluate(audit)
 page.mouse.click(6,120);page.wait_for_timeout(3700);assert page.evaluate("document.querySelector('.world').dataset.idle")== 'true'
 page.mouse.move(20,130);assert page.evaluate("document.querySelector('.world').dataset.idle")== 'false'
 page.emulate_media(reduced_motion='reduce');page.mouse.move(24,135);page.wait_for_timeout(3700);assert page.evaluate("document.querySelector('.world').dataset.idle")== 'false'
 negatives={'actions':"document.querySelector('.actions button').remove()",'top':"document.querySelector('.top button').remove()",'compact':"document.querySelector('.top').style.minHeight='200px'",'lateral':"document.querySelector('#camera').style.transform='translateX(100px)'",'row':"document.querySelector('.actions button').style.transform='translateY(8px)'",'targets':"Object.assign(document.querySelector('.actions button').style,{minHeight:'20px',height:'20px'})",'duplicate':"document.querySelector('#move').id='camera'",'overflow':"document.querySelector('.actions button').style.transform='translateX(500px)'",'palette':"document.documentElement.style.setProperty('--accent','#000000')",'contrast':"document.documentElement.style.setProperty('--muted','#20153d')"}
 for expected,mutation in negatives.items():
  page.close();page=b.new_page(viewport={'width':390,'height':844});page.set_default_timeout(3500);page.set_content(html);page.evaluate(mutation);result=page.evaluate(audit);assert expected in result,(expected,result)
 page.close();b.close()
if mode=='negative' and (root/'master02-layout.json').exists():checks=json.loads((root/'master02-layout.json').read_text())
(root/'master02-verification.json').write_text(json.dumps({'conditions':checks,'negative_mutations':list(negatives),'worst_alpha_text_contrast':contrast,'scope':'prototype only; haptic spy, not physical vibration'},indent=2))
print(f'{len(checks)}/{len(checks)} interaction conditions; {len(negatives)}/{len(negatives)} negative mutations detected')
