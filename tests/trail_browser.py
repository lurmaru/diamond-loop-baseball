from browser import main
import json

def exercise(b,url,shots):
    b.send('Page.enable')
    b.send('Runtime.enable')
    b.screen(390,844)
    b.send('Page.navigate',url=url)
    b.wait("document.querySelector('.draw-back')")
    state="JSON.parse(localStorage.getItem('starfall.free-expedition.v1'))"
    def act(a): b.click(f'[data-a="{a}"]:not(:disabled)')
    b.shot(shots,'sealed-contract')
    act('open')
    opened=b.js(state)
    b.send('Page.reload')
    b.wait("document.querySelector('.draw-face')")
    assert b.js(state)==opened
    act('all')
    act('inspect')
    act('dismiss')
    for width in [320,390,768,1440]:
        b.screen(width,844)
        assert b.js('document.documentElement.scrollWidth<=innerWidth')
    b.screen(390,844)
    b.click('#roster summary')
    b.click('[data-a=dispatch][data-n="4"]')
    act('send')
    act('start')
    act('act')
    saved=b.js(state)
    assert saved['mission']['left']==2
    b.send('Page.reload')
    b.wait("document.querySelector('#game button')")
    assert b.js(state)==saved
    def finish_reveal():
        if b.js(state).get('show'):
            while b.js("!!document.querySelector('[data-a=open]')"):act('open')
            act('dismiss')
    finish_reveal()
    act('act')
    finish_reveal()
    act('act')
    finish_reveal()
    assert b.js(state)['mission'] is None
    if b.js(state)['trip']:act('back')
    assert b.js(state)['last']
    before=b.js(state)
    act('hire')
    act('open')
    assert b.js(state)['gold']==before['gold']-10
    b.wait("document.querySelector('.art-window img').naturalWidth")
    b.shot(shots,'contract-revealed')
    b.send('Page.reload')
    b.wait("document.querySelector('.draw-face')")
    act('dismiss')
    assert len(b.js(state)['roster'])==len(before['roster'])+1
    # A sealed high-tier chest discovered on the final step must survive automatic return.
    b.js("""(()=>{const s=Trail.initial(22);Trail.start(s);s.trip.steps=5;s.trip.cards=['loot'];s.rng=2000;
        localStorage.setItem('starfall.free-expedition.v1',JSON.stringify(s));})()""")
    b.send('Page.reload')
    b.wait("document.querySelector('[data-a=act]')")
    act('act')
    assert b.js(state)['trip'] is None
    b.wait("document.querySelector('.chest')")
    act('open')
    assert b.js("document.querySelector('.art-window b').textContent")=='SR'
    b.wait("document.querySelector('.art-window img').naturalWidth===448")
    b.shot(shots,'rare-treasure')
    act('dismiss')
    # Exercise the same reveal with a max-grade recruit, keyboard input and reduced motion.
    b.js("""(()=>{const s=JSON.parse(localStorage.getItem('starfall.free-expedition.v1'));
        const p=s.roster[0];p.grade=5;p.talent=2;s.show=null;
        localStorage.setItem('starfall.free-expedition.v1',JSON.stringify(s));})()""")
    b.send('Emulation.setEmulatedMedia',features=[{'name':'prefers-reduced-motion','value':'reduce'}])
    b.send('Page.reload')
    b.wait("document.querySelector('[data-a=album]')")
    act('album')
    assert b.js("!!document.querySelector('.draw-back.g5')")
    b.js("document.querySelector('[data-a=open]').focus()")
    for event in ['keyDown','keyUp']:
        b.send('Input.dispatchKeyEvent',type=event,key=' ',code='Space',windowsVirtualKeyCode=32)
    b.wait("document.querySelector('.draw-face.g5')")
    assert b.js("getComputedStyle(document.querySelector('.draw-face')).animationName")=='none'
    act('all')
    act('dismiss')
    b.js("""(()=>{const s=Trail.initial(43),p=s.roster[0];p.skills[p.role]=479;p.weapon=90;
        Trail.start(s);s.trip.cards=['boss'];
        localStorage.setItem('starfall.free-expedition.v1',JSON.stringify(s));})()""")
    b.send('Page.reload')
    b.wait("document.querySelector('[data-a=act]')")
    act('act')
    b.wait("document.querySelector('.draw-back.g5')")
    act('open')
    assert b.js("document.querySelector('.art-window b').textContent")=='皆伝'
    act('dismiss')
    b.shot(shots,'free-expedition')
    assert not b.errors,b.errors
    print('PASS free expedition, dispatch, simultaneous progress, save/reload, four viewport widths')

if __name__=='__main__': main(exercise,'/trail.html')
