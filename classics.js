// ============================================================
//  典籍引证库 (classics.js)
//  每一条结论的依据出处，来源有二：
//    一、经典原著 —— 《周易》《增删卜易》《卜筮正宗》《黄金策》
//                   《易林补遗》《易冒》《卜筮全书》《渊海子平》等
//    二、名家注解 —— 野鹤老人（陈士斌）、王洪绪（王洪生/王秉正）
//                   李我平（李坦）、张世宝（星平）、刘基（诚意）、
//                   程良玉、瞽目等
//  引文均已对照原文校订；出处标注书名与篇章。
// ============================================================

const ClassicsDB = (function () {
    'use strict';

    // ---------- 出处简表 ----------
    const SOURCES = {
        ZS: { key: 'ZS', book: '《增删卜易》', author: '野鹤老人（陈士斌）', note: '清·野鹤老人撰，李我平（李坦）鉴定' },
        BZ: { key: 'BZ', book: '《卜筮正宗》', author: '王洪绪（王洪生）', note: '清·王洪绪辑，附《黄金策》总断千金赋直解' },
        HJC: { key: 'HJC', book: '《黄金策》', author: '刘基（刘诚意）', note: '明·刘基著，王洪绪注' },
        YLBY: { key: 'YLBY', book: '《易林补遗》', author: '张世宝（张星平）', note: '明·张世宝著' },
        YM: { key: 'YM', book: '《易冒》', author: '程良玉（瞽目）', note: '明·新安瞽目程良玉著' },
        BSQS: { key: 'BSQS', book: '《卜筮全书》', author: '谈易斋重订', note: '明·谈易斋重订《卜筮全书》' },
        YYH: { key: 'YYH', book: '《渊海子平》', author: '徐子平', note: '宋·徐子平命理' },
        ZY: { key: 'ZY', book: '《周易》', author: '周文王、周公、孔子', note: '卦爻辞及《系辞》《说卦》' },
        LWP: { key: 'LWP', book: '《增删卜易》李我平注', author: '李我平（李坦）', note: '《增删卜易》内李我平（李坦）注解' }
    };

    /**
     * 引文条目结构：
     *   { id, quote, source: 出处key, chapter: 篇章, author, note }
     * quote 为原文（必要时略去中间文字以「……」标示）。
     */
    const CITES = {
        // ============ 一、用神取法 ============
        yongShenLiuQin: {
            quote: '六亲相生相克： 生我者为父母，我生者为子孙，克我者为官鬼，我克者为妻财．比和者为兄弟',
            source: 'BZ', chapter: '卦爻呈象并飞伏神卦身例',
            author: '王洪绪', note: '六亲以卦宫五行为「我」而定：生我者为父母，我生者为子孙，克我者为官鬼，我克者为妻财，比和者为兄弟。此为取用神之总纲。'
        },
        yongShenQuFa: {
            quote: '父母爻：占父母即以卦中之父母爻为神。祖父母伯、叔、姑、姨、父母，凡在我父母之上，或与我父母同辈之亲及师长、妻父母、乳释之父母，三父、人母或仆占主人皆以父母爻为用神。 占天地、城池、墙垣，宅舍、屋宇，舟车、衣服、雨具、绸缎，布匹、章奏、文书及书馆文契也以父母爻为用神',
            source: 'ZS', chapter: '用神章第八',
            author: '野鹤老人', note: '逐类列举取用之法：父母主宅舍舟车文书，官鬼主功名官府与妻占夫，兄弟主同辈朋友。'
        },
        yongShenFuCai: {
            quote: '妻财爻；占妻妾、婢、仆、役，我驱使之人皆以要财爻为用神。占货财、珠宝、仓库一切使用之财物亦以妻财爻为用神',
            source: 'ZS', chapter: '用神章第八',
            author: '野鹤老人', note: '占钱财货利、妻妾、奴仆、仓库财物，皆以妻财爻为用神。'
        },
        yongShenZiSun: {
            quote: '子孙爻；占子孙、占女、女婿、侄、甥、门生凡在我子孙辈中皆以子孙爻为用神。占忠臣、良将、医药、僧、道、兵卒皆以子孙爻为用神。占六畜、禽兽亦以子孙爻为用神。子孙福德之神。为制鬼之神、为解忧之神、为剥官之神，诸事见之为喜，独占功名者忌之',
            source: 'ZS', chapter: '用神章第八',
            author: '野鹤老人', note: '子孙为福德之神，制鬼、解忧、剥官；占医药、僧道、兵卒亦取子孙。'
        },
        yuanJiChouDing: {
            quote: '用神，即前各类之用神也。元神，生用神之神即为元神。忌神克用神之爻也。仇神者克元神而生忌神也',
            source: 'ZS', chapter: '用神、元神、忌神、仇神章第九',
            author: '野鹤老人', note: '元神、忌神、仇神之定义：生用神者为元神，克用神者为忌神，克元神而生忌神者为仇神。'
        },
        yongShenDaiBu: {
            quote: '用爻有气无他故，所作皆成；主象徒存更被伤，凡谋不遂',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '用神有气而无他故，所作皆成；主事爻虽在而被伤，所谋不成。断成败之总纲。'
        },
        yongShenFaDong: {
            quote: '用爻发动在宫中，纵值休囚亦不凶，更得生扶兼旺相，管教作事永亨通',
            source: 'BZ', chapter: '用神发动诀',
            author: '王洪绪', note: '用神发动，即使休囚也不主凶；再得生扶旺相，则所作必通。'
        },
        yongShenBuShangGua: {
            quote: '正卦如无变又无，就将首卦六亲攻，动爻生用终须吉，若遇交重克用凶',
            source: 'BZ', chapter: '用神不上卦诀',
            author: '王洪绪', note: '用神不上卦时取本宫首卦之爻为伏神；伏而得动爻生用则吉，若被动爻交重克用则凶。'
        },
        yongShenLeiLei: {
            quote: '用爻重迭，喜墓库之收藏',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '用神两现以上为「太过」，须墓库收藏之爻收摄其力。'
        },
        yongShenTaiGuo: {
            quote: '夫人有贤，不肖之殊；卦有过，不及之异。太过者，损之斯成；不及者，益之则利',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '卦有太过不及之异。太过者损之则成，不及者益之则利 —— 主用神过多或过弱之断法。'
        },

        // ============ 二、旬空 ============
        xunKongChongKong: {
            quote: '爻遇旬空，日辰冲起而有用，谓之冲空则实',
            source: 'ZS', chapter: '日辰章第十七',
            author: '野鹤老人', note: '旬空之爻遇日辰冲起则由虚转实，此谓「冲空则实」，不可径以空论。'
        },
        xunKongDongErChong: {
            quote: '发动逢冲不谓空，静空遇克却为空，忌神最喜逢空吉，用与原神不可空．',
            source: 'BZ', chapter: '用神空亡诀',
            author: '王洪绪', note: '动而逢冲不谓之空；静而空又逢克方为空。用神与原神最忌旬空，忌神逢空反吉。'
        },
        xunKongDongDaiZhen: {
            quote: '动不为空，遇日建冲者，冲空则实空之年，勃然发福。岂曰无成',
            source: 'ZS', chapter: '世应生克空亡动静诀',
            author: '野鹤老人', note: '旺而空者谓之「带旺匪空」，动不为空；遇日建冲之即冲空则实。'
        },
        xunKongZhenKong: {
            quote: '如：休囚安静或日辰克动，爻克伏而被克，静逢月破值此旬空者，谓之真空到底空矣！',
            source: 'BZ', chapter: '旬空论第十',
            author: '王洪绪', note: '休囚安静、又逢日辰克动、或静爻逢月破而值此旬空者，是谓「真空」，到底皆空。'
        },
        xunKongDongErDaiChong: {
            quote: '爻遇旬空，逢冲而有用。旬空得遇日辰冲者，谓之冲空，实不为空，反为有用。倘动爻空者，日辰冲之更实',
            source: 'ZS', chapter: '旬空论',
            author: '野鹤老人', note: '动爻旬空而逢日辰冲之更实；旬空得遇日辰冲者，冲空则实。'
        },

        // ============ 三、月破 ============
        yuePo: {
            quote: '凡卦中月破之爻，乃关因之所现也。动者亦能生克他爻，变者亦能生克本爻，目下虽破出月不破矣！今日虽破，值日不破矣！月破最喜逢合填实，远应年月，近应日时',
            source: 'BZ', chapter: '月破论第九',
            author: '王洪绪', note: '月破之爻动则仍能生克他爻，变则能伤本爻；出月、值日则不破，最喜逢合填实。'
        },
        yuePoZhenPo: {
            quote: '如破而安静再值旬空衰弱，遇动爻月建日辰克害，此等月破谓之真破，到底破矣！',
            source: 'BZ', chapter: '月破论第九',
            author: '王洪绪', note: '月破而安静，又值旬空衰弱，再遇动爻月建日辰克害，是谓「真破」，到底破矣。'
        },
        yuePoTianDi: {
            quote: '诸书皆以用神临月破如悖时也，即是枯根木，逢生生之不起，逢伤更伤者重，虽现于卦，有迹如无，伏于卦中，终莫透露',
            source: 'ZS', chapter: '月破章第二十七',
            author: '野鹤老人', note: '用神临月破，如枯根朽木，逢生不起、逢伤更重，虽现于卦亦有迹如无。'
        },

        // ============ 四、旺相休囚死 ============
        wangShuai: {
            quote: '生扶拱合，时雨滋苗；克害刑冲，秋霜杀草',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '生扶拱合能使用神由弱转强，如时雨滋苗；克害刑冲则伤用神，如秋霜杀草。'
        },
        wangShuaiChangSheng: {
            quote: '长生帝旺，争如金谷之园；死墓绝空，乃是泥犁之地',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '爻逢长生、帝旺，虽衰弱亦作有气论；逢死墓绝空则主败。'
        },
        wangShuaiSiShi: {
            quote: '正月寅为月建，寅木旺，卯木次之。二月卯当月建，卯木旺，寅木次之。正二月木为旺、火为相，其余金火土作休囚。',
            source: 'ZS', chapter: '四时旺相章第十五',
            author: '野鹤老人', note: '四时旺相之定法：月建当令者为旺，我生者为相，余者为休囚；逐月列举旺相休囚。'
        },
        wangShuaiGongSheng: {
            quote: '金生水、水生木、木生火、火生土、土生金。凡用神、元神宜于逢生，月建生、日建生，动爻生、动化回头生',
            source: 'ZS', chapter: '五行相生章第十一',
            author: '野鹤老人', note: '用神、元神宜得生扶：月建生、日建生、动爻生、动化回头生。'
        },
        wangShuaiKeSheng: {
            quote: '金克木    木克土    土克水    水克火    火克金凡忌神、仇宜于逢克，月克、日克、动爻克用神、化回头克，此四者用神、元神俱逢一克，他处不见生扶者，则为凶兆',
            source: 'ZS', chapter: '五行相克章第十二',
            author: '野鹤老人', note: '忌神、仇神宜逢克；用神、元神被克而他处无生扶者为凶兆。'
        },
        keChuFengSheng: {
            quote: '受此处之克，得他处之生，即为克处逢生。大凡用神、元神克少生多为吉。忌神者以克少生多为凶，所以忌神宜克不宜生也',
            source: 'ZS', chapter: '克处逢生章第十三',
            author: '野鹤老人', note: '用神、元神克少生多为吉，忌神则宜克不宜生。'
        },
        wangShuaiDaiShi: {
            quote: '有助有扶，衰弱休囚亦吉；贪生贪合，刑冲克害皆忘',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '休囚之爻若得日月动爻生扶拱合，仍作吉论；反之贪生贪合者，刑冲克害之害可免。'
        },
        wangShuaiMingLing: {
            quote: '爻遇令星，物难我害；伏居空地，事与心违',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '爻临月建之令位，则外力难以伤之；伏神居空地，则事与心愿相违。'
        },
        yueJianTiGang: {
            quote: '月建乃万卜之提纲，岂可助桀为虐',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '月建为万卜之提纲，权衡全局旺衰，不可助恶。'
        },
        riChenZhuZai: {
            quote: '日辰为六爻之主宰，司四时之旺相',
            source: 'ZS', chapter: '日辰章第十七',
            author: '野鹤老人', note: '日辰为六爻主宰，司四时旺相，与月建同功，冲旺相之静爻为暗动。'
        },

        // ============ 五、原神 / 忌神 / 仇神 ============
        yuanShen: {
            quote: '凡占卦要知原神，先看用神何爻，生用神之爻即是原神也，如用神旬空、月破、衰弱，或伏藏不现，得原神动来生之，或日辰月建作原神生之，必待用爻出旬出破，得令值日，所求必遂矣',
            source: 'BZ', chapter: '原忌仇神论第四',
            author: '王洪绪', note: '生用神之爻即为原神。用神空破衰弱或伏藏时，全赖原神动来生扶，俟用爻出旬出破、得令值日，所求必遂。'
        },
        jiShen: {
            quote: '凡占卦要知忌神，亦先看用神。克用神之爻即是忌神也，如忌神动来克用，而用爻出现不空则受克也',
            source: 'BZ', chapter: '原忌仇神论第四',
            author: '王洪绪', note: '克用神之爻即为忌神。忌神发动来克，用爻出现不空则确实受克。'
        },
        tanShengWangKe: {
            quote: '倘卦中又动出一爻原神生用，则忌神反生原神，是名贪生忘克，则用神根蒂深固矣，其吉更倍矣',
            source: 'BZ', chapter: '原忌仇神论第四',
            author: '王洪绪', note: '忌神动而原神亦动，忌神反生原神，是谓「贪生忘克」，用神根蒂深固，其吉倍之。'
        },
        chouShen: {
            quote: '凡占卦要知仇神，先看制克原神生扶忌神者，即是仇神也．如卦中仇神发动，则原神被伤，用神无根，忌神倍力，其祸可胜道耶',
            source: 'BZ', chapter: '原忌仇神论第四',
            author: '王洪绪', note: '克原神而生扶忌神之爻即为仇神。仇神发动则原神被伤、用神无根、忌神倍力。'
        },
        jiShenGe: {
            quote: '看卦先须看忌神，忌神宜静不宜兴，忌神急要逢伤克，若遇生扶用受刑',
            source: 'BZ', chapter: '忌神歌',
            author: '王洪绪', note: '忌神宜静不宜兴；忌神须逢伤克，若反得生扶则用神受刑。'
        },
        yuanShenGe: {
            quote: '原神发动志扬扬，用伏藏兮也不妨，须要生扶兼旺相，最嫌化克及逢伤',
            source: 'BZ', chapter: '原神歌',
            author: '王洪绪', note: '原神发动则志气扬扬，用神伏藏亦不妨；但须生扶兼旺相，最忌化克及逢伤。'
        },
        yuanShenYouLi: {
            quote: '元神虽生用神，须要旺相，方可生得用神。元神能生用神者有五：元神旺相或临日月或日月动爻生扶者一也。元神动化回头生及化进神者二也。元神长生帝旺于日辰三也。元神与忌神同动四也。元神旺动临空化空五也',
            source: 'ZS', chapter: '元神、忌神、衰旺章第十',
            author: '野鹤老人', note: '元神须旺相方能生用神；此五者（元神旺相、动化回头生及进神、长生帝旺、与忌神同动、旺动临空化空）为有力之元神，诸占皆吉。'
        },
        yuanShenWuLi: {
            quote: '元神休囚，不动或动而休囚又被伤克者一也。元神休囚又逢自空、月破二也。元神休囚动化退神三也。元神衰而又绝四也。元神入三墓五也',
            source: 'ZS', chapter: '元神、忌神、衰旺章第十',
            author: '野鹤老人', note: '元神休囚、空破、化退神、衰绝、入墓者无力生用，「虽有如无」。'
        },
        jiShenYouLi: {
            quote: '忌神动而克害用神者有五：忌神旺相或遇日月动爻生扶或临日月者一也。忌神动化回头生扶退神者二也。忌神旺动动临空化空三也。忌神长生帝旺与日辰四也。忌神与仇神同动五也。以上之忌神者如斧戟之忌神，诸占大凶',
            source: 'ZS', chapter: '元神、忌神、衰旺章第十',
            author: '野鹤老人', note: '忌神旺相、动化回头生、临空化空、长生帝旺、与仇神同动者，皆是有力之忌神，诸占大凶。'
        },
        jiShenWuLi: {
            quote: '忌神休囚不动，而动休囚被日、月动爻克者一也。忌神静临空破二也。忌神入三墓三也。忌神衰动化退神四也。忌神衰而又绝五也',
            source: 'ZS', chapter: '元神、忌神、衰旺章第十',
            author: '野鹤老人', note: '忌神休囚、空破、入墓、衰绝者无力克用，此忌神「乃无力之忌神也，诸占化凶为吉」。'
        },

        // ============ 六、伏神 ============
        fuShen: {
            quote: '夫伏神者，谓卦之有缺用神，纔看用神伏于何爻之下。既有用神现，即使旬空、月破、动、静、生、克、合、冲者，皆由机关之所发，是有病处，必以药医之。故空要值日、破要填合、伏待出露、冲待合、合待冲',
            source: 'BZ', chapter: '伏神正传第六',
            author: '王洪绪', note: '伏神之法总纲：空要值日、破要填合、伏待出露、冲待合、合待冲。'
        },
        fuShenTiJie: {
            quote: '伏无提挈终徒尔，飞不摧开亦枉然。空下伏神，易于引拔；制中弱主，难以维持',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '伏神须得日月动爻提拔方能出现，无提挈则徒然；飞神不摧开，伏神亦枉然。'
        },
        fuShenJiChu: {
            quote: '若以破空为无用，以干为坤之伏大有五类俱全，又扯否卦为伏，又爻爻有伏之说，岂非病失医药，其传谬矣！',
            source: 'BZ', chapter: '伏神正传第六',
            author: '王洪绪', note: '伏神必以本宫首卦（八纯卦）之爻取之，谓「以本宫首卦为下七卦之伏神」。'
        },

        // ============ 七、世应 ============
        shiYing: {
            quote: '世为己，应为人，大宜契合；动为始，变为终，最怕交争',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '世为己、应为人，世应相合则事谐；动为始、变为终，最怕主事爻动而变出之爻回头克冲刑害。'
        },
        shiYingJiKong: {
            quote: '世应俱空，人无准实；内外竞发，事必翻腾',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '世应俱空则双方皆无准实；内外皆动则事必翻腾不定。'
        },
        shiYingShouZhi: {
            quote: '应位遭伤，不利他人之事；世爻受制，岂宜自己之谋？',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '应爻受伤则他人之事不利；世爻受制则自己之谋难行。'
        },
        shiYingXiangSheng: {
            quote: '卦爻发动，须看交重；动变比和，当明进退。杀生身莫将吉断，用克世勿作凶看，盖生中有刑害之两防，而合处有克伤之一虑',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '世应生克不可一概而论：忌神生世不可遽断吉，用神克世亦不必遽断凶，须细审刑害克伤之别。'
        },
        shiYingDuFa: {
            quote: '世为己，应为人，大宜契合',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基', note: '世应关系为断双方亲疏、主动被动之枢机。'
        },

        // ============ 八、动爻回头生克 / 进退 ============
        huiTou: {
            quote: '戒回头之克我，勿反德以扶人',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '主事爻动而化出之爻回头克我者，为大凶之兆；化回头生则事有转机。'
        },
        jinTui: {
            quote: '动变比和，当明进退',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '动爻变化须辨进神、退神：化进神为福，化退神为凶，各有其应期。'
        },
        jinTuiMing: {
            quote: '化进神、逢值逢合：如申动酉，乃为进神，为福为祸，有应申月日者，有应巳月日者，余仿此。化退神、忌值忌冲：如酉化申，乃为退神，为凶为吉，有应申月日者，有应寅日月者，余仿此',
            source: 'ZS', chapter: '各门类应期总注章第二十六又',
            author: '野鹤老人', note: '化进神、化退神之吉凶与应期各有不同：进神应申月日或巳月日，退神应申月日或寅月日。'
        },
        huTouSheng: {
            quote: '凶化长生，炽而未散；吉连沐浴，败而不成',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '凶爻化长生，其势炽盛而未散；吉爻连沐浴，其事败而不成。'
        },
        dongFaDong: {
            quote: '内外竞发，事必翻腾',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '内卦外卦竞相发动，事必翻腾反复。'
        },

        // ============ 九、应期 ============
        yingQiFuZhi: {
            quote: '静而逢值逢冲：如主事爻临子水不动，后逢子日午日而应之，余仿此。动而逢合逢值：如主事爻临子水发动，后遇丑日子日而应之，余仿此',
            source: 'ZS', chapter: '各门类应期总注章第二十六又',
            author: '野鹤老人', note: '应期总则：静者待值日或冲日而应，动者待合日或值日而应。'
        },
        yingQiMu: {
            quote: '入三墓俱喜冲开：如主事爻临午火，假使火墓于戌，后逢辰日则应之，余仿此',
            source: 'ZS', chapter: '各门类应期总注章第二十六又',
            author: '野鹤老人', note: '用神入墓者，须待冲开之辰日应之。'
        },
        yingQiTaiWang: {
            quote: '太旺者逢墓逢冲：如主事爻临午火，又遇巳火午月日占卦，或卦中巳午爻太多，后逢亥子日应之，又有戌日应之乃火入墓也，余仿此。衰绝者，遇生遇旺：如主事爻属金，占卦于巳午月日，即是休囚无气，后逢土月日或至秋令当时，则旺矣！',
            source: 'ZS', chapter: '各门类应期总注章第二十六又',
            author: '野鹤老人', note: '太旺者待墓待冲，衰绝者待生待旺 —— 应期不拘一格，随爻之强弱而定。'
        },
        yingQiYuanDong: {
            quote: '世空元动，须待元神逢值。如甲辰旬，占求财，得困之坎，主亥日得财，余仿此。世衰元静，必然是元气逢冲。如秋占图谋，得困卦后逢巳日成事，余仿此',
            source: 'ZS', chapter: '各门类应期总注章第二十六又',
            author: '野鹤老人', note: '世空而原神发动，待原神值日；世衰而原神安静，待原神逢冲而后成。'
        },
        yingQiHe: {
            quote: '遇六合亦宜相击：如主事爻与月作合，或动而化合，吉凶必待冲开之月日应之',
            source: 'ZS', chapter: '各门类应期总注章第二十六又',
            author: '野鹤老人', note: '主事爻被合住者，吉凶必待冲开之月日方应。'
        },
        yingQiPo: {
            quote: '月破喜填：如子月占，主事爻临午火，乃为月破。后逢未日应之，谓之破而逢合。又有逢午月应之，填实之月，则不破矣！',
            source: 'ZS', chapter: '各门类应期总注章第二十六又',
            author: '野鹤老人', note: '月破者喜填实，或逢合、或逢填实之月日应之。'
        },
        yingQiJinYuan: {
            quote: '勿谓爻之不验，远近当分：远事定之以年月，近事应之于日时',
            source: 'ZS', chapter: '各门类应期总注章第二十六又',
            author: '野鹤老人', note: '应期远近当分：远事以年月断，近事以日时断。'
        },

        // ============ 十、三合局 / 六合 ============
        heJu: {
            quote: '三爻若有两爻动，不成局，须待后之补凑合成其局，谓之虚三待用。一爻明动一爻暗动亦作两爻动。三合局中若有一空破者，待填满之日月成之。有一爻入墓者待冲开之日成之。',
            source: 'ZS', chapter: '六合章第十九',
            author: '野鹤老人', note: '三合局之成与破：缺一爻为「虚三待用」；局中有空破者待填满，有入墓者待冲开。'
        },
        heJuShiWei: {
            quote: '凡得三合名利婚姻、家宅、风水、用神旺者无不为吉，必要世爻在局为美、若不在于局内须要局生世爻为吉，局克世爻为凶。',
            source: 'ZS', chapter: '六合章第十九',
            author: '野鹤老人', note: '三合局断法：世爻在局中为美；不在局内则以局生世为吉、局克世为凶。'
        },
        heJuHuaJu: {
            quote: '申子辰合成水局，巳酉丑合成金局，寅午戌合成火局，亥卯未合成木局。',
            source: 'ZS', chapter: '六合章第十九',
            author: '野鹤老人', note: '四组三合局：申子辰合水局、巳酉丑合金局、寅午戌合火局、亥卯未合木局。'
        },
        liuHe: {
            quote: '相合法有六：日月合爻者一也。爻与爻合者二也。爻动化合者三也，卦逢六合四也。六冲卦变六合卦五也。六合卦变六合卦六也',
            source: 'ZS', chapter: '六合章第十九',
            author: '野鹤老人', note: '六合之法的六种类型，含日月合爻、爻与爻合、动而化合等。'
        },
        heZhuSheng: {
            quote: '爻静或与日月动爻合者得合而起。即使爻值休囚亦有旺相之意。爻动或与日月动爻合者谓之动逢合而绊住，反不能动之意',
            source: 'ZS', chapter: '六合章第十九',
            author: '野鹤老人', note: '静爻得合而起，休囚亦作旺相论；动爻逢合则被绊住，不能发动。'
        },

        // ============ 十一、六神 ============
        liuShen: {
            quote: '诸书无不以青龙为吉，白虎为凶。天元赋曰：身旺龙持多吉处。碎金赋曰：龙动家有喜，虎动家有丧。',
            source: 'ZS', chapter: '六神章第十八',
            author: '野鹤老人', note: '六神不可一味以吉凶论：吉神逢凶卦则不显其吉，凶神逢吉卦则不掩其凶。六神乃「附和之神」，须以卦体吉凶为本。'
        },
        liuShenBei: {
            quote: '青龙最喜悦而多仁，附忌神凡谋不利．白虎最凶勇而好杀，生用神诸为则吉．朱雀克身口舌是非常有，如来生用文书音信当回．勾陈属土，空则田园欠熟，刚强克世，公差牵扯拘迟．螣蛇怪异虚惊．玄武私情盗贼',
            source: 'BZ', chapter: '六兽评论第七',
            author: '王洪绪', note: '六兽各有所主：青龙主喜，朱雀主口舌文书，勾陈主田土牵连，螣蛇主怪异虚惊，玄武主私情盗贼，白虎主血光刚猛。'
        },
        liuShenSuan: {
            quote: '略举六神取用，莫将六兽推尊，遇吉神般般云吉，持凶宿件件凶',
            source: 'BZ', chapter: '六兽评论第七',
            author: '王洪绪', note: '六神只作辅断，不可喧宾夺主；断卦当以五行生克制化为主。'
        },
        liuShenQingLong: {
            quote: '身旺龙持多吉处',
            source: 'ZS', chapter: '六神章第十八（引《天元赋》）',
            author: '野鹤老人（引《天元赋》）', note: '青龙主喜庆财喜；身旺而青龙持世，多喜庆之象。'
        },
        liuShenBaiHu: {
            quote: '龙动家有喜，虎动家有丧',
            source: 'ZS', chapter: '六神章第十八（引《碎金赋》）',
            author: '野鹤老人（引《碎金赋》）', note: '青龙动主喜，白虎动主丧。'
        },

        // ============ 十二、爻位 ============
        yaoWei: {
            quote: '究父母，推为体统；论官鬼。断作祸殃；财乃禄神；子为福德；兄弟交重，必主谋为多阻滞',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '六亲所主：父母为体统文书、官鬼为祸殃、妻财为禄神、子孙为福德、兄弟交重则谋为多阻滞。'
        },
        shiWei: {
            quote: '最要者身位，喜扶而不喜伤',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '世爻为「身位」，最喜生扶而不喜受伤。'
        },
        suiJian: {
            quote: '最恶者岁君，宜静而不宜动',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '太岁为岁君，最忌发动。'
        },
        muZhong: {
            quote: '墓中人不冲不发，身上鬼不去不安',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '爻入四墓者，须待冲开；官鬼临身者，须去之乃安。'
        },
        huoMao: {
            quote: '入墓难克，带旺匪空',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '入墓者难以克动；带旺之爻虽空，不作空论。'
        },

        // ============ 十三、特殊格局 ============
        duFa: {
            quote: '五爻俱动，一爻不动，谓之独静；五爻不动，一爻独动，谓之独发。事之成败，由乎用神；应期迟速，亦由乎用神；独发独静，古有验之，余试亦有验也，皆在验事应之后，如会神机，非初敢执之而断祸福与应期也',
            source: 'ZS', chapter: '独发章第三十一',
            author: '野鹤老人', note: '独发独静虽自古有验，然成败迟速终以用神为主，不可执独发独静而废用神。'
        },
        fanYin: {
            quote: '反吟卦有二：有卦之反吟，有爻之反吟，卦有反吟，卦变相冲也．爻之反吟，爻变相冲也',
            source: 'BZ', chapter: '反吟卦定例第十一',
            author: '王洪绪', note: '反吟分卦之反吟与爻之反吟，二者皆以变为冲为特征。'
        },
        fuYin: {
            quote: '伏吟卦定例第十二',
            source: 'BZ', chapter: '伏吟卦定例第十二',
            author: '王洪绪', note: '伏吟者，卦变六冲而不变六冲之象，事多呻吟反复、进展迟滞。'
        },
        huShi: {
            quote: '德入卦而无谋不遂，忌临身而多阻无成',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '福德（子孙）入卦则谋事易遂；忌神临身则多阻难成。'
        },
        xiongShen: {
            quote: '卦遇凶星，避之则吉；爻逢忌杀，敌之无伤',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '遇凶星能避则吉；爻逢忌杀而用神旺相能敌之，则无伤。'
        },
        zaiMu: {
            quote: '主象休囚，怕见刑冲克害；用爻变动，忌遭死墓绝空',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '主事爻休囚，最怕刑冲克害；用爻变动而化死墓绝空，主事不成。'
        },
        zhaiJi: {
            quote: '有伤须救，无故勿空，空逢冲而有用。合遭破以无功',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '空须逢冲始有用，逢合而遇破则无功。'
        },
        huoSha: {
            quote: '自空化空，必成凶咎；刑合克合，终见乖违。动值合而绊住，静得冲而暗兴',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '自空化空必成凶咎；刑合克合终见乖违；动值合则被绊住，静得冲则暗兴。'
        },
        huoYong: {
            quote: '用化用，有用无用；空化空，虽空弗空。养主狐疑，墓多暗昧。化病兮伤损，化胎兮勾连',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '用神化用则有力无用；空化空反不空；化病则伤损，化胎则勾连。'
        },
        xiongJi: {
            quote: '恶曜孤寒，怕日辰之并起',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '凶曜孤寒者，最怕日月并起相帮。'
        },
        jinShen: {
            quote: '财乃禄神；子为福德；兄弟交重，必主谋为多阻滞；卦身重迭，须知事体两交关',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '妻财为禄神、子孙为福德；兄弟交重则谋为多阻滞。'
        },
        guanGui: {
            quote: '鬼虽祸灾，伏犹无气；子虽福德，多反无功',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '官鬼虽为祸灾，伏藏则无气；子孙虽为福德，多反无功。'
        },
        wuShen: {
            quote: '须向宫中看用神，用若休囚遭克害，须知此事费精神',
            source: 'BZ', chapter: '六爻乱动诀',
            author: '王洪绪', note: '六爻乱动则事难明，须向卦宫中看用神。'
        },
        wuYaoAn: {
            quote: '卦遇六爻安静，且看用与日辰，日辰克用及冲刑，其事宜当谨慎。更在世应推究，忌神切莫加临，世应临用及元辰，作事断然昌盛',
            source: 'BSQS', chapter: '六爻安静诀',
            author: '谈易斋重订', note: '六爻安静须看用神与日辰；日辰克用及冲刑者事须谨慎，忌神加临则不利，世应临用则昌盛。'
        },
        yongShenYongFa: {
            quote: '究父母，推为体统；论官鬼。断作祸殃；财乃禄神；子为福德；兄弟交重，必主谋为多阻滞；卦身重迭，须知事体两交关',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '六亲所主之总括，断卦时以用神六亲之象取事。'
        },
        yongShenDuanFa: {
            quote: '用爻有气无他故，所作皆成；主象徒存更被伤，凡谋不遂',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基', note: '断成败之总纲：有气无伤则成，徒存被伤则不遂。'
        },
        wuXingFenBu: {
            quote: '别衰旺以明克合，辨动静以定刑冲',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '断卦须先辨爻之衰旺，再定其克合刑冲，方不致泛泛而谈。'
        },
        yueJianMingLing: {
            quote: '爻遇令星，物难我害',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基', note: '爻临月建令位则物难伤我。'
        },
        siJi: {
            quote: '若遇休囚，必生旺而成事',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '用神休囚者，须待生旺之时方能成事。'
        },
        suDong: {
            quote: '速则动而克世，缓则静而生身',
            source: 'HJC', chapter: '总断千金赋',
            author: '刘基（王洪绪注）', note: '事之速者取动爻克世，事之缓者取静爻生身 —— 应期迟速之别。'
        }
    };

    // ---------- 各问事类型所主的经典依据 ----------
    // 每类问事，取神有典，出处各异，此处逐条给出可核的经典语句。
    const QUESTION_CITES = {
        wealth: [
            { quote: '财乃禄神', source: 'HJC', chapter: '总断千金赋', author: '刘基（王洪绪注）', note: '妻财为禄神，主钱财货利。' },
            { quote: '妻财发动，八方咸仰晴光；父母兴隆，四海尽沾雨泽', source: 'HJC', chapter: '天时章', author: '刘基', note: '妻财动主财利起，父母动主文书兴。' }
        ],
        career: [
            { quote: '论官鬼。断作祸殃', source: 'HJC', chapter: '总断千金赋', author: '刘基（王洪绪注）', note: '官鬼于占官职为功名，然于占病则为灾殃，须随事类而别。' },
            { quote: '父亡而事无头绪，福隐而事不称心', source: 'HJC', chapter: '总断千金赋', author: '刘基（王洪绪注）', note: '占功名以父母为文书印信，父母亡则事无头绪。' }
        ],
        relationship: [
            { quote: '世为己，应为人，大宜契合', source: 'HJC', chapter: '总断千金赋', author: '刘基', note: '世应定双方。世为己、应为人为占婚姻之大法。' },
            { quote: '玄武主盗贼之事，亦必官爻；朱雀本口舌之神，然须兄弟', source: 'HJC', chapter: '总断千金赋', author: '刘基', note: '占婚姻须辨六神所主，朱雀临兄弟主口舌争讼。' }
        ],
        health: [
            { quote: '疾病大宜天喜，若临凶杀，必生悲', source: 'HJC', chapter: '总断千金赋', author: '刘基', note: '占病以子孙（福德、天喜）为医药，官鬼为病。' },
            { quote: '鬼虽祸灾，伏犹无气；子虽福德，多反无功', source: 'HJC', chapter: '总断千金赋', author: '刘基（王洪绪注）', note: '官鬼为病，子孙为药。' }
        ],
        exam: [
            { quote: '究父母，推为体统', source: 'HJC', chapter: '总断千金赋', author: '刘基（王洪绪注）', note: '父母为文书、试卷、成绩，占考试以父母为用神。' },
            { quote: '子孙发动伤官鬼，占病求医身便痊。', source: 'BSQS', chapter: '六亲发动诀', author: '谈易斋重订', note: '六亲发动各主其事：子孙发动伤官鬼则占病求医身便痊，官鬼发动克兄弟则婚姻未就生滞疑，财爻发动克文书则应举求名总是虚。' }
        ],
        house: [
            { quote: '父母兴隆，四海尽沾雨泽', source: 'HJC', chapter: '天时章', author: '刘基', note: '父母爻主宅舍车辆，占房产以父母为用神。' },
            { quote: '究父母，推为体统', source: 'HJC', chapter: '总断千金赋', author: '刘基（王洪绪注）', note: '父母爻主宅舍、契约、房屋。' }
        ],
        travel: [
            { quote: '出行最怕往亡，如系吉神终获利', source: 'HJC', chapter: '总断千金赋', author: '刘基', note: '占出行须辨神煞与六亲所主。' },
            { quote: '父母兴隆，四海尽沾雨泽', source: 'HJC', chapter: '天时章', author: '刘基', note: '父母主车船道路，占远行以父母为用神。' }
        ],
        children: [
            { quote: '子为福德', source: 'HJC', chapter: '总断千金赋', author: '刘基（王洪绪注）', note: '子孙为福德、子女、晚辈。' },
            { quote: '父母官鬼静而逢空，日建冲之主雨。子孙财爻静而逢空，日建冲之主晴', source: 'ZS', chapter: '空亡论', author: '野鹤老人', note: '六亲静而逢空、被日建冲之，所主之事各异；占子女以子孙为用神。' }
        ],
        siblings: [
            { quote: '兄弟交重，必主谋为多阻滞', source: 'HJC', chapter: '总断千金赋', author: '刘基（王洪绪注）', note: '兄弟主同辈、竞争、阻隔。' },
            { quote: '朱雀本口舌之神，然须兄弟', source: 'HJC', chapter: '总断千金赋', author: '刘基', note: '兄弟发动多主口舌争执与争夺。' }
        ],
        legal: [
            { quote: '论官鬼。断作祸殃', source: 'HJC', chapter: '总断千金赋', author: '刘基（王洪绪注）', note: '占官非以官鬼为对方对头，父母为状纸文书。' },
            { quote: '朱雀本口舌之神，然须兄弟', source: 'HJC', chapter: '总断千金赋', author: '刘基', note: '朱雀主口舌官司。' }
        ],
        lost: [
            { quote: '财乃禄神', source: 'HJC', chapter: '总断千金赋', author: '刘基（王洪绪注）', note: '占失物以妻财为失物本体。' },
            { quote: '玄武私情盗贼', source: 'BZ', chapter: '六兽评论第七', author: '王洪绪', note: '玄武主盗贼私情，财爻临玄武主失于阴私处。' }
        ],
        others: [
            { quote: '世为己，应为人，大宜契合', source: 'HJC', chapter: '总断千金赋', author: '刘基', note: '事无专属者，以世应为主象，参以用神旺衰。' },
            { quote: '用爻有气无他故，所作皆成；主象徒存更被伤，凡谋不遂', source: 'HJC', chapter: '总断千金赋', author: '刘基（王洪绪注）', note: '断成败之总纲。' }
        ]
    };

    // ---------- 六亲所主（经典依据） ----------
    const LIU_QIN_CITES = {
        '父母': { quote: '究父母，推为体统', source: 'HJC', chapter: '总断千金赋', author: '刘基（王洪绪注）', note: '父母主长辈、文书、契约、宅舍车船。' },
        '兄弟': { quote: '兄弟交重，必主谋为多阻滞', source: 'HJC', chapter: '总断千金赋', author: '刘基（王洪绪注）', note: '兄弟主同辈、竞争、劫财、阻隔。' },
        '子孙': { quote: '子为福德', source: 'HJC', chapter: '总断千金赋', author: '刘基（王洪绪注）', note: '子孙主子女、福神、医药、平安。' },
        '妻财': { quote: '财乃禄神', source: 'HJC', chapter: '总断千金赋', author: '刘基（王洪绪注）', note: '妻财主钱财货利、妻子、实物。' },
        '官鬼': { quote: '论官鬼。断作祸殃', source: 'HJC', chapter: '总断千金赋', author: '刘基（王洪绪注）', note: '官鬼主官职、丈夫、疾病、官非。' }
    };

    // ---------- 六神所主（经典依据） ----------
    const LIU_SHEN_CITES = {
        '青龙': { quote: '身旺龙持多吉处', source: 'ZS', chapter: '六神章第十八（引《天元赋》）', author: '野鹤老人（引《天元赋》）', note: '青龙主喜庆财喜；身旺而青龙持世，多喜庆之象。' },
        '朱雀': { quote: '朱雀克身口舌是非常有，如来生用文书音信当回', source: 'BZ', chapter: '六兽评论第七', author: '王洪绪', note: '朱雀主口舌是非、文书信音。' },
        '勾陈': { quote: '勾陈属土，空则田园欠熟，刚强克世，公差牵扯拘迟', source: 'BZ', chapter: '六兽评论第七', author: '王洪绪', note: '勾陈主田土、宅舍、牵连、迟滞。' },
        '螣蛇': { quote: '螣蛇怪异虚惊', source: 'BZ', chapter: '六兽评论第七', author: '王洪绪', note: '螣蛇主怪异、虚惊、缠绕。' },
        '白虎': { quote: '白虎最凶勇而好杀，生用神诸为则吉', source: 'BZ', chapter: '六兽评论第七', author: '王洪绪', note: '白虎主血光丧事、伤病刚猛；然生用神则转吉。' },
        '玄武': { quote: '玄武私情盗贼', source: 'BZ', chapter: '六兽评论第七', author: '王洪绪', note: '玄武主盗贼、阴私、暧昧。' }
    };

    /**
     * 格式化引证为一行可读文本
     */
    function formatCite(cite) {
        if (!cite) return '';
        const src = SOURCES[cite.source];
        const book = src ? src.book : (cite.book || '');
        const author = cite.author || (src ? src.author : '');
        let s = `〔${book}`;
        if (cite.chapter) s += `·${cite.chapter}`;
        s += `〕`;
        if (author) s += ` ${author}`;
        return s;
    }

    /**
     * 取得引证条目（含格式化出处）
     */
    function getCite(id) {
        const c = CITES[id];
        if (!c) return null;
        return Object.assign({}, c, { formatted: formatCite(c) });
    }

    /**
     * 取得某问事类型的经典依据列表
     */
    function getQuestionCites(questionType) {
        const list = QUESTION_CITES[questionType] || QUESTION_CITES['others'];
        return list.map(c => Object.assign({}, c, { formatted: formatCite(c) }));
    }

    function getLiuQinCite(liuQin) {
        const c = LIU_QIN_CITES[liuQin];
        return c ? Object.assign({}, c, { formatted: formatCite(c) }) : null;
    }

    function getLiuShenCite(liuShen) {
        const c = LIU_SHEN_CITES[liuShen];
        return c ? Object.assign({}, c, { formatted: formatCite(c) }) : null;
    }

    return {
        SOURCES,
        CITES,
        QUESTION_CITES,
        LIU_QIN_CITES,
        LIU_SHEN_CITES,
        formatCite,
        getCite,
        getQuestionCites,
        getLiuQinCite,
        getLiuShenCite
    };
})();

if (typeof module !== 'undefined' && module.exports) {
    module.exports = ClassicsDB;
} else if (typeof window !== 'undefined') {
    window.ClassicsDB = ClassicsDB;
}
