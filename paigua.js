// ============================================================
//  六爻排卦引擎 (paigua.js)
//  完整排盘：纳甲 → 六亲 → 世应 → 六神 → 旺衰 → 空破 → 动变 → 伏神
//  术语与规则均依传统六爻（京房纳甲法）体系。
// ============================================================

// 统一取用数据库（浏览器与 Node 均可运行）
const PAIGUA_DB = (typeof hexagramDatabase !== 'undefined') ? hexagramDatabase
          : ((typeof globalThis !== 'undefined' && globalThis.hexagramDatabase) ? globalThis.hexagramDatabase : {});

class PaiguaEngine {
    constructor() {
        // 爻位名称
        this.positionNames = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'];

        // 爻象名称
        this.yaoNames = { 6: '老阴', 7: '少阳', 8: '少阴', 9: '老阳' };

        // 六亲释义
        this.liuQinMeanings = {
            '父母': '主长辈、文书、契约、学业、车船、房屋、保险',
            '兄弟': '主同辈、朋友、竞争、劫财、阻隔、破财',
            '子孙': '主晚辈、福神、医药、平安、快乐、解忧',
            '妻财': '主钱财、货物、妻妾、实利、实物',
            '官鬼': '主官职、疾病、丈夫、忧患、官非、鬼祟'
        };

        // 六神释义
        this.liuShenMeanings = {
            '青龙': '主喜庆、财喜、婚姻、正财、酒色',
            '朱雀': '主口舌、文书、信息、官非、惊恐',
            '勾陈': '主田土、房产、牵连、迟滞、旧事',
            '螣蛇': '主虚惊、怪异、缠绕、变化、忧疑',
            '白虎': '主血光、丧事、伤病、刚猛、路途',
            '玄武': '主盗贼、阴私、暧昧、欺骗、暗昧'
        };

        // 六神吉凶倾向（用于旺衰评分）
        this.liuShenScores = {
            '青龙': 2, '朱雀': 0, '勾陈': -1, '螣蛇': -1, '白虎': -2, '玄武': -1
        };

        // 卦宫五行
        this.guaWuXing = { 乾: '金', 兑: '金', 离: '火', 震: '木', 巽: '木', 坎: '水', 艮: '土', 坤: '土' };
    }

    // ==========================================================
    //  主入口
    // ==========================================================

    /**
     * 生成完整排卦结果
     * @param {object} hexagram 卦象对象
     * @param {Date}   [date]   起卦时刻（缺省取当前时间）
     * @returns {object} 排卦结果
     */
    generatePaigua(hexagram, date) {
        if (!hexagram || !hexagram.benGua) {
            console.error('卦象数据不完整，无法排卦');
            return this.createEmptyResult();
        }

        const guaData = this.getGuaData(hexagram);
        if (!guaData) return this.createEmptyResult();

        // 1. 时间信息（日干支 / 月建 / 旬空 / 时辰）
        const dateInfo = this.getDateInfo(date || new Date());

        // 2. 六神顺序（依日干起例）
        const liuShenOrder = PAIGUA_DB.getLiuShenOrder(dateInfo.tianGan);

        // 3. 基础结果
        const result = {
            guaInfo: guaData,
            dateInfo: dateInfo,
            tianGan: dateInfo.tianGan,
            liuShenOrder: liuShenOrder,
            changingYaos: hexagram.changingYaos || [],
            yaoData: [],
            shiYing: { shi: guaData.shiWei, ying: guaData.yingWei },
            bianGuaInfo: hexagram.bianGua ? hexagram.bianGua : null,
            fuShen: [],
            summary: {}
        };

        // 4. 逐爻排盘
        this.generateYaoData(result, hexagram, guaData);

        // 5. 伏神（用神不上卦时取伏）
        this.generateFuShen(result, hexagram, guaData);

        // 6. 卦象总体统计
        this.generateSummary(result);

        return result;
    }

    /**
     * 获取卦象数据
     */
    getGuaData(hexagram) {
        const benGua = hexagram.benGua;
        let guaData = null;

        if (benGua.name && benGua.name !== '未知卦' && benGua.number) {
            for (const [binary, data] of Object.entries(PAIGUA_DB.guaGongData)) {
                if (data.name === benGua.name) {
                    guaData = { ...data, binary };
                    break;
                }
            }
        }
        if (!guaData && benGua.binaryStr) {
            guaData = PAIGUA_DB.findHexagramByBinary(benGua.binaryStr);
        }
        if (!guaData) {
            guaData = {
                name: benGua.name || '未知卦', number: 0,
                guaGong: benGua.shangGua || '乾',
                shiWei: 1, yingWei: 4, wuXing: this.guaWuXing[benGua.shangGua] || '金'
            };
        }
        return guaData;
    }

