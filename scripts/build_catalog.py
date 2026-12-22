#!/usr/bin/env python3
"""Parse NCCU CoursesList .xlsx into a lightweight offline JS catalog file.

Usage:
  python3 scripts/build_catalog.py raw/1152_CoursesList.xlsx data/catalogs/115-2.js 115-2
"""

import json
import re
import sys
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

NS = {'s': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}


def clean(s: str) -> str:
    if not s:
        return ''
    return re.sub(r'\s+', ' ', s).strip()


def clean_note(s: str) -> str:
    s = clean(s)
    s = re.sub(r'^＠?備註Note:\s*', '', s, flags=re.IGNORECASE)
    if s.upper() in ('N/A', 'NONE', ''):
        return ''
    return s


def parse_xlsx(xlsx_path: Path):
    with zipfile.ZipFile(xlsx_path) as z:
        sst = []
        if 'xl/sharedStrings.xml' in z.namelist():
            root = ET.fromstring(z.read('xl/sharedStrings.xml'))
            for si in root.findall('s:si', NS):
                sst.append(''.join(t.text or '' for t in si.findall('.//s:t', NS)))

        sheet = ET.fromstring(z.read('xl/worksheets/sheet1.xml'))
        rows = sheet.findall('.//s:sheetData/s:row', NS)

        def cell_val(c):
            t = c.attrib.get('t')
            v = c.find('s:v', NS)
            if v is None:
                is_el = c.find('s:is', NS)
                if is_el is not None:
                    return ''.join(x.text or '' for x in is_el.findall('.//s:t', NS))
                return ''
            val = v.text or ''
            return sst[int(val)] if t == 's' else val

        # Auto-detect columns from header row (Row 2) so format stays identical across semesters
        headers = {}
        if len(rows) > 1:
            for c in rows[1].findall('s:c', NS):
                ref = c.attrib.get('r', '')
                m = re.match(r'[A-Z]+', ref)
                if m:
                    headers[m.group(0)] = clean(cell_val(c))

        def find_col(keywords, default_col):
            for col, text in headers.items():
                if any(k in text for k in keywords):
                    return col
            return default_col

        col_level_b = find_col(['開課學制(學)', 'Level-B'], None)
        col_level_m = find_col(['開課學制(碩)', 'Level-M'], None)
        col_level_d = find_col(['開課學制(博)', 'Level-D'], None)
        col_note = find_col(['科目備註說明', 'Note'], 'S')

        def infer_levels(dept: str) -> str:
            has_m = '碩' in dept or '所' in dept or 'MBA' in dept.upper() or 'EMBA' in dept.upper()
            has_d = '博' in dept
            if has_m and has_d:
                return '碩博'
            if has_d:
                return '博'
            if has_m:
                return '碩'
            return '學'

        courses = []
        for r in rows[2:]:
            vals = {}
            for c in r.findall('s:c', NS):
                ref = c.attrib.get('r', '')
                m = re.match(r'[A-Z]+', ref)
                if m:
                    vals[m.group(0)] = cell_val(c)

            code = clean(vals.get('A', ''))
            name = clean(vals.get('C', ''))
            if not code or not name:
                continue

            try:
                credits_raw = clean(vals.get('B', '0'))
                credits = int(float(credits_raw)) if credits_raw else 0
            except ValueError:
                credits = 0

            type_raw = clean(vals.get('L', ''))
            ctype = type_raw.split('/')[0] if '/' in type_raw else type_raw

            lang_raw = clean(vals.get('M', ''))
            lang = lang_raw.split('/')[0] if '/' in lang_raw else lang_raw
            if lang == '土耳':
                lang = '土耳其文'

            core_raw = clean(vals.get('N', ''))
            is_core = core_raw.startswith('是')

            dept = clean(vals.get('G', ''))
            if col_level_b or col_level_m or col_level_d:
                levels = ''
                if col_level_b and clean(vals.get(col_level_b, '')):
                    levels += '學'
                if col_level_m and clean(vals.get(col_level_m, '')):
                    levels += '碩'
                if col_level_d and clean(vals.get(col_level_d, '')):
                    levels += '博'
            else:
                levels = infer_levels(dept)

            courses.append({
                'code': code,
                'name': name,
                'enName': clean(vals.get('D', '')),
                'credits': credits,
                'teacher': clean(vals.get('E', '')),
                'dept': dept,
                'timeRaw': clean(vals.get('I', '')),
                'room': clean(vals.get('K', '')),
                'type': ctype,
                'lang': lang,
                'isCoreGe': is_core,
                'levels': levels,
                'note': clean_note(vals.get(col_note, ''))
            })
        return courses


def main():
    root = Path(__file__).resolve().parent.parent
    xlsx_path = Path(sys.argv[1]) if len(sys.argv) > 1 else root / 'raw' / '1152_CoursesList.xlsx'
    out_path = Path(sys.argv[2]) if len(sys.argv) > 2 else root / 'data' / 'catalogs' / '115-2.js'
    sem_id = sys.argv[3] if len(sys.argv) > 3 else '115-2'
    out_path.parent.mkdir(parents=True, exist_ok=True)

    courses = parse_xlsx(xlsx_path)
    payload = json.dumps(courses, ensure_ascii=False, separators=(',', ':'))
    js = (
        f'/* Auto-generated from {xlsx_path.name} ({len(courses)} courses) */\n'
        f'window.NCCU_COURSE_CATALOG = window.NCCU_COURSE_CATALOG || {{}};\n'
        f'window.NCCU_COURSE_CATALOG[{json.dumps(sem_id)}] = {payload};\n'
    )
    out_path.write_text(js, encoding='utf-8')
    print(f'Wrote {len(courses)} courses to {out_path} ({out_path.stat().st_size / 1024:.1f} KB)')


if __name__ == '__main__':
    main()
