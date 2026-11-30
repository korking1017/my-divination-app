// ============================================================
//  引证与结论测试 (test-citations.js)
//  校验：
//   1. dateInfo.riWuXing 有值（原先为 undefined 的属性显示错误）
//   2. 每一层分析都附「结论」与「依据」
//   3. 结论随卦象数据变化（不同卦 → 不同结论），非笼统套语
//   4. 引证出处均指向经典原著或名家注解
// ============================================================

global.window = {};
const DIR = '/Users/bianji2/Desktop/未命名文件夹/算一算/';
require(DIR + 'solar-terms.js');
global.SolarTerms = require(DIR + 'solar-terms.js');
require(DIR + 'hexagram-data.js');
require(DIR + 'classics.js');
global.ClassicsDB = require(DIR + 'classics.js');
require(DIR + 'ganzhi.js');
global.GanZhiEngine = require(DIR + 'ganzhi.js');
require(DIR + 'paigua.js');
require(DIR + 'jiegua.js');

const db = global.window.hexagramDatabase;
const paiguaEngine = require(DIR + 'paigua.js');
const jieGuaEngine = require(DIR + 'jiegua.js');
const ClassicsDB = require(DIR + 'classics.js');

let pass = 0, fail = 0;
const chk = (name, cond, extra = '') => {
    if (cond) pass++;
    else { fail++; console.log(`  ✗ ${name} ${extra}`); }
};

function buildHexagram(yaoValues) {
    const ben = yaoValues.map(v => (v === 9 || v === 7) ? 1 : 0);
    const bian = yaoValues.map(v => {
        if (v === 9) return 0; if (v === 6) return 1;
        return (v === 7) ? 1 : 0;
    });
    const benData = db.findHexagramByBinary(ben.join(''));
    const bianData = db.findHexagramByBinary(bian.join(''));
    return {
        benGua: {
            binary: ben, binaryStr: ben.join(''),
            shangGua: db.bagua[ben.slice(3).join('')]?.name,
            xiaGua: db.bagua[ben.slice(0, 3).join('')]?.name,
            name: benData.name, number: benData.number,
            guaGong: benData.guaGong, shiWei: benData.shiWei, yingWei: benData.yingWei,
            wuXing: benData.wuXing
        },
        bianGua: { binary: bian, binaryStr: bian.join(''), name: bianData.name, number: bianData.number },
        changingYaos: yaoValues.map((v, i) => (v === 6 || v === 9) ? i + 1 : null).filter(x => x !== null),
        yaoValues: [...yaoValues]
    };
}

// ------------------------------------------------------------
console.log('=== 1. 属性显示错误修复：日辰五行不得为 undefined ===');
{
    const dates = [
        new Date(2026, 10, 30, 20, 24),
        new Date(2026, 0, 15, 9, 0),
        new Date(2024, 5, 1, 12, 0),
        new Date(2000, 2, 20, 6, 0),
        new Date(2035, 8, 8, 22, 0)
    ];
    dates.forEach(d => {
        const info = paiguaEngine.getDateInfo(d);
        chk(`riWuXing 有值 (${d.toLocaleDateString('zh-CN')})`,
            !!info.riWuXing && ['金', '木', '水', '火', '土'].includes(info.riWuXing),
            `实得 ${info.riWuXing}`);
        chk(`riWuXing 与 riChen 相符 (${d.toLocaleDateString('zh-CN')})`,
            info.riWuXing === db.diZhiWuXing[info.riChen],
            `${info.riWuXing} vs ${db.diZhiWuXing[info.riChen]}`);
    });

    // 解卦输出中不得出现 undefined 字样
    const h = buildHexagram([9, 7, 7, 7, 7, 7]);
    const p = paiguaEngine.generatePaigua(h, new Date(2026, 10, 30, 20, 24));
    const j = jieGuaEngine.generateInterpretation(h, p, 'wealth', 'male');
    const all = [j.yongShen, j.changingYaos, j.shiYing, j.fuShen, j.heJu, j.wuXing, j.yingQi, j.verdict, j.overall].join('\n');
    chk('解卦文本中不含 undefined', !all.includes('undefined'));
    chk('解卦文本中不含 NaN', !all.includes('NaN'));
    chk('解卦文本中不含 undefined 字样', !all.includes('属undefined'));

    // 日辰旺衰须真实生效：riState 不得恒为「平」
    const states = new Set();
    for (let i = 0; i < 200; i++) {
        const hh = buildHexagram([6, 7, 8, 9, 7, 8]);
        const pp = paiguaEngine.generatePaigua(hh, new Date(2026, 0, 1 + (i % 28), 10, 0));
        pp.yaoData.forEach(y => states.add(y.wangShuai.riState));
    }
    chk('日辰旺衰非恒为「平」', states.size > 1, [...states].join(','));
}

