// ============================================================
//  六爻解卦引擎 (jiegua.js)
//  依传统六爻断卦法逐层分析：
//   用神 → 原神/忌神/仇神 → 旺衰 → 空破 → 动爻 → 世应 → 伏神
//   → 变爻回头生克 → 进退神 → 三合局 → 应期推算 → 综合断语
//
//  【断语原则】
//   一、每一层分析都必须「据事而言」：结论由本卦实际排盘数据推出，
//       不作笼统套语；同一段分析在不同卦中必有不同结论。
//   二、每一层分析末尾附「结论」，并注明依据出处 —— 或经典原著，
//       或名家注解（《增删卜易》野鹤老人、《卜筮正宗》王洪绪、
//       《黄金策》刘基并王洪绪注等）。引文见 classics.js。
// ============================================================

// 统一取用数据库（浏览器与 Node 均可运行）
const JIEGUA_DB = (typeof hexagramDatabase !== 'undefined') ? hexagramDatabase
          : ((typeof globalThis !== 'undefined' && globalThis.hexagramDatabase) ? globalThis.hexagramDatabase : {});

// 统一取用典籍引证库
const JIEGUA_CLASSICS = (typeof ClassicsDB !== 'undefined') ? ClassicsDB
          : ((typeof globalThis !== 'undefined' && globalThis.ClassicsDB) ? globalThis.ClassicsDB : null);

class JieGuaEngine {
    constructor() {
        // 问事类型 → 用神
        // 说明：同一问事因求测者身份不同，用神亦异（如男测婚以妻财、女测婚以官鬼）
        this.yongShenMap = {
            'wealth': { yong: '妻财', desc: '问钱财货利，以妻财爻为用神' },
            'career': { yong: '官鬼', desc: '问功名事业，以官鬼爻为用神' },
            'relationship': { yong: '妻财', desc: '男问妻女以妻财爻为用神，女问夫君以官鬼爻为用神' },
            'health': { yong: '官鬼', desc: '问疾病灾厄，以官鬼爻为用神（子孙为医药）' },
            'exam': { yong: '父母', desc: '问文书考试，以父母爻为用神' },
            'house': { yong: '父母', desc: '问房产宅舍，以父母爻为用神' },
            'travel': { yong: '父母', desc: '问出行远游，以父母爻（车船）为用神' },
            'children': { yong: '子孙', desc: '问子女晚辈，以子孙爻为用神' },
            'siblings': { yong: '兄弟', desc: '问兄弟朋友，以兄弟爻为用神' },
            'legal': { yong: '官鬼', desc: '问官非诉讼，以官鬼爻为用神（父母为文书）' },
            'lost': { yong: '妻财', desc: '问失物寻人，以妻财爻为用神' },
            'others': { yong: '应爻', desc: '问其他事项，以应爻为用神' }
        };

        // 五行生克
        this.SHENG = { '金': '水', '水': '木', '木': '火', '火': '土', '土': '金' };
        this.KE = { '金': '木', '木': '土', '土': '水', '水': '火', '火': '金' };

        // 六神释义（辅断用，不据以独断吉凶）
        this.liuShenMeanings = {
            '青龙': '主喜庆、财喜、婚姻、正财、酒色',
            '朱雀': '主口舌、文书、信息、官非、惊恐',
            '勾陈': '主田土、房产、牵连、迟滞、旧事',
            '螣蛇': '主虚惊、怪异、缠绕、变化、忧疑',
            '白虎': '主血光、丧事、伤病、刚猛、路途',
            '玄武': '主盗贼、阴私、暧昧、欺骗、暗昧'
        };

        // 六亲释义
        this.liuQinMeanings = {
            '父母': '主长辈、文书、契约、学业、车船、房屋、保险',
            '兄弟': '主同辈、朋友、竞争、劫财、阻隔、破财',
            '子孙': '主晚辈、福神、医药、平安、快乐、解忧',
            '妻财': '主钱财、货物、妻妾、实利、实物',
            '官鬼': '主官职、疾病、丈夫、忧患、官非、鬼祟'
        };

        // 爻位所主
        this.positionMeanings = {
            1: '主初爻：事之始、基础、宅舍地基、足',
            2: '主二爻：主宅舍、内人、中间人、妻位',
            3: '主三爻：主门户、腰腿、兄弟、外人',
            4: '主四爻：主门户外、心胸、大门',
            5: '主五爻：主君位、道路、官职、长辈',
            6: '主上爻：主宗庙、祖先、墙宇、头面'
        };

        // 各问事类型的断语要点（皆据本卦数据判定，见 generateVerdict）
        this.questionGuides = {
            'wealth': {
                title: '财运',
                good: ['财爻旺相有气，且得日月生扶', '妻财持世或财爻动而生世', '财爻旺而不空破'],
                bad: ['财爻休囚受克', '财爻逢旬空（虚而不实）', '财爻逢月破（破财）', '兄爻旺动克财（破财、竞争）'],
                extra: '兄弟为劫财之神，子孙为生财之神。子孙旺动生财则财源茂盛；兄弟旺动则争夺破耗。'
            },
            'career': {
                title: '事业功名',
                good: ['官鬼旺相有气', '官鬼持世或官爻动而生世', '父母爻旺相生官鬼（有名文书）'],
                bad: ['官鬼休囚受克', '官鬼逢空破', '子孙旺动克官鬼（功名忌子孙，主降职、失业）'],
                extra: '官鬼为官职、丈夫、疾病；父母为文书印信，得父母生官则利功名。子孙克官鬼，主官非不遂、职务有失。'
            },
            'relationship': {
                title: '感情婚姻',
                good: ['用神旺相，双方有情', '用神与世爻相生相合', '世应相生，主两情相悦'],
                bad: ['用神休囚或逢空破', '用神被克，主情缘有阻', '世应相冲，主聚少离多', '出现第三方（六亲为忌）'],
                extra: '男占以妻财为用神，女占以官鬼为用神。应爻为对方，世爻为求测者。世应相生相克定亲疏，应爻动主对方主动。'
            },
            'health': {
                title: '健康疾病',
                good: ['子孙旺相得位，医药有效', '官鬼休囚，病情轻浅'],
                bad: ['官鬼旺相克身，病情沉重', '官鬼逢空（有疾难愈）或逢墓（病势缠绵）', '用神临死绝之地'],
                extra: '子孙为医药福神，子孙旺则病可去；官鬼为病，旺则病重、休则病轻。世爻为求测者本身。'
            },
            'exam': {
                title: '考试学业',
                good: ['父母爻旺相，官鬼有气', '父母爻持世或发动', '世爻旺相，状态佳'],
                bad: ['父母爻休囚受克', '父母逢空破', '官鬼旺动克世（有压力）'],
                extra: '父母为试卷、文书、成绩；官鬼为考官、压力、竞争。官鬼克世者，竞争激烈易生波折。'
            },
            'house': {
                title: '房产宅舍',
                good: ['父母爻旺相，二爻得地', '父母动而生世'],
                bad: ['父母爻空破', '二爻（宅位）受克'],
                extra: '父母主宅舍车辆，二爻为宅之本体。二爻得地安静，父母旺相，主宅第安稳。'
            },
            'travel': {
                title: '出行远游',
                good: ['父母爻旺相，世爻有气', '驿马旺动'],
                bad: ['世爻空破', '父母爻休囚', '玄武白虎临世主路途不宁'],
                extra: '父母主车船道路，驿马主远行变动。玄武临世或主盗贼，白虎临世或主道路之险。'
            },
            'children': {
                title: '子女晚辈',
                good: ['子孙爻旺相', '子孙持世或发动'],
                bad: ['子孙逢空破', '子孙休囚'],
                extra: '子孙为子女福神，旺相主得子、子女顺遂。官鬼旺动克子孙，主子女有灾或学业有忧。'
            },
            'siblings': {
                title: '兄弟朋友',
                good: ['兄弟爻旺相'],
                bad: ['兄弟逢空破', '兄弟休囚'],
                extra: '兄弟主同辈朋友、竞争者。兄弟旺动，主有同辈相助或相争。'
            },
            'legal': {
                title: '官非诉讼',
                good: ['官鬼休囚，父母旺相（文书有力）', '世爻旺相不被官鬼克'],
                bad: ['官鬼旺相克世', '世爻休囚', '朱雀临世主口舌是非'],
                extra: '官鬼为官方对头，父母为状纸文书。官鬼旺而克世者，官讼不利；父母旺相者，文书得力。'
            },
            'lost': {
                title: '失物寻人',
                good: ['妻财旺相，财爻发动'],
                bad: ['妻财逢空破', '财爻被冲散'],
                extra: '妻财为失物本体，财爻旺相不空者，物可寻回。玄武临财爻，主失于阴私之处。'
            },
            'others': {
                title: '其他事项',
                good: ['应爻旺相，世应相生'],
                bad: ['应爻休囚空破', '世应相冲'],
                extra: '以应爻为用神，观其旺衰与世爻的生克关系判断成败。'
            }
        };
    }

    // ==========================================================
    //  引证辅助
    // ==========================================================

