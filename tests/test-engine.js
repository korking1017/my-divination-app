// 排卦 + 解卦引擎端到端测试
global.window = {};
const DIR = '/Users/bianji2/Desktop/未命名文件夹/算一算/';
require(DIR + 'solar-terms.js');
global.SolarTerms = require(DIR + 'solar-terms.js');
require(DIR + 'hexagram-data.js');
require(DIR + 'ganzhi.js');
global.GanZhiEngine = require(DIR + 'ganzhi.js');
require(DIR + 'paigua.js');
require(DIR + 'jiegua.js');

const db = global.window.hexagramDatabase;
const paiguaEngine = require(DIR + 'paigua.js');
const jieGuaEngine = require(DIR + 'jiegua.js');

let pass = 0, fail = 0;
const chk = (name, cond, extra = '') => {
    if (cond) pass++;
    else { fail++; console.log(`  ✗ ${name} ${extra}`); }
};

// ---------- 构造卦象 ----------
function buildHexagram(yaoValues) {
    // yaoValues: 6/7/8/9，索引0=初爻
    const ben = yaoValues.map(v => (v === 9 || v === 7) ? 1 : 0);
    const bian = yaoValues.map(v => {
        if (v === 9) return 0; if (v === 6) return 1;
        return (v === 7) ? 1 : 0;
    });
    const benData = db.findHexagramByBinary(ben.join(''));
    const bianData = db.findHexagramByBinary(bian.join(''));
    const changing = yaoValues.map((v, i) => (v === 6 || v === 9) ? i + 1 : null).filter(x => x !== null);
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
        changingYaos: changing,
        yaoValues: [...yaoValues]
    };
}

console.log('=== 1. 排卦引擎基本检查 ===');
// 乾为天：六爻皆阳（7）
let hex = buildHexagram([7, 7, 7, 7, 7, 7]);
chk('乾为天卦名', hex.benGua.name === '乾为天', hex.benGua.name);
let pg = paiguaEngine.generatePaigua(hex, new Date(2026, 10, 28, 14, 30));
chk('六爻数=6', pg.yaoData.length === 6);
chk('世爻在六爻', pg.yaoData[5].shiYing === '世', pg.yaoData[5].shiYing);
chk('应爻在三爻', pg.yaoData[2].shiYing === '应', pg.yaoData[2].shiYing);
chk('六神按日干起', pg.liuShenOrder[0] === '朱雀', pg.liuShenOrder.join(','));
chk('纳甲：乾内卦子', pg.yaoData[0].dizhi === '甲子', pg.yaoData[0].dizhi);
chk('纳甲：乾外卦午', pg.yaoData[3].dizhi === '壬午', pg.yaoData[3].dizhi);
chk('乾为天六亲=子孙妻财父母官鬼兄弟父母', pg.yaoData.map(y=>y.liuQin).join(',')==='子孙,妻财,父母,官鬼,兄弟,父母', pg.yaoData.map(y => y.liuQin).join(','));
chk('无动爻=静卦', pg.summary.isJingGua === true);

console.log('\n=== 2. 纳甲六亲正确性（抽查各宫）===');
// 二进制: 下卦在前(初爻起), 上卦在后
const NACHECK = [
    { hex: [8, 8, 8, 8, 8, 8], name: '坤为地', gong: '坤' },
    { hex: [7, 8, 8, 8, 7, 8], name: '水雷屯', gong: '坎' },   // 下震100 上坎010
    { hex: [8, 7, 8, 8, 8, 7], name: '山水蒙', gong: '离' },   // 下坎010 上艮001
];
for (const c of NACHECK) {
    const h = buildHexagram(c.hex);
    const p = paiguaEngine.generatePaigua(h, new Date(2026, 10, 28));
    const ok = p.guaInfo.guaGong === c.gong && h.benGua.name === c.name;
    chk(`${c.name} 卦宫=${c.gong}`, ok, `实得 ${h.benGua.name} 宫=${p.guaInfo.guaGong}`);
}

