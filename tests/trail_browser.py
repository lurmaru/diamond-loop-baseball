from browser import main
import json

def exercise(b,url,shots):
    b.send('Page.enable')
    b.send('Runtime.enable')
    b.screen(390,844)
    b.send('Page.navigate',url=url)
    b.wait("document.querySelector('[data-a=start]')")
    state="JSON.parse(localStorage.getItem('starfall.free-expedition.v1'))"
    def act(a): b.click(f'[data-a="{a}"]:not(:disabled)')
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
    b.wait("document.querySelector('[data-a=act]')")
    assert b.js(state)==saved
    act('act')
    act('act')
    assert b.js(state)['mission'] is None
    if b.js(state)['trip']:act('back')
    assert b.js(state)['last']
    b.shot(shots,'free-expedition')
    assert not b.errors,b.errors
    print('PASS free expedition, dispatch, simultaneous progress, save/reload, four viewport widths')

if __name__=='__main__': main(exercise,'/trail.html')
