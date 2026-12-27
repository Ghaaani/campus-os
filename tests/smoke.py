"""Run against a local server on port 8080. Optional argument overrides the URL."""

import os
import sys
from playwright.sync_api import sync_playwright


def click(selector):
    page.locator(selector).first.click()


def text(selector):
    return page.locator(selector).first.inner_text()


def download(selector):
    with page.expect_download() as event:
        click(selector)
    assert event.value.path().stat().st_size > 0


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    page = browser.new_page(viewport={"width": 1360, "height": 910})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8080/")
    assert text("#number") == "7" and text("#rate") == "57%"
    before = text("#due")
    click("#all")
    assert text("#rate") == "86%"
    absent = page.locator('[data-mark="ST-104"][data-value="Absent"]')
    assert absent.get_attribute("aria-pressed") == "true"
    click("#undo")
    assert text("#rate") == "57%"
    page.fill("#amount", "1200")
    click("#payment button")
    assert text("#due") == before and "1 to" in text("#problem")
    page.fill("#amount", "500")
    click("#payment button")
    assert text("#due") != before
    click("#toggle")
    assert text("#number") == "6"
    page.select_option("#archive", value="archive")
    click('[data-student="ST-101"]')
    assert "500 MAD outstanding" in text("#detail .owe")
    click("#toggle")
    page.select_option("#archive", value="active")
    click('[data-student="ST-101"]')
    click("#reverse")
    assert text("#due") == before
    page.focus('[data-student="ST-101"]')
    page.keyboard.press("l")
    late = page.locator('[data-mark="ST-101"][data-value="Late"]')
    assert late.get_attribute("aria-pressed") == "true"
    page.fill("#date", "2026-12-16")
    page.dispatch_event("#date", "change")
    assert text("#rate") == "0%"
    click("#new")
    click("#add [type=submit]")
    assert "ST-109" in text("#detail")
    page.reload()
    assert text("#number") == "8"
    download("#csv")
    page.set_viewport_size({"width": 385, "height": 840})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors, errors
    browser.close()
    print("Browser checks passed")