    // ==========================================================
    //  时间信息
    // ==========================================================

    /**
     * 取得排盘时间信息
     */
    getDateInfo(date) {
        if (typeof GanZhiEngine !== 'undefined' && GanZhiEngine) {
            const info = GanZhiEngine.getDateInfo(date);
            // 防御：确保日辰五行等关键字段齐备，缺失则按地支反查补全
            if (info && !info.riWuXing && info.riChen) {
                info.riWuXing = PAIGUA_DB.diZhiWuXing[info.riChen];
            }
            return info;
        }
        // 降级：极简实现
        return {
            tianGan: '甲', riChen: '子', yueJian: '寅',
            yueWuXing: '木', riWuXing: '水',
            xunKong: ['戌', '亥'], xunKongText: '戌亥',
            yueBreak: '申', shiGanZhi: '甲子',
            shiChenName: '子时', shiChenRange: '23:00 - 01:00',
            yueJianName: '立春', date: date
        };
    }

    // ==========================================================
    //  逐爻排盘
    // ==========================================================

    /**
     * 生成每一爻的完整数据
     */
    generateYaoData(result, hexagram, guaData) {
        const benGuaBinary = hexagram.benGua.binary;
        const changingYaos = result.changingYaos;
        const shiWei = result.shiYing.shi;
        const yingWei = result.shiYing.ying;
        const liuShenOrder = result.liuShenOrder;
        const dateInfo = result.dateInfo;

        // 变卦数据（用于化神判断）
        const bianGua = result.bianGuaInfo;

        for (let i = 0; i < 6; i++) {
            const position = i + 1;              // 1=初爻 … 6=上爻
            const isNeiGua = i < 3;              // 内卦（下卦）
            const isYang = benGuaBinary[i] === 1;
            const isChanging = changingYaos.includes(position);

            // 纳甲地支
            // 传统纳甲法：内卦（下卦）纳下卦之甲，外卦（上卦）纳上卦之甲，
            // 六亲则依卦宫五行而定。二者不可混同。
            const yaoIndexInGua = isNeiGua ? i : i - 3;
            const naJiaGua = isNeiGua ? hexagram.benGua.xiaGua : hexagram.benGua.shangGua;
            const dizhi = PAIGUA_DB.getNaJiaDiZhi(naJiaGua, isNeiGua, yaoIndexInGua);
            const diZhiChar = dizhi.length > 1 ? dizhi.charAt(1) : dizhi.charAt(0);
            const tianGanChar = dizhi.length > 1 ? dizhi.charAt(0) : '';
            const diZhiWuXing = PAIGUA_DB.diZhiWuXing[diZhiChar];

            // 六亲
            const liuQin = PAIGUA_DB.getLiuQinRelation(guaData.wuXing, diZhiWuXing);

            // 世应
            let shiYing = '';
            if (position === shiWei) shiYing = '世';
            else if (position === yingWei) shiYing = '应';

            // 六神
            const liuShen = liuShenOrder[i % 6];

            // 爻象
            const symbol = this.getYaoSymbol(isYang, isChanging);
            const yaoValue = isChanging ? (isYang ? 9 : 6) : (isYang ? 7 : 8);

            // 旺衰
            const wangShuai = this.analyzeWangShuai(diZhiWuXing, dateInfo);

            // 空破墓绝
            const kongPo = this.analyzeKongPo(diZhiChar, dateInfo);
            const muJue = this.analyzeMuJue(diZhiChar, dateInfo);
            const jinTui = this.analyzeJinTui(diZhiChar, dateInfo);

            // 动爻变化（化神）
            let bianHua = null;
            if (isChanging && bianGua && bianGua.binary) {
                bianHua = this.getBianHua(guaData, isNeiGua, yaoIndexInGua, bianGua, dateInfo);
            }

            // 暗动（静爻被日辰冲）
            const anDong = !isChanging && dateInfo.riChen === PAIGUA_DB.diZhiLiuChong[diZhiChar]
                ? { reason: '静爻受日辰冲', zhi: diZhiChar } : null;

            // 爻的强弱评分
            const strength = this.calculateYaoStrength({ wangShuai, isChanging, shiYing, liuShen, kongPo, muJue, bianHua, anDong });

            result.yaoData.push({
                position: position,
                positionName: this.positionNames[position - 1],
                isYang: isYang,
                isYin: !isYang,
                isChanging: isChanging,
                isNeiGua: isNeiGua,
                yaoValue: yaoValue,
                symbol: symbol,
                tianGan: tianGanChar,
                dizhi: dizhi,
                diZhiChar: diZhiChar,
                diZhiWuXing: diZhiWuXing,
                liuQin: liuQin,
                liuQinMeaning: this.liuQinMeanings[liuQin] || '',
                shiYing: shiYing,
                liuShen: liuShen,
                liuShenMeaning: this.liuShenMeanings[liuShen] || '',
                wangShuai: wangShuai,
                kongPo: kongPo,
                muJue: muJue,
                jinTui: jinTui,
                bianHua: bianHua,
                anDong: anDong,
                strength: strength
            });
        }
    }

