// 使用 jsdom 驱动完整 UI，验证「录入 → 自动排卦 → 自动解卦」全流程
const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');

const DIR = '/Users/bianji2/Desktop/未命名文件夹/算一算/';

let pass = 0, fail = 0;
const chk = (name, cond, extra = '') => {
    if (cond) { pass++; console.log(`  ✓ ${name}`); }
    else { fail++; console.log(`  ✗ ${name} ${extra}`); }
};

const html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8');

const dom = new JSDOM(html, {
    runScripts: 'outside-only',
    url: 'http://localhost/',
    pretendToBeVisual: true
});
const { window } = dom;

// 注入脚本
const scripts = ['solar-terms.js', 'ganzhi.js', 'hexagram-data.js', 'paigua.js', 'jiegua.js', 'app.js'];
for (const s of scripts) {
    const code = fs.readFileSync(path.join(DIR, s), 'utf8');
    try {
        window.eval(code);
    } catch (e) {
        console.log(`  ✗ 加载 ${s} 失败: ${e.message}`);
        fail++;
    }
}

// 触发 DOMContentLoaded
window.document.dispatchEvent(new window.Event('DOMContentLoaded', { bubbles: true }));

const doc = window.document;
const $ = (id) => doc.getElementById(id);

console.log('=== 1. 基础初始化 ===');
chk('app 已创建', !!window.app);
chk('六爻录入行已构建', $('yaoInputList').children.length === 6, $('yaoInputList').children.length);
chk('每行3个铜钱按钮', [...$('yaoInputList').children].every(r => r.querySelectorAll('.coin-pick').length === 3));
chk('快速输入框存在', !!$('quickInput'));
chk('排卦按钮初始禁用', $('tossBtn').disabled === true);
chk('干支显示已填充', ($('ganzhiDisplay').textContent || '').length > 5, $('ganzhiDisplay').textContent);

console.log('\n=== 2. 逐爻点选录入 ===');
// 模拟：初爻 三个阳(111→老阳), 二爻 三阴(000→老阴), 其余少阳(100)
function clickCoin(position, coinIndex) {
    const btn = doc.querySelector(`.coin-pick[data-position="${position}"][data-coin="${coinIndex}"]`);
    btn.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
}
function setCoins(position, vals) {
    vals.forEach((v, i) => {
        const btn = doc.querySelector(`.coin-pick[data-position="${position}"][data-coin="${i}"]`);
        // 循环点击直到值匹配
        for (let k = 0; k < 3; k++) {
            const cur = btn.textContent;
            const want = v === 1 ? '●' : '○';
            if (cur === want) break;
            btn.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
        }
    });
}

setCoins(1, [1, 1, 1]);   // 老阳
setCoins(2, [0, 0, 0]);   // 老阴
setCoins(3, [1, 0, 0]);   // 少阳
setCoins(4, [1, 0, 0]);   // 少阳
setCoins(5, [1, 1, 0]);   // 少阴
setCoins(6, [0, 1, 1]);   // 少阴

chk('进度显示 6/6', $('currentYao').textContent === '6', $('currentYao').textContent);
chk('进度条 100%', $('progressFill').style.width === '100%', $('progressFill').style.width);
chk('排卦按钮已启用', $('tossBtn').disabled === false);
chk('爻值正确', JSON.stringify(window.app.coinResults) ===
    JSON.stringify([[1,1,1],[0,0,0],[1,0,0],[1,0,0],[1,1,0],[0,1,1]]),
    JSON.stringify(window.app.coinResults));
chk('爻值→9,6,7,7,8,8', JSON.stringify(window.app.coinResults.map(a =>
    window.app.calculateYaoValue(a))) === JSON.stringify([9, 6, 7, 7, 8, 8]));

console.log('\n=== 3. 自动排卦 ===');
$('tossBtn').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
chk('卦象已生成', !!window.app.currentHexagram);
chk('卦名已显示', ($('benGuaName').textContent || '').length > 0, $('benGuaName').textContent);
chk('变卦已显示', $('bianGuaBox').style.display !== 'none');
chk('动爻信息已显示', ($('changingYaos').textContent || '').includes('动爻'), $('changingYaos').textContent);
chk('排卦表已生成', $('paiguaBody').children.length === 6, $('paiguaBody').children.length);
chk('排卦表首行为上爻', $('paiguaBody').children[0].textContent.includes('上爻'),
    $('paiguaBody').children[0].textContent.slice(0, 20));
chk('排卦信息卡已填充', $('paiguaInfoGrid').children.length > 0);
chk('导航跳转至卦象', $('hexagramSection').style.display !== 'none');
chk('卦象图绘制6爻', $('benGuaDisplay').children.length === 6);

// 校验排卦表内容一致性
const firstRow = $('paiguaBody').children[0].textContent;
const pg = window.app.paiguaResult;
chk('排卦首行对应上爻数据', firstRow.includes(pg.yaoData[5].dizhi), firstRow);

console.log('\n=== 4. 解卦 ===');
// 未选类型 → 基础解卦
chk('未选类型时显示基础解卦', ($('interpretationContent').textContent || '').includes('请选择问事类型'));