    /**
     * 取得引证条目（带格式化出处）。无引证库时返回 null。
     */
    cite(id) {
        if (!JIEGUA_CLASSICS) return null;
        return JIEGUA_CLASSICS.getCite(id);
    }

    /**
     * 取得某问事类型的经典依据
     */
    questionCites(questionType) {
        if (!JIEGUA_CLASSICS) return [];
        return JIEGUA_CLASSICS.getQuestionCites(questionType);
    }

    /**
     * 格式化一条引证为「引文 —— 出处」的一行文字
     */
    citeLine(c) {
        if (!c) return '';
        return `「${c.quote}」—— ${c.formatted}`;
    }

    /**
     * 生成「结论」块（含结论文本与依据引证）
     * @param {string} conclusion 结论
     * @param {object|string|Array} cites 引证条目或 id
     */
    buildConclusion(conclusion, cites) {
        let t = `\n【结论】${conclusion}\n`;
        const list = Array.isArray(cites) ? cites : (cites ? [cites] : []);
        const resolved = list.map(c => (typeof c === 'string' ? this.cite(c) : c)).filter(Boolean);
        // 去重：同一引文只列一次
        const seen = new Set();
        const unique = resolved.filter(c => {
            const key = (c.quote || '') + '|' + (c.formatted || '');
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });
        if (unique.length > 0) {
            t += `【依据】\n`;
            unique.forEach(c => { t += `· ${this.citeLine(c)}\n`; });
        }
        return t;
    }

    // ==========================================================
    //  主入口
    // ==========================================================

    /**
     * 生成完整解卦结果
     * @param {object} hexagram    卦象
     * @param {object} paiguaResult 排卦结果
     * @param {string} questionType 问事类型
     * @param {string} gender      'male' / 'female'
     */
    generateInterpretation(hexagram, paiguaResult, questionType, gender = 'male') {
        if (!hexagram || !hexagram.benGua) {
            return this.generateSimpleInterpretation(hexagram || {}, questionType, gender);
        }
        if (!paiguaResult || !paiguaResult.yaoData || paiguaResult.yaoData.length !== 6) {
            return this.generateSimpleInterpretation(hexagram, questionType, gender);
        }

        const yaos = paiguaResult.yaoData;
        const dateInfo = paiguaResult.dateInfo;

        // 记录本次问事类型与性别，供各层分析取用依据与断法
        this._currentQuestionType = questionType;
        this._currentGender = gender;

        // 1. 定用神
        const yongShenType = this.getYongShenType(questionType, gender);

        // 2. 取用神爻、原神、忌神、仇神
        const yongShen = this.analyzeYongShen(paiguaResult, yongShenType);

        // 3. 动爻分析
        const changing = this.analyzeChangingYaos(hexagram, paiguaResult);

        // 4. 世应关系
        const shiYing = this.analyzeShiYing(paiguaResult);

        // 5. 伏神
        const fuShen = this.analyzeFuShen(paiguaResult, yongShenType);

        // 6. 三合局 / 六合
        const heJu = this.analyzeHeJu(paiguaResult);

        // 7. 卦气与总体
        const qi = paiguaResult.summary?.qiStrength || { level: '平', text: '' };

        // 8. 应期推算
        const yingQi = this.predictTiming(paiguaResult, yongShen, changing);

        // 9. 断语
        const verdict = this.generateVerdict(paiguaResult, yongShen, changing, shiYing, fuShen, heJu, qi, yongShenType, questionType);

        // 10. 建议
        const advice = this.generateAdvice(yongShen, changing, shiYing, fuShen, yingQi, yongShenType);

        const guaText = JIEGUA_DB.getHexagramText(paiguaResult.guaInfo.number);

        return {
            questionType: questionType,
            gender: gender,
            yongShenType: yongShenType,
            yongShen: yongShen.text,
            yongShenDetail: yongShen,
            yuanShen: yongShen.yuanShen,
            jiShen: yongShen.jiShen,
            chouShen: yongShen.chouShen,
            changingYaos: changing.text,
            changingDetail: changing,
            shiYing: shiYing.text,
            shiYingDetail: shiYing,
            fuShen: fuShen.text,
            fuShenDetail: fuShen,
            heJu: heJu.text,
            wuXing: this.analyzeWuXing(paiguaResult),
            qiStrength: qi,
            yingQi: yingQi.text,
            yingQiDetail: yingQi,
            verdict: verdict.text,
            verdictDetail: verdict,
            guaText: guaText,
            advice: advice,
            overall: this.generateOverall(hexagram, guaText, verdict, yongShen)
        };
    }

    /**
     * 确定用神
     */
    getYongShenType(questionType, gender) {
        const map = this.yongShenMap[questionType] || this.yongShenMap['others'];
        if (questionType === 'relationship' && gender === 'female') return '官鬼';
        return map.yong;
    }

    /**
     * 获取用神描述
     */
    getYongShenDesc(questionType, gender) {
        const map = this.yongShenMap[questionType] || this.yongShenMap['others'];
        return map.desc;
    }

    // ==========================================================
    //  用神分析
    // ==========================================================

