import contextlib
import csv
import importlib.util
import io
import json
import sys
import tempfile
import unittest
from pathlib import Path

_SPEC = importlib.util.spec_from_file_location(
    "founder_numbers",
    Path(__file__).resolve().parents[2] / "skills/allcode/modules/founder-advisory/scripts/founder_numbers.py",
)
assert _SPEC is not None and _SPEC.loader is not None
founder_numbers = importlib.util.module_from_spec(_SPEC)
sys.modules["founder_numbers"] = founder_numbers
_SPEC.loader.exec_module(founder_numbers)


def invoke(*argv: str) -> tuple[int, str, str]:
    out = io.StringIO()
    err = io.StringIO()
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
        code = founder_numbers.main(list(argv))
    return code, out.getvalue(), err.getvalue()


def run_ok(*argv: str) -> dict:
    code, out, err = invoke(*argv)
    assert code == 0, f"expected 0, got {code}: {err}"
    return json.loads(out)


def cap_table(safes=(), pool_target=0, unallocated=0, pre=20_000_000, new=5_000_000) -> dict:
    return {
        "holders": [
            {"name": "Founder A", "shares": 5_000_000, "class": "common"},
            {"name": "Founder B", "shares": 5_000_000, "class": "common"},
        ],
        "options_pool": {"granted": 0, "unallocated": unallocated},
        "safes": list(safes),
        "round": {"pre_money": pre, "new_money": new, "pool_target_post": pool_target},
    }


def after(result: dict, name: str) -> float:
    return next(row["percent_after"] for row in result["cap_table"] if row["name"] == name)


