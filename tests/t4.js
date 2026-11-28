global.SolarTerms = require('/Users/bianji2/Desktop/未命名文件夹/算一算/solar-terms.js');
const G = require('/Users/bianji2/Desktop/未命名文件夹/算一算/ganzhi.js');
console.log('=== 干支引擎综合测试 ===');
let pass=0, fail=0;
const chk=(name,cond,extra='')=>{ if(cond){pass++;console.log(`  ✓ ${name} ${extra}`);} else {fail++;console.log(`  ✗ ${name} ${extra}`);} };

// 日干支
for(const [y,m,d,exp] of [[1949,10,1,'甲子'],[2000,1,1,'戊午'],[2024,2,4,'戊戌'],[2026,11,28,'丙午'],[2026,2,17,'壬戌'],[2023,1,21,'己卯']]){
  const idx=G.dayGanZhiIndex(y,m,d);
  chk(`日干支 ${y}-${m}-${d}`, G.TIAN_GAN[idx%10]+G.DI_ZHI[idx%12]===exp, G.TIAN_GAN[idx%10]+G.DI_ZHI[idx%12]);
}
// 旬空
for(const [head,exp] of [['甲子','戌亥'],['甲戌','申酉'],['甲申','午未'],['甲午','辰巳'],['甲辰','寅卯'],['甲寅','子丑']]){
  let idx=-1; for(let i=0;i<60;i++){ if(G.TIAN_GAN[i%10]===head[0]&&G.DI_ZHI[i%12]===head[1]){idx=i;break;} }
  chk(`旬空 ${head}旬`, G.getXunKong(idx).kongText===exp, G.getXunKong(idx).kongText);
}
// 月建（节气交接）
// 各「节」的精确交接时刻（北京时）：小寒 01/06 04:50, 立春 02/04 16:27, 惊蛰 03/05 10:22,
// 清明 04/04 15:02, 立夏 05/05 08:10, 芒种 06/05 12:10, 小暑 07/06 22:20,
// 立秋 08/07 08:09, 白露 09/07 11:11, 寒露 10/08 03:00, 立冬 11/07 06:20, 大雪 12/06 23:17
const yj=[
 [new Date(2024,1,4,15,0),'丑'],[new Date(2024,1,4,17,0),'寅'],
 [new Date(2024,2,5,10,0),'寅'],[new Date(2024,2,5,11,0),'卯'],
 [new Date(2024,3,4,15,0),'卯'],[new Date(2024,3,4,16,0),'辰'],
 [new Date(2024,4,5,8,0),'辰'],[new Date(2024,4,5,9,0),'巳'],[new Date(2024,5,5,20,0),'午'],
 [new Date(2024,6,6,22,0),'午'],[new Date(2024,6,6,23,0),'未'],
 [new Date(2024,7,7,8,0),'未'],[new Date(2024,7,7,9,0),'申'],
 [new Date(2024,8,7,11,0),'申'],[new Date(2024,8,7,12,0),'酉'],
 [new Date(2024,9,8,3,0),'酉'],[new Date(2024,9,8,4,0),'戌'],
 [new Date(2024,10,7,6,0),'戌'],[new Date(2024,10,7,7,0),'亥'], [new Date(2024,11,6,23,0),'亥'],[new Date(2024,11,6,23,30),'子'],
];
for(const [dt,exp] of yj){
  const m=G.getMonthJian(dt);
  chk(`月建 ${dt.toLocaleDateString('zh-CN')} ${dt.getHours()}时`, m.zhi===exp, `${m.zhi}(${m.jieName})`);
}
// 时辰干支
const d1=new Date(2024,0,1,0,30); const g1=G.getDayGanZhi(d1);
chk('甲子日子时', G.getHourGanZhi(d1).name==='甲子', G.getHourGanZhi(d1).name);
chk('甲子日未时=辛未', G.getHourGanZhi(new Date(2024,0,1,13,30)).name==='辛未', G.getHourGanZhi(new Date(2024,0,1,13,30)).name);
// 五鼠遁：乙日
chk('乙日子时=丙子', G.getHourGanZhi(new Date(2024,0,2,0,30)).name==='丙子', G.getHourGanZhi(new Date(2024,0,2,0,30)).name);
// 十二长生
chk('甲在亥=长生', G.getChangSheng('甲','亥')==='长生');
chk('甲在子=沐浴', G.getChangSheng('甲','子')==='沐浴');
chk('甲在卯=帝旺', G.getChangSheng('甲','卯')==='帝旺', G.getChangSheng('甲','卯'));
chk('甲在午=死', G.getChangSheng('甲','午')==='死', G.getChangSheng('甲','午'));
chk('乙在午=长生', G.getChangSheng('乙','午')==='长生', G.getChangSheng('乙','午'));
chk('庚在巳=长生', G.getChangSheng('庚','巳')==='长生');
chk('壬在申=长生', G.getChangSheng('壬','申')==='长生');
chk('癸在卯=长生', G.getChangSheng('癸','卯')==='长生');
chk('丙在寅=长生', G.getChangSheng('丙','寅')==='长生');
chk('丁在酉=长生', G.getChangSheng('丁','酉')==='长生');
chk('戊在寅=长生', G.getChangSheng('戊','寅')==='长生');
chk('己在酉=长生', G.getChangSheng('己','酉')==='长生');
chk('辛在子=长生', G.getChangSheng('辛','子')==='长生');
// 完整信息
const info=G.getDateInfo(new Date(2026,10,28,14,30));
console.log('\n=== 2026-11-28 14:30 排盘 ===');
console.log('  日干支:', info.dayGanZhi, '| 旬空:', info.xunKongText, '| 纳音:', info.dayNaYin, '| 十二长生:', info.dayChangSheng);
console.log('  月建:', info.yueJian+'月('+info.yueJianName+'后)', '| 月破:', info.yueBreak);
console.log('  时辰:', info.shiGanZhi, info.shiChenRange, '| 驿马:', info.yiMa, '| 桃花:', info.taoHua);
console.log(`\n通过 ${pass} / 失败 ${fail}`);
