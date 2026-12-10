"""Reject ambiguous CSV headers before values can overwrite one another."""
import contextlib
import io
import os
import tempfile
import unittest
from datetime import datetime, timezone

import woo_review_doctor as doctor


class TestDuplicateHeaders(unittest.TestCase):
    def test_duplicate_headers_rejected_in_text_and_json(self):
        for column in ('rating', ' rating ', 'review_id', 'date', 'status'):
            for mode in ([], ['--json']):
                with self.subTest(column=column, mode=mode):
                    with tempfile.NamedTemporaryFile(mode='w', suffix='.csv', delete=False) as f:
                        f.write('review_id,product_id,rating,date,status,' + column + '\n')
                        f.write('r,p,1,2026-11-17,approved,5\n')
                    try:
                        out, err = io.StringIO(), io.StringIO()
                        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
                            code = doctor.main([f.name, '--as-of', '2026-11-18'] + mode)
                        self.assertEqual(code, 2)
                        self.assertEqual(out.getvalue(), '')
                        self.assertIn('duplicate column name: ' + column.strip(), err.getvalue())
                    finally:
                        os.unlink(f.name)

    def test_distinct_alias_and_extra_column_remain_supported(self):
        with tempfile.NamedTemporaryFile(mode='w', suffix='.csv', delete=False) as f:
            f.write('review_id,product_id,rating,date,stars,extra\nr,p,1,2026-11-17,5,value\n')
        try:
            reviews, _ = doctor.parse_csv(f.name, datetime(2026, 11, 18, tzinfo=timezone.utc))
            self.assertEqual(reviews[0]['rating'], 1)
        finally:
            os.unlink(f.name)
