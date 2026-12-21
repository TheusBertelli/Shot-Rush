"""Exercise the real host and both frames with an emulated standard controller."""
import os
from playwright.sync_api import sync_playwright, expect

BASE = 'http://127.0.0.1:' + os.getenv('PORT', '3000')
MOCK = """window.pad = {id:'DualSense Wireless Controller', index:0, connected:true, mapping:'standard',
    axes:[0,0,0,0], buttons:Array.from({length:17}, () => ({pressed:false,value:0}))};
Object.defineProperty(navigator, 'getGamepads', {value: () => [pad]});"""


def press(frame, index):
    frame.evaluate("""async index => {
        const tick = () => new Promise(r => setTimeout(r, 120));
        await tick();
        pad.buttons[index] = {pressed:true, value:1};
        await tick();
        pad.buttons[index] = {pressed:false, value:0};
        await tick();
    }""", index)


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), headless=True,
                                    args=['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader'])
        page = browser.new_page(viewport={'width': 1366, 'height': 768})
        page.set_default_timeout(15000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.add_init_script(MOCK)
        for url, button in [('/', '#settings-open'), ('/lan.html', '#lan-settings')]:
            page.goto(BASE + url)
            page.wait_for_selector('iframe:not(.route-pending)')
            frame = page.frames[-1]
            expect(frame.locator('#pad-state')).to_contain_text('DualSense')
            frame.locator(button).click()
            frame.locator('[data-settings-tab=controls]').click()
            frame.locator('#pad-toggle').click()
            jump = frame.locator('[data-pad=jump]')
            reload_button = frame.locator('[data-pad=reload]')
            if url == '/':
                reload_button.click()
                press(frame, 0)
            expect(reload_button).to_have_text('×')
            expect(jump).to_have_text('□')
            frame.evaluate("pad.id = 'Xbox Wireless Controller'; pad.connected = false")
            expect(frame.locator('#pad-state')).to_contain_text('Pressione')
            frame.evaluate('pad.connected = true')
            expect(reload_button).to_have_text('A')
            if url != '/':
                frame.locator('#pad-reset').click()
                expect(reload_button).to_have_text('X')
            print(url, 'controller labels, binding, reconnect OK')
        browser.close()
        if errors:
            raise AssertionError(errors)


if __name__ == '__main__':
    main()