    /**
     * 分析用神：取用神爻、原神、忌神、仇神，评其旺衰
     * 说明：六亲生克随卦宫五行而定，故原神/忌神/仇神一律按「爻之五行」实时判定。
     */
    analyzeYongShen(paiguaResult, yongShenType) {
        const yaos = paiguaResult.yaoData;
        const dateInfo = paiguaResult.dateInfo;
        const guaWuXing = paiguaResult.guaInfo.wuXing;
        const questionType = this._currentQuestionType || 'others';
        const gender = this._currentGender || 'male';

        // 用神对应的五行（以卦宫五行为「我」推六亲五行）
        // 兄弟=同我、子孙=我生、妻财=我克、父母=生我、官鬼=克我
        const yongWuXing = {
            '兄弟': guaWuXing,
            '子孙': this.SHENG[guaWuXing],
            '妻财': this.KE[guaWuXing],
            '父母': this.getReverseSheng(guaWuXing),
            '官鬼': this.getReverseKe(guaWuXing)
        }[yongShenType];

        // 原神 = 生用神五行者；忌神 = 克用神五行者；仇神 = 克原神五行者
        const yuanShenWuXing = this.getReverseSheng(yongWuXing);   // 生「用神五行」者
        const jiShenWuXing = this.KE[yongWuXing];                    // 克「用神五行」者
        const chouShenWuXing = this.KE[yuanShenWuXing];             // 克「原神五行」者

        // 找对应六亲名称
        const nameOfWuXing = {
            [guaWuXing]: '兄弟',
            [this.SHENG[guaWuXing]]: '子孙',
            [this.KE[guaWuXing]]: '妻财',
            [this.getReverseSheng(guaWuXing)]: '父母',
            [this.getReverseKe(guaWuXing)]: '官鬼'
        };
        const yuanShenName = nameOfWuXing[yuanShenWuXing] || null;
        const jiShenName = nameOfWuXing[jiShenWuXing] || null;
        const chouShenName = nameOfWuXing[chouShenWuXing] || null;

        const yongYaos = yaos.filter(y => y.liuQin === yongShenType);
        const yuanYaos = yuanShenName ? yaos.filter(y => y.liuQin === yuanShenName) : [];
        const jiYaos = jiShenName ? yaos.filter(y => y.liuQin === jiShenName) : [];
        const chouYaos = chouShenName ? yaos.filter(y => y.liuQin === chouShenName) : [];

        let text = `【用神】${yongShenType}（${yongWuXing}）\n`;
        text += `${this.liuQinMeanings[yongShenType] || ''}\n`;
        text += `取用依据：${this.getYongShenDesc(questionType, gender)}\n`;
        const liuQinCite = JIEGUA_CLASSICS ? JIEGUA_CLASSICS.getLiuQinCite(yongShenType) : null;
        if (liuQinCite) {
            text += `六亲所主：${this.citeLine(liuQinCite)}\n`;
        }

        // 用神不上卦 → 看伏神
        if (yongYaos.length === 0) {
            const fu = (paiguaResult.fuShen || []).find(f => f.liuQin === yongShenType);
            if (fu) {
                text += `卦中不见用神，用神伏于${fu.positionName}（${fu.dizhi}）之下。\n`;
                text += `伏神状态：${fu.status.status} —— ${fu.status.reasons.join('；')}。\n`;
                text += `飞神为${fu.feiShenLiuQin}（${fu.feiShenDizhi}）${fu.feiShenLiuShen}。\n`;
                text += `⚠️ 用神伏藏，事在暗处、尚未显明，须待冲开或值日方能显现。`;
                // 结论据伏神的具体状态与飞神关系而定
                const chongOfFu = JIEGUA_DB.diZhiLiuChong[fu.diZhiChar];
                const heOfFu = JIEGUA_DB.getHe(fu.diZhiChar);
                let fuConclusion = `用神${yongShenType}不上卦，伏于${fu.positionName}（${fu.dizhi}）之下，伏神状态为「${fu.status.status}」——${fu.status.reasons.join('；')}。`;
                if (fu.status.status === '难出') {
                    fuConclusion += `飞神${fu.feiShenLiuQin}${fu.feiShenDizhi}克伏神，伏而不出；所问之事暗昧未明、真相未现，眼下断其成败为时尚早。`;
                } else if (fu.status.status === '克飞') {
                    fuConclusion += `伏神${fu.dizhi}克飞神${fu.feiShenLiuQin}${fu.feiShenDizhi}，为「伏去生飞」之反象，有飞来克伏之忧；须待冲开之期（逢${chongOfFu}日或${heOfFu}日）方能转机。`;
                } else if (fu.status.status === '易出') {
                    fuConclusion += `飞神生伏神，伏神易出；所问之事虽暂伏于暗处，待值日或逢${chongOfFu}冲开之期即有着落，可望渐明。`;
                } else {
                    fuConclusion += `飞伏比和，伏神得位；用神虽伏，其气不弱，待出露之期（逢${fu.diZhiChar}日或${chongOfFu}日）事可有着落。`;
                }
                fuConclusion += `伏神之出，须待「出露、值日、冲飞」三者之一，此即「伏待出露，冲待合，合待冲」之义。`;
                text += this.buildConclusion(fuConclusion, ['fuShen', 'fuShenTiJie']);
            } else {
                text += '⚠️ 卦中既无用神，亦无伏神，此为「用神不上卦」之极象，所问之事难有着落，应另择时再占。';
                text += this.buildConclusion(
                    `卦中既无用神${yongShenType}亦无伏神，用神全无着落；此为用神不上卦之极象，所问之事难有着落，宜另择时再占，不可强断。`,
                    ['yongShenBuShangGua', 'fuShen']
                );
            }
            return {
                text: text, type: yongShenType, yaos: [], strength: '弱', strengthScore: 0,
                yuanShen: yuanShenName, jiShen: jiShenName, chouShen: chouShenName,
                inFuShen: true, fuShen: fu || null
            };
        }

        text += `\n卦中用神共 ${yongYaos.length} 处：\n`;
        let maxScore = 0, strongest = null;
        const kongList = [], poList = [];

        yongYaos.forEach(y => {
            text += `\n▸ ${y.positionName}（${y.position}爻） ${y.dizhi} ${y.liuQin} ${y.symbol} ${y.liuShen}\n`;
            text += `  旺衰：${y.wangShuai.overall}（${y.wangShuai.overallText}）\n`;
            text += `  月建${y.wangShuai.yueJian}属${y.wangShuai.yueWuXing}→${y.wangShuai.yueState}；`;
            text += `日辰${y.wangShuai.riChen}属${y.wangShuai.riWuXing}→${y.wangShuai.riState}\n`;
            if (y.kongPo.isKong) {
                kongList.push(y);
                text += `  ⚠️ 旬空：${y.kongPo.note}——事虽有其形，根基虚浮，待出空或冲空之日方能实在\n`;
            }
            if (y.kongPo.isPo) {
                poList.push(y);
                text += `  ⚠️ 月破：${y.kongPo.note}——本月内必受挫损，须待填实\n`;
            }
            if (y.isChanging) {
                text += `  🔄 动爻：${y.bianHua ? `化出${y.bianHua.dizhi} ${y.bianHua.liuQin}（${y.bianHua.diZhiWuXing}）` : '发动'}`;
                if (y.bianHua) {
                    const huiTou = this.getHuiTou(y);
                    text += `，${huiTou.text}\n`;
                    y.huiTouInfo = huiTou;
                } else text += '\n';
            }
            if (y.shiYing === '世') text += `  ⭐ 用神持世：事在自身，主事者即是当事人，得力顺手\n`;
            if (y.shiYing === '应') text += `  ⭐ 用神临应：事在对方，或对方主动\n`;
            if (y.anDong) text += `  🌑 暗动：静爻受日辰冲，暗中用事\n`;
            const lsCite = JIEGUA_CLASSICS ? JIEGUA_CLASSICS.getLiuShenCite(y.liuShen) : null;
            if (lsCite) {
                text += `  六神所主：${y.liuShen}——${lsCite.quote}\n`;
            }

            if (y.strength > maxScore) { maxScore = y.strength; strongest = y; }
        });

        // 原神
        let yuanConclusion = null, yuanCites = [];
        if (yuanYaos.length > 0) {
            const yuanBest = yuanYaos.reduce((a, b) => (b.strength > a.strength ? b : a));
            const yuanStrong = yuanBest.wangShuai.overall !== '极衰' && yuanBest.strength >= 3;
            text += `\n【原神】${yuanShenName}（生用神者）：`;
            if (yuanStrong) {
                text += `${yuanBest.wangShuai.overall}有力，能生用神，是为助力\n`;
                yuanConclusion = `原神${yuanShenName}（${yuanBest.dizhi}）${yuanBest.wangShuai.overall}有力，得月建或日辰生扶，能生用神，是为助力；用神得此一援，其根气不虚。`;
                yuanCites = ['yuanShenYouLi', 'yuanShen'];
            } else {
                text += `${yuanBest.wangShuai.overall}，难以生扶用神\n`;
                yuanConclusion = `原神${yuanShenName}（${yuanBest.dizhi}）${yuanBest.wangShuai.overall}，无力生用神；纵有其神，亦「虽有如无」，用神只能自力承担。`;
                yuanCites = ['yuanShenWuLi'];
            }
        } else {
            text += `\n【原神】${yuanShenName || '—'}：卦中不见原神。\n`;
            yuanConclusion = `卦中不见原神${yuanShenName || ''}，用神无生扶之源；纵有日月动爻生扶，亦属外力补救，根基不固。`;
            yuanCites = ['yuanShen'];
        }

        // 忌神
        let jiConclusion = null, jiCites = [];
        if (jiYaos.length > 0) {
            const jiBest = jiYaos.reduce((a, b) => (b.strength > a.strength ? b : a));
            text += `【忌神】${jiShenName}（克用神者）：`;
            if (jiBest.isChanging) {
                text += `发动有力，正克用神，主事有阻、须格外谨慎\n`;
                jiConclusion = `忌神${jiShenName}（${jiBest.dizhi}）发动而克用神，是为事之患；用神受动爻之克，所谋必有阻滞，须格外谨慎。`;
                jiCites = ['jiShenYouLi', 'jiShen'];
            } else if (jiBest.strength >= 5) {
                text += `${jiBest.wangShuai.overall}，有力克用，为事之患\n`;
                jiConclusion = `忌神${jiShenName}（${jiBest.dizhi}）虽静而${jiBest.wangShuai.overall}，有力克制用神，暗中掣肘，为事之患。`;
                jiCites = ['jiShenYouLi'];
            } else {
                text += `${jiBest.wangShuai.overall}，力弱不足为患\n`;
                jiConclusion = `忌神${jiShenName}（${jiBest.dizhi}）${jiBest.wangShuai.overall}，无力克用，此忌神「乃无力之忌神」，不足为患。`;
                jiCites = ['jiShenWuLi'];
            }
        } else {
            text += `【忌神】${jiShenName || '—'}：卦中不见忌神。\n`;
            jiConclusion = `卦中不见忌神${jiShenName || ''}，用神无人克制；其成败全看自身旺衰与原神扶助。`;
            jiCites = ['jiShen'];
        }

        // 仇神
        let chouConclusion = null, chouCites = [];
        if (chouYaos.length > 0) {
            const cBest = chouYaos.reduce((a, b) => (b.strength > a.strength ? b : a));
            text += `【仇神】${chouShenName}（克原神者）：${cBest.wangShuai.overall}`;
            if (cBest.strength >= 5) {
                text += '，克伤原神，断了生扶之路，为事之忌\n';
                chouConclusion = `仇神${chouShenName}（${cBest.dizhi}）${cBest.wangShuai.overall}，克伤原神而助忌神，断了生扶之路；用神遂无根，是为事之忌。`;
                chouCites = ['chouShen'];
            } else {
                text += '，力弱，暂不足为患\n';
                chouConclusion = `仇神${chouShenName}（${cBest.dizhi}）${cBest.wangShuai.overall}，克原神之力不足，暂未为患，然其一动即须留意。`;
                chouCites = ['chouShen'];
            }
        } else {
            text += `【仇神】${chouShenName || '—'}：卦中不见仇神。\n`;
            chouConclusion = `卦中不见仇神${chouShenName || ''}，原神得保，生扶之路未被切断。`;
            chouCites = ['chouShen'];
        }

        // 综合定性
        let strength, strengthText;
        if (maxScore >= 7) { strength = '强'; strengthText = '用神旺相有力，事易成、迟速皆宜'; }
        else if (maxScore >= 5) { strength = '中强'; strengthText = '用神得地有气，事虽可成，亦须着力'; }
        else if (maxScore >= 3.5) { strength = '中和'; strengthText = '用神不旺不衰，事在人为，可成可败'; }
        else if (maxScore >= 2) { strength = '偏弱'; strengthText = '用神衰弱，事多阻滞，宜守宜缓'; }
        else { strength = '弱'; strengthText = '用神极衰或逢空破，事难成，须待时而动'; }

        text += `\n【用神总评】${strengthText}（综合力量 ${maxScore.toFixed(1)}/10）`;

        // ---- 用神层结论：逐条据本卦数据而定 ----
        let conclusion = `用神${yongShenType}共现于卦中 ${yongYaos.length} 处：`;
        // 逐爻列出用神实况（位置、地支、旺衰），使结论随卦而异
        yongYaos.forEach(y => {
            const flags = [];
            if (y.kongPo.isKong) flags.push('逢旬空');
            if (y.kongPo.isPo) flags.push('逢月破');
            if (y.isChanging) flags.push('发动');
            if (y.shiYing === '世') flags.push('持世');
            if (y.shiYing === '应') flags.push('临应');
            if (y.anDong) flags.push('暗动');
            conclusion += `${y.positionName}${y.dizhi}${flags.length ? '（' + flags.join('、') + '）' : ''}为${y.wangShuai.overall}；`;
        });
        if (strongest) {
            conclusion += `以${strongest.positionName}（${strongest.dizhi}）一处最旺（${strongest.wangShuai.overall}，${strongest.wangShuai.overallText}）。`;
        }
        if (kongList.length > 0) {
            const k = kongList[0];
            conclusion += `其中${k.positionName}${k.dizhi}逢旬空，事有其形而根基虚浮，待冲空或出空之期方能实在。`;
        }
        if (poList.length > 0) {
            const p = poList[0];
            conclusion += `${p.positionName}${p.dizhi}逢月破，本月内必受挫损，须待填实之期。`;
        }
        // 逐条纳入原神/忌神/仇神的实际结论
        if (yuanConclusion) conclusion += yuanConclusion;
        if (jiConclusion) conclusion += jiConclusion;
        if (chouConclusion) conclusion += chouConclusion;
        conclusion += `按${strengthText}之断，此事${strength === '强' || strength === '中强' ? '可成，宜及时着手' : (strength === '中和' ? '成败全在人为与时机' : '多阻滞，宜守宜缓、待时而动')}。`;

        text += this.buildConclusion(conclusion, [
            'yongShenDaiBu',
            kongList.length > 0 ? 'xunKongChongKong' : null,
            poList.length > 0 ? 'yuePo' : null,
            yuanConclusion ? yuanCites[0] : null
        ].filter(Boolean));

        return {
            text: text, type: yongShenType, yaos: yongYaos, strongest: strongest,
            strength: strength, strengthScore: maxScore,
            yuanShen: yuanShenName, jiShen: jiShenName, chouShen: chouShenName,
            inFuShen: false,
            yuanConclusion, jiConclusion, chouConclusion
        };
    }

