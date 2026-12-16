"""Run against a served Tide Atlas copy with TIDE_URL and optional CHROMIUM."""
import os
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright, expect

base = os.getenv('TIDE_URL', 'http://localhost:8000/').rstrip('/') + '/'
url = urljoin(base, 'atlas.html')


def check(page, mobile):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(10000)
    page.goto(url, wait_until='domcontentloaded')
    loc = page.locator
    expect(loc('#loading')).to_be_hidden()
    page.evaluate('document.fonts.ready.then(() => true)')
    level, clock = loc('#level'), loc('#time')
    clock.press('End')
    expect(loc('#year')).to_have_text('Present')
    expect(level).to_have_value('0')

    def layout():
        # Wait until the atlas has repainted the actual controls.
        page.evaluate('() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))')
        return page.evaluate("""() => Object.fromEntries(
            ['level', 'time', 'chart', 'deck', 'play', 'timeRange', 'viewport'].map(id => {
              const e = document.getElementById(id)
              const {x,y,width,height} = e.getBoundingClientRect()
              return [id, width && height && getComputedStyle(e).visibility !== 'hidden'
                 ? [x,y,width,height] : null]
            }))""")

    start = layout()
    assert all(start.values()), start

    def stable(label):
        actual = layout()
        for name, box in start.items():
            current = actual[name]
            assert current, (label, name, 'hidden', actual)
            assert max(abs(a-b) for a,b in zip(box,current)) < 1, (label,name,box,current)

    # First crossing loads the extra lowland grid. Keep checking during and after it.
    for number in [-.1, 0, .1, 0, -.1, 0]:
        level.press('ArrowRight' if number > float(level.input_value()) else 'ArrowLeft')
        expect(level).to_have_value(str(number))
        stable(number)
        if number > 0:
            expect(loc('#export')).to_be_enabled()
            stable('lowland grid loaded')

    # The range spans 200 metres, too wide to hit tiny increments by pointer.
    # Press on the thumb at zero, then cross in each direction without letting go.
    x, y, width, height = start['level']
    x0 = x + 8 + (width-16) * 170 / 200
    y += height/2
    if mobile:
        channel = page.context.new_cdp_session(page)

        def touch(action, offset):
            channel.send('Input.dispatchTouchEvent', {'type': action, 'touchPoints':
                         [] if action == 'touchEnd' else [{'x': x0+offset, 'y': y}]})
        touch('touchStart', 0)
    else:
        page.mouse.move(x0, y)
        page.mouse.down()
    for offset in [-24, 5, -6, 3, -5, 6]:
        if mobile:
            touch('touchMove', offset)
        else:
            page.mouse.move(x0+offset, y, steps=2)
        stable(f'drag {offset}')
        assert float(level.input_value()) * offset > 0, (offset, level.input_value())
    if mobile:
        touch('touchEnd', 0)
        channel.detach()
    else:
        page.mouse.up()
    stable('released above zero')
    expect(loc('#export')).to_be_enabled()

    # The time control remains directly usable from the positive water level.
    clock.press('Home')
    expect(loc('#year')).not_to_have_text('Custom')
    clock.press('End')
    expect(level).to_have_value('0')
    expect(loc('#year')).to_have_text('Present')
    clock.press('ArrowLeft')
    expect(loc('#year')).not_to_have_text('Present')
    expect(loc('#year')).not_to_have_text('Custom')
    stable('historical selection')
    # Setting +1 m via the entry form and reopening its link must keep the timeline.
    loc('#seaReadout').click()
    loc('#num').fill('1')
    loc('#levelForm button').click()
    expect(loc('#meters')).to_have_text('+1 m')
    expect(loc('#riseZero')).to_be_visible()
    stable('typed level')
    page.wait_for_function("new URLSearchParams(location.search).get('rise') === '1'")
    page.reload()
    expect(loc('#loading')).to_be_hidden()
    expect(loc('#meters')).to_have_text('+1 m')
    expect(loc('#riseZero')).to_be_visible()
    stable('reopened link')

    # The dedicated comparison is opt-in. Its full-range slider stays put too.
    loc('#seaReadout').click()
    loc('[data-act="rise"]').click()
    expect(loc('#risePanel')).to_be_visible()
    loc('[data-modern="0"]').click()
    expect(level).to_have_value('0')
    focused = layout()['level']
    for key in ('ArrowLeft', 'ArrowRight', 'ArrowRight'):
        level.press(key)
        assert focused == layout()['level']
        expect(loc('#risePanel')).to_be_visible()
    expect(loc('#meters')).to_have_text('+0.1 m')
    loc('#past').click()
    expect(loc('#risePanel')).to_be_hidden()
    stable('back to timeline')
    assert not errors, errors


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        for width, height in [(1360,900),(390,844),(375,812),(320,720)]:
            mobile = width < 600
            page = browser.new_page(viewport={'width':width,'height':height},
                                    is_mobile=mobile, has_touch=mobile)
            check(page, mobile)
            page.close()
            print('Stable controls passed', width, 'touch' if mobile else 'mouse')
        browser.close()
