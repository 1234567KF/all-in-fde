#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""scan_flavor.py — ai-flavor-guard 确定性词汇剂量扫描器

只做可用正则/计数判定的检查，不依赖模型自觉。与 all-in-md 的 validate_doc.py
共用约定：代码围栏内不检查；行内含 <!-- nocheck --> 跳过全部规则。

用法:
  python scan_flavor.py <文本.md> --profile <档ID> [--gate warn|error]
                        [--report findings.md] [--json findings.json]
  python scan_flavor.py --list-profiles

档 ID 与预算数值的唯一真相源是 references/contexts.md 第 3 节；
词库唯一真相源是 references/lexicon.md。改这两处时 MUST 同步本文件的
PROFILES / LEXICON，否则扫描结果与规则不一致。

退出码: 0=无 ERROR（WARN 不阻断）; 1=存在 ERROR; 2=参数/文件错误

规则清单:
  AF-01 A1 纯黑话密度超预算 / 单段堆叠      gate 控制
  AF-02 A2 语境词密度超预算 / 单段堆叠      专业档恒 WARN，其余 gate 控制
  AF-03 B  工程/数据腔密度超预算            恒 WARN（误伤术语代价高于漏检）
  AF-04 C  公文套话密度超预算               official 档恒 WARN，其余 gate 控制
  AF-05 D  空转形容词密度超预算             恒 WARN（脚本判不了背后有无事实）
  AF-06 E  连接词密度 > 8/千字              恒 WARN
  AF-07 连续 ≥3 个四字格且含 C 级词         gate 控制
  AF-08 无来源空引用（数据显示/研究表明…）  gate 控制
  AF-09 F 级元话语与自我表演                gate 控制
  AF-10 结尾升华/口号/金句                  gate 控制
  AF-11 G 级口吻与句式超预算 / 正式档 G1     gate 控制
  AF-12 同一条对举/强调句式重复 ≥3 次        gate 控制（personal/social 恒 WARN）
  AF-13 范围自辩与负向铺陈                  恒 WARN（服务读者选型还是自证尽职脚本判不了）
  AF-14 否定铺垫（立靶）：先打倒没人提的说法  gate 控制（marketing/social/personal 降 WARN）
  AF-15 夸张与绝对化修饰                    gate 控制（marketing/social/personal 降 WARN）
  AF-16 铺垫开头与同义补白（注水）           gate 控制
  AF-17 豆包体标志口癖（掰开揉碎/我太懂你了/极值排比/助手式收尾）  专业档 gate 控制；personal/social/marketing/chat 降 WARN
  （第二版豆包体调研增补见 references/doubao-style.md：G1/G2 扩词、A2 数据口径白名单、数值/指标/行内代码降噪）

设计取舍（三处刻意收窄，避免误伤正式文档）:
  1. AF-07 不查"任意连续四字格"，只查"含至少一个 AF-C 级词的连用"。
     否则"国家标准、行业标准、团体标准"这类并列规范术语会被误判。
     不含 C 级词的排比（如"创新驱动、质量为先"）交 LLM 语义层判定。
  2. AF-03 / AF-05 / AF-13 恒为 WARN：B 级在技术/标书/标准中是正当术语，
     D 级形容词有无事实支撑、范围陈述是选型信息还是自辩，都无法正则判定。
  3. AF-11 的引号内文本一律不计（转述原话、访谈、FAQ 问句不属于作者口吻）。