    /**
     * 判断动爻回头生克
     */
    getHuiTou(yao) {
        if (!yao.bianHua) return { type: 'none', text: '发动而无化象' };
        const originWx = yao.diZhiWuXing;
        const huaWx = yao.bianHua.diZhiWuXing;
        const sheng = { '金': '水', '水': '木', '木': '火', '火': '土', '土': '金' };
        const ke = { '金': '木', '木': '土', '土': '水', '水': '火', '火': '金' };

        if (sheng[huaWx] === originWx) {
            return { type: 'huiTouSheng', text: '化出之爻生本爻，为「回头生」，主事情有转机、愈变愈好' };
        }
        if (ke[huaWx] === originWx) {
            return { type: 'huiTouKe', text: '化出之爻克本爻，为「回头克」，主事将坏、变卦反噬其身' };
        }
        if (originWx === huaWx) {
            return { type: 'biHe', text: '化出之爻与本爻比和，为「化比和」，主平稳延续' };
        }
        if (sheng[originWx] === huaWx) {
            return { type: 'huaSheng', text: '本爻生变爻，为「化泄」，主事气外泄、力有分散' };
        }
        return { type: 'huaKe', text: '本爻克变爻，为「化克」，主虽有变化而自身尚能掌控' };
    }

    // ==========================================================
    //  动爻分析
    // ==========================================================

    /**
     * 分析所有动爻
     */
    analyzeChangingYaos(hexagram, paiguaResult) {
        const changingYaos = hexagram.changingYaos || [];
        const yaos = paiguaResult.yaoData;

        if (changingYaos.length === 0) {
            return {
                hasChanging: false,
                text: '【动爻】本卦为静卦，无爻发动。\n\n静卦主事体安定、格局已定，短期无明显变化。当以下卦之体为主，察其旺衰空破为断。'
                    + this.buildConclusion(
                        '本卦六爻皆静，事体格局已定，无变数亦无进退；成败全看用神旺衰空破，当以下卦之体为主断之。',
                        ['wuYaoAn', 'yongShenDaiBu']
                    ),
                positions: []
            };
        }

        let text = `【动爻】卦中${changingYaos.length}爻发动：\n`;
        const huiTouKeList = [], huiTouShengList = [], jinList = [], tuiList = [];
        const kongChanging = [], poChanging = [];

        changingYaos.forEach(position => {
            const y = yaos.find(v => v.position === position);
            if (!y) return;
            const yaoText = JIEGUA_DB.getYaoText(paiguaResult.guaInfo.number, position);

            text += `\n▸ ${y.positionName}（${position}爻）${y.dizhi} ${y.liuQin} ${y.symbol} ${y.liuShen}\n`;
            text += `  爻辞：「${yaoText}」\n`;
            text += `  ${this.liuShenMeanings[y.liuShen] || ''}\n`;
            text += `  ${this.positionMeanings[position] || ''}\n`;
            text += `  旺衰：${y.wangShuai.overall}（${y.wangShuai.overallText}）\n`;
            if (y.kongPo.isKong) {
                kongChanging.push(y);
                text += '  ⚠️ 动而逢空：发动无力，所求之事虚而不实、虎头蛇尾\n';
            }
            if (y.kongPo.isPo) {
                poChanging.push(y);
                text += '  ⚠️ 动而逢破：动则有伤，事必受挫\n';
            }

            if (y.bianHua) {
                text += `  🔄 变出：${y.bianHua.dizhi} ${y.bianHua.liuQin}（${y.bianHua.diZhiWuXing}，${y.bianHua.wangShuai.overall}）\n`;
                const ht = this.getHuiTou(y);
                text += `  ${ht.text}\n`;
                if (ht.type === 'huiTouKe') huiTouKeList.push(y);
                if (ht.type === 'huiTouSheng') huiTouShengList.push(y);
                if (ht.type === 'huaSheng') jinList.push(y);
                if (ht.type === 'huaKe') tuiList.push(y);
            }
            if (y.shiYing === '世') text += '  ⭐ 世爻发动：事在自身主动求变，变动之力大\n';
            if (y.shiYing === '应') text += '  ⭐ 应爻发动：对方主动变化，事由来彼端\n';
            if (y.anDong) text += '  🌑 暗动：\n';

            // 动爻与六神的吉凶
            if (y.liuShen === '白虎' || y.liuShen === '玄武') {
                text += '  🚨 动爻临凶神，变动过程中须防风险、意外与人际欺瞒\n';
            }
        });

        // 动爻组合形态
        text += '\n【动爻组合】\n';
        let comboConclusion = '';
        if (changingYaos.length === 1) {
            const y = yaos.find(v => v.position === changingYaos[0]);
            text += '独发之爻：主事专一，此爻即为事情之枢机，吉凶全系于此。当细察该爻之旺衰与所化之爻。\n';
            if (y && y.shiYing === '世') text += '世爻独发，主自身主动求变，事在人为，可图。\n';
            if (y && y.shiYing === '应') text += '应爻独发，主变数在对方，宜静候其动、不可强求。\n';
            comboConclusion = y
                ? `独发之爻在${y.positionName}（${y.dizhi} ${y.liuQin}），事之枢机全系此爻；此爻${y.wangShuai.overall}，${y.shiYing === '世' ? '且在世位，主自身主动求变，事在人为，可图' : (y.shiYing === '应' ? '而在应位，主变数在对方，宜静候其动' : '不在世应之位，宜单从此爻之生克断之')}。`
                : '独发之爻为事之枢机，吉凶全系于此爻。';
        } else if (changingYaos.length === 2) {
            text += '两爻互变：主事有两方牵连，一来一往、进退有据。\n';
            comboConclusion = `卦中二爻发动，事有两方牵连，一来一往、进退有据；宜权衡两爻之生克缓急，勿专执一方。`;
        } else if (changingYaos.length === 3) {
            text += '三爻齐动：主事体变化较大，多方牵扯，进退失据之象。\n';
            comboConclusion = `卦中三爻齐动，事体变化较大而多方牵扯，进退失据；主事多而不专，宜先定主次、聚焦一事。`;
        } else if (changingYaos.length === 4) {
            text += '四爻交动：主事纷繁，局面复杂难理，宜守不宜进。\n';
            comboConclusion = `卦中四爻交动，事机纷繁、局面复杂难理；变动太剧，宜守成不宜进取。`;
        } else {
            text += '五爻以上皆动：主变局剧烈，事已脱离常轨，须另作绸缪、随机应变。\n';
            comboConclusion = `卦中五爻以上皆动，变局剧烈，事已脱离常轨；须另作绸缪、随机应变，不可拘执旧方。`;
        }

        // 上下卦动爻分布（内卦动为事起、外卦动为事去）
        const neiMoving = changingYaos.filter(p => p <= 3);
        const waiMoving = changingYaos.filter(p => p >= 4);
        text += `\n【动静分界】内卦动 ${neiMoving.length} 爻，外卦动 ${waiMoving.length} 爻。`;
        let dongJingConclusion = '';
        if (neiMoving.length > 0 && waiMoving.length > 0) {
            text += '内外皆动，事由内部起而外部应之，多为反复折腾。';
            dongJingConclusion = '内外卦皆有动爻，事由内部起而外部应之，反复折腾之象；宜防事多反复、难以一决。';
        } else if (neiMoving.length > 0) {
            text += '内卦动、外卦静，事起于内而安于外，先难后易之象。';
            dongJingConclusion = '内卦动而外卦静，事起于内而安于外，先难后易；宜以静制动、待外应而后定。';
        } else {
            text += '外卦动、内卦静，事起于外，内守可安。';
            dongJingConclusion = '外卦动而内卦静，事起于外而内守可安；变数在外，须防外来的牵扯。';
        }
        text += '\n';

        // ---- 动爻层结论 ----
        let conclusion = '';
        if (huiTouKeList.length > 0) {
            const y = huiTouKeList[0];
            conclusion += `动爻${y.positionName}（${y.dizhi}）化出${y.bianHua.dizhi}，为回头克；动为事之始、变为事之终，此变卦反噬其身，用神虽旺亦难称心，是本次动爻中最凶之象。`;
        } else if (huiTouShengList.length > 0) {
            const y = huiTouShengList[0];
            conclusion += `动爻${y.positionName}（${y.dizhi}）化出${y.bianHua.dizhi}，为回头生；事虽发动而愈变愈好，有转机之象。`;
        } else {
            conclusion += `卦中${changingYaos.length}爻发动，未见回头生克之凶象，变动本身尚属顺遂。`;
        }
        if (kongChanging.length > 0) {
            conclusion += `其中${kongChanging[0].positionName}动而逢空，发动无力，所求虚而不实、虎头蛇尾。`;
        }
        if (poChanging.length > 0) {
            conclusion += `${poChanging[0].positionName}动而逢破，动则有伤，事必受挫。`;
        }
        conclusion += comboConclusion + dongJingConclusion;

        text += this.buildConclusion(conclusion, [
            'huiTou',
            huiTouShengList.length > 0 ? 'huTouSheng' : null,
            kongChanging.length > 0 ? 'xunKongDongErChong' : null,
            poChanging.length > 0 ? 'yuePo' : null,
            'duFa'
        ].filter(Boolean));

        return { hasChanging: true, text: text, positions: changingYaos, conclusion };
    }

