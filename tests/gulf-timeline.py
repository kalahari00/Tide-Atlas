"""Optional browser test. Serve the repository on port 8000 and run with
Python Playwright and Chromium installed. TIDE_URL can point at a deployment.
"""
import os
from urllib.parse import parse_qs, urljoin, urlsplit
from playwright.sync_api import expect, sync_playwright

BASE = os.getenv('TIDE_URL', 'http://localhost:8000/')


def check(page, touch):
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    get = page.locator

    def open_map(path):
        page.goto(urljoin(BASE, path), wait_until='domcontentloaded')

    def press(selector):
        if touch:
            get(selector).tap()
        else:
            get(selector).click()

    def year(value):
        expect(get('#year')).to_have_text(f'{value:,} BP')

    def linked_age(selector):
        url = get(selector).get_attribute('href')
        return int(parse_qs(urlsplit(url).query)['age'][0])

    # Start from a different year so reload actually tests the updated URL.
    open_map('gateways.html?scenario=oasis')
    year(14000)
    press('[data-year="7500"]')
    year(7500)
    press('#near')
    expect(get('#clock')).to_have_attribute('max', '2000')
    year(7500)
    page.reload()
    year(7500)
    expect(get('#clock')).to_have_value('1000')
    press('#otherView')
    expect(get('#scenario')).to_have_value('gulf')
    year(7500)
    for crest in [-83, -65]:
        press(f'[data-height="{crest}"]')
        expect(get('#crest')).to_have_value(str(crest))
        year(7500)
    get('#scenario').select_option('oasis')
    expect(get('#roseGuide')).to_be_visible()
    year(7500)
    assert linked_age('#roseGuide') == linked_age('#roseMap') == 7500
    press('#roseMap')
    expect(get('#age')).to_have_text('7,500 BP')
    assert linked_age('#arabiaMap') == linked_age('#full') == linked_age('#atlasLink') == 7500
    get('#date').press('End')
    expect(get('#age')).to_have_text('6,000 BP')
    assert linked_age('#footerTimeline') == linked_age('#full') == 6500
    press('#full')
    year(6500)
    expect(get('#play')).to_have_text('Restart')

    # Explicit dated controls still move the cursor. Playback stops at the end.
    press('#before')
    year(7500)
    press('#play')
    page.wait_for_function("Number(document.querySelector('#clock').value) > 7500")
    press('#play')
    expect(get('#play')).to_have_text('Play')
    paused = int(get('#clock').input_value())
    assert 7500 < paused < 8500
    press('#play')
    year(6500)
    expect(get('#play')).to_have_text('Restart')
    press('[data-rise="gulf2"]')
    year(9000)
    get('#clock').press('End')
    year(7500)
    press('[data-reset]')
    year(7500)

    open_map('arabia.html?place=gulf&age=7300')
    expect(get('#stamp')).to_have_text('7,300 BP')
    assert linked_age('#gulfMap') == linked_age('#gulfDetail') == 7300
    get('#dateSlide').press('ArrowRight')
    expect(get('#stamp')).to_have_text('7,299 BP')
    assert linked_age('#gulfDetail') == 7299
    # The catalogue remains available before the first dated pin.
    open_map('arabia.html?mode=shore&age=8500&place=ghagha#explore')
    expect(get('#stamp')).to_have_text('8,500 BP')
    expect(get('#pick option')).to_have_count(66)
    expect(get('#dateStatus')).to_contain_text('too early')
    press('#nextShore')
    expect(get('#stamp')).to_have_text('8,350 BP')
    expect(get('#dateStatus')).to_contain_text('solid')
    get('#dateSlide').press('ArrowLeft')
    expect(get('#dateStatus')).to_contain_text('too early')
    press('[data-shore="7500"]')
    expect(get('#shoreCounts')).to_contain_text('26 pottery')
    get('#pick').select_option('uruk')
    expect(get('#stamp')).to_have_text('7,500 BP')
    expect(get('#dateStatus')).to_contain_text('too early')
    press('#detail .evidenceJump:first-of-type')
    expect(get('#dateStatus')).to_contain_text('Villages')
    press('#detail .evidenceJump:last-of-type')
    expect(get('#dateStatus')).to_contain_text('city')
    expect(get('#stamp')).to_have_text('5,150 BP')
    # Rose's seven-site map uses the same evidence ranges.
    open_map('rose.html?age=8500&place=ain#explore')
    expect(get('#siteCount')).to_contain_text('7 later')
    press('#nextSite')
    expect(get('#age')).to_have_text('8,200 BP')
    expect(get('#markers button:visible')).to_have_count(1)
    get('#date').press('ArrowLeft')
    expect(get('#markers button:visible')).to_have_count(0)
    open_map('atlas.html?event=central')
    expect(get('#eventCard .guideJump')).to_be_visible()
    get('#time').press('End')
    expect(get('#year')).to_have_text('11,000')
    assert linked_age('#eventCard .guideJump') == 11000
    press('#eventCard .guideJump')
    year(11000)

    # Do not select a date in the previous interglacial to match +0.1 m.
    open_map('atlas.html?region=gulf&pulse=all&age=0')
    expect(get('#year')).to_have_text('Present')
    get('#level').press('ArrowRight')
    expect(get('#meters')).to_have_text('+0.1 m')
    expect(get('#year')).to_have_text('Custom')
    expect(get('#time')).to_have_value('21000')
    get('#level').press('ArrowLeft')
    expect(get('#year')).to_have_text('Present')
    expect(get('#time')).to_have_attribute('max', '21000')
    # The settlement zoom should go only as far as its nearest boundary.
    open_map('settlement.html?region=gulf&age=2000#compare')
    press('#narrow')
    expect(get('#scaleAge')).to_have_text('3,000 BP')
    assert linked_age('#gulf') == 3000
    assert not errors, errors


if __name__ == '__main__':
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        for mobile in [False, True]:
            tab = browser.new_page(viewport={'width': 390 if mobile else 1360, 'height': 844},
                                   has_touch=mobile, is_mobile=mobile)
            check(tab, mobile)
            tab.close()
            print('Gulf dates passed with', 'touch' if mobile else 'mouse')
        browser.close()
