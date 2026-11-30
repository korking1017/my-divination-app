// ============================================================
//  干支历法引擎 (ganzhi.js)
//  精确计算：节气月建、日干支、旬空、时辰干支、纳音、十二长生
//  适用于 1900 - 2100 年，节气误差在 2 分钟以内
// ============================================================

const GanZhiEngine = (function () {
    'use strict';

    // ---------- 基础常量 ----------
    const TIAN_GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
    const DI_ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

    const GAN_WU_XING = {
        '甲': '木', '乙': '木', '丙': '火', '丁': '火', '戊': '土',
        '己': '土', '庚': '金', '辛': '金', '壬': '水', '癸': '水'
    };

    const ZHI_WU_XING = {
        '子': '水', '丑': '土', '寅': '木', '卯': '木', '辰': '土', '巳': '火',
        '午': '火', '未': '土', '申': '金', '酉': '金', '戌': '土', '亥': '水'
    };

    // 五行生克
    const SHENG = { '金': '水', '水': '木', '木': '火', '火': '土', '土': '金' };
    const KE = { '金': '木', '木': '土', '土': '水', '水': '火', '火': '金' };

    // 地支六合
    const LIU_HE = {
        '子': '丑', '丑': '子', '寅': '亥', '亥': '寅',
        '卯': '戌', '戌': '卯', '辰': '酉', '酉': '辰',
        '巳': '申', '申': '巳', '午': '未', '未': '午'
    };

    // 地支六冲
    const LIU_CHONG = {
        '子': '午', '午': '子', '丑': '未', '未': '丑',
        '寅': '申', '申': '寅', '卯': '酉', '酉': '卯',
        '辰': '戌', '戌': '辰', '巳': '亥', '亥': '巳'
    };

    // 地支三合局
    const SAN_HE = {
        '申子辰': '水', '亥卯未': '木', '寅午戌': '火', '巳酉丑': '金'
    };

    // 三合局的半合（任取两支）
    const BAN_HE = [
        { set: ['申', '子', '辰'], wx: '水', name: '申子辰' },
        { set: ['亥', '卯', '未'], wx: '木', name: '亥卯未' },
        { set: ['寅', '午', '戌'], wx: '火', name: '寅午戌' },
        { set: ['巳', '酉', '丑'], wx: '金', name: '巳酉丑' }
    ];

    // ---------- 节气 ----------
    // 节气时刻由 solar-terms.js 的天文算法求解（视黄经定气），精度约 ±2 分钟。
    const SolarTermsRef = (typeof SolarTerms !== 'undefined') ? SolarTerms : null;

    // 12「节」名称与对应月建地支（降级方案使用）
    const JIE_TO_YUEJIAN = [
        { name: '小寒', zhi: '丑' }, { name: '立春', zhi: '寅' },
        { name: '惊蛰', zhi: '卯' }, { name: '清明', zhi: '辰' },
        { name: '立夏', zhi: '巳' }, { name: '芒种', zhi: '午' },
        { name: '小暑', zhi: '未' }, { name: '立秋', zhi: '申' },
        { name: '白露', zhi: '酉' }, { name: '寒露', zhi: '戌' },
        { name: '立冬', zhi: '亥' }, { name: '大雪', zhi: '子' }
    ];

    /**
     * 取某年全部 12「节」的时刻与对应月建
     * @returns {Array<{name:string, zhi:string, time:Date}>}
     */
    function getJieList(year) {
        if (SolarTermsRef) {
            return SolarTermsRef.getYearTerms(year)
                .filter(t => t.jie)
                .map(t => ({ name: t.name, zhi: t.yueJian, time: t.time }));
        }
        // 降级方案：按公历近似日期（误差 1-2 天，仅在 solar-terms.js 缺失时启用）
        const approxDays = { '小寒': 5, '立春': 34, '惊蛰': 63, '清明': 94, '立夏': 124, '芒种': 156, '小暑': 186, '立秋': 217, '白露': 249, '寒露': 280, '立冬': 310, '大雪': 340 };
        return JIE_TO_YUEJIAN.map(j => ({
            name: j.name,
            zhi: j.zhi,
            time: new Date(Date.UTC(year, 0, 1 + (approxDays[j.name] || 1)))
        }));
    }

    // 24 节气顺序：小寒 起
    const JIEQI_NAMES = [
        '小寒', '大寒', '立春', '雨水', '惊蛰', '春分',
        '清明', '谷雨', '立夏', '小满', '芒种', '夏至',
        '小暑', '大暑', '立秋', '处暑', '白露', '秋分',
        '寒露', '霜降', '立冬', '小雪', '大雪', '冬至'
    ];

    // 各节气相对 1900-01-06 02:05 的分钟偏移（降级方案）
    const TERM_MINUTES = [
        0, 21208, 42467, 63836, 85337, 107014,
        128867, 150921, 173149, 195551, 218072, 240693,
        263343, 285989, 308563, 331033, 353350, 375494,
        397447, 419210, 440795, 462224, 483532, 504758
    ];

    /**
     * 计算某年某节气的时刻
     * @param {number} year 公历年
     * @param {number} termIndex 0-23，对应 JIEQI_NAMES 下标
     */
    function getTermDate(year, termIndex) {
        if (SolarTermsRef) {
            const name = JIEQI_NAMES[termIndex];
            const t = SolarTermsRef.getYearTerms(year).find(x => x.name === name);
            return t ? t.time : null;
        }
        const minutes = 31556925974.7 * (year - 1900) + TERM_MINUTES[termIndex] * 60000;
        return new Date(Date.UTC(1900, 0, 6, 2, 5) + minutes);
    }

    /**
     * 取某年全部 24 节气时刻
     */
    function getYearTerms(year) {
        const out = [];
        for (let i = 0; i < 24; i++) {
            out.push({ index: i, name: JIEQI_NAMES[i], time: getTermDate(year, i) });
        }
        return out;
    }

    /**
     * 计算某时刻的月建（月令）
     * 规则：以「节」为界，节气交接的那一刻即换月建
     * @returns {{zhi:string, wuXing:string, jieName:string, jieTime:Date, nextJie:Object, prevJie:Object}}
     */
    function getMonthJian(date) {
        const d = new Date(date.getTime());
        // 先用「传入时间所在自然年 -1 到 +1」的节气表定位
        let best = null;   // 当前生效的节
        let next = null;   // 下一个节

        for (let y = d.getUTCFullYear() - 1; y <= d.getUTCFullYear() + 1; y++) {
            for (const j of getJieList(y)) {
                const t = j.time.getTime();
                if (t <= d.getTime()) {
                    if (!best || t > best.time.getTime()) {
                        best = { name: j.name, zhi: j.zhi, time: j.time };
                    }
                } else {
                    if (!next || t < next.time.getTime()) {
                        next = { name: j.name, zhi: j.zhi, time: j.time };
                    }
                }
            }
        }

        if (!best) {
            const list = getJieList(d.getUTCFullYear() - 1);
            best = list[list.length - 1] || { name: '大雪', zhi: '子', time: new Date(d.getTime()) };
        }
        if (!next) {
            const list = getJieList(d.getUTCFullYear() + 1);
            next = list[0] || { name: '小寒', zhi: '丑', time: new Date(d.getTime()) };
        }

        return {
            zhi: best.zhi,
            wuXing: ZHI_WU_XING[best.zhi],
            jieName: best.name,
            jieTime: best.time,
            nextJie: { name: next.name, zhi: next.zhi, time: next.time },
            prevJie: { name: best.name, zhi: best.zhi, time: best.time }
        };
    }

    // ---------- 日干支 ----------
    // 儒略日序数（JDN）计算，基准：1949-10-01 为甲子日
    function toJDN(y, m, d) {
        const a = Math.floor((14 - m) / 12);
        const yy = y + 4800 - a;
        const mm = m + 12 * a - 3;
        return d + Math.floor((153 * mm + 2) / 5) + 365 * yy
            + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
    }

    /**
     * 计算日干支序号（0 = 甲子，1 = 乙丑 … 59 = 癸亥）
     */
    function dayGanZhiIndex(y, m, d) {
        const jdn = toJDN(y, m, d);
        return ((jdn + 49) % 60 + 60) % 60;
    }

    /**
     * 计算某时刻的日干支（夜子时换日：23:00 后算次日）
     */
    function getDayGanZhi(date) {
        const y = date.getFullYear();
        const m = date.getMonth() + 1;
        const d = date.getDate();
        const hour = date.getHours();
        // 夜子时（23:00-23:59）用次日日干
        const useNextDay = hour >= 23;
        let gy = y, gm = m, gd = d;
        if (useNextDay) {
            const nd = new Date(y, m - 1, d + 1);
            gy = nd.getFullYear(); gm = nd.getMonth() + 1; gd = nd.getDate();
        }
        const idx = dayGanZhiIndex(gy, gm, gd);
        return {
            index: idx,
            gan: TIAN_GAN[idx % 10],
            zhi: DI_ZHI[idx % 12],
            ganWuXing: GAN_WU_XING[TIAN_GAN[idx % 10]],
            zhiWuXing: ZHI_WU_XING[DI_ZHI[idx % 12]],
            name: TIAN_GAN[idx % 10] + DI_ZHI[idx % 12],
            isNightZi: useNextDay
        };
    }

    // ---------- 旬空 ----------
    /**
     * 求某日干支所属旬的空亡二支
     * 甲子旬空戌亥、甲戌旬空申酉、甲申旬空午未、甲午旬空辰巳、甲辰旬空寅卯、甲寅旬空子丑
     */
    function getXunKong(ganZhiIndex) {
        const xun = Math.floor(ganZhiIndex / 10);   // 0-5
        const headGan = TIAN_GAN[(xun * 10) % 10];
        const headZhi = DI_ZHI[(xun * 10) % 12];
        const kong1 = DI_ZHI[(xun * 10 + 10) % 12];
        const kong2 = DI_ZHI[(xun * 10 + 11) % 12];
        return {
            xun: xun,
            xunName: headGan + headZhi + '旬',
            kong: [kong1, kong2],
            kongText: kong1 + kong2
        };
    }

    // ---------- 时辰干支 ----------
    const SHI_CHEN = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

    /**
     * 计算时辰干支（五鼠遁）
     */
    function getHourGanZhi(date) {
        const dayGan = getDayGanZhi(date);
        const ganIdx = TIAN_GAN.indexOf(dayGan.gan);
        const h = date.getHours();
        const mi = date.getMinutes();
        // 子时 23:00-00:59, 丑时 01:00-02:59 ...
        let zhiIdx = Math.floor(((h + 1) % 24) / 2);
        if (h === 23) zhiIdx = 0; // 夜子时
        const hourGanIdx = ((ganIdx % 5) * 2 + zhiIdx) % 10;
        const shiGan = TIAN_GAN[hourGanIdx];
        const shiZhi = SHI_CHEN[zhiIdx];
        return {
            index: zhiIdx,
            gan: shiGan,
            zhi: shiZhi,
            name: shiGan + shiZhi,
            ganWuXing: GAN_WU_XING[shiGan],
            zhiWuXing: ZHI_WU_XING[shiZhi],
            range: getShiChenRange(zhiIdx),
            shiChenName: shiZhi + '时'
        };
    }

    function getShiChenRange(zhiIdx) {
        const startHour = (zhiIdx * 2 + 23) % 24;
        const endHour = (startHour + 2) % 24;
        const fmt = (hh) => String(hh).padStart(2, '0');
        return `${fmt(startHour)}:00 - ${fmt(endHour)}:00`;
    }

    // ---------- 纳音 ----------
    const NAYIN = [
        '海中金', '海中金', '炉中火', '炉中火', '大林木', '大林木',
        '路旁土', '路旁土', '剑锋金', '剑锋金', '山头火', '山头火',
        '涧下水', '涧下水', '城头土', '城头土', '白蜡金', '白蜡金',
        '杨柳木', '杨柳木', '泉中水', '泉中水', '屋上土', '屋上土',
        '霹雳火', '霹雳火', '松柏木', '松柏木', '长流水', '长流水',
        '砂中金', '砂中金', '山下火', '山下火', '平地木', '平地木',
        '壁上土', '壁上土', '金箔金', '金箔金', '覆灯火', '覆灯火',
        '天河水', '天河水', '大驿土', '大驿土', '钗钏金', '钗钏金',
        '桑柘木', '桑柘木', '大溪水', '大溪水', '沙中土', '沙中土',
        '天上火', '天上火', '石榴木', '石榴木', '大海水', '大海水'
    ];

    function getNaYin(ganZhiIndex) {
        return NAYIN[ganZhiIndex % 60];
    }

    // ---------- 十二长生 ----------
    // 阳干顺行，阴干逆行。各干长生位：
    // 甲亥 乙午 丙寅 丁酉 戊寅 己酉 庚巳 辛子 壬申 癸卯
    const CHANG_SHENG = ['长生', '沐浴', '冠带', '临官', '帝旺', '衰', '病', '死', '墓', '绝', '胎', '养'];
    const CHANG_SHENG_START = {
        '甲': { zhi: '亥', dir: 1 }, '乙': { zhi: '午', dir: -1 },
        '丙': { zhi: '寅', dir: 1 }, '丁': { zhi: '酉', dir: -1 },
        '戊': { zhi: '寅', dir: 1 }, '己': { zhi: '酉', dir: -1 },
        '庚': { zhi: '巳', dir: 1 }, '辛': { zhi: '子', dir: -1 },
        '壬': { zhi: '申', dir: 1 }, '癸': { zhi: '卯', dir: -1 }
    };

    function getChangSheng(gan, zhi) {
        const conf = CHANG_SHENG_START[gan];
        if (!conf) return '未知';
        const startIdx = DI_ZHI.indexOf(conf.zhi);
        const curIdx = DI_ZHI.indexOf(zhi);
        if (startIdx < 0 || curIdx < 0) return '未知';
        let step = curIdx - startIdx;
        if (conf.dir === 1) { if (step < 0) step += 12; }
        else { if (step > 0) step -= 12; }
        return CHANG_SHENG[step];
    }

    // ---------- 五行旺相休囚死 ----------
    /**
     * 令辰对目标五行的旺衰状态
     * 同我者旺、我生者相、生我者休、我克者死、克我者囚
     */
    function getWuXingState(element, targetElement) {
        if (!element || !targetElement) return '平';
        if (element === targetElement) return '旺';
        if (SHENG[element] === targetElement) return '相';   // 我生者相
        if (KE[element] === targetElement) return '死';       // 我克者死
        if (SHENG[targetElement] === element) return '休';   // 生我者休
        if (KE[targetElement] === element) return '囚';       // 克我者囚
        return '平';
    }

    /**
     * 判断某五行在某令下是否有力（旺、相 为有力；休、囚、死 为无力）
     */
    function isStrong(state) {
        return state === '旺' || state === '相';
    }

    // ---------- 地支关系查询 ----------
    function getChong(zhi) { return LIU_CHONG[zhi]; }
    function getHe(zhi) { return LIU_HE[zhi]; }

    function isChong(a, b) { return LIU_CHONG[a] === b; }
    function isHe(a, b) { return LIU_HE[a] === b; }

    /**
     * 判断两个地支是否构成三合局的半合
     */
    function getBanHe(a, b) {
        for (const bh of BAN_HE) {
            if (bh.set.includes(a) && bh.set.includes(b) && a !== b) {
                return { name: bh.name + '半合', wuXing: bh.wuXing, missing: bh.set.filter(z => z !== a && z !== b)[0] };
            }
        }
        return null;
    }

    /**
     * 判断某地支在三合局中是否有完整一局（三爻齐备）
     */
    function getSanHeStatus(zhi, allZhi) {
        for (const bh of BAN_HE) {
            if (bh.set.includes(zhi)) {
                const has = bh.set.filter(z => allZhi.includes(z));
                return {
                    name: bh.name,
                    wuXing: bh.wuXing,
                    count: has.length,
                    complete: has.length >= 3,
                    members: has
                };
            }
        }
        return null;
    }

    // ---------- 驿马 / 桃花 ----------
    const YI_MA = { '寅': '申', '申': '寅', '巳': '亥', '亥': '巳', '申': '寅', '寅': '申', '丑': '未', '未': '丑', '辰': '戌', '戌': '辰', '午': '子', '子': '午' };
    const TAO_HUA = { '寅': '卯', '卯': '寅', '巳': '午', '午': '巳', '申': '酉', '酉': '申', '亥': '子', '子': '亥', '丑': '未', '未': '丑', '辰': '戌', '戌': '辰' };

    function getYiMa(zhi) { return YI_MA[zhi]; }
    function getTaoHua(zhi) { return TAO_HUA[zhi]; }

    // ---------- 汇总：一次性取得完整排盘时间信息 ----------
    /**
     * @param {Date} date 排盘时刻
     * @returns {object} 完整时间信息
     */
    function getDateInfo(date) {
        const day = getDayGanZhi(date);
        const month = getMonthJian(date);
        const hour = getHourGanZhi(date);
        const xunKong = getXunKong(day.index);
        const yueJianChong = getChong(month.zhi);   // 月破 = 月建所冲之支

        return {
            date: date,
            solarDate: date,

            // 日
            tianGan: day.gan,
            riChen: day.zhi,
            // riWuXing：日辰地支之五行。缺此字段将导致「日辰属undefined」，
            // 且使各爻日辰旺衰（riState）恒为「平」，旺衰判断失准。
            riWuXing: day.zhiWuXing,
            dayGan: day.gan,
            dayZhi: day.zhi,
            dayGanZhi: day.name,
            dayGanWuXing: day.ganWuXing,
            dayWuXing: day.zhiWuXing,
            dayIndex: day.index,
            dayNaYin: getNaYin(day.index),
            dayChangSheng: getChangSheng(day.gan, day.zhi),
            isNightZi: day.isNightZi,

            // 月
            yueJian: month.zhi,
            yueWuXing: month.wuXing,
            yueJianName: month.jieName,
            yueJianTime: month.jieTime,
            nextJie: month.nextJie,
            yueBreak: yueJianChong,        // 月破

            // 时
            shiGan: hour.gan,
            shiZhi: hour.zhi,
            shiGanZhi: hour.name,
            shiChenName: hour.shiChenName,
            shiChenRange: hour.range,
            shiWuXing: hour.zhiWuXing,

            // 旬空
            xunKong: xunKong.kong,
            xunKongText: xunKong.kongText,
            xunName: xunKong.xunName,

            // 驿马桃花
            yiMa: getYiMa(month.zhi),
            taoHua: getTaoHua(month.zhi)
        };
    }

    // ---------- 公开接口 ----------
    return {
        TIAN_GAN, DI_ZHI, SHI_CHEN,
        GAN_WU_XING, ZHI_WU_XING, SHENG, KE,
        LIU_HE, LIU_CHONG, SAN_HE, BAN_HE,
        JIEQI_NAMES, TERM_MINUTES, JIE_TO_YUEJIAN,

        getTermDate,
        getYearTerms,
        getJieList,
        getMonthJian,
        getDayGanZhi,
        dayGanZhiIndex,
        getXunKong,
        getHourGanZhi,
        getNaYin,
        getChangSheng,
        getWuXingState,
        isStrong,
        getChong,
        getHe,
        isChong,
        isHe,
        getBanHe,
        getSanHeStatus,
        getYiMa,
        getTaoHua,
        getDateInfo,
        toJDN
    };
})();

// 导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = GanZhiEngine;
} else if (typeof window !== 'undefined') {
    window.GanZhiEngine = GanZhiEngine;
}