    // ==========================================================
    //  世应分析
    // ==========================================================

    /**
     * 分析世应关系
     */
    analyzeShiYing(paiguaResult) {
        const yaos = paiguaResult.yaoData;
        const shi = yaos.find(y => y.shiYing === '世');
        const ying = yaos.find(y => y.shiYing === '应');

        if (!shi || !ying) {
            return { text: '【世应】世应不明，难以判断双方关系。', shi: null, ying: null, relation: '不明' };
        }

        const sw = shi.diZhiWuXing, yw = ying.diZhiWuXing;
        const sheng = { '金': '水', '水': '木', '木': '火', '火': '土', '土': '金' };
        const ke = { '金': '木', '木': '土', '土': '水', '水': '火', '火': '金' };

        let relation, relText;
        if (sw === yw) {
            relation = '比和';
            relText = '世应五行相同，双方志同道合、配合默契，事易协同。';
        } else if (sheng[sw] === yw) {
            relation = '世生应';
            relText = '世生应爻，主我付出、我迁就对方，求之则应、然多耗心力。';
        } else if (ke[sw] === yw) {
            relation = '世克应';
            relText = '世克应爻，主我能制约对方、主动权在我，成事可期。';
        } else if (sheng[yw] === sw) {
            relation = '应生世';
            relText = '应生世爻，主对方主动来就我、于我有助，事有外应相助。';
        } else {
            relation = '应克世';
            relText = '应克世爻，主受制于对方、被动受压，事多阻逆。';
        }

        let text = '【世应】\n';
        text += `世爻在${shi.positionName}（${shi.position}爻）：${shi.dizhi} ${shi.liuQin} ${shi.liuShen}，${shi.diZhiWuXing}，${shi.wangShuai.overall}。\n`;
        text += `  ${this.positionMeanings[shi.position] || ''}\n`;
        text += `应爻在${ying.positionName}（${ying.position}爻）：${ying.dizhi} ${ying.liuQin} ${ying.liuShen}，${ying.diZhiWuXing}，${ying.wangShuai.overall}。\n`;
        text += `  ${this.positionMeanings[ying.position] || ''}\n\n`;
        text += `${relText}\n`;

        // 世应动静
        let dongConclusion = '';
        if (shi.isChanging && !ying.isChanging) {
            text += '世动应静：主我方主动、变化在我，进退可自主，利于果断。\n';
            dongConclusion = '世动应静，变动在我，进退可自主，利于果断；此事主动权在己。';
        } else if (!shi.isChanging && ying.isChanging) {
            text += '应动世静：主对方主动生变，我宜静观其变、不宜妄动。\n';
            dongConclusion = '应动世静，对方主动生变；宜静观其变、不宜妄动，操之过急反受其累。';
        } else if (shi.isChanging && ying.isChanging) {
            text += '世应皆动：双方均在变动，事多反复，须防节外生枝。\n';
            dongConclusion = '世应皆动，双方均在变动，事多反复、须防节外生枝。';
        } else {
            text += '世应皆静：格局已定，静中守成为上。\n';
            dongConclusion = '世应皆静，格局已定，静中守成为上，不宜另生事端。';
        }

        // 世应冲合
        let chongHeConclusion = '';
        const isChong = JIEGUA_DB.isChong(shi.diZhiChar, ying.diZhiChar);
        const isHe = JIEGUA_DB.isHe(shi.diZhiChar, ying.diZhiChar);
        if (isChong) {
            text += '⚠️ 世应相冲：两相扞格、聚少离多，或意见相左、聚散无常。\n';
            chongHeConclusion = '世应相冲，两相扞格，主意见相左、聚少离多、聚散无常。';
        }
        if (isHe) {
            text += '世应相合：两情相悦、心意相通，易于合作、结成。\n';
            chongHeConclusion = '世应相合，心意相通，易于合作、结成；' + chongHeConclusion;
        }

        // ---- 世应层结论 ----
        let conclusion = `世爻${shi.dizhi}${shi.liuQin}（${shi.wangShuai.overall}），应爻${ying.dizhi}${ying.liuQin}（${ying.wangShuai.overall}），二者${relation}：${relText.replace(/。$/, '')}。`;
        conclusion += dongConclusion;
        if (chongHeConclusion) conclusion += chongHeConclusion;
        else conclusion += '世应之间既不冲不合，双方各行其是，全看用神自身旺衰定成败。';

        text += this.buildConclusion(conclusion, [
            'shiYing',
            'shiYingXiangSheng',
            isChong ? 'shiYingJiKong' : null,
            isHe ? 'shiYingXiangSheng' : null
        ].filter(Boolean));

        return { text: text, shi: shi, ying: ying, relation: relation, relationText: relText };
    }

    // ==========================================================
    //  伏神分析
    // ==========================================================

    /**
     * 分析伏神
     */
    analyzeFuShen(paiguaResult, yongShenType) {
        const fuShenList = paiguaResult.fuShen || [];
        if (fuShenList.length === 0) {
            return {
                text: '【伏神】卦中六亲俱全，无伏神之事。'
                    + this.buildConclusion(
                        '卦中六亲俱全，用神已在卦中明现，无伏神暗昧之象；所问之事已见端倪，当径以用神旺衰断之。',
                        ['fuShenJiChu']
                    ),
                list: []
            };
        }

        let text = '【伏神】卦中六亲不全，有伏神藏于卦下：\n';
        const isYong = [];
        fuShenList.forEach(f => {
            text += `\n▸ 伏${f.liuQin}于${f.positionName}：${f.dizhi}（${f.diZhiWuXing}，${f.wangShuai.overall}）\n`;
            text += `  飞神：${f.feiShenLiuQin}（${f.feiShenDizhi}）${f.feiShenLiuShen}\n`;
            text += `  ${f.status.reasons.join('；')}。\n`;
            if (f.liuQin === yongShenType) {
                isYong.push(f);
                text += `  ⭐ 此即用神伏藏，所问之事暗昧未明、须待冲开（逢值日或冲动之爻）方能显现。\n`;
            }
        });

        // ---- 伏神层结论 ----
        let conclusion = '';
        let cites = ['fuShen', 'fuShenTiJie'];
        if (isYong.length > 0) {
            const f = isYong[0];
            conclusion = `用神${f.liuQin}伏于${f.positionName}（${f.dizhi}）之下，${f.status.status}：${f.status.reasons.join('；')}。所问之事暗昧未明、真相未现，须待伏神出露、值日或冲开飞神之后方能显现，眼下难断成败。`;
        } else {
            conclusion = `卦中缺${fuShenList.map(f => f.liuQin).join('、')}，伏而不现；伏神为用神之外所欠缺之事，虽非问事之本体，亦须待出露之期方有着落。`;
        }
        text += this.buildConclusion(conclusion, cites);

        return { text: text, list: fuShenList };
    }

