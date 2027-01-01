# 고대무기 · 전설도구: 시리즈마다 「모조품 구매」 줄 자료 (rep 칸) — 게임 상점 자료(GilShopItem · SpecialShop)와 상인 자리로 맞춤
#   npc 파는 사람 · place/x/y 자리 · g 값(길) [최소, 최대] (0 = 무료) · st 모조품이 있는 단계(1부터) · c 사는 조건
#   조건은 상점 줄에 걸린 업적(그 무기 입수)으로 맞춤. 신생은 상점 안내 글로 확인.
#   예전 「잃어버렸다면」(lost 칸)은 2027-01 에 뺌
# 사용: python3 -I tools/relic/rep.py
import json, os
Q = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'data', 'quest')
N = lambda npc, place, x, y, g, st, c: dict(npc=npc, place=place, x=x, y=y, g=g, st=st, c=c)
R = {
    'zodiac': N('드레이크', '검은장막 숲 북부삼림', 30.4, 20.2, [20, 90], [1, 2, 3, 4, 5, 6, 7, 8], '제타까지 완성한 직업만 살 수 있어요. 제타를 가지고 있거나, 아니마 웨폰 퀘스트에 넘긴 뒤면 돼요.'),
    'anima': N('복원 시스템', '아지스 라', 7.2, 11.3, [100, 160], [2, 3, 4, 5, 6, 7, 8], '그 직업 무기를 다음 단계로 강화한 뒤에 살 수 있어요. 룩스는 얻으면 바로 살 수 있어요.'),
    'eureka': N('슈텔훈드르', '쿠가네', 7.8, 14.2, [170, 210], [5, 8, 11, 14, 15], '그 직업 무기를 얻은 뒤에 살 수 있어요. 안테아는 에우레카 단계까지 만들어야 해요.'),
    'bozja': N('레가나', '강고스', 6.0, 4.7, [1000, 1000], [1, 3, 4, 5, 6], '그 직업 무기를 더 강화한 뒤에 살 수 있어요. 오너바운드는 기억, 기억 · 법령은 보강된 법령, 나머지는 군힐드의 검까지예요.'),
    'manderville': N('맨더빌 가 판매원', '라자한', 11.9, 7.0, [1000, 1000], [1, 2, 3, 4], '그 직업 무기를 얻은 뒤에 살 수 있어요.'),
    'phantom': N('탐사대 자재 가공 담당', '신기루 마을', 6.9, 7.2, [0, 0], [1, 2, 3, 4, 5], '그 직업 무기를 얻은 뒤에 받을 수 있어요.'),
    'skysteel': N('왕팔뚝', '창천 거리', 9.8, 14.7, [1000, 1000], [3, 5, 6], '그 직업 도구를 더 강화한 뒤에 살 수 있어요. 용시는 창천시, 나머지는 창천건설자까지예요.'),
    'splendorous': N('키나나', '크리스타리움', 10.4, 7.8, [1000, 1000], [3, 4, 5, 6, 7], '그 직업 도구를 얻은 뒤에 살 수 있어요. 조이의 공예관은 조이의 빛나는, 선각자는 길잡이 도구까지 만들어야 해요.'),
}
for f in ('relic.json', 'tool.json'):
    p = os.path.join(Q, f); d = json.load(open(p, encoding='utf-8'))
    for s in d['series']:
        for g in s['stages']:
            g.pop('lost', None)
            if g.get('tips') and isinstance(g['tips'], list): g['tips'] = [t for t in g['tips'] if '잃어버렸다면' not in t]
        s.pop('rep', None)
        if s['key'] in R: s['rep'] = R[s['key']]; print(s['ko'], R[s['key']]['npc'], [s['stages'][i - 1]['ko'] for i in R[s['key']]['st']])
    if f == 'relic.json':  # 지도 자료에 없던 두 곳 (Map.csv 603 · 1025)
        q = os.path.join(Q, 'places.json'); z = json.load(open(q, encoding='utf-8'))
        z['Z']['강고스'] = {'map': 'n4ea/00', 'sf': 400, 'cr': 2, 'ae': []}; z['Z']['신기루 마을'] = {'map': 'o6e1/00', 'sf': 400, 'ae': []}
        json.dump(z, open(q, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