// 离卦六亲：离宫属火 → 己卯(木)=父母, 己丑(土)=兄弟, 己亥(水)=妻财, 己酉(金)=官鬼, 己未(土)=兄弟, 己巳(火)=子孙
console.log('\n=== 3. 离宫六亲（离为火）===');
{
    const h = buildHexagram([7, 7, 7, 7, 7, 7]);
    // 离为火二进制 101101
    const h2 = buildHexagram([7, 8, 7, 7, 8, 7]); // 离为火 101101
    const p = paiguaEngine.generatePaigua(h2, new Date(2026, 10, 28));
    // 离宫属火：己卯(木)=父母 己丑(土)=兄弟 己亥(水)=妻财 | 己酉(金)=官鬼 己未(土)=兄弟 己巳(火)=子孙
    const expect = ['父母', '子孙', '官鬼', '妻财', '子孙', '兄弟'];
    const actual = p.yaoData.map(y => y.liuQin);
    chk('离为火六亲', JSON.stringify(actual) === JSON.stringify(expect), actual.join(','));
    chk('离为火名', h2.benGua.name === '离为火', h2.benGua.name);
}

console.log('\n=== 4. 动爻与变卦 ===');
{
    // 乾为天，初爻老阴(6) → 变 巽为风? 初爻变阴: 0 1 1 1 1 1 → 下卦011=巽 上111=乾 → 天风姤
    const h = buildHexagram([9, 7, 7, 7, 7, 7]);
    chk('变卦=天风姤', h.bianGua.name === '天风姤', h.bianGua.name);
    chk('动爻数=1', h.changingYaos.length === 1 && h.changingYaos[0] === 1);
    const p = paiguaEngine.generatePaigua(h, new Date(2026, 10, 28));
    chk('初爻标记动', p.yaoData[0].isChanging === true);
    chk('初爻有化象', !!p.yaoData[0].bianHua, JSON.stringify(p.yaoData[0].bianHua));
    // 乾为天初爻老阳动 → 变天风姤；变卦初爻 = 变卦下卦(巽)初爻 = 辛丑土，乾宫属金 → 父母
    chk('变卦化神六亲=父母', p.yaoData[0].bianHua.liuQin === '父母', p.yaoData[0].bianHua?.liuQin);
    chk('化神地支=丑(变卦下卦巽初爻)', p.yaoData[0].bianHua.diZhiChar === '丑', p.yaoData[0].bianHua?.diZhiChar);
    chk('初爻老阳动', p.yaoData[0].symbol==='老阳 ⚊', p.yaoData[0].symbol);
}

console.log('\n=== 5. 旬空 / 月破 ===');
{
    // 2026-11-28 是丙午日，丙午属甲午旬 → 空辰巳
    const info = paiguaEngine.getDateInfo(new Date(2026, 10, 28, 14, 30));
    chk('丙午日旬空=寅卯', info.xunKongText === '寅卯', info.xunKongText);
    chk('亥月月破=巳', info.yueBreak === '巳', info.yueBreak);
    const h = buildHexagram([7, 7, 7, 7, 7, 7]);
    const p = paiguaEngine.generatePaigua(h, new Date(2026, 10, 28, 14, 30));
    const kongYaos = p.yaoData.filter(y => y.kongPo.isKong);
    const poYaos = p.yaoData.filter(y => y.kongPo.isPo);
    // 丙午日空寅卯；乾卦纳甲含甲寅 → 1 个空
    chk('有旬空爻', kongYaos.length === 1, kongYaos.map(y => y.dizhi).join(','));
    // 亥月月破为巳；乾卦六爻无巳 → 0 个
    chk('月破爻数=0(乾卦无巳)', poYaos.length === 0, poYaos.map(y => y.dizhi).join(','));
}

