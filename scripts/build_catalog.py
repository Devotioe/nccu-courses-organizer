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

            core_raw = clean(vals.get('N', ''))
            is_core = core_raw.startswith('是')

            levels = ''
            if clean(vals.get('O', '')):
                levels += '學'
            if clean(vals.get('P', '')):
                levels += '碩'
            if clean(vals.get('Q', '')):
                levels += '博'

            courses.append({
                'code': code,
                'name': name,
                'enName': clean(vals.get('D', '')),
                'credits': credits,
                'teacher': clean(vals.get('E', '')),
                'dept': clean(vals.get('G', '')),
                'timeRaw': clean(vals.get('I', '')),
                'room': clean(vals.get('K', '')),
                'type': ctype,
                'lang': lang,
                'isCoreGe': is_core,
                'levels': levels,
                'note': clean_note(vals.get('S', ''))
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