    // ==========================================================
    //  旺衰
    // ==========================================================

    /**
     * 分析爻的旺衰（月建 + 日辰）
     * 传统旺相休囚死：
     *   同我者旺、我生者相、生我者休、我克者死、克我者囚
     */
    analyzeWangShuai(yaoWuXing, dateInfo) {
        const yueState = PAIGUA_DB.getWuXingState
            ? PAIGUA_DB.getWuXingState(yaoWuXing, dateInfo.yueWuXing)
            : this.getWuXingState(yaoWuXing, dateInfo.yueWuXing);
        const riState = this.getWuXingState(yaoWuXing, dateInfo.riWuXing);

        // 判旺衰等级
        let grade, gradeText;
        const strong = (s) => s === '旺' || s === '相';
        const weak = (s) => s === '死' || s === '囚';

        if (strong(yueState) && strong(riState)) { grade = '极旺'; gradeText = '月日皆扶，旺极有力'; }
        else if (strong(yueState) && !weak(riState)) { grade = '旺'; gradeText = '月建当令，得月令之力'; }
        else if (!weak(yueState) && strong(riState)) { grade = '旺'; gradeText = '日辰生扶，得日辰之力'; }
        else if (weak(yueState) && weak(riState)) { grade = '极衰'; gradeText = '月日俱克，衰弱无力'; }
        else if (weak(yueState)) { grade = '衰'; gradeText = '月建不扶，日辰亦不济'; }
        else if (weak(riState)) { grade = '衰'; gradeText = '日辰冲克，稍受损伤'; }
        else { grade = '平'; gradeText = '月日平平，得中'; }

        return {
            yueJian: dateInfo.yueJian,
            yueWuXing: dateInfo.yueWuXing,
            yueState: yueState,
            riChen: dateInfo.riChen,
            riWuXing: dateInfo.riWuXing,
            riState: riState,
            overall: grade,
            overallText: gradeText,
            // 得分：旺相为强
            score: (strong(yueState) ? 3 : weak(yueState) ? -3 : 0)
                + (strong(riState) ? 3 : weak(riState) ? -3 : 0)
        };
    }

    /**
     * 五行旺相休囚死
     */
    getWuXingState(element, target) {
        if (!element || !target) return '平';
        if (element === target) return '旺';
        const sheng = { '金': '水', '水': '木', '木': '火', '火': '土', '土': '金' };
        const ke = { '金': '木', '木': '土', '土': '水', '水': '火', '火': '金' };
        if (sheng[element] === target) return '相';   // 我生者相
        if (ke[element] === target) return '死';       // 我克者死
        if (sheng[target] === element) return '休';   // 生我者休
        if (ke[target] === element) return '囚';       // 克我者囚
        return '平';
    }

    // ==========================================================
    //  空 / 破 / 墓 / 绝 / 进退
    // ==========================================================

    /**
     * 判断旬空、月破
     */
    analyzeKongPo(diZhiChar, dateInfo) {
        const kong = (dateInfo.xunKong || []).includes(diZhiChar);
        const po = dateInfo.yueBreak === diZhiChar;
        return {
            isKong: kong,
            isPo: po,
            kongText: kong ? '旬空' : '',
            poText: po ? '月破' : '',
            // 空破同时：静则无力，动则冲实
            note: kong && po ? '空破并见' : (kong ? '逢旬空' : (po ? '逢月破' : ''))
        };
    }

