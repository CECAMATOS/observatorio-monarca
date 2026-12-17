"""Run on localhost with python -m unittest test_cuaderno. Only disposable browser profiles are used."""
import datetime as dt
import functools
import http.server
import os
from pathlib import Path
import threading
import unittest

from playwright.sync_api import sync_playwright


class NotebookTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        directory = Path(__file__).resolve().parent / "docs"
        handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(directory))
        cls.server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.url = f"http://127.0.0.1:{cls.server.server_port}/cuaderno.html"
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
        cls.server.shutdown()
        cls.server.server_close()

    def setUp(self):
        self.context = self.browser.new_context(
            viewport={"width": 360, "height": 740}, timezone_id="America/Mexico_City"
        )
        self.addCleanup(self.context.close)
        self.page = self.open_tab()

    def open_tab(self):
        page = self.context.new_page()
        page.set_default_timeout(8000)
        page.clock.set_fixed_time(dt.datetime.fromisoformat("2026-12-14T10:22:15-06:00"))
        page.goto(self.url)
        page.wait_for_function("!document.getElementById('topHome').disabled")
        return page

    def action(self, name):
        self.page.locator(f'[data-act="{name}"]:visible').first.click()

    def start_visit(self):
        self.action("new")
        page = self.page
        page.select_option("[name=start_temp]", "23")
        page.select_option("[name=start_tempSource]", "Termómetro a la sombra")
        for field, val in (("wind", "1"), ("sky", "clear"), ("rain", "no")):
            page.locator(f'input[name=start_{field}][value="{val}"]').evaluate("x=>x.click()")
        page.locator("#m0Form button[type=submit]").click()
        page.wait_for_function("opened(S()) && !pendingWrites")

    def test_read_only_results_and_offline(self):
        self.action("history")
        self.assertEqual(self.page.evaluate("db.sessions.length"), 0)
        self.start_visit()
        self.page.wait_for_function("!!navigator.serviceWorker.controller")
        self.context.set_offline(True)
        self.page.reload()
        self.page.wait_for_function("!document.getElementById('topHome').disabled")
        self.assertTrue(self.page.evaluate("opened(S()) && S().series==='practice'"))
        self.assertTrue(self.page.evaluate("Array.from(document.images).every(i=>i.naturalWidth>0)"))

    def test_second_tab_cannot_replace_saved_unit(self):
        self.start_visit()
        other = self.open_tab()
        self.action("tab:L1")
        self.action("add:L1")
        self.page.locator("#quickZero").click()
        other.locator("#storageAlert").wait_for()
        self.assertTrue(other.evaluate("document.getElementById('app').inert"))
        other.reload()
        other.wait_for_function("!document.getElementById('topHome').disabled")
        self.assertEqual(other.evaluate("db.sessions[0].L1.length"), 1)

    def test_point_and_reserve(self):
        self.start_visit()
        result = self.page.evaluate("""() => {
            const s=clone(S()), started=Date.parse('2026-12-14T11:00:55');
            const m={status:'C',max:'0',pending:'0',zero:'yes',start:'11:00',end:'11:10',
                     timer:{started,stopped:started+546000}};
            s.P1=[{taxon:'Dp'}];
            const rejected=pointConflicts(s,'P1',m).length>0;
            const short=timingOK(m);
            m.timer.stopped=started+600000;
            m.max='2';m.zero='no';
            s.L1=scientificHosts(s).map(h=>({plantId:h.id,status:'C',
                                            ...Object.fromEntries(codes.map(c=>[c,'0']))}));
            const panel=panelCoverage(s,'L1');
            return [rejected,short,timingOK(m),pointConflicts(s,'P1',m).length,
                    panel.complete,panel.all,s.config.hosts.length];
        }""")
        self.assertEqual(result, [True, False, True, 0, 84, True, 85])


    def test_v35_adult_draft_recovery_without_creating_record(self):
        self.start_visit()
        self.action("tab:A1")
        self.action("add:A1")
        self.page.locator('input[name=taxon][value="Dp"]').evaluate("x=>x.click()")
        self.page.locator("#closeRow").click()
        self.page.wait_for_function("!pendingWrites")
        self.assertEqual(self.page.evaluate("S().A1.length"), 0)
        self.assertEqual(self.page.evaluate("S().fieldDrafts['A1:new'].taxon"), "Dp")
        self.page.reload()
        self.page.wait_for_function("!document.getElementById('topHome').disabled")
        self.action("tab:A1")
        self.action("add:A1")
        self.assertTrue(self.page.locator('input[name=taxon][value="Dp"]').is_checked())

    def test_v35_qr_lookup_exact_catalog_and_module(self):
        self.start_visit()
        result = self.page.evaluate("""() => {
            const s=S(), h=s.config.hosts[0].id, p=s.config.sentinels[0].id;
            return [
                f35PlantMatch(s,'L1',h)?.id === h,
                f35PlantMatch(s,'L1','CECA:L1:'+h)?.id === h,
                f35PlantMatch(s,'L1','CECA:F1:'+h) === null,
                f35PlantMatch(s,'F1',p)?.id === p,
                f35PlantMatch(s,'L1','https://example.com/') === null
            ];
        }""")
        self.assertEqual(result, [True]*5)
        self.action("tab:L1")
        self.page.locator('[data-f35="find:L1"]').click()
        self.page.locator("#f35PlantId").fill(self.page.evaluate("S().config.hosts[0].id"))
        self.page.locator("#f35Find").click()
        self.assertTrue(self.page.locator("#rowForm").is_visible())
        self.assertEqual(self.page.evaluate("S().L1.length"),0)

    def test_v35_training_isolation(self):
        self.start_visit()
        before=self.page.evaluate("JSON.stringify(db)")
        self.page.locator("#topHome").click()
        self.page.locator('[data-f35="train"]').click()
        self.page.locator('[data-answer="1"]').click()
        self.page.locator("#f35End").click()
        self.assertEqual(self.page.evaluate("JSON.stringify(db)"),before)


if __name__ == "__main__":
    unittest.main()