    // ==========================================================
    //  三合局 / 六合
    // ==========================================================

    /**
     * 分析三合局与六合
     */
    analyzeHeJu(paiguaResult) {
        const yaos = paiguaResult.yaoData;
        const allZhi = yaos.map(y => y.diZhiChar);
        const shi = yaos.find(y => y.shiYing === '世');

        let text = '【三合局 / 六合】\n';
        let found = false;
        const conclusions = [];
        const cites = [];

        // 三合局
        for (const bh of JIEGUA_DB.BAN_HE) {
            const members = bh.set.filter(z => allZhi.includes(z));
            if (members.length === 2) {
                found = true;
                const missing = bh.set.find(z => !allZhi.includes(z));
                const shiIn = members.includes(shi?.diZhiChar);
                text += `▸ ${bh.name}半合（${members.join('、')}）化${bh.wuXing}，尚缺${missing}。`;
                text += `半合之力虽有而未尽，须待${missing}出现或值日方能成局。\n`;
                conclusions.push(`${bh.name}半合成局（${members.join('、')}），尚缺${missing}，化${bh.wuXing}；其力虽有而未尽，须待${missing}出现或值日方能成局，此即「虚三待用」之象。`);
                cites.push('heJu', 'heJuHuaJu');
            } else if (members.length === 3) {
                found = true;
                const shiIn = members.includes(shi?.diZhiChar);
                text += `▸ ${bh.name}三合成局（${members.join('、')}）化${bh.wuXing}，力量雄厚，主相关之事大能成。\n`;
                conclusions.push(`${bh.name}三合成局（${members.join('、')}）化${bh.wuXing}，三爻齐备、力量雄厚；${shiIn ? '世爻在局中，其力更专，相关之事大能成' : '世爻不在局内，须待局生世爻则吉、局克世爻则凶'}。`);
                cites.push('heJuShiWei', 'heJuHuaJu');
            }
        }

        // 六合（每对只列一次）
        const hePairs = [];
        const heSeen = new Set();
        yaos.forEach(y => {
            const he = JIEGUA_DB.getHe(y.diZhiChar);
            if (he && allZhi.includes(he) && he !== y.diZhiChar) {
                const other = yaos.find(v => v.diZhiChar === he);
                const key = [y.diZhiChar, he].sort().join('-');
                if (other && !heSeen.has(key)) {
                    heSeen.add(key);
                    found = true;
                    hePairs.push({ y, other, he });
                    text += `▸ ${y.positionName}${y.diZhiChar} 与 ${other.positionName}${he} 相合（六合），主两爻关联紧密、互相牵绊。\n`;
                }
            }
        });
        if (hePairs.length > 0) {
            const p = hePairs[0];
            conclusions.push(`${p.y.positionName}${p.y.diZhiChar}与${p.other.positionName}${p.he}六合相合，两爻关联紧密、互相牵绊；动爻逢合则被绊住而不能动，静爻逢合则得合而起。`);
            cites.push('liuHe', 'heZhuSheng');
        }

        if (!found) {
            text += '卦中无明显三合局或六合之象，各爻独立不相牵引。';
            conclusions.push('卦中既无三合局亦无六合，各爻独立不相牵引；其成败纯以用神自身旺衰与日月生克为断，无外援可恃。');
            cites.push('wuXingFenBu');
        }

        text += this.buildConclusion(conclusions.join(''), cites);

        return { text: text };
    }

    // ==========================================================
    //  五行分布
    // ==========================================================

    /**
     * 分析五行分布
     */
    analyzeWuXing(paiguaResult) {
        const s = paiguaResult.summary;
        const d = paiguaResult.dateInfo;
        let text = '【五行分布】';

        const order = ['金', '木', '水', '火', '土'];
        order.forEach(w => {
            const n = s.wuXingCount[w];
            if (n > 0) text += `${w}${n}`;
        });
        text += '\n';

        text += `月建${d.yueJian}属${d.yueWuXing}（${d.yueJianName}后），日辰${d.riChen}属${d.riWuXing}，旬空${d.xunKongText}。\n`;

        if (d.yueWuXing === d.riWuXing) {
            text += `月日同属${d.yueWuXing}，${d.yueWuXing}气极旺，卦中${d.yueWuXing}爻最有力。\n`;
        }

        // 找出卦中最旺与最弱的五行
        const counts = Object.entries(s.wuXingCount).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
        const strongestWx = counts.length ? counts[0][0] : null;
        const weakestWx = counts.length ? counts[counts.length - 1][0] : null;

        // 卦宫五行与月建关系
        const guaWx = paiguaResult.guaInfo.wuXing;
        const state = this.getWuXingState(guaWx, d.yueWuXing);
        text += `本卦属${guaWx}，于月建${d.yueWuXing}为「${state}」。`;
        let guaConclusion = '';
        if (state === '旺' || state === '相') {
            text += '卦体得月令相助，事有根基。';
            guaConclusion = `本卦${paiguaResult.guaInfo.name}属${guaWx}，于月建${d.yueJian}（${d.yueWuXing}）为「${state}」，卦体得月令相助，事有根基而不易被动摇。`;
        } else if (state === '死' || state === '囚') {
            text += '卦体失令，事体根基不固，多受外部制约。';
            guaConclusion = `本卦${paiguaResult.guaInfo.name}属${guaWx}，于月建${d.yueJian}（${d.yueWuXing}）为「${state}」，卦体失令、根基不固，多受外部制约，须赖用神自身与日月动爻之力挽回。`;
        } else {
            text += '卦体于月令平平，事在半成半败之间。';
            guaConclusion = `本卦${paiguaResult.guaInfo.name}属${guaWx}，于月建${d.yueJian}（${d.yueWuXing}）为「${state}」，卦体于月令平平，事在半成半败之间，全看用神旺衰与日月生扶。`;
        }

        // ---- 五行层结论 ----
        let conclusion = `卦中六爻纳甲之五行，以${strongestWx || '—'}为多（${s.wuXingCount[strongestWx] || 0}爻），`;
        if (weakestWx && weakestWx !== strongestWx) {
            conclusion += `以${weakestWx}为少（${s.wuXingCount[weakestWx]}爻）；`;
        }
        conclusion += guaConclusion;
        if (d.yueWuXing === d.riWuXing) {
            conclusion += `月建与日辰同属${d.yueWuXing}，日月一气，${d.yueWuXing}之气极旺：卦中属${d.yueWuXing}之爻最得力，属此五行者得势，反之者受制。`;
        } else {
            conclusion += `月建属${d.yueWuXing}、日辰属${d.riWuXing}，月令与日辰不同气：得月建者得其时、得日辰者得其日，二者不可偏废，须合看爻之旺衰。`;
        }
        conclusion += `本卦五行既如上列，则用神之取用当以实际爻位之五行生克为准，不可以卦象五行之偏胜妄断。`;

        text += this.buildConclusion(conclusion, ['wuXingFenBu', 'yueJianMingLing', 'riChenZhuZai']);

        return text;
    }

    /**
     * 五行状态辅助
     */
    getWuXingState(element, target) {
        if (!element || !target) return '平';
        if (element === target) return '旺';
        const sheng = { '金': '水', '水': '木', '木': '火', '火': '土', '土': '金' };
        const ke = { '金': '木', '木': '土', '土': '水', '水': '火', '火': '金' };
        if (sheng[element] === target) return '相';
        if (ke[element] === target) return '死';
        if (sheng[target] === element) return '休';
        if (ke[target] === element) return '囚';
        return '平';
    }

    /**
     * 求「生我者」之五行（反向五行）
     */
    getReverseSheng(element) {
        for (const [k, v] of Object.entries(this.SHENG)) {
            if (v === element) return k;
        }
        return null;
    }

    /**
     * 求「克我者」之五行（反向五行）
     */
    getReverseKe(element) {
        for (const [k, v] of Object.entries(this.KE)) {
            if (v === element) return k;
        }
        return null;
    }

    // ==========================================================
    //  应期推算
    // ==========================================================

