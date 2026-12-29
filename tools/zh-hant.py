"""Make the Traditional Chinese text for labxco.com from the Simplified text.

Every page marks Simplified Chinese with data-zh="..." (and data-zh-alt, data-zh-aria, ...).
This script writes a matching data-zht="..." (data-zht-alt, ...) next to each one.
Run it after changing any Chinese text:  python tools/zh-hant.py
It only adds or refreshes data-zht attributes; nothing else in the page changes.
If you add Chinese with characters not in CHARS below, the script lists them so you can add them.
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGES = ['index.html', 'systems/index.html', 'campaigns/index.html', 'flow/index.html',
         'labx-agent/index.html', 'interactive-marketing/index.html',
         'labx-entertainment/dead-pixel/wave-back/index.html']

# Whole phrases first, where one Simplified character has more than one Traditional form.
PHRASES = {
    '联系': '聯繫', '一只手': '一隻手', '两只': '兩隻', '一只细': '一隻細', '这只手': '這隻手', '头发': '頭髮', '银发': '銀髮', '反复': '反覆', '兴冲冲': '興沖沖', '其余': '其餘', '复古': '復古', '复制': '複製', '修复': '修復', '回复': '回覆', '重复': '重複',
    '制作': '製作', '定制': '定製', '预制': '預製', '柜台': '櫃檯', '干净': '乾淨', '老板': '老闆',
    '汇报': '匯報', '游戏': '遊戲', '游玩': '遊玩', '占用': '佔用', '账户': '帳戶', '结账': '結帳',
    '标签': '標籤', '日历': '日曆', '冲出': '衝出', '一周': '一週', '两周': '兩週',
    '注册': '註冊', '发布': '發佈', '伙伴': '夥伴', '准备': '準備', '准确': '準確', '标准': '標準',
}

# Single characters (only the ones that differ). Characters not listed stay as they are.
CHARS = dict(zip(
    '与专业东丝两个临为么乐于亚产亲从们价优会体兑关内册写决净准几击划则删办务动励单卖厅历厨双发变号吗听员咨团围图场块声处备复奖实对层属师带帮广库应开张归当录总愿戏战户执扩扫护报择挥换据数断无时显晓暂术机构来柜标栏样检欢汇汉沟没测浏游满潜点烧现电画畅盘着码确种笔笼筑签简类约级线细经结绕给绝统继续维编网联脑脚节范营装见规视览计订认让记设访证评诉诊试话询该语请诺谁负责账贴费资赢踪转软载辑输边达过运还这进远连适选邮里钟铺销错长门闭问间阅队际险随静页项顺顾预领频题颜风飞饮馆马验骤占冲干',
    '與專業東絲兩個臨為麼樂於亞產親從們價優會體兌關內冊寫決淨準幾擊劃則刪辦務動勵單賣廳歷廚雙發變號嗎聽員諮團圍圖場塊聲處備復獎實對層屬師帶幫廣庫應開張歸當錄總願戲戰戶執擴掃護報擇揮換據數斷無時顯曉暫術機構來櫃標欄樣檢歡匯漢溝沒測瀏遊滿潛點燒現電畫暢盤著碼確種筆籠築簽簡類約級線細經結繞給絕統繼續維編網聯腦腳節範營裝見規視覽計訂認讓記設訪證評訴診試話詢該語請諾誰負責帳貼費資贏蹤轉軟載輯輸邊達過運還這進遠連適選郵裡鐘鋪銷錯長門閉問間閱隊際險隨靜頁項順顧預領頻題顏風飛飲館馬驗驟佔衝乾'))
_S = '与专业东丝两个临为么乐于亚产亲从们价优会体兑关内册写决净准几击划则删办务动励单卖厅历厨双发变号吗听员咨团围图场块声处备复奖实对层属师带帮广库应开张归当录总愿戏战户执扩扫护报择挥换据数断无时显晓暂术机构来柜标栏样检欢汇汉沟没测浏游满潜点烧现电画畅盘着码确种笔笼筑签简类约级线细经结绕给绝统继续维编网联脑脚节范营装见规视览计订认让记设访证评诉诊试话询该语请诺谁负责账贴费资赢踪转软载辑输边达过运还这进远连适选邮里钟铺销错长门闭问间阅队际险随静页项顺顾预领频题颜风飞饮馆马验骤占冲干'
assert len(CHARS) == len(_S), 'CHARS lists are not the same length or have a repeat'

# Characters checked and known to be the same in Traditional.
SAME = set('八城市年走拖余共其呈啵墓太她寸尺局山影很惑抱拐摸故景望段比灰然猛疑白眨眼睛穿章笑翻英裹路透遇隔集露黑青屋黄昏男夕夜池身自坡旁供投版群覆跑酷幸拼暗橙一三上下不且中主久之也了事二互些交享人什今他付代以件任份企伙伴但位住何作你使例侵促保信修候值假做停催像先光免入全公具再出分切列判刮到制券刻前力功加助勾包化即占卡原去及取口古句只可台右司各合吉同名后向否吧吸告周味和咖品哪售啡器四回在地圾址坐坡垃型基堂堡填外多大天套好如始媒子字存它宇安完宙定客室家容密射小少就屏展工左己已布常幕平并店度建式引得心忙快怎性息惠想意慢懂成我或房所手才打托扣批找承技把折抽拒拖招括持指按挑掉排接描提揭撰支收改放教整文料新方旋日明是晚更替最月有服朝期本材束板果架查核根格案桌梳楚模次款止正步每水永求法波注活流消涉清滑演火焦照片牌物王玩理生用由留登的目直相看真矢知短示社私秒移程稿立站端第等答算管箭箱粉精系素繁罄置美翅老者而聊育能膀自致色花草菜蒸行表被西要角解言起超越跟跳身迎追退送通造逾道避那部都配醒重量附限院除隆障零需面音食餐首高魔'
           '丈世乎乖五亮伸低六初十半又反另叫嘴固夫奇姿差弱往待微必忽思怪情戴扇扭抖拇拍拿挺掌推摔播朵枯柔椎歪毛沿漂熄玉界痕百皮盆眉石碑磨空突米罩考肯背胸脊脖腰臂苔落螺衣衫警距近速遍金阿陌陪骰鬼')
CHARS_SPECIAL = {'后': '後', '台': '台', '制': '制', '系': '系', '占': '佔', '冲': '衝', '干': '乾', '并': '並', '准': '准', '枢': '樞', '红': '紅', '镜': '鏡', '兴': '興', '别': '別', '却': '卻', '哔': '嗶', '园': '園', '够': '夠', '头': '頭', '帧': '幀', '惑': '惑', '灯': '燈', '睁': '睜', '组': '組', '脸': '臉', '虚': '虛', '说': '說', '读': '讀', '货': '貨', '轻': '輕', '较': '較', '难': '難', '兰': '蘭', '阳': '陽', '独': '獨', '军': '軍', '敌': '敵', '积': '積',
    '举': '舉', '侧': '側', '刚': '剛', '刹': '剎', '势': '勢', '参': '參', '叠': '疊', '叶': '葉', '叹': '嘆', '圆': '圓', '坏': '壞', '墙': '牆', '学': '學', '岁': '歲', '弯': '彎', '惊': '驚', '担': '擔', '损': '損', '摄': '攝', '摆': '擺', '旧': '舊', '条': '條', '温': '溫', '热': '熱', '盏': '盞', '离': '離', '织': '織', '绿': '綠', '肤': '膚', '衬': '襯', '讲': '講', '车': '車', '轮': '輪', '针': '針', '银': '銀', '锈': '鏽', '镯': '鐲', '闪': '閃', '闹': '鬧', '须': '須', '颗': '顆', '撑': '撐', '词': '詞'}  # these win over CHARS (准 stays in 批准)


def to_hant(s):
    for k, v in PHRASES.items():
        s = s.replace(k, v)
    return ''.join(CHARS_SPECIAL.get(c, CHARS.get(c, c)) for c in s)


ATTR = re.compile(r'(\s)data-zh(-alt|-aria|-placeholder|-content|-title)?="([^"]*)"')
OLD = re.compile(r'\sdata-zht(-alt|-aria|-placeholder|-content|-title)?="[^"]*"')


def main():
    unknown = set()
    for p in PAGES:
        f = ROOT / p
        t = f.read_bytes().decode('utf-8')  # keeps the file's own line endings
        t = OLD.sub('', t)

        def rep(m):
            val = m.group(3)
            for c in re.findall(r'[㐀-鿿]', val):
                if c not in CHARS and c not in SAME and c not in CHARS_SPECIAL:
                    unknown.add(c)
            return m.group(0) + ' data-zht' + (m.group(2) or '') + '="' + to_hant(val) + '"'

        t = ATTR.sub(rep, t)
        f.write_bytes(t.encode('utf-8'))
        print('updated', p)
    if unknown:
        print('CHECK these characters (not in the lists):', ''.join(sorted(unknown)))
        sys.exit(1)


if __name__ == '__main__':
    if len(sys.argv) > 1:
        print(to_hant(' '.join(sys.argv[1:])))
    else:
        main()