console.log('\n=== 6. 伏神 ===');
{
    // 找一个没有妻财的卦：乾为天全兄弟 → 无妻财伏神
    const h = buildHexagram([7, 7, 7, 7, 7, 7]);
    const p = paiguaEngine.generatePaigua(h, new Date(2026, 10, 28, 14, 30));
    // 乾为天六亲俱全 → 无伏神
    chk('乾为天无伏神', p.fuShen.length === 0, p.fuShen.map(f => f.liuQin).join(','));
    // 找一个缺六亲的卦验伏神：乾为天变初爻(子→？) 用 坤为地(六亲: ?) 
    const h2 = buildHexagram([8, 8, 8, 8, 8, 8]);
    const p2 = paiguaEngine.generatePaigua(h2, new Date(2026, 10, 28, 14, 30));
    chk('坤为地六亲', p2.yaoData.map(y=>y.liuQin).join(',')==='兄弟,父母,官鬼,兄弟,妻财,子孙', p2.yaoData.map(y=>y.liuQin).join(','));
    // 乾宫中只有兄弟一亲的卦：泽雷随? 用 乾为天六亲齐 → 选「乾宫一世卦」天风姤
    const h3 = buildHexagram([8, 8, 8, 7, 7, 7]); // 下坤000 上乾111 → 天地否
    const p3 = paiguaEngine.generatePaigua(h3, new Date(2026, 10, 28, 14, 30));
    chk('天地否卦名', h3.benGua.name==='天地否', h3.benGua.name);
    // 内坤(未土父母 巳火官鬼 卯木妻财) 外乾(午火官鬼 申金兄弟 戌土父母)，卦宫乾属金
    chk('天地否六亲', p3.yaoData.map(y=>y.liuQin).join(',')==='父母,官鬼,妻财,官鬼,兄弟,父母', p3.yaoData.map(y=>y.liuQin).join(','));
}

console.log('\n=== 7. 解卦引擎 ===');
{
    const h = buildHexagram([9, 8, 7, 7, 8, 7]);
    const p = paiguaEngine.generatePaigua(h, new Date(2026, 10, 28, 14, 30));
    const j = jieGuaEngine.generateInterpretation(h, p, 'wealth', 'male');
    chk('用神=妻财', j.yongShenType === '妻财', j.yongShenType);
    chk('有原神', !!j.yuanShen, j.yuanShen);
    chk('有忌神', !!j.jiShen, j.jiShen);
    chk('有断语', j.verdict.length > 100);
    chk('有应期', j.yingQi.length > 50);
    chk('有建议', j.advice.length > 50);
    chk('总体解读', j.overall.length > 50);
    chk('感情-男用妻财', jieGuaEngine.getYongShenType('relationship', 'male') === '妻财');
    chk('感情-女用官鬼', jieGuaEngine.getYongShenType('relationship', 'female') === '官鬼');
}

console.log('\n=== 8. 64卦全排验证 ===');
{
    let bad = 0, err = 0;
    for (let i = 0; i < 64; i++) {
        const bin = Object.keys(db.guaGongData).find(k => db.guaGongData[k].number === i + 1);
        const d = db.guaGongData[bin];
        // 构造该卦：全部少阳/少阴按二进制
        const yaos = bin.split('').map(c => c === '1' ? 7 : 8);
        const h = buildHexagram(yaos);
        if (h.benGua.name !== d.name) { bad++; console.log(`  ✗ ${bin} 卦名 ${h.benGua.name} != ${d.name}`); }
        try {
            const p = paiguaEngine.generatePaigua(h, new Date(2026, 10, 28, 14, 30));
            if (p.yaoData.length !== 6) { err++; }
            if (p.shiYing.shi !== d.shiWei) { err++; console.log(`  ✗ ${d.name} 世爻 ${p.shiYing.shi} != ${d.shiWei}`); }
            const j = jieGuaEngine.generateInterpretation(h, p, 'wealth', 'male');
            if (!j.verdict) err++;
        } catch (ex) { err++; console.log(`  ✗ ${d.name} 异常: ${ex.message}`); }
    }
    chk('64卦全部可排可解', bad === 0 && err === 0, `bad=${bad} err=${err}`);
}

console.log('\n=== 9. 随机卦 1000 次压力测试 ===');
{
    let err = 0;
    for (let i = 0; i < 1000; i++) {
        const yaos = Array.from({ length: 6 }, () => [6, 7, 8, 9][Math.floor(Math.random() * 4)]);
        try {
            const h = buildHexagram(yaos);
            const p = paiguaEngine.generatePaigua(h, new Date());
            const j = jieGuaEngine.generateInterpretation(h, p, 'relationship', Math.random() > 0.5 ? 'male' : 'female');
            if (p.yaoData.length !== 6) err++;
            if (!j.verdict || !j.yongShen) err++;
        } catch (ex) { err++; if (err < 4) console.log('  ✗', ex.message); }
    }
    chk('1000次随机无异常', err === 0, `err=${err}`);
}

console.log(`\n通过 ${pass} / 失败 ${fail}`);
if (fail === 0) console.log('✅ 排卦 + 解卦引擎全部测试通过');