    /**
     * 推算应期（事情何时应验）
     */
    predictTiming(paiguaResult, yongShen, changing) {
        const d = paiguaResult.dateInfo;
        let text = '【应期推算】\n';

        const hints = [];
        const conclusions = [];
        const cites = ['yingQiFuZhi'];

        // 1. 用神旺相之支 → 以该支对应之日/月为应期
        if (yongShen.yaos && yongShen.yaos.length > 0) {
            const best = yongShen.strongest || yongShen.yaos[0];
            const zhi = best.diZhiChar;
            const chong = JIEGUA_DB.diZhiLiuChong[zhi];
            const he = JIEGUA_DB.getHe(zhi);

            // 冲空之期
            if (best.kongPo.isKong) {
                hints.push(`用神${zhi}逢旬空，须待「冲空」之期方能填实，即逢${chong}日或${chong}月事乃有着落；`);
                conclusions.push(`用神${zhi}旬空，须待「冲空」之期方能填实，即逢${chong}日或${chong}月，事乃有着落。`);
                cites.push('xunKongChongKong');
            }
            if (best.kongPo.isPo) {
                hints.push(`用神${zhi}逢月破，须待填实之期（逢${zhi}日/月或填实之神）方能转机；`);
                conclusions.push(`用神${zhi}逢月破，须待填实之期（逢${zhi}日／月，或逢与月破相合之支）方能转机。`);
                cites.push('yuePo', 'yingQiPo');
            }
            // 逢值日
            hints.push(`用神值日之期：逢${zhi}日、${zhi}月（${zhi}所值之月令）事得应验；`);
            // 合住
            hints.push(`用神${zhi}逢${he}相合，或有牵绊、待冲开之期（逢${chong}）方能转动；`);
            cites.push('yingQiHe');

            conclusions.push(`用神值日之期：逢${zhi}日、${zhi}月事得应验；而用神${zhi}又逢${he}相合，事被合住，须待冲开之期（逢${chong}）方能转动。`);
        }

        // 2. 动爻化出之爻
        if (changing.hasChanging) {
            const yaos = paiguaResult.yaoData;
            changing.positions.forEach(p => {
                const y = yaos.find(v => v.position === p);
                if (y && y.bianHua) {
                    const hz = y.bianHua.diZhiChar;
                    hints.push(`动爻${y.positionName}化出${hz}，应期或在逢${hz}日时；`);
                    conclusions.push(`动爻${y.positionName}化出${hz}，其应期或在逢${hz}日时；变爻只作用于本动爻，不及他爻，故此期专主该爻之事。`);
                    cites.push('yingQiFuZhi');
                }
            });
        }

        // 3. 卦气旺衰定迟速
        const qi = paiguaResult.summary?.qiStrength;
        if (qi) {
            if (qi.level === '旺' || qi.level === '偏旺') {
                hints.push('卦气旺相，事体进展迅速，应期多在近三日内或逢用神值日之时；');
                conclusions.push(`卦气${qi.level}，事体进展迅速，应期多在近三日内，或逢用神值日之时。`);
            } else if (qi.level === '衰' || qi.level === '偏衰') {
                hints.push('卦气衰弱，事体进展迟缓，应期须待生扶之月日，缓则应、久则成；');
                conclusions.push(`卦气${qi.level}，事体进展迟缓，应期须待生扶之月日，缓则应、久则成。`);
            } else {
                hints.push('卦气平和，事体依常理而进，应期约在一月之内或逢用神值日之时；');
                conclusions.push(`卦气平和，事体依常理而进，应期约在一月之内，或逢用神值日之时。`);
            }
        }

        // 4. 月建节令
        hints.push(`当前月建为${d.yueJian}（${d.yueJianName}后），下一节「${d.nextJie?.name || ''}」交节在即，节令转换亦是应期转换之节点；`);

        text += hints.map(h => '· ' + h + '\n').join('');
        text += '\n※ 应期推算以「逢值、逢合、逢冲、逢墓」及节令为纲，具体日期需结合问事实际进程灵活变通。';

        text += this.buildConclusion(
            conclusions.join('') || '用神未明，应期无从推算。',
            cites
        );
        text += `\n※ 远事定之以年月，近事应之于日时——应期远近当分。`;

        return { text: text, hints: hints };
    }

    // ==========================================================
    //  综合断语
    // ==========================================================

    /**
     * 生成综合断语
     */
    generateVerdict(paiguaResult, yongShen, changing, shiYing, fuShen, heJu, qi, yongShenType, questionType) {
        const guide = this.questionGuides[questionType] || this.questionGuides['others'];
        let text = '【综合断语】\n';

        // 吉凶倾向评分
        let score = 0;
        const reasons = [];

        // 用神旺衰
        if (yongShen.strengthScore >= 6) { score += 2; reasons.push('用神旺相有力'); }
        else if (yongShen.strengthScore >= 4) { score += 1; reasons.push('用神得地有气'); }
        else if (yongShen.strengthScore < 2) { score -= 2; reasons.push('用神衰弱无力'); }

        // 空破
        if (yongShen.yaos) {
            yongShen.yaos.forEach(y => {
                if (y.kongPo.isKong) { score -= 1; reasons.push('用神旬空，事虚而不实'); }
                if (y.kongPo.isPo) { score -= 1.5; reasons.push('用神月破，本期受挫'); }
            });
        }

        // 忌神
        if (yongShen.jiShen && paiguaResult) {
            const jiYaos = (paiguaResult.yaoData || []).filter(y => y.liuQin === yongShen.jiShen);
            const jiActive = jiYaos.find(y => y.isChanging);
            if (jiActive) { score -= 1.5; reasons.push(`忌神${yongShen.jiShen}发动克用，为事之患`); }
            else if (jiYaos.some(y => y.strength >= 5)) { score -= 0.5; reasons.push(`忌神${yongShen.jiShen}有力，暗中掣肘`); }
        }

        // 世应
        if (shiYing.relation === '应生世' || shiYing.relation === '世克应') { score += 1; reasons.push('世应关系得力'); }
        if (shiYing.relation === '应克世') { score -= 1.5; reasons.push('应爻克世，受制于人'); }
        if (shiYing.relation === '世生应') { score -= 0.5; reasons.push('世生应爻，多有耗损'); }

        // 动爻
        if (changing.hasChanging) {
            const chg = paiguaResultChanging(paiguaResult);
            if (chg.length === 1) reasons.push('独发之爻，事有专主');
            if (chg.length >= 4) { score -= 1; reasons.push('多爻齐动，局面繁乱'); }
        }

        // 伏神
        if (yongShen.inFuShen) { score -= 1; reasons.push('用神伏藏，事在暗处'); }

        // 卦气
        if (qi.level === '旺' || qi.level === '偏旺') { score += 0.5; reasons.push('卦气整体偏强'); }
        if (qi.level === '衰' || qi.level === '偏衰') { score -= 0.5; reasons.push('卦气整体偏弱'); }

        let level, levelText;
        if (score >= 3) { level = '大吉'; levelText = '此事大吉，所求可遂，宜积极进取'; }
        else if (score >= 1.5) { level = '吉'; levelText = '此事吉顺，稳中有成，按计划推进可成'; }
        else if (score >= 0.2) { level = '小吉'; levelText = '此事小吉，勉力可为，须防小挫'; }
        else if (score > -1.5) { level = '平'; levelText = '此事平平，成败全在人为与时机，不宜强求'; }
        else if (score > -3) { level = '小凶'; levelText = '此事小凶，阻力稍多，宜暂守以待时'; }
        else { level = '凶'; levelText = '此事不利，阻力重大，宜止步另谋他途'; }

        text += `【结论】${level} —— ${levelText}\n\n`;
        text += `【断语依据】\n${reasons.map(r => '· ' + r).join('\n')}\n\n`;

        // ---- 结论之依据：经典原著 ----
        const qCites = this.questionCites(questionType);
        if (qCites.length > 0) {
            text += `【取用与断法依据】\n`;
            qCites.forEach(c => { text += `· ${this.citeLine(c)}\n`; });
            text += '\n';
        }

        text += `【${guide.title}断法要点】\n`;
        text += `宜：${guide.good.map(g => '· ' + g).join('\n')}\n`;
        text += `忌：${guide.bad.map(g => '· ' + g).join('\n')}\n`;
        text += `补充：${guide.extra}\n`;

        // 本卦实际符合哪几条「宜 / 忌」——据数据列出
        const matched = this.matchGuideRules(paiguaResult, yongShen, questionType);
        if (matched.good.length || matched.bad.length) {
            text += `\n【本卦实况对照】\n`;
            matched.good.forEach(g => { text += `✔ 合于「宜」：${g}\n`; });
            matched.bad.forEach(g => { text += `✘ 合于「忌」：${g}\n`; });
        }

        return { text: text, level: level, score: score, reasons: reasons, guide: guide };
    }

