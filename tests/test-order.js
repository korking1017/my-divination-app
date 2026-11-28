// 验证录入顺序：初爻 → 上爻，且与快速输入格式一致
const { JSDOM } = require('/tmp/liuyao/node_modules/jsdom');
const fs = require('fs');
const path = require('path');
const DIR = '/Users/bianji2/Desktop/未命名文件夹/算一算/';

let pass = 0, fail = 0;
const chk = (name, cond, extra = '') => {
    if (cond) { pass++; console.log(`  ✓ ${name}`); }
    else { fail++; console.log(`  ✗ ${name} ${extra}`); }
};

const html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8');
const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'http://localhost/', pretendToBeVisual: true });
const { window } = dom;
for (const s of ['solar-terms.js', 'ganzhi.js', 'hexagram-data.js', 'paigua.js', 'jiegua.js', 'app.js']) {
    window.eval(fs.readFileSync(path.join(DIR, s), 'utf8'));
}
window.document.dispatchEvent(new window.Event('DOMContentLoaded', { bubbles: true }));
const doc = window.document;
const app = window.app;

console.log('=== 1. 点选面板的显示顺序 ===');
const rows = [...doc.getElementById('yaoInputList').children];
const labels = rows.map(r => r.querySelector('.yao-pos-label').textContent.replace(/\s+/g, ' ').trim());
console.log('  面板自上而下:', labels.join(' | '));
chk('首行是初爻', labels[0].startsWith('初爻'), labels[0]);
chk('末行是上爻', labels[5].startsWith('上爻'), labels[5]);
chk('顺序为 初→二→三→四→五→上',
    labels[0].startsWith('初爻') && labels[1].startsWith('二爻') && labels[2].startsWith('三爻') &&
    labels[3].startsWith('四爻') && labels[4].startsWith('五爻') && labels[5].startsWith('上爻'));
chk('初爻标注「第一掷」', labels[0].includes('第一掷'), labels[0]);

console.log('\n=== 2. 位置绑定正确性（行的 data-position）===');
const positions = rows.map(r => r.dataset.position);
chk('行的 position 依次为 1..6', JSON.stringify(positions.map(Number)) === '[1,2,3,4,5,6]', JSON.stringify(positions));
// 每个 coin-pick 的 data-position 应与所在行一致
let allMatch = true;
rows.forEach(r => {
    r.querySelectorAll('.coin-pick').forEach(b => {
        if (b.dataset.position !== r.dataset.position) allMatch = false;
    });
});
chk('铜钱按钮绑定到正确的爻位', allMatch);

console.log('\n=== 3. 点选写入的数据位置 ===');
// 点第一行（初爻）三枚全阳
rows[0].querySelectorAll('.coin-pick').forEach(b => {
    b.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
});
chk('初爻数据写入 index 0', JSON.stringify(app.coinResults[0]) === '[1,1,1]', JSON.stringify(app.coinResults[0]));
chk('其他爻未受影响', app.coinResults.slice(1).every(a => !a || a.every(v => v === null)));

// 点最后一行（上爻）三枚全阴
rows[5].querySelectorAll('.coin-pick').forEach(b => {
    b.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    b.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
});
chk('上爻数据写入 index 5', JSON.stringify(app.coinResults[5]) === '[0,0,0]', JSON.stringify(app.coinResults[5]));

console.log('\n=== 4. 下一步高亮引导 ===');
const activeRow = doc.querySelector('.yao-input-row.active');
chk('高亮指向第一个未填的爻（二爻）', activeRow && activeRow.dataset.position === '2',
    activeRow ? activeRow.dataset.position : 'null');

console.log('\n=== 5. 快速输入格式与点选一致 ===');
// 重置后用快速输入填：初爻111 二爻000 三爻100 四爻100 五爻110 上爻011
doc.getElementById('resetBtn').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
const quickTab = doc.querySelector('.mode-tab[data-mode="quick"]');
quickTab.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
const qi = doc.getElementById('quickInput');
qi.value = '111000100100110011';
qi.dispatchEvent(new window.Event('input', { bubbles: true }));
chk('快速输入: index0=初爻', JSON.stringify(app.coinResults[0]) === '[1,1,1]', JSON.stringify(app.coinResults[0]));
chk('快速输入: index5=上爻', JSON.stringify(app.coinResults[5]) === '[0,1,1]', JSON.stringify(app.coinResults[5]));