class FounderNumbersTests(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.tmp = Path(self._tmp.name)

    def tearDown(self) -> None:
        self._tmp.cleanup()

    def test_runway_scenarios_and_breakeven(self) -> None:
        r1 = founder_numbers.runway(cash=125000, costs=10000, start="2026-03")
        self.assertEqual(r1["months_of_runway"], 12.5)
        self.assertEqual(r1["zero_cash_month"], "2027-03")

        alive = founder_numbers.runway(cash=50000, costs=20000, revenue=5000, revenue_growth=100, start="2026-01")
        self.assertTrue(alive["default_alive"])
        self.assertEqual(alive["breakeven_month"], "2026-03")
        self.assertEqual(alive["cash_at_breakeven"], 25000.0)

        passing = founder_numbers.runway(cash=100000, costs=10000, revenue=10000, cost_growth=10)
        self.assertFalse(passing["default_alive"])
        self.assertTrue(any("profit does not last" in a for a in passing["assumptions"]))

        scen = run_ok(
            "runway", "--cash", "120000", "--costs", "10000",
            "--scenario", "hire-now:costs=12000", "--scenario", "raise:cash=240000,max_months=30",
        )
        self.assertEqual([s["name"] for s in scen["scenarios"]], ["base", "hire-now", "raise"])
        self.assertEqual([s["months_of_runway"] for s in scen["scenarios"]], [12.0, 10.0, 24.0])

        for bad in ("hire:payroll=5", "no-colon", ":costs=5", "hire:costs", "hire:costs=lots"):
            code, _, err = invoke("runway", "--cash", "1000", "--costs", "100", "--scenario", bad)
            self.assertEqual(code, 1)
            self.assertTrue(err.startswith("error: "))

    def test_personal_runway_unit_economics_and_market_size(self) -> None:
        pr = founder_numbers.personal_runway(
            savings=60000, monthly_costs=5000, monthly_income=1000, buffer_months=3, start="2026-01"
        )
        self.assertEqual(pr["buffer_amount"], 15000.0)
        self.assertEqual(pr["usable_savings"], 45000.0)
        self.assertEqual(pr["months_until_buffer"], 11.2)
        self.assertEqual(pr["buffer_reached_month"], "2026-12")

        ue = founder_numbers.unit_economics(arpa=100, gross_margin=80, cac=2000, churn=2)
        self.assertEqual(ue["ltv"], 4000.0)
        self.assertEqual(ue["ltv_to_cac"], 2.0)
        self.assertEqual(ue["cac_payback_months"], 25.0)
        self.assertEqual(len(ue["notes"]), 2)

        frac = run_ok("unit-economics", "--arpa", "100", "--gross-margin", "80", "--cac", "1000", "--churn", "0.02")
        self.assertIn("for 2% pass 2", frac["notes"][0])

        mkt = founder_numbers.market_size(accounts=10000, annual_price=1200, reachable=30, win_rate=10)
        self.assertEqual(mkt["total"], {"accounts": 10000, "value": 12_000_000.0})
        self.assertEqual(mkt["obtainable"], {"accounts": 300, "value": 360_000.0})

    def test_safes_and_priced_round_pool_shuffle(self) -> None:
        capped = founder_numbers.priced_round(cap_table([{"name": "Angel", "amount": 1_000_000, "cap": 10_000_000, "discount": 20}]))
        self.assertEqual(capped["safes"][0]["price_basis"], "cap")
        self.assertEqual(capped["safes"][0]["conversion_price"], 0.9)
        self.assertEqual(capped["safes"][0]["percent_after"], 8.0)

        discounted = founder_numbers.priced_round(cap_table([{"name": "Angel", "amount": 1_000_000, "cap": 50_000_000, "discount": 20}]))
        self.assertEqual(discounted["safes"][0]["price_basis"], "discount")
        self.assertEqual(discounted["safes"][0]["percent_after"], 5.0)

        shuffled = founder_numbers.priced_round(cap_table(pool_target=10))
        self.assertEqual(after(shuffled, "Founder A") + after(shuffled, "Founder B"), 70.0)
        self.assertEqual(after(shuffled, "Unallocated option pool"), 10.0)
        self.assertEqual(shuffled["effective_pre_money"], 17_500_000.0)

        mixed = founder_numbers.priced_round(
            cap_table(
                [
                    {"name": "Angel", "amount": 1_000_000, "cap": 10_000_000, "discount": 20},
                    {"name": "Fund", "amount": 500_000, "discount": 20},
                ],
                pool_target=10,
                unallocated=500_000,
            )
        )
        self.assertAlmostEqual(sum(r["percent_after"] for r in mixed["cap_table"]), 100.0, delta=0.05)

        cap_path = self.tmp / "cap.json"
        cap_path.write_text(
            json.dumps(
                {
                    "holders": [{"name": "A", "shares": 5_000_000}, {"name": "B", "shares": 4_000_000}],
                    "options_pool": {"granted": 0, "unallocated": 1_000_000},
                }
            ),
            encoding="utf-8",
        )
        pre_round = run_ok(
            "safes", "--cap-table", str(cap_path),
            "--safe", "Lead:500000:7000000:20", "--safe", "Others:500000:7000000",
        )
        self.assertEqual([s["percent"] for s in pre_round["safes"]], [7.14, 7.14])
        self.assertEqual(pre_round["fully_diluted_after"], 11_666_667)

    def test_operating_model_csv_and_error_guards(self) -> None:
        out = self.tmp / "plan" / "model.csv"
        result = run_ok(
            "model", "--cash", "100000", "--revenue", "1000", "--revenue-growth", "10",
            "--costs", "10000", "--months", "6", "--start", "2026-01",
            "--hire", "Engineer:2026-03:8000", "--expense", "Laptop:2026-02:3000", "--out", str(out),
        )
        with out.open(newline="", encoding="utf-8") as f:
            rows = list(csv.DictReader(f))
        self.assertEqual(list(rows[0]), founder_numbers.CSV_COLUMNS)
        self.assertEqual(float(rows[1]["revenue"]), 1100.0)
        self.assertEqual(float(rows[1]["total_costs"]), 13000.0)
        self.assertEqual(result["rows"], 6)

        missing_code, _, _ = invoke("round", "--cap-table", str(self.tmp / "absent.json"))
        self.assertEqual(missing_code, 2)

        for argv in (
            ("market-size", "--accounts", "inf", "--annual-price", "10"),
            ("runway", "--cash", "1000", "--costs", "100", "--scenario", "rich:cash=inf"),
            ("unit-economics", "--arpa", "100", "--gross-margin", "80", "--cac", "1000", "--churn", "0"),
        ):
            code, _, err = invoke(*argv)
            self.assertEqual(code, 1)
            self.assertTrue(err.startswith("error: "))


if __name__ == "__main__":
    unittest.main()