    /**
     * 依本卦实际数据，检查问事断法要点中「宜 / 忌」哪些条符合
     */
    matchGuideRules(paiguaResult, yongShen, questionType) {
        const good = [], bad = [];
        const yaos = paiguaResult.yaoData || [];
        const yongYaos = yongShen.yaos || [];
        const has = (lq, pred) => yaos.some(y => y.liuQin === lq && pred(y));

        // 通用：旺相 / 空破 / 持世
        if (yongYaos.some(y => y.wangShuai.overall === '极旺' || y.wangShuai.overall === '旺')) {
            good.push(`用神${yongShen.type}旺相有气`);
        }
        if (yongYaos.some(y => y.kongPo.isKong)) bad.push('用神逢旬空（虚而不实）');
        if (yongYaos.some(y => y.kongPo.isPo)) bad.push('用神逢月破（本期受挫）');
        if (has(yongShen.type, y => y.shiYing === '世')) good.push('用神持世');
        if (has(yongShen.type, y => y.shiYing === '应')) good.push('用神临应');

        switch (questionType) {
            case 'wealth':
                if (has('兄弟', y => y.isChanging && y.strength >= 5)) bad.push('兄爻旺动克财（破财、竞争）');
                if (has('子孙', y => y.isChanging && y.strength >= 5)) good.push('子孙旺动生财');
                break;
            case 'career':
                if (has('子孙', y => y.isChanging && y.strength >= 5)) bad.push('子孙旺动克官鬼（功名忌子孙）');
                if (has('父母', y => y.wangShuai.overall === '旺' || y.wangShuai.overall === '极旺')) good.push('父母爻旺相生官鬼（有名文书）');
                break;
            case 'relationship': {
                const shi = yaos.find(y => y.shiYing === '世');
                const ying = yaos.find(y => y.shiYing === '应');
                if (shi && ying) {
                    if (JIEGUA_DB.isChong(shi.diZhiChar, ying.diZhiChar)) bad.push('世应相冲（聚少离多）');
                    if (JIEGUA_DB.isHe(shi.diZhiChar, ying.diZhiChar)) good.push('世应相合（两情相悦）');
                }
                break;
            }
            case 'health': {
                const sun = yaos.filter(y => y.liuQin === '子孙');
                const gui = yaos.filter(y => y.liuQin === '官鬼');
                if (sun.some(y => y.wangShuai.overall === '旺' || y.wangShuai.overall === '极旺')) good.push('子孙旺相得位（医药有效）');
                if (gui.some(y => y.wangShuai.overall === '旺' || y.wangShuai.overall === '极旺')) bad.push('官鬼旺相（病情沉重）');
                if (gui.some(y => y.kongPo.isKong)) bad.push('官鬼逢空（有疾难愈）');
                break;
            }
            case 'exam':
                if (has('官鬼', y => y.isChanging && y.strength >= 5)) bad.push('官鬼旺动克世（有压力）');
                if (has('父母', y => y.isChanging)) good.push('父母爻发动');
                break;
            case 'house': {
                const two = yaos.find(y => y.position === 2);
                if (two && two.wangShuai.overall !== '极衰' && two.wangShuai.overall !== '衰') good.push('二爻（宅位）得地');
                break;
            }
            case 'travel':
                if (yaos.some(y => y.liuShen === '玄武' && y.shiYing === '世')) bad.push('玄武临世（路途不宁）');
                if (yaos.some(y => y.liuShen === '白虎' && y.shiYing === '世')) bad.push('白虎临世（道路之险）');
                break;
            case 'children':
                if (has('官鬼', y => y.isChanging && y.strength >= 5)) bad.push('官鬼旺动克子孙（子女有灾）');
                break;
            case 'legal':
                if (has('朱雀', y => y.shiYing === '世')) bad.push('朱雀临世（口舌是非）');
                if (has('父母', y => y.wangShuai.overall === '旺' || y.wangShuai.overall === '极旺')) good.push('父母旺相（文书有力）');
                break;
            case 'lost':
                if (has('妻财', y => y.isChanging)) good.push('财爻发动');
                if (has('玄武', y => y.liuQin === '妻财')) good.push('玄武临财爻（失于阴私之处）');
                break;
            case 'others':
                break;
        }
        return { good, bad };
    }

    /**
     * 生成建议
     */
    generateAdvice(yongShen, changing, shiYing, fuShen, yingQi, yongShenType) {
        let advice = '【行动建议】\n';

        if (yongShen.strengthScore >= 6) {
            advice += '✅ 用神强旺有力：宜主动把握、乘势而为，此时不成则更待何时。\n';
        } else if (yongShen.strengthScore >= 4) {
            advice += '🔹 用神得地有气：事有基础，稳步推进即可成，不必大费周章。\n';
        } else if (yongShen.strengthScore >= 2.5) {
            advice += '⚖️ 用神不旺不衰：成败在人，须下苦功、审时度势，勿躁进亦勿放弃。\n';
        } else {
            advice += '⛔ 用神衰弱无力：宜守不宜进，暂缓其事、养精蓄锐，待时而动方有转机。\n';
        }

        if (yongShen.inFuShen) {
            advice += '🔍 用神伏藏：事情尚未明朗、真相未现，宜耐心探明、勿轻信表面信息，待冲开之时方见分晓。\n';
        }

        if (changing.hasChanging) {
            const pos = changing.positions;
            if (pos.length === 1) advice += '🔮 独发之爻为关键：细细体会该爻所主之人事、所在方位与所应之期。\n';
            if (pos.length >= 4) advice += '⚠️ 多爻齐动：变数繁多，切忌多头并进，宜聚焦一事、先定主次。\n';
        }

        if (shiYing.relation === '应克世') advice += '⚠️ 应爻克世：外部压力或他人掣肘明显，宜调整策略、寻求助力、勿孤军奋战。\n';
        if (shiYing.relation === '应生世') advice += '💫 应爻生世：有贵人相助或条件成熟，可适度借力、顺势推进。\n';
        if (shiYing.relation === '世生应') advice += '💸 世生应爻：多为主动付出而回报有限，注意投入与产出的平衡。\n';

        advice += `\n📌 ${yingQi.text.split('\n')[0]}\n`;
        advice += '\n※ 六爻之断，重在「审时度势」四字。卦象示其趋势，不可执为定数；谋事在人，成事在天。';

        return advice;
    }

    /**
     * 生成总体解读
     */
    generateOverall(hexagram, guaText, verdict, yongShen) {
        let text = `【卦象总论】\n`;
        text += `本卦《${hexagram.benGua.name}》（第${guaText.name ? hexagram.benGua.number : '?'}卦），`;
        if (hexagram.bianGua && hexagram.changingYaos?.length) {
            text += `动${hexagram.changingYaos.length}爻，变《${hexagram.bianGua.name}》。\n`;
        } else {
            text += '为静卦。\n';
        }
        text += `\n卦辞：「${guaText.text}」\n`;
        text += `卦义：${guaText.explanation}\n`;
        text += `卦断：${guaText.judgment}\n`;
        text += `\n${verdict.level ? '断语结论：' + verdict.level : ''}\n`;
        return text;
    }

    // ==========================================================
    //  简化解卦（排卦数据缺失时）
    // ==========================================================

    /**
     * 简化解卦
     */
    generateSimpleInterpretation(hexagram, questionType, gender) {
        const benGua = hexagram.benGua || {};
        const changingCount = hexagram.changingYaos?.length || 0;
        const bianGua = hexagram.bianGua;

        let overall = `卦象为《${benGua.name || '未知卦'}》。\n`;
        overall += `卦辞：${benGua.guaText || '暂无'}。\n`;
        overall += `解读：${benGua.explanation || '暂无'}。\n\n`;
        overall += changingCount > 0
            ? `有${changingCount}个动爻，变卦为《${bianGua?.name || '未知'}》，事体正在变化之中。\n`
            : '此为静卦，事体平稳，格局已定。\n';

        const yongShenType = this.getYongShenType(questionType, gender);

        return {
            questionType: questionType,
            gender: gender,
            yongShenType: yongShenType,
            yongShen: `【用神】${yongShenType}\n${this.getYongShenDesc(questionType, gender)}\n\n⚠️ 排卦数据不完整，无法详细分析用神旺衰。`,
            yuanShen: null, jiShen: null, chouShen: null,
            changingYaos: changingCount > 0 ? `卦中${changingCount}爻发动，变卦为《${bianGua?.name || '未知'}》。` : '本卦为静卦，无动爻。',
            shiYing: '世应不明，需完整排卦方能分析。',
            fuShen: '无排卦数据，无法定伏神。',
            heJu: '无排卦数据，无法分析三合局。',
            wuXing: '需排卦数据方能分析五行分布。',
            qiStrength: { level: '平', text: '卦气不明' },
            yingQi: '需完整排卦方能推算应期。',
            verdict: '【综合断语】数据不足，无法给出完整断语。\n\n请重新起卦，确保排卦引擎正常工作。',
            guaText: { text: benGua.guaText, explanation: benGua.explanation, judgment: benGua.judgment },
            advice: '建议重新起卦或检查排卦引擎是否正常加载。',
            overall: overall
        };
    }
}

// 辅助：从排卦结果取动爻列表
function paiguaResultChanging(paiguaResult) {
    return (paiguaResult.yaoData || []).filter(y => y.isChanging);
}

// 创建全局实例
const jieGuaEngine = new JieGuaEngine();

if (typeof module !== 'undefined' && module.exports) {
    module.exports = jieGuaEngine;
} else if (typeof window !== 'undefined') {
    window.jieGuaEngine = jieGuaEngine;
}
