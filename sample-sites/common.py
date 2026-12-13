UP='https://sumandshim.com/wp-content/uploads/2026/12/sample-us-'
def img(i): 
    return UP+i+('-scaled' if i=='1560869713-7d0a29430803' else '')+'.jpg'
def hide(id_,bg):
    s=','.join(f'body:has(#{id_}) {x}' for x in ['.site-header','#site-navigation','#mobile-header','.site-footer','.footer-widgets','.entry-header','.comments-area','#right-sidebar','#left-sidebar'])
    s2=','.join(f'body:has(#{id_}) {x}' for x in ['.site','.site-content','.content-area','.site-main','.inside-article','.entry-content','article'])
    return f"{s}{{display:none!important}}body:has(#{id_}){{background:{bg}!important}}{s2}{{padding:0!important;margin:0!important;max-width:none!important;width:100%!important;background:transparent!important;border:0!important;box-shadow:none!important;float:none!important}}body:has(#{id_}) .site.grid-container{{max-width:none!important}}"
def ribbon(id_):
    return f'''<div class="smp"><span><b>SAMPLE</b> 에이프릴숨 디자인이 만든 견본 홈페이지예요. 실제 가게가 아니에요.</span><a href="/studio/">이런 홈페이지 만들기 →</a></div>'''
def ribbon_css(id_):
    return f"#{id_} .smp{{position:relative;z-index:90;display:flex;justify-content:center;gap:14px;align-items:center;flex-wrap:wrap;background:#1f2a24;color:#f4efe4;font:500 13px/1.4 'Noto Sans KR',sans-serif;padding:9px 16px;text-align:center}}#{id_} .smp b{{background:#b9875a;color:#fff;border-radius:999px;padding:2px 9px;margin-right:6px;font-size:11px;letter-spacing:.1em}}#{id_} .smp a{{color:#f4efe4;font-weight:700;border-bottom:1px solid #f4efe4}}"