    /**
     * 判断入墓、绝地
     * 四墓：辰戌丑未（库墓）；绝地：依纳音地支诀
     */
    analyzeMuJue(diZhiChar, dateInfo) {
        // 四墓库：辰、戌、丑、未
        const muZi = ['辰', '戌', '丑', '未'];
        // 绝地（以日干五行与地支五行关系论，取简化通例：子午卯酉为绝，乾坤艮巽墓）
        const muMap = {
            '辰': '辰为水库', '戌': '戌为火库', '丑': '丑为金库', '未': '未为木库'
        };
        const isMu = muZi.includes(diZhiChar);

        // 绝地：日辰与爻支相冲且爻为阴，或按「绝地逢冲」通例
        // 此处取：爻支与月建/日辰构成六冲且爻支五行被克 → 视为「绝」
        const chongWithRi = PAIGUA_DB.diZhiLiuChong[diZhiChar] === dateInfo.riChen;

        return {
            isMu: isMu,
            muText: isMu ? (muMap[diZhiChar] || '') : '',
            isJue: chongWithRi && isMu,   // 动爻入墓又逢冲，墓冲开
            note: isMu ? '爻入四墓，须待冲开' : ''
        };
    }

    /**
     * 判断进神、退神
     * 进神：亥→子、寅→卯、巳→午、未→申、丑→辰、辰→未、申→酉、戌→寅
     * 退神：子→亥、卯→寅、午→巳、申→未、辰→丑、未→辰、酉→申、寅→戌
     */
    analyzeJinTui(diZhiChar, dateInfo) {
        const jinMap = { '亥': '子', '寅': '卯', '巳': '午', '未': '申', '丑': '辰', '辰': '未', '申': '酉', '戌': '寅' };
        const tuiMap = { '子': '亥', '卯': '寅', '午': '巳', '申': '未', '辰': '丑', '未': '辰', '酉': '申', '寅': '戌' };
        return {
            jinTarget: jinMap[diZhiChar] || null,
            tuiTarget: tuiMap[diZhiChar] || null,
            note: jinMap[diZhiChar] ? '有进神之地' : (tuiMap[diZhiChar] ? '有退神之地' : '')
        };
    }

    /**
     * 动爻变化（化神）
     * 变卦的纳甲同样按「变卦自身的上下卦」装卦
     * @returns {object} 变化后的六亲、五行、旺衰等
     */
    getBianHua(guaData, isNeiGua, yaoIndexInGua, bianGua, dateInfo) {
        // 变卦的纳甲：用变卦自身的上下卦
        const bianGuaData = PAIGUA_DB.findHexagramByBinary(bianGua.binaryStr);
        if (!bianGuaData) return null;

        const bianXia = PAIGUA_DB.bagua[bianGua.binaryStr.slice(0, 3)]?.name;
        const bianShang = PAIGUA_DB.bagua[bianGua.binaryStr.slice(3, 6)]?.name;
        const naJiaGua = isNeiGua ? bianXia : bianShang;
        if (!naJiaGua) return null;

        const dizhi = PAIGUA_DB.getNaJiaDiZhi(naJiaGua, isNeiGua, yaoIndexInGua);
        const diZhiChar = dizhi.length > 1 ? dizhi.charAt(1) : dizhi.charAt(0);
        const diZhiWuXing = PAIGUA_DB.diZhiWuXing[diZhiChar];
        // 六亲依「变卦所属卦宫」之五行而定
        const bianGong = bianGuaData.guaGong || bianShang;
        const bianWuXing = this.guaWuXing[bianGong] || '金';
        const liuQin = PAIGUA_DB.getLiuQinRelation(bianWuXing, diZhiWuXing);
        const wangShuai = this.analyzeWangShuai(diZhiWuXing, dateInfo);
        const kongPo = this.analyzeKongPo(diZhiChar, dateInfo);

        return {
            dizhi: dizhi,
            diZhiChar: diZhiChar,
            diZhiWuXing: diZhiWuXing,
            liuQin: liuQin,
            liuQinMeaning: this.liuQinMeanings[liuQin] || '',
            wangShuai: wangShuai,
            kongPo: kongPo,
            guaGong: bianGong,
            wuXing: bianWuXing,
            huiTou: null   // 由调用方结合原爻填写
        };
    }