"""

import argparse
import json
import re
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):  # Windows GBK 控制台下保证 UTF-8 输出
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ERROR, WARN = "ERROR", "WARN"

# ── 词库（同源：references/lexicon.md）──────────────────────────────
LEXICON = {
    "A1": [
        "赋能", "抓手", "颗粒度", "打法", "组合拳", "心智", "势能", "飞轮",
        "护城河", "底层逻辑", "第一性原理", "降本增效", "精细化运营",
        "生态位", "壁垒", "水位线", "水位", "卡点", "堵点", "痛点", "痒点",
        "爆点", "基本盘", "工具箱", "路线图", "责任田", "落脚点", "着力点",
        "切入点", "突破口", "场域", "锚点", "对焦", "反哺", "穿透", "动能", "杠杆",
    ],
    "A2": [
        "闭环", "对齐", "拉通", "拉齐", "沉淀", "复用", "链路", "全链路",
        "端到端", "范式", "方法论", "体系化", "常态化", "长效化", "落盘",
        "口径", "打磨", "拆解", "收敛", "透传", "打通", "复盘", "迭代", "落地", "生态",
        # 生造的管理腔（lexicon.md 3.3）：借用别的行业的词指代文档流程
        "门控", "门禁", "台账", "核销", "漂移",
    ],
    "B": [
        "埋点", "灰度", "降级", "兜底", "熔断", "限流", "幂等", "解耦", "耦合",
        "编排", "调度", "吞吐", "时延", "可观测性", "鲁棒性", "健壮性",
        "可扩展性", "基线", "基准", "回归", "冒烟", "全量", "增量", "快照",
        "回滚", "容灾", "双活", "多活", "灾备", "数据治理", "数据资产",
        "数据血缘", "元数据", "主数据", "标签体系", "画像", "漏斗", "留存",
        "转化", "触达", "投放", "拉新", "促活", "召回",
    ],
    "C": [
        "高度重视", "深刻认识", "准确把握", "全面落实", "统筹推进", "协同发力",
        "多点发力", "精准发力", "持续发力", "久久为功", "驰而不息", "抓铁有痕",
        "踏石留印", "钉钉子精神", "下好先手棋", "打好主动仗", "守正创新",
        "问题导向", "目标导向", "结果导向", "底线思维", "系统观念", "全局视野",
        "战略高度", "政治站位", "对标对表", "压实责任", "狠抓落实", "闭环管理",
        "形成合力", "凝聚共识", "营造氛围", "树立标杆", "打造样板",
    ],
    "D": [
        "深刻", "全面", "系统", "深入", "持续", "有效", "显著", "大幅", "精准",
        "高效", "便捷", "智能", "强大", "丰富", "多元", "立体", "多维",
        "全方位", "多层次", "宽领域", "深层次", "高水平", "高质量", "高标准",
        "严要求", "新高度", "新境界", "新格局", "新篇章", "新动能", "新引擎",
        "新抓手", "新载体", "新局面",
    ],
    "E": [
        "首先", "其次", "再次", "最后", "此外", "同时", "与此同时",
        "值得注意的是", "值得一提的是", "需要指出的是", "不可否认的是",
        "毋庸置疑", "显而易见", "综上所述", "总而言之", "归根结底", "说到底",
        "换言之", "简而言之", "换句话说", "从某种意义上说", "从这个角度看",
        "由此可见", "不难看出", "某种程度上", "一定程度上", "总体而言", "概而言之",
    ],
}

# F 级元话语（同源：references/lexicon.md 第 10 节）
META_PATTERNS = [
    (r"按照?(?:你|您)提供的规则", "规则汇报"),
    (r"我(?:已严格|严格)遵循", "规则汇报"),
    (r"这次我(?:没有|没用|避免了|特意)", "规则汇报"),
    (r"以下是符合要求的版本", "规则汇报"),
    (r"我(?:做了如下|进行了如下)调整", "规则汇报"),
    # 自证清白：罗列"我没做什么"给自己背书（lexicon.md 10.1 第二类）
    (r"本次(?:全部|均|都)(?:是|为)", "自证清白"),
    (r"没有(?:调用|使用|修改|新增|删除|引入|执行)任何", "自证清白"),
    (r"未(?:做|进行|发生|引入)任何(?:多余|额外|无关|其他)", "自证清白"),
    (r"不包含任何", "自证清白"),
    (r"我(?:没有|未)(?:多想|擅自|额外|私自)", "自证清白"),
    (r"(?:没有|未)(?:任何)?(?:副作用|额外改动|无关改动)", "自证清白"),
    (r"全程(?:仅|只)(?:涉及|使用|操作)", "自证清白"),
    (r"让我先(?:分析|判断|来看|梳理)", "过程外显"),
    (r"我先(?:判断|分析|确定)", "过程外显"),
    (r"我核对了", "过程外显"),
    (r"我的(?:改写|写作|优化)思路", "过程外显"),
    (r"写作(?:的)?第一原则", "原则声明"),
    (r"好的文案应该", "原则声明"),
    (r"真正重要的是", "原则声明"),
    (r"其实(?:你|您)真正想要", "自作聪明"),
    (r"这背后的本质是", "自作聪明"),
    (r"很多人没(?:有)?意识到", "自作聪明"),
    (r"(?:你|您)可能没(?:有)?注意到", "自作聪明"),
    (r"让我帮(?:你|您)(?:翻译|理解)", "自作聪明"),
    (r"简单来说", "降维/助手腔"),
    (r"说人话", "降维/助手腔"),
    (r"小白也能", "降维/助手腔"),
    (r"(?:你|您)可以理解为", "降维/助手腔"),
    (r"希望(?:这|以上|这些)?(?:内容)?(?:对你|对您)?(?:有所)?有?帮助", "降维/助手腔"),
    (r"随时告诉我", "降维/助手腔"),
    (r"需要我继续(?:优化|改进)", "降维/助手腔"),
    (r"以上是我的回答", "降维/助手腔"),
    (r"(?:这个问题)?问得好|这是个好问题", "降维/助手腔"),
    (r"我(?:来|先)?帮(?:你|您)(?:梳理|分析|看|总结|拆解)", "降维/助手腔"),
    # 文档自述：解释写作安排、声明没写什么（lexicon.md 10.1 第七类）
    (r"(?:限于|囿于)篇幅", "文档自述"),
    (r"(?:不再|不做|不予)赘述", "文档自述"),
    (r"无需(?:赘述|多言|展开)", "文档自述"),
    (r"(?:此处|这里)(?:不再|不)展开", "文档自述"),
    (r"为避免(?:重复|歧义|累赘)[，,]?(?:本文|以下|此处)", "文档自述"),
    # 对话与邮件里的助手式收尾
    (r"如果(?:你|您)(?:还)?有(?:任何|其他|其它)?(?:问题|疑问)[^。！？\n]{0,12}(?:随时|告诉|联系|找我)", "降维/助手腔"),
    (r"(?:祝(?:你|您)(?:一切)?顺利|祝好)", "降维/助手腔"),
]

# ── G 级口吻与句式（同源：references/style.md、lexicon.md 第 11 节）─────
# 元组: (正则, 子类, 报告用标签)。子类 G1=口吻，G2=表演式对举/强调，G3=设问/假互动。
G1_PATTERNS = [
    (r"(?<![子绒毛])呢(?=[，。！？；、\s]|\Z)", "句尾语气词「呢」"),
    (r"(?<![酒网贴])吧(?=[，。！？；、\s]|\Z)", "句尾语气词「吧」"),
    (r"[啊呀啦哦噢喔嘛](?=[，。！？；、\s]|\Z)", "句尾语气词"),
    (r"哈(?=[，。！？；、\s]|\Z)", "句尾语气词「哈」"),
    (r"[！!]+", "感叹号"),
    (r"～", "波浪号"),
    (r"咱们", "称呼「咱们」"),
    (r"(?:宝子|家人们|小伙伴们|朋友们|亲爱的|亲们|姐妹们|兄弟们)", "称呼读者"),
    (r"(?:超级|简直|绝了|拿捏|yyds|保姆级|一键搞定|轻松搞定|必看|码住|安排上|上头)", "口语强化"),
    # 豆包体/假直白口癖（调研见 references/doubao-style.md；更强硬的特征另见 SIGNATURE_PATTERNS / AF-17）
    (r"掰开(?:了)?揉碎|揉碎(?:了)?再?掰开", "豆包体伪直白「掰开揉碎」"),
    (r"我太懂(?:你|您)了|太懂(?:你|您)(?:这种|的)?感觉", "假共情「我太懂你了」"),
    (r"主打(?:一个)?(?:直接|不绕弯|真实|实在|接地气|真诚|干货)", "口语强化「主打一个」"),
    (r"谁懂啊", "网络语「谁懂啊」"),
    (r"(?:哪里|哪儿)没看懂(?:随时|可以|就)?说|我再(?:直白)?简化一遍", "助手式收尾"),
]
G2_PATTERNS = [
    (r"不是[^。！？；\n]{1,40}?而是", "对举「不是…而是…」"),
    (r"与其说[^。！？；\n]{1,40}?不如说", "对举「与其说…不如说…」"),
    (r"不仅[^。！？；\n]{1,40}?更(?:是|要|加)?", "递进「不仅…更…」"),
    (r"(?:更|最)(?:重要|关键|核心)的是", "强调套句「更重要的是」"),
    (r"真正的[^，。！？\n]{1,8}(?:是|在于)", "强调套句「真正的X是」"),
    (r"(?:核心|本质)(?:就|也)?在于", "强调套句「核心在于」"),
    (r"(?:先说结论|划重点|敲黑板)", "表演式提示"),
    (r"(?:说白了|讲真|老实说|说实话)", "口语化前言"),
    (r"(?:你|我们|大家)会发现", "假互动「你会发现」"),
    (r"一个(?:很|非常)?(?:重要|关键|有意思)的(?:点|事实)(?:是|在于)", "强调套句"),
    (r"总结一下", "助手式收尾"),
    # 第二轮豆包体/AI味调研补充（references/doubao-style.md）
    (r"并非[^。！？；\n]{1,40}?而是", "对举「并非…而是…」"),
    (r"(?:不仅仅是|不仅仅|不仅)[^。！？；\n]{1,40}?而是", "对举「不仅…而是…」"),
    (r"看似[^。！？；\n]{1,24}?(?:实则|其实|实际上)", "反衬「看似…实则…」"),
    (r"表面上[^。！？；\n]{1,24}?实际上", "反衬「表面上…实际上…」"),
    (r"与其[^。！？\n]{1,24}?不如", "对举「与其…不如…」"),
    (r"这意味着", "机械总结「这意味着」"),
    (r"上一秒[^。！？\n]{1,30}?下一秒", "对切「上一秒…下一秒…」"),
    (r"(?:最(?:直白|直接|真相|不绕弯子?|扎心|硬核|干脆|不墨迹|戳痛点|不留情面|一针见血|开门见山|单刀直入|不铺垫|坦诚))(?:\s*[、，,]\s*最(?:直白|直接|真相|不绕弯子?|扎心|硬核|干脆|不墨迹|戳痛点|不留情面|一针见血|开门见山|单刀直入|不铺垫|坦诚)){1,}", "豆包体排比「最X、最Y、最Z…」"),
]
G3_PATTERNS = [
    (r"为什么[^。！？\n]{0,40}[？?]", "设问「为什么…？」"),
    (r"(?:你|您)有没有(?:想过|发现|注意到)", "假互动"),
    (r"你知道吗", "假互动"),
    (r"是不是[^。！？\n]{0,30}[？?]", "假互动「是不是…？」"),
    (r"(?:对不对|不是吗)[？?]", "假互动"),
]
G_PATTERNS = ([(p, "G1", label) for p, label in G1_PATTERNS] +
              [(p, "G2", label) for p, label in G2_PATTERNS] +
              [(p, "G3", label) for p, label in G3_PATTERNS])

# 豆包体标志性口癖（AF-17）：不按密度折算，命中即报；宽松档（personal/social/marketing/chat）降 WARN。
# 依据 research/doubao-style-20261228：极值排比“最直白、最不绕弯…”、掰开揉碎、宝子我太懂你了、
# 核心结论先放前面、主打一个、助手式收尾。具体词/句法归于 G1/G2 的口语与对举之外单列，便于硬拦截。
SIGNATURE_PATTERNS = [
    (r"掰开(?:了)?揉碎", "伪直白「掰开揉碎」"),
    (r"我太懂(?:你|您)了|太懂(?:你|您)(?:这种|的)?感觉", "假共情「我太懂你了」"),
    (r"核心结论先放前面", "表演式提示「核心结论先放前面」"),
    (r"(?:哪里|哪儿)没看懂(?:随时|可以|就)?说|我再(?:直白)?简化一遍", "助手式收尾"),
    (r"主打(?:一个)?(?:直接|不绕弯|真实|实在|接地气|真诚|干货)", "口语强化「主打一个」"),
    (r"先划重点[，,]?\s*不铺垫废话", "表演式提示「先划重点不铺垫废话」"),
    (r"最(?:直白|直接|清晰|坦诚)[^。！？\n]{0,14}?不绕弯", "伪直白「最直白…不绕弯」"),
    (r"最(?:直白|直接)[、，,\s]*(?:最)?(?:清晰|真相|坦诚|扎心)", "极值排比「最X、最Y…」"),
    (r"(?:大白话|直白)(?:地)?跟你(?:说清楚|捋清楚|讲清楚)", "伪直白「大白话跟你说清楚」"),
]

# 范围自辩与负向铺陈（AF-13，恒 WARN）
SELF_DEFENSE = [
    (r"(?:本文|本方案|本报告|本节|本章|本发明|本文件|本合同)(?:不|未)(?:涉及|包含|讨论|覆盖|展开|赘述)", "范围自辩"),
    (r"(?:不需要|无需|不必)(?:额外)?(?:任何)?(?:的)?(?:配置|安装|依赖|修改|设置)", "负向铺陈"),
    (r"(?:没有|不含)(?:任何)?(?:多余|华丽|冗长|空洞)的", "负向铺陈"),
    (r"(?:未|没有)(?:使用|引入|依赖)(?:任何)?(?:第三方|外部)", "负向铺陈"),
]

# ── 平实性（AF-14/15/16）：认不出的立靶、夸张、注水 ─────────────────
# AF-14 否定铺垫：用"不是 X"起手，X 是读者没提出、也不该被提出的说法。
# 句式结构是"立靶—打倒—立正"，信息被虚设的反面占住；正确写法是直接说正面。
LITMUS_PATTERNS = [
    (r"(?:不是|并非|绝非|不在于|不靠|不用|不依赖|并不)(?:[^。！？；\n]{0,8})?"
     r"(?:凭感觉|凭直觉|拍脑袋|靠猜|靠运气|撞运气|玄学|黑魔法|讲故事|凑数|堆参数|堆料|花架子|噱头|想当然)",
     "否定铺垫「不是凭感觉/拍脑袋」"),
    (r"(?:不是|并非|绝非)(?:[^。！？；\n]{0,10})?(?:越[^。！？；\n]{0,4}越好)",
     "否定铺垫「不是越多越好」"),
    (r"不等于(?:等于)?(?:真相|本质|一切|全部)", "否定铺垫「不等于真相」"),
]
# 句首否定 + 下一句给正面陈述 = 典型三段式，且负句里不含"而是"（含"而是"归 G2 对举）
LITMUS_OPEN = re.compile(r"^\s*(?:这|那|它|其|该)?(?:并|倒|可)?(?:不是|并非|绝非|不在于|并不)")
# 否定对象是范围/能力边界（"不是所有票种…"）属事实陈述，不判
LITMUS_BOUNDARY = re.compile(r"^\s*(?:所有|每|任何|全部|都|必然|一律|完全|一定|绝对|等于|唯一|只有)")
LITMUS_AFFIRM = re.compile(r"^\s*(?:是|在于|靠|由|按|取|用|把|只|做法是|具体是|实际是)")

# AF-15 夸张与绝对化：没有数字支撑的程度词
EXAGGERATION = [
    (r"绝不|绝对不会|绝不会", "绝对化「绝不」"),
    (r"百分之?百|100\s*%", "绝对化「百分之百」"),
    (r"一劳永逸|一步到位|一次搞定", "夸张「一劳永逸/一步到位」"),
    (r"无所不能|无处不在|包治|万能|极致", "夸张「万能/极致」"),
    (r"史上最|遥遥领先|无与伦比|全球首创|业内唯一|颠覆性|革命性|划时代|质的飞跃",
     "夸张「领先/颠覆」"),
]

# AF-16 铺垫开头与同义补白：把整段重心往后推的开场，和一句话说两遍的补白
PADDING = [
    (r"^\s*(?:在当今|在当前|如今)[^。！？\n]{0,12}(?:时代|背景下)", "铺垫开头「在当今…时代」"),
    (r"^\s*随着[^。！？\n]{0,24}(?:发展|推进|普及|提升|深入)", "铺垫开头「随着…」"),
    (r"^\s*众所周知", "铺垫开头「众所周知」"),
    (r"——(?:即|也就是|换句话说|说白了|也就是说|意味着)", "同义补白（破折号）"),
    (r"(?:也就是|换言之)(?:说)?[^。！？\n]{0,6}(?:就是|即|等于)", "同义重复"),
]

# 正式档：口吻标记命中即判（official 不在此列，按密度判）
STRICT_G1_PROFILES = {"bid", "application", "patent", "standard", "academic", "compliance"}
# 设问 ≥2 处即判的档（academic 允许研究问题，不查）
QUESTION_PROFILES = {"bid", "application", "patent", "standard", "compliance", "official"}

# 引号内是转述，不算作者口吻
QUOTED = re.compile(r"[“「『][^”」』\n]*[”」』]")


def strip_quoted(text):
    return QUOTED.sub("", text)

# 无来源空引用
CITE_PATTERN = re.compile(
    r"(数据显示|研究表明|专家指出|据统计|调查显示|有关数据|实践证明|众所周知)")
# 同段出现任一来源标记即豁免
SOURCE_MARKER = re.compile(
    r"(\d{4}\s*年|\d{1,2}\s*月|《[^》]+》|https?://|来源[:：]|编号|样本|问卷|"
    r"文献|GB[/\s]?T|ISO|IEC|第\s*\d+\s*[期卷版]|报告编号|检测编号)")

# 结尾升华
ENDING_PATTERN = re.compile(
    r"(未来可期|值得期待|拭目以待|书写新篇章|开启新征程|行稳致远|必将|势必将|"
    r"让我们|再上新台阶|迈上新台阶|注入强劲动力|奠定坚实基础)")

CJK = r"[\u4e00-\u9fff]"
FOUR_CHAR_RUN = re.compile(
    rf"(?:{CJK}{{4}}\s*[、，,]\s*){{2,}}{CJK}{{4}}")
FENCE = re.compile(r"^\s*(```|~~~)")
URL = re.compile(r"https?://\S+")
MD_SYNTAX = re.compile(r"[#>*`_|\-\[\]()!~]")
TABLE_SEP = re.compile(r"^\s*\|?[\s:\-|]+\|[\s:\-|]*$")

# 专业档：A2 有定义即保留，恒 WARN
PROFESSIONAL = {"tech", "compliance", "standard", "patent", "kb", "bid"}

# ── 预算表（同源：references/contexts.md 第 3 节）───────────────────
# None = 术语不限（不做密度阻断）；数值 = 每千字上限
PROFILES = {
    "personal":    {"A1": 0, "A2": 1,    "B": 0,    "C": 0,    "D": 1, "G": None},
    "social":      {"A1": 0, "A2": 1,    "B": 0,    "C": 0,    "D": 2, "G": None},
    "chat":        {"A1": 0, "A2": 1,    "B": 0,    "C": 0,    "D": 2, "G": 3},
    "marketing":   {"A1": 0, "A2": 2,    "B": 1,    "C": 0,    "D": 3, "G": 4},
    "report":      {"A1": 1, "A2": 3,    "B": 2,    "C": 1,    "D": 4, "G": 2},
    "bid":         {"A1": 0, "A2": 2,    "B": None, "C": 0,    "D": 3, "G": 1},
    "application": {"A1": 0, "A2": 2,    "B": None, "C": 1,    "D": 4, "G": 1},
    "patent":      {"A1": 0, "A2": 1,    "B": None, "C": 0,    "D": 2, "G": 1},
    "standard":    {"A1": 0, "A2": 1,    "B": None, "C": 0,    "D": 2, "G": 1},
    "kb":          {"A1": 0, "A2": 2,    "B": None, "C": 0,    "D": 3, "G": 2},
    "tech":        {"A1": 0, "A2": None, "B": None, "C": 0,    "D": 3, "G": 2},
    "compliance":  {"A1": 0, "A2": None, "B": None, "C": 0,    "D": 2, "G": 1},
    "academic":    {"A1": 0, "A2": 0,    "B": None, "C": 1,    "D": 4, "G": 2},
    "official":    {"A1": 0, "A2": 1,    "B": 1,    "C": None, "D": 5, "G": 1},
    "translation": None,  # 跟随源文：不做密度阻断，只查 AF-09
}

# 恒 WARN 的规则（不受 --gate 影响）
ALWAYS_WARN = {"AF-03", "AF-05", "AF-06", "AF-13"}


def count_words(text):
    """字数近似：CJK 逐字计 1，ASCII 字母数字串每串计 1。不计空白与 Markdown 记号。"""
    t = URL.sub("", text)
    cjk = len(re.findall(CJK, t))
    ascii_words = len(re.findall(r"[A-Za-z0-9]+", t))
    return cjk + ascii_words


class Doc:
    """加载行并标记代码围栏区域（围栏内一律跳过，避免示例误报）。"""

    def __init__(self, path):
        self.path = str(path)
        self.lines = Path(path).read_text(encoding="utf-8").splitlines()
        self.in_fence = []
        fence = False
        for line in self.lines:
            if FENCE.match(line):
                fence = not fence
                self.in_fence.append(True)
            else:
                self.in_fence.append(fence)
        # 显式豁免行数：输出在报告/JSON 里，便于审查者发现整段假借引用跳过
        self.nocheck_lines = sum(
            1 for i, line in enumerate(self.lines)
            if "<!-- nocheck -->" in line and not self.in_fence[i]
        )

    def checked_lines(self):
        for i, line in enumerate(self.lines):
            if self.in_fence[i]:
                continue
            if "<!-- nocheck -->" in line:
                continue
            yield i + 1, line

    def paragraphs(self):
        """返回 [(起始行号, 段落文本)]，按空行分段，跳过围栏与 nocheck 行。"""
        out, buf, start = [], [], None
        for line_no, line in self.checked_lines():
            if line.strip():
                if start is None:
                    start = line_no
                buf.append(line)
            elif buf:
                out.append((start, "\n".join(buf)))
                buf, start = [], None
        if buf:
            out.append((start, "\n".join(buf)))
        return out


class Findings:
    def __init__(self):
        self.items = []

    def add(self, rule, severity, line, message, quote=""):
        self.items.append({
            "rule": rule, "severity": severity, "line": line,
            "message": message, "quote": quote.strip()[:120],
        })

    def count(self, severity):
        return sum(1 for f in self.items if f["severity"] == severity)


# 领域短语白名单（只用于密度计数前遮罩，不改正文；避免技术术语/指标被当空转词）
D_CONTEXT_WHITELIST = [
    r"[\u4e00-\u9fa5A-Za-z0-9_]{1,16}系统",   # 具体系统名/名词短语，如「量子加密溯源系统」
    r"持续\s*\d+(?:\.\d+)?\s*(?:分钟|小时|秒|天|周|个月|年)",
    r"有效期|有效版本|现行有效|合法有效|安全有效|真实有效|同等有效",
    r"全面移交|全面覆盖|全面排查|全面检查|全面梳理|全面验收|全面测试",
    r"深入调研|深入研究|深入开展|深入实施|深入学习",
]
A1_CONTEXT_WHITELIST = [
    r"缓存穿透|内网穿透|穿透测试|穿透查询|穿透扫描",  # 安全/缓存术语，不是管理腔
]
A2_CONTEXT_WHITELIST = [
    # 统计/数据工作里的“口径”是正规术语（统计口径=统计标准；指标口径=计算规则），不按黑话计数
    r"(?:数据|统计|指标|计量|财务|业务|考核|核算|营收|费用|客户|用户)口径",
]
METRIC_OBJECT = re.compile(
    r"通过率|准确率|成功率|覆盖率|完好率|达成率|合格率|可用率|召回率|命中率|占比|完成率|恢复率"
)


def masked_for_density(text, level):
    """按级别遮罩领域术语后再计数（不修改交付文本）。"""
    if level == "D":
        for pat in D_CONTEXT_WHITELIST:
            text = re.sub(pat, " ", text)
    elif level == "A1":
        for pat in A1_CONTEXT_WHITELIST:
            text = re.sub(pat, " ", text)
    elif level == "A2":
        for pat in A2_CONTEXT_WHITELIST:
            text = re.sub(pat, " ", text)
    return text


def hit_words(text, words):
    """返回 [(词, 出现次数)]。长词优先匹配并从文本中挖掉，避免"全链路"被"链路"重复计数。"""
    hits = []
    remaining = text
    for w in sorted(words, key=len, reverse=True):
        n = remaining.count(w)
        if n:
            hits.append((w, n))
            remaining = remaining.replace(w, "\u0000" * len(w))
    return hits


def check_density(doc, profile, gate, f):
    budget = PROFILES[profile]
    paras = doc.paragraphs()
    full = "\n".join(t for _, t in paras)
    total = count_words(full)
    if total == 0:
        return total
    short = total < 300  # 短文按整篇计数，不折算

    for level, rule in (("A1", "AF-01"), ("A2", "AF-02"), ("B", "AF-03"),
                        ("C", "AF-04"), ("D", "AF-05")):
        cap = budget[level]
        if cap is None:
            continue  # 术语不限
        hits = hit_words(masked_for_density(full, level), LEXICON[level])
        n = sum(c for _, c in hits)
        density = n if short else n * 1000.0 / total
        if density > cap:
            sev = WARN if rule in ALWAYS_WARN else gate
            if rule == "AF-02" and profile in PROFESSIONAL:
                sev = WARN
            if rule == "AF-04" and profile == "official":
                sev = WARN
            detail = "、".join(f"{w}×{c}" for w, c in hits[:8])
            scope = "整篇" if short else f"{density:.1f}/千字"
            f.add(rule, sev, paras[0][0],
                  f"{level} 级超预算（{scope}，上限 {cap}）：{detail}", full[:120])

    # 单段堆叠：A1+A2 单段 ≥3 个，即使全篇未超也判超标。只报一次（首个堆叠段）。
    # 纯 A2 堆叠在专业档降为 WARN：这些词在该语境可能有定义，脚本判不了，交审查者。
    if budget["A1"] is not None or budget["A2"] is not None:
        for start, text in paras:
            a1n = sum(c for _, c in hit_words(masked_for_density(text, "A1"), LEXICON["A1"]))
            a2n = sum(c for _, c in hit_words(masked_for_density(text, "A2"), LEXICON["A2"]))
            if a1n + a2n >= 3:
                rule = "AF-01" if a1n else "AF-02"
                sev = WARN if (rule == "AF-02" and profile in PROFESSIONAL) else gate
                f.add(rule, sev, start,
                      f"单段堆叠 {a1n + a2n} 个 A1/A2 词（≥3 即超标，不论全篇密度）", text)
                break

    # AF-06 连接词密度
    e_hits = hit_words(full, LEXICON["E"])
    e_n = sum(c for _, c in e_hits)
    e_density = e_n if short else e_n * 1000.0 / total
    if e_density > 8:
        f.add("AF-06", WARN, paras[0][0],
              f"连接词 {e_density:.1f}/千字（>8）：" +
              "、".join(f"{w}×{c}" for w, c in e_hits[:8]), full[:120])
    return total


def check_four_char(doc, gate, f):
    c_set = set(LEXICON["C"])
    for start, text in doc.paragraphs():
        for m in FOUR_CHAR_RUN.finditer(text):
            run = m.group(0)
            members = re.split(r"\s*[、，,]\s*", run)
            if any(x in c_set for x in members):
                f.add("AF-07", gate, start,
                      f"连续 {len(members)} 个四字格且含公文套话", run)


def check_citation(doc, gate, f):
    for start, text in doc.paragraphs():
        m = CITE_PATTERN.search(text)
        if m and not SOURCE_MARKER.search(text):
            f.add("AF-08", gate, start,
                  f"无来源空引用「{m.group(1)}」：同段未见年月/文献号/标准号/样本等来源标记",
                  text)


def check_meta(doc, gate, f):
    seen = set()
    for line_no, line in doc.checked_lines():
        for pattern, kind in META_PATTERNS:
            m = re.search(pattern, line)
            if m and (line_no, kind) not in seen:
                seen.add((line_no, kind))
                f.add("AF-09", gate, line_no,
                      f"F 级元话语（{kind}）「{m.group(0)}」：交付正文不得谈论 AI 自己", line)


def first_line_of(doc, needle):
    """返回首个包含 needle 的行号；找不到返回 1。"""
    if needle:
        for line_no, line in doc.checked_lines():
            if needle in line:
                return line_no
    return 1


def check_style(doc, profile, gate, f):
    """AF-11：G 级口吻与句式。引号内文本不计；正式档 G1 命中即判。"""
    cap = PROFILES[profile]["G"]
    if cap is None:
        return
    full = strip_quoted("\n".join(t for _, t in doc.paragraphs()))
    # 行内代码、数值区间里的波浪号是语法/数学符号，不按口吻处理
    full = re.sub(r"`[^`\n]+`", " ", full)
    full = re.sub(r"\d[\d.]*\s*%?\s*[～~]\s*\d[\d.]*\s*%?", " ", full)
    total = count_words(full)
    if total == 0:
        return
    short = total < 300
    hits = []
    for pattern, kind, label in G_PATTERNS:
        for m in re.finditer(pattern, full):
            hits.append((kind, label, m.group(0)))

    g1 = [h for h in hits if h[0] == "G1"]
    if profile in STRICT_G1_PROFILES and g1:
        tokens = "、".join(sorted({h[2] for h in g1}))
        f.add("AF-11", gate, first_line_of(doc, g1[0][2]),
              f"正式文档出现口吻标记（{tokens}）：语气词/感叹/称呼/口语强化在正式档为 0",
              g1[0][2])

    n = len(hits)
    if n:
        density = n if short else n * 1000.0 / total
        if density > cap:
            labels = []
            for _, label, _ in hits:
                if label not in labels:
                    labels.append(label)
            scope = "整篇" if short else f"{density:.1f}/千字"
            f.add("AF-11", gate, first_line_of(doc, hits[0][2]),
                  f"G 级口吻/句式超预算（{scope}，上限 {cap}）：" + "、".join(labels[:8]),
                  hits[0][2])

    if profile in QUESTION_PROFILES:
        qmarks = re.findall(r"[？?]", full)
        if len(qmarks) >= 2:
            f.add("AF-11", gate, first_line_of(doc, "？"),
                  f"非引用问句 {len(qmarks)} 处：正式文档设问 ≥2 处即判超预算", "？")


def check_signature_style(doc, profile, gate, f):
    """AF-17：豆包体标志口癖（伪直白/假共情/极值排比/助手收尾）。专业档命中即 ERROR，宽松档降 WARN。"""
    loose = {"personal", "social", "marketing", "chat"}
    sev = WARN if profile in loose else gate
    for start, text in doc.paragraphs():
        t = strip_quoted(text)
        t = re.sub(r"`[^`\n]+`", " ", t)  # 行内代码不判口吻
        for pattern, label in SIGNATURE_PATTERNS:
            m = re.search(pattern, t)
            if m:
                f.add("AF-17", sev, start,
                      f"豆包体标志口癖：{label}。专业文本直接写结论与事实，不用伪直白、假共情或极值排比开场",
                      t)
                break


def check_template_repeat(doc, profile, gate, f):
    """AF-12：同一条对举/强调句式全文 ≥3 次即判套路。"""
    if PROFILES[profile] is None:
        return
    full = strip_quoted("\n".join(t for _, t in doc.paragraphs()))
    for pattern, label in G2_PATTERNS:
        n = len(re.findall(pattern, full))
        if n >= 3:
            sev = WARN if profile in {"personal", "social"} else gate
            m = re.search(pattern, full)
            quote = m.group(0) if m else ""
            f.add("AF-12", sev, first_line_of(doc, quote),
                  f"同一条句式重复 {n} 次：{label}", quote)


def check_self_defense(doc, f):
    """AF-13：范围自辩与负向铺陈，恒 WARN。"""
    for start, text in doc.paragraphs():
        for pattern, label in SELF_DEFENSE:
            m = re.search(pattern, text)
            if m:
                f.add("AF-13", WARN, start,
                      f"范围自辩/负向铺陈（{label}）「{m.group(0)}」：只写范围与事实，不解释没写什么",
                      text)
                break


def check_plainness(doc, profile, gate, f):
    """AF-14/15/16：否定铺垫、夸张、铺垫开头与同义补白。引号内转述不计。"""
    loose = {"personal", "social", "marketing"}  # 口语是本体，这三档降 WARN
    sev = WARN if profile in loose else gate
    for start, text in doc.paragraphs():
        t = strip_quoted(text)

        for pattern, label in LITMUS_PATTERNS:
            if re.search(pattern, t):
                f.add("AF-14", sev, start,
                      f"{label}：说 A 是 A，不先打倒一个没人提出的说法", t)
                break
        else:
            sents = [s for s in re.split(r"(?<=[。！？；])|\n", t) if s.strip()]
            for i, s in enumerate(sents[:-1]):
                if not LITMUS_OPEN.match(s) or "而是" in s:
                    continue
                if LITMUS_BOUNDARY.match(LITMUS_OPEN.sub("", s)):
                    continue  # 范围陈述："不是所有票种都能自动判真"
                if LITMUS_AFFIRM.match(sents[i + 1]):
                    f.add("AF-14", sev, start,
                          "否定铺垫（先否定后陈述）：直接写正面判断，负句删掉", t)
                    break

        for pattern, label in EXAGGERATION:
            if not re.search(pattern, t):
                continue
            # 带指标对象（通过率/准确率/覆盖率…）的百分比是实测数值，不按绝对化处理；
            # 100% 通过率（58/58）、1.4%～4.1%、if (!Pattern...) 属误报保留。
            if label == "绝对化「百分之百」" and METRIC_OBJECT.search(t):
                continue
            f.add("AF-15", sev, start, f"{label}：换成可核对的数字，或删掉", t)
            break

        for pattern, label in PADDING:
            if re.search(pattern, t):
                f.add("AF-16", gate, start, f"{label}：从事实或动作写起", t)
                break


def check_ending(doc, gate, f):
    paras = doc.paragraphs()
    for start, text in paras[-2:]:  # 只查结尾两段
        m = ENDING_PATTERN.search(text)
        if m:
            f.add("AF-10", gate, start,
                  f"结尾升华/口号「{m.group(1)}」：结尾应收在动作、事实或朴素判断", text)


def run_scan(path, profile, gate, report_paths, json_path):
    doc = Doc(path)
    f = Findings()
    total = 0
    if PROFILES[profile] is not None:
        total = check_density(doc, profile, gate, f)
        check_four_char(doc, gate, f)
        check_citation(doc, gate, f)
        check_ending(doc, gate, f)
        check_style(doc, profile, gate, f)
        check_signature_style(doc, profile, gate, f)
        check_template_repeat(doc, profile, gate, f)
        check_self_defense(doc, f)
        check_plainness(doc, profile, gate, f)
    check_meta(doc, gate, f)  # translation 档也查元话语

    errors, warns = f.count(ERROR), f.count(WARN)
    verdict = "FAIL" if errors else "PASS"
    out = [f"# 词汇剂量扫描报告 — {path}",
           f"- 预算档: {profile} | 校验级别: {gate} | 正文字数: {total} | "
           f"结论: **{verdict}**（ERROR {errors} / WARN {warns}）",
           f"- 显式豁免（<!-- nocheck -->）行数: {doc.nocheck_lines}（假借引用整段跳过请人工复核）", ""]
    if PROFILES[profile] is None:
        out.append("（translation 档：密度跟随源文，只检查 AF-09 元话语）")
        out.append("")
    by_rule = {}
    for item in f.items:
        by_rule.setdefault(item["rule"], []).append(item)
    if not f.items:
        out.append("（无发现项，全部规则通过）")
    for rule in sorted(by_rule):
        out.append(f"## {rule}")
        for item in by_rule[rule]:
            out.append(f"- [{item['severity']}] L{item['line']}: {item['message']}"
                       + (f"「{item['quote']}」" if item["quote"] else ""))
    out.append("")
    out.append("注：形容词有无事实支撑、抽象词有无具体指代、术语是否误伤、是否过度口语化、")
    out.append("    口吻是否与档位匹配、范围陈述服务读者还是自证尽职，属语义判断，")
    out.append("    须由审查者按 SKILL.md 自检清单与 references/style.md 判定，脚本不覆盖。")
    text = "\n".join(out)
    print(text)
    for p in report_paths:
        Path(p).parent.mkdir(parents=True, exist_ok=True)
        Path(p).write_text(text, encoding="utf-8")
    if json_path:
        Path(json_path).parent.mkdir(parents=True, exist_ok=True)
        Path(json_path).write_text(json.dumps(
            {"file": str(path), "profile": profile, "gate": gate,
             "word_count": total, "verdict": verdict,
             "errors": errors, "warnings": warns, "nocheck_lines": doc.nocheck_lines,
             "findings": f.items},
            ensure_ascii=False, indent=2), encoding="utf-8")
    return 1 if errors else 0


def main():
    ap = argparse.ArgumentParser(description="ai-flavor-guard deterministic vocabulary scanner")
    ap.add_argument("file", nargs="?", help="待扫描 Markdown 文件")
    ap.add_argument("--profile", default="report", choices=sorted(PROFILES),
                    help="词汇预算档（见 references/contexts.md 第 3 节）")
    ap.add_argument("--gate", default="error", choices=["warn", "error"],
                    help="阻断强度：fast 档用 warn，standard/deep 用 error")
    ap.add_argument("--report", help="将 Markdown 报告写入该文件")
    ap.add_argument("--json", help="将 JSON findings 写入该文件")
    ap.add_argument("--list-profiles", action="store_true", help="列出全部预算档后退出")
    args = ap.parse_args()

    if args.list_profiles:
        for name, b in PROFILES.items():
            if b is None:
                print(f"{name:14s} 跟随源文（只查 AF-09）")
            else:
                cells = " ".join(
                    f"{k}={'不限' if v is None else v}" for k, v in b.items())
                print(f"{name:14s} {cells}")
        return 0
    if not args.file:
        print("需要指定待扫描文件（或用 --list-profiles）", file=sys.stderr)
        return 2
    gate = WARN if args.gate == "warn" else ERROR
    try:
        return run_scan(args.file, args.profile, gate,
                        [args.report] if args.report else [], args.json)
    except FileNotFoundError as e:
        print(f"文件不存在: {e}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())