// ------------------------------------------------------------
console.log('\n=== 2. 每一层分析均附「结论」与「依据」 ===');
{
    const sections = [
        ['用神', 'yongShen'],
        ['动爻', 'changingYaos'],
        ['世应', 'shiYing'],
        ['伏神', 'fuShen'],
        ['三合局', 'heJu'],
        ['五行', 'wuXing'],
        ['应期', 'yingQi']
    ];
    const cases = [
        { yao: [9, 7, 7, 7, 7, 7], q: 'wealth', g: 'male' },
        { yao: [7, 8, 7, 8, 7, 8], q: 'career', g: 'male' },
        { yao: [6, 9, 8, 7, 6, 9], q: 'health', g: 'female' },
        { yao: [8, 8, 8, 8, 8, 8], q: 'relationship', g: 'male' }
    ];
    cases.forEach((c, ci) => {
        const h = buildHexagram(c.yao);
        const p = paiguaEngine.generatePaigua(h, new Date(2026, 10, 30, 20, 24));
        const j = jieGuaEngine.generateInterpretation(h, p, c.q, c.g);
        sections.forEach(([label, key]) => {
            const t = j[key] || '';
            chk(`[${ci}] ${label}段有【结论】`, t.includes('【结论】'), t.slice(0, 60));
            chk(`[${ci}] ${label}段有【依据】`, t.includes('【依据】'), t.slice(0, 60));
        });
    });
}

// ------------------------------------------------------------
console.log('\n=== 3. 结论须随卦象变化（不得笼统套语） ===');
{
    // 收集不同卦的「用神结论」文本
    const concl = new Set();
    const wuxingConcl = new Set();
    const shiyingConcl = new Set();
    for (let i = 0; i < 64; i++) {
        const bin = Object.keys(db.guaGongData).find(k => db.guaGongData[k].number === i + 1);
        const yaos = bin.split('').map(c => c === '1' ? 7 : 8);
        const h = buildHexagram(yaos);
        const p = paiguaEngine.generatePaigua(h, new Date(2026, 10, 30, 20, 24));
        const j = jieGuaEngine.generateInterpretation(h, p, 'wealth', 'male');
        const pick = (txt) => {
            const m = txt.match(/【结论】([^\n]*)/);
            return m ? m[1] : '';
        };
        concl.add(pick(j.yongShen));
        wuxingConcl.add(pick(j.wuXing));
        shiyingConcl.add(pick(j.shiYing));
    }
    chk('用神结论随卦变化（非笼统）', concl.size >= 30, `不同结论数 ${concl.size}/64`);
    chk('五行结论随卦变化', wuxingConcl.size >= 30, `不同结论数 ${wuxingConcl.size}/64`);
    chk('世应结论随卦变化', shiyingConcl.size >= 10, `不同结论数 ${shiyingConcl.size}/64`);

    // 同一卦、不同问事类型 → 用神与结论亦不同
    const h = buildHexagram([9, 7, 7, 7, 7, 7]);
    const p = paiguaEngine.generatePaigua(h, new Date(2026, 10, 30, 20, 24));
    const jw = jieGuaEngine.generateInterpretation(h, p, 'wealth', 'male');
    const jh = jieGuaEngine.generateInterpretation(h, p, 'health', 'male');
    chk('不同问事类型 → 用神不同', jw.yongShenType !== jh.yongShenType,
        `${jw.yongShenType}/${jh.yongShenType}`);
    chk('不同问事类型 → 断语依据不同',
        jw.verdict !== jh.verdict);
}

