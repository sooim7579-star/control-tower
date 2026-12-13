import json,sys
# python3 mkjson.py cafe 견본...  -> sample-cafe.json (워드프레스 페이지 본문)
names={'cafe':'견본 홈페이지 · 보리밭 베이커리 카페','salon':'견본 홈페이지 · MONO hair studio','academy':'견본 홈페이지 · 온새 수학학원'}
for k in sys.argv[1:]:
    old=json.load(open(f'sample-{k}.json'))
    html=open(f'sample-{k}.html').read()
    old['content']='<!-- wp:html -->\n'+html+'\n<!-- /wp:html -->'
    json.dump(old,open(f'sample-{k}.json','w'),ensure_ascii=False)