// 选财运
$('questionSelect').value = 'wealth';
$('questionSelect').dispatchEvent(new window.Event('change', { bubbles: true }));
const interpText = $('interpretationContent').textContent;
chk('解卦已生成', !!window.app.jieguaResult);
chk('含用神分析', interpText.includes('用神'), interpText.slice(0, 100));
chk('含断语', interpText.includes('断语') || interpText.includes('总断'));
chk('含应期', interpText.includes('应期'));
chk('含建议', interpText.includes('建议'));
chk('含伏神或三合', interpText.includes('伏神') || interpText.includes('三合'));
chk('有结论徽章', !!doc.querySelector('.verdict-badge'));

// 切换问事类型应重新解卦
$('questionSelect').value = 'health';
$('questionSelect').dispatchEvent(new window.Event('change', { bubbles: true }));
chk('切换类型后用神改变', window.app.jieguaResult.yongShenType === '官鬼',
    window.app.jieguaResult.yongShenType);

// 感情+女 → 官鬼
$('questionSelect').value = 'relationship';
$('questionSelect').dispatchEvent(new window.Event('change', { bubbles: true }));
const femaleRadio = doc.querySelector('input[name="gender"][value="female"]');
femaleRadio.checked = true;
femaleRadio.dispatchEvent(new window.Event('change', { bubbles: true }));
chk('女占感情用官鬼', window.app.jieguaResult.yongShenType === '官鬼',
    window.app.jieguaResult.yongShenType);

console.log('\n=== 5. 快速输入模式 ===');
$('resetBtn').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
chk('重置后按钮禁用', $('tossBtn').disabled === true);
chk('重置后进度归零', $('currentYao').textContent === '0');

const modeTab = doc.querySelector('.mode-tab[data-mode="quick"]');
modeTab.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
chk('切换到快速面板', $('quickPanel').style.display !== 'none' && $('tapPanel').style.display === 'none');

$('quickInput').value = '111000100100110011';
$('quickInput').dispatchEvent(new window.Event('input', { bubbles: true }));
chk('快速输入解析正确', JSON.stringify(window.app.coinResults.map(a =>
    window.app.calculateYaoValue(a))) === JSON.stringify([9, 6, 7, 7, 8, 8]),
    JSON.stringify(window.app.coinResults.map(a => window.app.calculateYaoValue(a))));
chk('快速输入后按钮启用', $('tossBtn').disabled === false);

// 格式切换：点选「阳面个数（6位）」
const fmtCount = doc.querySelector('.format-tab[data-format="count"]');
fmtCount.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
chk('切换到阳面个数格式', window.app.quickFormat === 'count', window.app.quickFormat);
chk('输入框 maxLength 变 6', $('quickInput').maxLength === 6, $('quickInput').maxLength);

$('quickInput').value = '320120';
$('quickInput').dispatchEvent(new window.Event('input', { bubbles: true }));
chk('阳面个数格式解析', JSON.stringify(window.app.coinResults.map(a =>
    window.app.calculateYaoValue(a))) === JSON.stringify([9, 8, 6, 7, 8, 6]),
    JSON.stringify(window.app.coinResults.map(a => window.app.calculateYaoValue(a))));

// 切回阴阳记号格式，6位输入不再被误判
const fmtBits = doc.querySelector('.format-tab[data-format="bits"]');
fmtBits.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
chk('切回阴阳记号格式', window.app.quickFormat === 'bits', window.app.quickFormat);
chk('输入框 maxLength 变 18', $('quickInput').maxLength === 18, $('quickInput').maxLength);
$('quickInput').value = '111111';
$('quickInput').dispatchEvent(new window.Event('input', { bubbles: true }));
// 18位格式下 '111111' = 2爻老阳，其余未录
chk('18位格式下6位输入不被误判为6爻',
    window.app.coinResults[0].every(v=>v===1) && window.app.coinResults[5].every(v=>v===null),
    JSON.stringify(window.app.coinResults));

console.log('\n=== 6. 快速输入排卦 ===');
// 先补全为6爻
$('quickInput').value = '111000100100110011';
$('quickInput').dispatchEvent(new window.Event('input', { bubbles: true }));
$('tossBtn').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
chk('快速输入后能排卦', !!window.app.currentHexagram && $('paiguaBody').children.length === 6);

console.log('\n=== 7. 历史记录 ===');
chk('历史有记录', $('historyList').querySelectorAll('.history-item').length > 0);
const histItem = $('historyList').querySelector('.history-item');
histItem.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
chk('点击历史可恢复', !!window.app.currentHexagram);

console.log('\n=== 8. 导航禁用逻辑 ===');
$('resetBtn').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
const navHex = doc.querySelector('.nav-btn[data-section="hexagram"]');
chk('重置后卦象导航禁用', navHex.disabled === true);

console.log(`\n通过 ${pass} / 失败 ${fail}`);
if (fail === 0) console.log('✅ UI 全流程测试通过');

// 关闭定时器，让进程退出
window.close();
process.exit(fail === 0 ? 0 : 1);
