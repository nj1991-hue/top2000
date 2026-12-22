import sys, zipfile, re
import xml.etree.ElementTree as ET
NS = {'m': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
RNS = '{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id'

def open_book(path):
    z = zipfile.ZipFile(path)
    ss = []
    root = ET.fromstring(z.read('xl/sharedStrings.xml'))
    for si in root.findall('m:si', NS):
        ss.append(''.join(t.text or '' for t in si.iter('{%s}t' % NS['m'])))
    wb = ET.fromstring(z.read('xl/workbook.xml'))
    rels = ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))
    relmap = {r.get('Id'): r.get('Target') for r in rels}
    sheets = {s.get('name'): 'xl/' + relmap[s.get(RNS)].lstrip('/').replace('xl/', '') for s in wb.find('m:sheets', NS)}
    return z, ss, sheets

def col_idx(ref):
    letters = re.match(r'[A-Z]+', ref).group()
    n = 0
    for ch in letters: n = n * 26 + ord(ch) - 64
    return n - 1

def rows(z, ss, sheetpath):
    for _, el in ET.iterparse(z.open(sheetpath)):
        if el.tag == '{%s}row' % NS['m']:
            out = {}
            for c in el.findall('m:c', NS):
                t = c.get('t'); v = c.find('m:v', NS)
                if t == 'inlineStr':
                    val = ''.join(x.text or '' for x in c.iter('{%s}t' % NS['m']))
                elif v is None: continue
                elif t == 's': val = ss[int(v.text)]
                else: val = v.text
                out[col_idx(c.get('r'))] = val
            yield int(el.get('r')), out
            el.clear()

if __name__ == '__main__':
    z, ss, sheets = open_book(sys.argv[1])
    print(sheets)
    name = sys.argv[2]; n = int(sys.argv[3])
    for i, (r, row) in enumerate(rows(z, ss, sheets[name])):
        if i >= n: break
        print(r, row)