// ------------------------------------------------------------
console.log('\n=== 4. 引证出处均为经典原著或名家注解 ===');
{
    const validSources = new Set(Object.keys(ClassicsDB.SOURCES));
    let total = 0, bad = 0, noQuote = 0;
    for (const [id, c] of Object.entries(ClassicsDB.CITES)) {
        total++;
        if (!validSources.has(c.source)) { bad++; console.log(`  ✗ ${id} 出处无效: ${c.source}`); }
        if (!c.quote || c.quote.length < 4) { noQuote++; console.log(`  ✗ ${id} 引文过短`); }
        if (!c.author) { noQuote++; console.log(`  ✗ ${id} 缺作者`); }
        if (!c.chapter) { noQuote++; console.log(`  ✗ ${id} 缺篇章`); }
    }
    chk(`全部 ${total} 条引证出处有效`, bad === 0, `bad=${bad}`);
    chk('全部引证含引文/作者/篇章', noQuote === 0, `bad=${noQuote}`);

    // 引证格式
    const c = ClassicsDB.getCite('xunKongChongKong');
    chk('引证格式化含书名号', c.formatted.includes('《'), c.formatted);
    chk('引证格式化含篇章', c.formatted.includes('·'), c.formatted);

    // 各问事类型均须有经典依据
    const qtypes = ['wealth', 'career', 'relationship', 'health', 'exam', 'house',
        'travel', 'children', 'siblings', 'legal', 'lost', 'others'];
    let missQ = 0;
    qtypes.forEach(q => {
        const l = ClassicsDB.getQuestionCites(q);
        if (!l.length) { missQ++; console.log(`  ✗ ${q} 无经典依据`); }
        else l.forEach(cc => {
            if (!cc.quote || !cc.formatted) { missQ++; console.log(`  ✗ ${q} 引证不完整`); }
        });
    });
    chk('12 类问事均有经典依据', missQ === 0, `miss=${missQ}`);

    // 六亲、六神依据齐备
    ['父母', '兄弟', '子孙', '妻财', '官鬼'].forEach(lq => {
        chk(`${lq} 有经典依据`, !!ClassicsDB.getLiuQinCite(lq));
    });
    ['青龙', '朱雀', '勾陈', '螣蛇', '白虎', '玄武'].forEach(ls => {
        chk(`${ls} 有经典依据`, !!ClassicsDB.getLiuShenCite(ls));
    });
}

// ------------------------------------------------------------
console.log('\n=== 5. 断语「本卦实况对照」据数据生成 ===');
{
    const h = buildHexagram([9, 7, 7, 7, 7, 7]);
    const p = paiguaEngine.generatePaigua(h, new Date(2026, 10, 30, 20, 24));
    const j = jieGuaEngine.generateInterpretation(h, p, 'wealth', 'male');
    chk('断语含「本卦实况对照」', j.verdict.includes('本卦实况对照'), '');
    chk('实况对照至少一条', /合于「(宜|忌)」/.test(j.verdict));
}

// ------------------------------------------------------------
console.log('\n=== 6. 随机卦 500 次：结论与依据齐全、无异常 ===');
{
    let err = 0, noConcl = 0, noBasis = 0, undef = 0;
    for (let i = 0; i < 500; i++) {
        const yaos = Array.from({ length: 6 }, () => [6, 7, 8, 9][Math.floor(Math.random() * 4)]);
        try {
            const h = buildHexagram(yaos);
            const p = paiguaEngine.generatePaigua(h, new Date(2020 + (i % 6), i % 12, 1 + (i % 28), 10, 0));
            const j = jieGuaEngine.generateInterpretation(h, p,
                ['wealth', 'career', 'relationship', 'health', 'exam', 'house'][i % 6],
                i % 2 ? 'male' : 'female');
            ['yongShen', 'changingYaos', 'shiYing', 'fuShen', 'heJu', 'wuXing', 'yingQi'].forEach(k => {
                const t = j[k] || '';
                if (!t.includes('【结论】')) noConcl++;
                if (!t.includes('【依据】')) noBasis++;
                if (t.includes('undefined') || t.includes('NaN')) undef++;
            });
        } catch (ex) { err++; if (err < 4) console.log('  ✗', ex.message); }
    }
    chk('500 次随机无异常', err === 0, `err=${err}`);
    chk('每段皆有结论', noConcl === 0, `noConcl=${noConcl}`);
    chk('每段皆有依据', noBasis === 0, `noBasis=${noBasis}`);
    chk('输出无 undefined/NaN', undef === 0, `undef=${undef}`);
}

console.log(`\n通过 ${pass} / 失败 ${fail}`);
if (fail === 0) console.log('✅ 引证与结论测试全部通过');
process.exit(fail === 0 ? 0 : 1);
