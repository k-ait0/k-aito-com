#!/usr/bin/env python3
import hashlib
import importlib.util
from pathlib import Path
import tempfile
import unittest

ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/"scripts"/"audit-analytics-cpi-reference-schema-v035.py"
spec=importlib.util.spec_from_file_location("cpi_schema_v035",SOURCE)
mod=importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

class Schema(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory(prefix="cpi-v035-fixture-")
        self.addCleanup(self.temp.cleanup)
        self.root=Path(self.temp.name)
        self.data=("id,202501,202607\n"+"x,100.000,101.234\n"*26).encode("cp932")
        self.csv=self.root/"synthetic.csv"
        self.csv.write_bytes(self.data)
        self.sha=hashlib.sha256(self.data).hexdigest()
    def run_check(self):
        return mod.verify_csv(self.csv,expected_sha=self.sha,expected_bytes=len(self.data))
    def test_synthetic_shape_flags_remain_unapproved(self):
        x=self.run_check()
        self.assertEqual(x["acquisition_line_segment_count"],28)
        self.assertTrue(x["terminal_line_ending_present"])
        self.assertEqual(x["physical_line_count"],27)
        self.assertEqual(x["parsed_csv_row_count"],27)
        self.assertFalse(x["headline_series_column_mapped"])
        self.assertFalse(x["historical_asof_approved"])
        self.assertFalse(x["market_data_publication_approved"])
        self.assertNotIn("100.000",str(x))
    def check_bytes(self,data):
        self.csv.write_bytes(data)
        return mod.verify_csv(self.csv,expected_sha=hashlib.sha256(data).hexdigest(),expected_bytes=len(data))
    def test_crlf_matches_acquisition_count(self):
        r=self.check_bytes(self.data.replace(b"\n",b"\r\n"))
        self.assertEqual(r["acquisition_line_segment_count"],28)
        self.assertEqual(r["parsed_csv_row_count"],27)
    def test_no_terminal_newline_refused(self):
        with self.assertRaisesRegex(ValueError,"line count or final line ending"):
            self.check_bytes(self.data.rstrip(b"\n"))
    def test_extra_physical_record_refused(self):
        with self.assertRaisesRegex(ValueError,"line count"):
            self.check_bytes(self.data+b"x,100.000,101.234\n")
    def test_multiline_field_refused(self):
        data=self.data.replace(b"x,100.000,101.234\nx,100.000,101.234\n",b'x,"100.000\n101.234",101.234\n',1)
        with self.assertRaisesRegex(ValueError,"CSV record count"):
            self.check_bytes(data)
    def test_wrong_sha_rejected(self):
        with self.assertRaisesRegex(ValueError,"SHA"):
            mod.verify_csv(self.csv,expected_sha="f"*64,expected_bytes=len(self.data))
    def test_wrong_size_rejected(self):
        with self.assertRaisesRegex(ValueError,"SHA/size"):
            mod.verify_csv(self.csv,expected_sha=self.sha,expected_bytes=len(self.data)+1)
    def test_wrong_line_count(self):
        data=b"id,202501,202607\nx,100,101\n"
        self.csv.write_bytes(data)
        with self.assertRaisesRegex(ValueError,"line count"):
            mod.verify_csv(self.csv,expected_sha=hashlib.sha256(data).hexdigest(),expected_bytes=len(data))
    def test_csv_report_private_and_overwrite_forbidden(self):
        d=self.root/"report.json"
        mod.write_report(self.run_check(),d)
        self.assertTrue(d.exists())
        with self.assertRaisesRegex(ValueError,"new absolute"):
            mod.write_report(self.run_check(),d)
    def test_source_symlink_rejected(self):
        alias=self.root/"alias.csv";alias.symlink_to(self.csv)
        with self.assertRaisesRegex(ValueError,"regular"):
            mod.verify_csv(alias,expected_sha=self.sha,expected_bytes=len(self.data))
    def test_repo_output_forbidden(self):
        with self.assertRaisesRegex(ValueError,"overlap repository"):
            mod.write_report(self.run_check(),ROOT/"NEVER_WRITE_v035.json")
    def test_plain_values_not_reported(self):
        r=self.run_check()
        text=str(r)
        self.assertNotIn("101.234",text)
        self.assertNotIn("x,100",text)

if __name__=="__main__":
    unittest.main(verbosity=2)