// 关键：两种方式产出的卦象必须一致
function hexFromCoinResults(cr) {
    const ys = cr.map(a => app.calculateYaoValue(a));
    const h = app.generateHexagram(ys);
    return { binary: h.benGua.binaryStr, name: h.benGua.name, changing: h.changingYaos.join(',') };
}
const fromQuick = hexFromCoinResults(app.coinResults);

// 用点选填入同样的数据
doc.getElementById('resetBtn').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
const rows2 = [...doc.getElementById('yaoInputList').children];
const data = [[1,1,1],[0,0,0],[1,0,0],[1,0,0],[1,1,0],[0,1,1]];
data.forEach((vals, i) => {
    vals.forEach((v, c) => {
        const btn = rows2[i].querySelectorAll('.coin-pick')[c];
        for (let k = 0; k < 3; k++) {
            const want = v === 1 ? '●' : '○';
            if (btn.textContent === want) break;
            btn.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
        }
    });
});
const fromTap = hexFromCoinResults(app.coinResults);
chk('两种录入方式产出相同卦象',
    fromQuick.binary === fromTap.binary && fromQuick.name === fromTap.name && fromQuick.changing === fromTap.changing,
    JSON.stringify({ fromQuick, fromTap }));
console.log(`  卦象: ${fromTap.name}  二进制:${fromTap.binary}  动爻:${fromTap.changing}`);

console.log('\n=== 6. 与传统排卦方向一致性 ===');
// 六爻自下而上：初爻是最低爻
// 乾为天 = 六爻全阳 → 初爻阳、...、上爻阳
app.coinResults = [[1,1,1],[1,1,1],[1,1,1],[1,1,1],[1,1,1],[1,1,1]];
const qian = app.generateHexagram(app.coinResults.map(a => app.calculateYaoValue(a)));
chk('全阳 = 乾为天', qian.benGua.name === '乾为天', qian.benGua.name);
chk('乾为天二进制=111111', qian.benGua.binaryStr === '111111', qian.benGua.binaryStr);

// 坤为地 = 六爻全阴
app.coinResults = [[0,0,0],[0,0,0],[0,0,0],[0,0,0],[0,0,0],[0,0,0]];
const kun = app.generateHexagram(app.coinResults.map(a => app.calculateYaoValue(a)));
chk('全阴 = 坤为地', kun.benGua.name === '坤为地', kun.benGua.name);
chk('坤为地二进制=000000', kun.benGua.binaryStr === '000000', kun.benGua.binaryStr);

// 只把初爻设为阳，其余阴 → 下卦为震(100)? 初爻阳 二爻阴 三爻阴 = 100 = 震
app.coinResults = [[1,0,0],[0,0,0],[0,0,0],[0,0,0],[0,0,0],[0,0,0]];
const zhen = app.generateHexagram(app.coinResults.map(a => app.calculateYaoValue(a)));
chk('初爻阳、二三爻阴 → 下卦震', zhen.benGua.xiaGua === '震', zhen.benGua.xiaGua);

// 只把上爻设为阳，其余阴 → 二进制 000001 → 上卦 001 = 艮
app.coinResults = [[0,0,0],[0,0,0],[0,0,0],[0,0,0],[0,0,0],[1,0,0]];
const genUpper = app.generateHexagram(app.coinResults.map(a => app.calculateYaoValue(a)));
chk('仅上爻阳 → 上卦艮(001)', genUpper.benGua.shangGua === '艮', genUpper.benGua.shangGua);

// 四、五、上爻皆阳，其余阴 → 000111 → 上卦乾(111)、下卦坤(000)
app.coinResults = [[0,0,0],[0,0,0],[0,0,0],[1,0,0],[1,0,0],[1,0,0]];
const upperQian = app.generateHexagram(app.coinResults.map(a => app.calculateYaoValue(a)));
chk('四五六爻皆阳 → 上卦乾', upperQian.benGua.shangGua === '乾', upperQian.benGua.shangGua);
chk('四五六爻皆阳 → 下卦坤', upperQian.benGua.xiaGua === '坤', upperQian.benGua.xiaGua);

console.log(`\n通过 ${pass} / 失败 ${fail}`);
if (fail === 0) console.log('✅ 录入顺序校验全部通过');
window.close();
process.exit(fail === 0 ? 0 : 1);
