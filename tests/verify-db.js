global.window = {};
require('/Users/bianji2/Desktop/未命名文件夹/算一算/hexagram-data.js');
const db = global.window.hexagramDatabase;

const XIANG2GUA = { '天': '乾', '地': '坤', '雷': '震', '风': '巽', '水': '坎', '火': '离', '泽': '兑', '山': '艮' };
const GUA2XIANG = { '乾': '天', '坤': '地', '震': '雷', '巽': '风', '坎': '水', '离': '火', '兑': '泽', '艮': '山' };
const WX = { '乾': '金', '坤': '土', '震': '木', '巽': '木', '坎': '水', '离': '火', '艮': '土', '兑': '金' };

let pass = 0, fail = 0;
const chk = (name, cond, extra = '') => {
    if (cond) { pass++; }
    else { fail++; console.log(`  ✗ ${name} ${extra}`); }
};

// 1. 64 卦完备
chk('64卦完备', Object.keys(db.guaGongData).length === 64, Object.keys(db.guaGongData).length);

// 2. 卦序 1-64 无缺无重
const nums = Object.values(db.guaGongData).map(d => d.number).sort((a, b) => a - b);
chk('卦序1-64齐全', JSON.stringify(nums) === JSON.stringify([...Array(64)].map((_, i) => i + 1)));

// 3. 卦名唯一
const names = Object.values(db.guaGongData).map(d => d.name);
chk('卦名唯一', new Set(names).size === 64);

// 4. 卦名 ↔ 上下卦 ↔ 二进制 一致
for (const [bin, d] of Object.entries(db.guaGongData)) {
    let shang, xia;
    if (d.name.length === 3 && d.name[1] === '为') {
        shang = xia = XIANG2GUA[d.name[2]];
    } else {
        shang = XIANG2GUA[d.name[0]]; xia = XIANG2GUA[d.name[1]];
    }
    const xiaBin = db.bagua[db.getGuaName ? '' : ''] ? null : null;
    const expectBin = (({ 乾: '111', 兑: '110', 离: '101', 震: '100', 巽: '011', 坎: '010', 艮: '001', 坤: '000' })[xia]) +
        (({ 乾: '111', 兑: '110', 离: '101', 震: '100', 巽: '011', 坎: '010', 艮: '001', 坤: '000' })[shang]);
    chk(`${d.name} 二进制`, bin === expectBin, `bin=${bin} expect=${expectBin}`);
    chk(`${d.name} 上下卦`, d.name.includes(GUA2XIANG[shang]) && d.name.includes(GUA2XIANG[xia]),
        `${d.name} → ${shang}上${xia}下`);
}

// 5. 世应距离 = 3
for (const [bin, d] of Object.entries(db.guaGongData)) {
    chk(`${d.name} 世应距离`, Math.abs(d.shiWei - d.yingWei) === 3, `世${d.shiWei}应${d.yingWei}`);
}

// 6. 卦宫五行一致
for (const [bin, d] of Object.entries(db.guaGongData)) {
    chk(`${d.name} 卦宫五行`, d.wuXing === WX[d.guaGong], `${d.guaGong}=${WX[d.guaGong]} vs ${d.wuXing}`);
}

// 7. 卦宫分布 = 京房八宫各8卦
const palace = {};
Object.values(db.guaGongData).forEach(d => { palace[d.guaGong] = (palace[d.guaGong] || 0) + 1; });
chk('八宫各8卦', Object.values(palace).every(v => v === 8), JSON.stringify(palace));

// 8. 卦辞齐全
chk('卦辞64条', Object.keys(db.hexagramTexts).length === 64);
for (let i = 1; i <= 64; i++) {
    chk(`卦辞${i}`, !!db.hexagramTexts[i] && !!db.hexagramTexts[i].text);
    chk(`爻辞${i}`, !!db.yaoTexts[i] && !!db.yaoTexts[i][1] && !!db.yaoTexts[i][6]);
}

// 9. 卦名 → hexagramTexts 一致
for (const d of Object.values(db.guaGongData)) {
    chk(`${d.name} 卦辞名一致`, db.hexagramTexts[d.number].name === d.name,
        `${db.hexagramTexts[d.number].name} vs ${d.name}`);
}

// 10. 纳甲：每个卦宫内外卦 3 爻
for (const g of Object.keys(db.naJiaMap)) {
    chk(`纳甲${g}`, db.naJiaMap[g].neiGua.length === 3 && db.naJiaMap[g].waiGua.length === 3);
}

console.log(`\n通过 ${pass} / 失败 ${fail}`);
if (fail === 0) console.log('✅ 数据库全部校验通过');
