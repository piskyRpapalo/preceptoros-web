from pathlib import Path
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).parent
results=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 for w,h in [(360,740),(390,844),(420,900),(780,900),(1280,800)]:
  page=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content((root/'interface.html').read_text());
  for theme in ['dark','light']:
   page.locator('[data-panel=Settings]').click();page.locator(f'[data-theme-choice={theme}]').click();page.locator('#close').click()
   metrics=page.evaluate('''()=>{const r=e=>e.getBoundingClientRect(),a=[...document.querySelectorAll('.actions button')].map(r),top=[...document.querySelectorAll('.top button')].map(r),cam=r(document.querySelector('#camera')),move=r(document.querySelector('#move')),dock=r(document.querySelector('.dock'));return {overflow:document.documentElement.scrollWidth>innerWidth,oneRow:a.every(x=>Math.abs(x.y-a[0].y)<1),targets:[...a,...top,cam,move].every(x=>x.width>=43.99&&x.height>=43.99),lateral:cam.right<=a[0].left&&move.left>=a[3].right,joystick:cam.width,hudHeight:Math.round(dock.height+r(document.querySelector('.top')).height),closed:document.querySelector('#sheet').hidden}}''')
   for n in ['Tutorial','Chat','Audio','Events','Settings','Interact','Army','Crab','Places']:
    page.locator(f'[data-panel={n}]').click(); assert page.locator('#sheet').is_visible(); assert page.locator('#sheet-title').inner_text()==n
    page.keyboard.press('Escape'); assert page.locator('#sheet').is_hidden();assert page.locator(f'[data-panel={n}]').evaluate('(e)=>e===document.activeElement')
   page.locator('[data-panel=Places]').click();page.locator('[data-place=Doctor]').click();assert 'Doctor' in page.locator('#sheet-title').inner_text();page.locator('#back-places').click();assert page.locator('#sheet-title').inner_text()=='Places';page.locator('#resize').click();page.locator('#resize').click();page.keyboard.press('Escape')
   page.locator('[data-panel=Chat]').click();page.locator('#draft').fill('Local draft');page.keyboard.press('Escape');page.locator('[data-panel=Chat]').click();assert page.locator('#draft').input_value()=='Local draft';assert page.locator('[aria-label="Send unavailable"]').is_disabled();page.keyboard.press('Escape')
   page.locator('[data-panel=Events]').click();page.locator('#demo-event').click();assert page.locator('#toast').is_visible();page.locator('#dismiss').click();assert 'Preview notification' in page.locator('#event-log').inner_text();page.keyboard.press('Escape')
   if w in (390,1280):
    page.screenshot(path=str(root/f'{w}-{theme}-closed.png'));page.locator('[data-panel=Places]').click();page.wait_for_timeout(180);page.screenshot(path=str(root/f'{w}-{theme}-places.png'));page.keyboard.press('Escape')
   results.append(dict(width=w,height=h,theme=theme,**metrics,interactions='PASS',errors=errors.copy()))
  page.close()
 b.close()
(root/'verification.json').write_text(json.dumps(results,indent=2))
for x in results: print(x)
assert all(not x['overflow'] and x['oneRow'] and x['targets'] and x['lateral'] and x['closed'] and not x['errors'] for x in results)
