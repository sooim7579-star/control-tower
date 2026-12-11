# 기존 Index.html + 앱 관리실 → 새 Index.html / Code.js API_FNS 추가
import sys
src,dst=sys.argv[1],sys.argv[2]
h=open(src,encoding='utf8').read()
sec=open('apps-section.html',encoding='utf8').read(); js=open('apps-script.html',encoding='utf8').read()
a='  <button data-tab="home" aria-selected="true"><i>📊</i>자산</button>\n'
assert h.count(a)==1
h=h.replace(a,a+'  <button data-tab="apps" aria-selected="false"><i>📱</i>앱 관리<span class="n" id="nApps" hidden></span></button>\n')
b='</section>\n</div>\n\n<nav role="tablist">'
assert h.count(b)==1
h=h.replace(b,'</section>\n'+sec+'</div>\n\n<nav role="tablist">')
assert h.count('</body>')==1
h=h.replace('</body>',js+'</body>')
open(dst,'w',encoding='utf8').write(h)
print('ok',len(h))