    // ==========================================================
    //  伏神
    // ==========================================================

    /**
     * 伏神：卦中六亲不全时，缺失之六亲藏于本宫首卦对应爻位之下
     * 伏神取自本宫首卦（八纯卦）的纳甲，六亲依本卦卦宫五行而定。
     */
    generateFuShen(result, hexagram, guaData) {
        const yaos = result.yaoData;
        const present = new Set(yaos.map(y => y.liuQin));
        const need = ['父母', '兄弟', '子孙', '妻财', '官鬼'].filter(q => !present.has(q));
        if (need.length === 0) return;

        // 本宫首卦（八纯卦）作为伏神载体
        const palacePure = this.getPalacePureHexagram(guaData.guaGong);
        if (!palacePure) return;

        // 本宫首卦的上下卦（八纯卦上下同卦）
        const pureBin = String(palacePure.binary);
        const pureXia = PAIGUA_DB.bagua[pureBin.slice(0, 3)]?.name;
        const pureShang = PAIGUA_DB.bagua[pureBin.slice(3, 6)]?.name;

        for (const q of need) {
            for (let i = 0; i < 6; i++) {
                const isNei = i < 3;
                const idx = isNei ? i : i - 3;
                const naJiaGua = isNei ? pureXia : pureShang;
                if (!naJiaGua) continue;
                const dz = PAIGUA_DB.getNaJiaDiZhi(naJiaGua, isNei, idx);
                const zhi = dz.length > 1 ? dz.charAt(1) : dz.charAt(0);
                const wx = PAIGUA_DB.diZhiWuXing[zhi];
                // 六亲按本卦卦宫五行论
                const lq = PAIGUA_DB.getLiuQinRelation(guaData.wuXing, wx);
                if (lq !== q) continue;

                const wangShuai = this.analyzeWangShuai(wx, result.dateInfo);
                const kongPo = this.analyzeKongPo(zhi, result.dateInfo);
                const feiShen = yaos[i];

                result.fuShen.push({
                    liuQin: q,
                    liuQinMeaning: this.liuQinMeanings[q] || '',
                    position: i + 1,
                    positionName: this.positionNames[i],
                    dizhi: dz,
                    diZhiChar: zhi,
                    diZhiWuXing: wx,
                    wangShuai: wangShuai,
                    kongPo: kongPo,
                    feiShenPosition: i + 1,
                    feiShenDizhi: feiShen.dizhi,
                    feiShenLiuQin: feiShen.liuQin,
                    feiShenLiuShen: feiShen.liuShen,
                    status: this.getFuShenStatus(q, feiShen, wx, kongPo, result.dateInfo)
                });
                break;
            }
        }
    }

    /**
     * 判断伏神能否「出现」（得日辰月建之生扶、飞神不克等）
     */
    getFuShenStatus(liuQin, feiShen, fuWuXing, kongPo, dateInfo) {
        const reasons = [];
        let status = '伏';
        if (kongPo.isKong) reasons.push('伏神逢旬空，暂时潜伏');
        // 飞神克伏神：难出
        const feiWx = feiShen.diZhiWuXing;
        const keMap = { '金': '木', '木': '土', '土': '水', '水': '火', '火': '金' };
        const shengMap = { '金': '水', '水': '木', '木': '火', '火': '土', '土': '金' };
        if (keMap[feiWx] === fuWuXing) { reasons.push('飞神克伏神，伏而不出'); status = '难出'; }
        else if (shengMap[fuWuXing] === feiWx) { reasons.push('伏神克飞神，有「飞来克伏」之象，凶'); status = '克飞'; }
        else if (shengMap[feiWx] === fuWuXing) { reasons.push('飞神生伏神，易于出现'); status = '易出'; }
        else { reasons.push('飞伏比和，伏神得位'); status = '有气'; }
        return { status: status, reasons: reasons };
    }

    /**
     * 取得卦宫首卦（八纯卦）的数据
     */
    getPalacePureHexagram(guaGong) {
        for (const [binary, data] of Object.entries(PAIGUA_DB.guaGongData)) {
            if (data.guaGong === guaGong && data.guaType === '本') {
                return { ...data, binary };
            }
        }
        return null;
    }

    // ==========================================================
    //  强度评分
    // ==========================================================

