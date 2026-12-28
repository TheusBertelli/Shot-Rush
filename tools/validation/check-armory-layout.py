"""Exercise the real menu, then mount the same component with a synthetic LAN roster.

Run with server.app on 127.0.0.1 and Playwright with Chromium installed.
"""
import os

from playwright.sync_api import sync_playwright

BASE = 'http://127.0.0.1:' + os.getenv('PORT', '3000')
SIZES = [(1249, 602), (1366, 768), (1920, 1080), (1024, 623), (850, 530), (390, 844)]
FIELD = """async () => {
    const { ShopUI } = await import('/js/ui/shop.js');
    document.querySelector('#menu').hidden = true;
    const panel = document.querySelector('#shop');
    for (const id of ['shop-equipment','shop-list','shop-armor'])
        document.getElementById(id).replaceChildren();
    const shop = window.testShop = new ShopUI((ids, level) => window.kit = [ids, level], () => {});
    shop.setRoster([{nick:'Self',self:true}, {nick:'BOT 02',team:'blue',kit:[4,1],vest:1},
        {nick:'BOT 04',team:'blue',kit:[2,1],vest:2}], true);
    shop.open([2], true);
    panel.hidden = false;
}"""
CHECK = """() => {
    const root = document.querySelector('#shop .buy-window');
    const problems = [];
    if (!root.clientWidth || root.querySelector('.buy-body').clientHeight < 100) return ['invisible'];
    for (const node of [root,...root.querySelectorAll('*')]) {
        if (!node.clientWidth || node.matches('svg *, .ally-name')) continue;
        const scrollable = ['scroll','auto'].includes(getComputedStyle(node).overflowY);
        if (node.scrollWidth > node.clientWidth + 2 ||
            (!scrollable && node.clientHeight && node.scrollHeight > node.clientHeight + 2))
            problems.push([node.id || node.className, node.scrollWidth-node.clientWidth,
                node.scrollHeight-node.clientHeight]);
    }
    for (const id of ['shop-cancel','shop-default','shop-confirm']) {
        const button = document.getElementById(id);
        const {x,y,width,height} = button.getBoundingClientRect();
        if (!button.contains(document.elementFromPoint(x+width/2,y+height/2))) problems.push(id);
    }
    return problems;
}"""


def check_shields(page, lang, width, height, level):
    page.evaluate("level=>testShop.inspect({type:'armor',level})", level)
    problems = page.evaluate(CHECK)
    assert not problems, (lang, width, height, 'armor', level, problems)
    icons = page.locator('#shop .shield-svg').evaluate_all("""icons => icons.map(icon => {
        const {width, height} = icon.getBoundingClientRect();
        const visible = path => getComputedStyle(icon.querySelector(path)).display !== 'none';
        return [Number(icon.dataset.level), width, height,
                visible('.shield-single'), visible('.shield-double')];
    })""")
    assert [row[0] for row in icons] == [1, 2, 1, 2, level], icons
    for tier, w, h, single, double in icons:
        assert w > 0 and abs(w-h) < 1, (lang, width, height, icons)
        assert (single, double) == (tier == 1, tier == 2), icons
    for first, second in (icons[:2], icons[2:4]):
        assert abs(first[1]-second[1]) < 1, icons


def run(page, lang):
    page.goto(BASE + '/?frame=1')
    page.evaluate("lang=>window.dispatchEvent(new StorageEvent('storage',"
                  "{key:'shot-rush.language',newValue:lang}))", lang)
    page.locator('#shop-open').click()
    page.locator('#shop-list .armory-card').first.wait_for()
    assert page.locator('html').get_attribute('lang') == lang
    assert page.locator('#shop-list button').count() == 10
    assert page.locator('#shop-equipment .blade-card').count() == 1
    page.evaluate("Promise.all([...document.querySelectorAll('#shop img')].map(i=>i.decode()))")
    for w, h in [*SIZES, (320, 568)]:
        page.set_viewport_size({'width': w, 'height': h})
        page.evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))')
        problems = page.evaluate(CHECK)
        assert not problems, (lang, 'menu', w, h, problems)
        if w >= 1024:
            assert not page.locator('#shop .buy-body').evaluate(
                'el=>el.scrollHeight>el.clientHeight+1'), (lang, 'catalog scroll', w, h)
    page.set_viewport_size({'width': 1366, 'height': 768})
    page.locator('#shop-cancel').click()
    page.locator('#shop').wait_for(state='hidden')
    page.evaluate(FIELD)
    assert page.locator('.teammate-card').count() == 2
    heavy = page.locator('[data-inspect-shield="2"]')
    heavy.click()
    assert page.locator('#shop-budget').inner_text() == '1 / 8 CR'
    assert '150 HP' in page.locator('#shop-inspector').inner_text()
    page.locator('#shop-confirm').click()
    assert page.evaluate('kit') == [[2], 2]
    page.mouse.move(0, 0)
    for w, h in SIZES:
        page.set_viewport_size({'width': w, 'height': h})
        for weapon in range(11):
            page.evaluate("id=>testShop.inspect({type:'weapon',id})", weapon)
            problems = page.evaluate(CHECK)
            assert not problems, (lang, w, h, weapon, problems)
        for level in (1, 2):
            check_shields(page, lang, w, h, level)
        if w >= 850:
            assert not page.locator('#shop .buy-body').evaluate('el=>el.scrollHeight>el.clientHeight+1')
    page.set_viewport_size({'width': 1366, 'height': 768})
    heavy.click(button='right')
    assert page.evaluate('testShop.vest') == 0
    pistol = page.locator('[data-inspect-weapon="1"]')
    pistol.focus()
    page.keyboard.press('Enter')
    assert page.evaluate('testShop.draft') == [2, 1]
    assert pistol.evaluate('b=>b===document.activeElement')
    page.keyboard.press('Delete')
    assert page.evaluate('testShop.draft') == [2]
    page.locator('.slot-remove:visible').click()
    assert page.locator('#shop-confirm').is_disabled()
    page.locator('#shop-default').click()
    assert page.locator('#shop-confirm').is_enabled()
    page.evaluate('testShop.setLocked(true)')
    assert page.locator('#shop-confirm').is_disabled()
    page.evaluate('testShop.open([2,6],true,2,true)')
    assert page.evaluate('testShop.draft') == [2, 6]
    assert page.locator('#shop-credit-meter').is_hidden()
    print(lang, len(SIZES), 'sizes, 11 weapons, armor, field, free mode and keyboard OK')


if __name__ == '__main__':
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),
                                              args=['--enable-unsafe-swiftshader'])
        for language in ('pt-BR', 'en', 'es'):
            tab = browser.new_page(viewport={'width': 1366, 'height': 768})
            errors = []
            tab.on('pageerror', lambda error: errors.append(str(error)))
            run(tab, language)
            assert not errors, errors
            tab.close()
        browser.close()