    /**
     * 计算爻的综合强度（0-10）
     */
    calculateYaoStrength(yao) {
        let score = 0;
        score += yao.wangShuai.score;                       // -6 ~ +6
        if (yao.isChanging) score += 1;                      // 动爻有力
        if (yao.shiYing === '世') score += 1;                // 世爻得位
        if (yao.shiYing === '应') score += 0.5;
        score += this.liuShenScores[yao.liuShen] || 0;       // 六神吉凶 -2 ~ +2
        if (yao.kongPo.isKong) score -= 2;
        if (yao.kongPo.isPo) score -= 2;
        if (yao.anDong) score -= 0.5;
        return Math.max(0, Math.min(10, score));
    }

    // ==========================================================
    //  汇总
    // ==========================================================

    /**
     * 生成卦象总体统计
     */
    generateSummary(result) {
        const yaos = result.yaoData;

        // 五行分布
        const wuXingCount = { 金: 0, 木: 0, 水: 0, 火: 0, 土: 0 };
        yaos.forEach(y => { if (wuXingCount.hasOwnProperty(y.diZhiWuXing)) wuXingCount[y.diZhiWuXing]++; });

        // 六亲分布
        const liuQinCount = { 父母: 0, 兄弟: 0, 子孙: 0, 妻财: 0, 官鬼: 0 };
        yaos.forEach(y => { if (liuQinCount.hasOwnProperty(y.liuQin)) liuQinCount[y.liuQin]++; });

        // 世应
        const shiYao = yaos.find(y => y.shiYing === '世');
        const yingYao = yaos.find(y => y.shiYing === '应');

        // 动爻
        const changing = yaos.filter(y => y.isChanging);
        const anDongList = yaos.filter(y => y.anDong);

        // 空破
        const kongList = yaos.filter(y => y.kongPo.isKong);
        const poList = yaos.filter(y => y.kongPo.isPo);

        result.summary = {
            wuXingCount: wuXingCount,
            liuQinCount: liuQinCount,
            shiYao: shiYao || null,
            yingYao: yingYao || null,
            changingList: changing,
            changingCount: changing.length,
            anDongList: anDongList,
            kongList: kongList,
            poList: poList,
            isJingGua: changing.length === 0,
            // 卦气强弱
            qiStrength: this.getQiStrength(result)
        };
    }

    /**
     * 判断卦气整体强弱
     */
    getQiStrength(result) {
        const yaos = result.yaoData;
        const shi = yaos.find(y => y.shiYing === '世');
        if (!shi) return { level: '平', text: '世爻不明' };

        const score = yaos.reduce((s, y) => s + y.strength, 0) / 6;
        if (score >= 6.5) return { level: '旺', text: '卦气整体强旺，事体多顺' };
        if (score >= 5) return { level: '偏旺', text: '卦气中平偏强，尚可有为' };
        if (score >= 3.5) return { level: '平', text: '卦气平和，事体平常' };
        if (score >= 2) return { level: '偏衰', text: '卦气偏弱，宜守不宜进' };
        return { level: '衰', text: '卦气衰弱，事多阻滞' };
    }

    // ==========================================================
    //  工具
    // ==========================================================

    getPositionName(position) {
        return this.positionNames[position - 1] || '';
    }

    getYaoSymbol(isYang, isChanging) {
        if (isChanging) return isYang ? '老阳 ⚊' : '老阴 ⚋';
        return isYang ? '少阳 ⚊' : '少阴 ⚋';
    }

    /**
     * 创建空结果（异常时返回）
     */
    createEmptyResult() {
        return {
            guaInfo: { name: '未知卦', number: 0, guaGong: '乾', shiWei: 1, yingWei: 4, wuXing: '金' },
            dateInfo: { yueJian: '寅', riChen: '子', yueWuXing: '木', riWuXing: '水', tianGan: '甲', xunKong: ['戌', '亥'] },
            tianGan: '甲',
            liuShenOrder: ['青龙', '朱雀', '勾陈', '螣蛇', '白虎', '玄武'],
            changingYaos: [], yaoData: [], fuShen: [],
            shiYing: { shi: 1, ying: 4 }, summary: {}
        };
    }
}

// 创建全局实例
const paiguaEngine = new PaiguaEngine();

if (typeof module !== 'undefined' && module.exports) {
    module.exports = paiguaEngine;
} else if (typeof window !== 'undefined') {
    window.paiguaEngine = paiguaEngine;
}
