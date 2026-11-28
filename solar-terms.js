// ============================================================
//  太阳视黄经 / 节气计算 (solar-terms.js)
//  基于 VSOP87D 地球轨道根数（Meeus《Astronomical Algorithms》第三版
//  附录 III 截断级数）+ IAU1980 简化章动 + 光行差修正。
//  求解太阳视黄经等于 k*15° 的时刻，即为二十四节气。
//  精度：约 ±2 分钟（1900–2100 年），足以准确判定月建交接。
// ============================================================

const SolarTerms = (function () {
    'use strict';

    const DEG = Math.PI / 180;
    const RAD = 180 / Math.PI;

    // ---------- VSOP87D 地球黄经 L（单位 1e-8 弧度）----------
    const L0 = [
        [175347046, 0, 0], [3341656, 4.6692568, 6283.07585], [34894, 4.6261, 12566.1517],
        [3497, 2.7441, 5753.3849], [3418, 2.8289, 3.5231], [3136, 3.6277, 77713.7715],
        [2676, 4.4181, 7860.4194], [2343, 6.1352, 3930.2097], [1324, 0.7425, 11506.7698],
        [1273, 2.0371, 529.691], [1199, 1.1096, 1577.3435], [990, 5.233, 5884.927],
        [902, 2.045, 26.298], [857, 3.508, 398.149], [780, 1.179, 5223.694],
        [753, 2.533, 5507.553], [505, 4.583, 18849.228], [492, 4.205, 775.523],
        [357, 2.92, 0.067], [317, 5.849, 11790.629], [284, 1.899, 796.298],
        [271, 0.315, 10977.079], [243, 0.345, 5486.778], [206, 4.806, 2544.314],
        [205, 1.869, 5573.143], [202, 2.458, 6069.777], [156, 0.833, 213.299],
        [132, 3.411, 2942.463], [126, 1.083, 20.775], [115, 0.645, 0.98],
        [103, 0.636, 4694.003], [102, 0.976, 15720.839], [102, 4.267, 7.114],
        [99, 6.21, 2146.17], [98, 0.68, 155.42], [86, 5.98, 161000.69],
        [85, 1.3, 6275.96], [85, 3.67, 71430.7], [80, 1.81, 17260.15],
        [79, 3.04, 12036.46], [75, 1.76, 5088.63], [74, 3.5, 3154.69],
        [74, 4.68, 801.82], [70, 0.83, 9437.76], [62, 3.98, 8827.39],
        [61, 1.82, 7084.9], [57, 2.78, 6286.6], [56, 4.39, 14143.5],
        [56, 3.47, 6279.55], [52, 0.19, 12139.55], [52, 1.33, 1748.02],
        [51, 0.28, 5856.48], [49, 0.49, 1194.45], [41, 5.37, 8429.24],
        [41, 2.4, 19651.05], [39, 6.17, 10447.39], [37, 6.04, 10213.29],
        [37, 2.57, 1059.38], [36, 1.71, 2352.87], [36, 1.78, 6812.77],
        [33, 0.59, 17789.85], [30, 0.44, 83996.85], [30, 2.74, 1349.87],
        [25, 3.16, 4690.48]
    ];
    const L1 = [
        [628331966747, 0, 0], [206059, 2.678235, 6283.07585], [4303, 2.6351, 12566.1517],
        [425, 1.59, 3.523], [119, 5.796, 26.298], [109, 2.966, 1577.344],
        [93, 2.59, 18849.23], [72, 1.14, 529.69], [68, 1.87, 398.15],
        [67, 4.41, 5507.55], [59, 2.89, 5223.69], [56, 2.17, 155.42],
        [45, 0.4, 796.3], [36, 0.47, 775.52], [29, 2.65, 7.11],
        [21, 5.34, 0.98], [19, 1.85, 5486.78], [19, 4.97, 213.3],
        [17, 2.99, 6275.96], [16, 0.03, 2544.31], [16, 1.43, 2146.17],
        [15, 1.21, 10977.08], [12, 2.83, 1748.02], [12, 3.26, 5088.63],
        [12, 5.27, 1194.45], [12, 2.08, 4694], [11, 0.77, 553.57],
        [10, 1.3, 6286.6], [10, 4.24, 1349.87], [9, 2.7, 242.73],
        [9, 5.64, 951.72], [8, 5.3, 2352.87], [6, 2.65, 9437.76], [6, 4.67, 8827.39]
    ];
    const L2 = [
        [52919, 0, 0], [8720, 1.0721, 6283.0758], [309, 0.867, 12566.152],
        [27, 0.05, 3.52], [16, 5.19, 26.3], [16, 3.68, 155.42],
        [10, 0.76, 18849.23], [9, 2.06, 77713.77], [7, 0.83, 775.52],
        [5, 4.66, 1577.34], [4, 1.03, 7.11], [4, 3.44, 5573.14],
        [3, 5.14, 796.3], [3, 6.05, 5507.55], [3, 1.19, 242.73],
        [3, 6.12, 529.69], [3, 0.31, 398.15], [3, 2.28, 553.57],
        [2, 4.38, 5223.69], [2, 3.75, 0.98]
    ];
    const L3 = [
        [289, 5.844, 6283.076], [35, 0, 0], [17, 5.49, 12566.15],
        [3, 5.2, 155.42], [1, 4.72, 3.52], [1, 5.3, 18849.23], [1, 5.97, 242.73]
    ];
    const L4 = [[114, 3.142, 0], [8, 4.13, 6283.08], [1, 3.84, 12566.15]];
    const L5 = [[1, 3.14, 0]];

    // ---------- VSOP87D 地球半径 R（单位 1e-8 AU）----------
    const R0 = [
        [100013989, 0, 0], [1670700, 3.0984635, 6283.07585], [13956, 3.05525, 12566.1517],
        [3084, 5.1985, 77713.7715], [1628, 1.1739, 5753.3849], [1576, 2.8469, 7860.4194],
        [925, 5.453, 11506.77], [542, 4.564, 3930.21], [472, 3.661, 5884.927],
        [346, 0.964, 5507.553], [329, 5.9, 5223.694], [307, 0.299, 5573.143],
        [243, 4.273, 11790.629], [212, 5.847, 1577.344], [186, 5.022, 10977.079],
        [175, 3.012, 18849.228], [110, 5.055, 5486.778], [98, 0.89, 6069.78],
        [86, 5.69, 15720.84], [86, 1.27, 161000.69], [65, 0.27, 17260.15],
        [63, 0.92, 529.69], [57, 2.01, 83996.85], [56, 5.24, 71430.7],
        [49, 3.25, 2544.31], [47, 2.58, 775.52], [45, 5.54, 9437.76],
        [43, 6.01, 6275.96], [39, 5.36, 4694], [38, 2.39, 8827.39],
        [37, 0.83, 19651.05], [37, 4.9, 12139.55], [36, 1.67, 12036.46],
        [35, 1.84, 2942.46], [33, 0.24, 7084.9], [32, 0.18, 5088.63],
        [32, 1.78, 398.15], [28, 1.21, 6286.6], [28, 1.9, 6279.55], [26, 4.59, 10447.39]
    ];
    const R1 = [
        [103019, 1.10749, 6283.07585], [1721, 1.0644, 12566.1517],
        [702, 3.142, 0], [32, 1.02, 18849.23], [31, 2.84, 5507.55],
        [25, 1.32, 5223.69], [18, 1.42, 1577.34], [10, 5.91, 10977.08],
        [9, 1.42, 6275.96], [9, 0.27, 5486.78]
    ];
    const R2 = [
        [4359, 5.7846, 6283.0758], [124, 5.579, 12566.152], [12, 3.14, 0],
        [9, 3.63, 77713.77], [6, 1.87, 5573.14], [3, 5.47, 18849.23]
    ];
    const R3 = [[145, 4.273, 6283.076], [7, 3.92, 12566.15]];
    const R4 = [[4, 2.56, 6283.08]];

    // ---------- 通用级数求和 ----------
    function sumSeries(terms, tau) {
        let s = 0;
        for (let i = 0; i < terms.length; i++) {
            s += terms[i][0] * Math.cos(terms[i][1] + terms[i][2] * tau);
        }
        return s;
    }

    /**
     * 计算地球日心黄经（弧度）与向径（AU）
     * @param {number} jde 儒略历日（TT）
     */
    function earthHeliocentric(jde) {
        const tau = (jde - 2451545.0) / 365250.0;
        const L = (sumSeries(L0, tau)
            + tau * sumSeries(L1, tau)
            + tau * tau * sumSeries(L2, tau)
            + tau * tau * tau * sumSeries(L3, tau)
            + Math.pow(tau, 4) * sumSeries(L4, tau)
            + Math.pow(tau, 5) * sumSeries(L5, tau)) * 1e-8;

        const R = (sumSeries(R0, tau)
            + tau * sumSeries(R1, tau)
            + tau * tau * sumSeries(R2, tau)
            + tau * tau * tau * sumSeries(R3, tau)
            + Math.pow(tau, 4) * sumSeries(R4, tau)) * 1e-8;

        return { L: L, R: R };
    }

    /**
     * 简化章动（Meeus 22.2，精度约 0.5"）
     * @returns {{dpsi:number, deps:number}} 单位：度
     */
    function nutation(jde) {
        const T = (jde - 2451545.0) / 36525.0;
        const omega = (125.04452 - 1934.136261 * T + 0.0020708 * T * T + Math.pow(T, 3) / 450000) * DEG;
        const Ls = (280.4665 + 36000.7698 * T) * DEG;
        const Lm = (218.3165 + 481267.8813 * T) * DEG;
        const dpsi = (-17.20 * Math.sin(omega) - 1.32 * Math.sin(2 * Ls)
            - 0.23 * Math.sin(2 * Lm) + 0.21 * Math.sin(2 * omega)) / 3600.0;
        const deps = (9.20 * Math.cos(omega) + 0.57 * Math.cos(2 * Ls)
            + 0.10 * Math.cos(2 * Lm) - 0.09 * Math.cos(2 * omega)) / 3600.0;
        return { dpsi: dpsi, deps: deps };
    }

    /**
     * 太阳视黄经（度，0-360）
     * @param {number} jde 儒略历日
     */
    function apparentSolarLongitude(jde) {
        const { L, R } = earthHeliocentric(jde);
        const nut = nutation(jde);
        // 地心视黄经 = 日心黄经 + 180°
        let theta = L * RAD + 180.0;
        theta -= 0.09033 / 3600.0;                       // 转 FK5 坐标
        const aberration = -20.4898 / (3600.0 * R);       // 光行差
        let lambda = theta + nut.dpsi + aberration;
        lambda = lambda % 360;
        if (lambda < 0) lambda += 360;
        return lambda;
    }

    /**
     * 儒略历日（从 JS Date 的 UTC 毫秒）
     * JD 2451545.0 == 2000-01-01 12:00:00 UTC
     */
    const J2000_EPOCH_MS = Date.UTC(2000, 0, 1, 12, 0, 0);
    function dateToJDE(date) {
        return 2451545.0 + (date.getTime() - J2000_EPOCH_MS) / 86400000.0;
    }

    /**
     * 求太阳视黄经达到 targetDeg（0-360）的时刻
     * @param {number} targetDeg 目标黄经
     * @param {number} jdeGuess 初始猜测
     * @returns {number} 解出的儒略历日
     */
    function solveLongitude(targetDeg, jdeGuess) {
        let jde = jdeGuess;
        // 迭代 8 次（收敛极快）
        for (let i = 0; i < 8; i++) {
            let diff = apparentSolarLongitude(jde) - targetDeg;
            while (diff > 180) diff -= 360;
            while (diff < -180) diff += 360;
            const delta = diff / 0.9856473;   // 太阳每日约行 0.9856 度
            jde -= delta;
            if (Math.abs(delta) < 1e-9) break;
        }
        return jde;
    }

    /** 儒略历日 → JS Date（UTC） */
    function jdeToDate(jde) {
        return new Date(J2000_EPOCH_MS + (jde - 2451545.0) * 86400000.0);
    }

    // ---------- 二十四节气定义 ----------
    // index 0 = 春分(0°)，依次每 15°。名称按传统顺序自 冬至(270°) 起算更方便，
    // 这里直接用「黄经 → 名称」映射。
    const TERMS_BY_LON = [
        { lon: 315, name: '立春', jie: true, yueJian: '寅' },
        { lon: 330, name: '雨水', jie: false },
        { lon: 345, name: '惊蛰', jie: true, yueJian: '卯' },
        { lon: 0, name: '春分', jie: false },
        { lon: 15, name: '清明', jie: true, yueJian: '辰' },
        { lon: 30, name: '谷雨', jie: false },
        { lon: 45, name: '立夏', jie: true, yueJian: '巳' },
        { lon: 60, name: '小满', jie: false },
        { lon: 75, name: '芒种', jie: true, yueJian: '午' },
        { lon: 90, name: '夏至', jie: false },
        { lon: 105, name: '小暑', jie: true, yueJian: '未' },
        { lon: 120, name: '大暑', jie: false },
        { lon: 135, name: '立秋', jie: true, yueJian: '申' },
        { lon: 150, name: '处暑', jie: false },
        { lon: 165, name: '白露', jie: true, yueJian: '酉' },
        { lon: 180, name: '秋分', jie: false },
        { lon: 195, name: '寒露', jie: true, yueJian: '戌' },
        { lon: 210, name: '霜降', jie: false },
        { lon: 225, name: '立冬', jie: true, yueJian: '亥' },
        { lon: 240, name: '小雪', jie: false },
        { lon: 255, name: '大雪', jie: true, yueJian: '子' },
        { lon: 270, name: '冬至', jie: false },
        { lon: 285, name: '小寒', jie: true, yueJian: '丑' },
        { lon: 300, name: '大寒', jie: false }
    ];

    const TERMS_BY_NAME = {};
    TERMS_BY_LON.forEach(t => { TERMS_BY_NAME[t.name] = t; });

    /**
     * 求某年某节气的精确时刻（返回 Date，UTC 基准）
     * @param {number} year 公历年
     * @param {string} name 节气名
     */
    function getTermDate(year, name) {
        const t = TERMS_BY_NAME[name];
        if (!t) return null;
        // 初始猜测：锚定「春分(黄经0°) = 当年第 79.5 天」，每 15° 约 15.2184 天。
        // 黄经在年内的循环与公历年的循环相位不同，需把结果折回 [0, 365)：
        // 例如小寒(285°) 折算得 3.65 天 → 1 月 5 日前后，落在本年年初。
        const anchorDay = 79.5;
        let dayOffset = anchorDay + (t.lon / 360) * 365.2422;
        while (dayOffset >= 365) dayOffset -= 365;
        while (dayOffset < 0) dayOffset += 365;
        const guessJde = dateToJDE(new Date(Date.UTC(year, 0, 1))) + dayOffset;
        const jde = solveLongitude(t.lon, guessJde);
        return jdeToDate(jde);
    }

    /**
     * 求某年全部 24 节气
     */
    function getYearTerms(year) {
        return TERMS_BY_LON.map(t => ({
            name: t.name,
            lon: t.lon,
            jie: !!t.jie,
            yueJian: t.yueJian || null,
            time: getTermDate(year, t.name)
        }));
    }

    /**
     * 计算某时刻的月建（以「节」为界）
     * @param {Date} date
     * @returns {{zhi:string, jieName:string, jieTime:Date, nextJie:Object}}
     */
    function getMonthJian(date) {
        const t = date.getTime();
        let best = null, next = null;

        for (let y = date.getUTCFullYear() - 1; y <= date.getUTCFullYear() + 1; y++) {
            for (const term of TERMS_BY_LON) {
                if (!term.jie) continue;
                const tm = getTermDate(y, term.name).getTime();
                if (tm <= t) {
                    if (!best || tm > best.time.getTime()) {
                        best = { name: term.name, zhi: term.yueJian, time: new Date(tm) };
                    }
                } else {
                    if (!next || tm < next.time.getTime()) {
                        next = { name: term.name, zhi: term.yueJian, time: new Date(tm) };
                    }
                }
            }
        }
        if (!best) {
            const d = getTermDate(date.getUTCFullYear() - 1, '大雪');
            best = { name: '大雪', zhi: '子', time: d };
        }
        if (!next) {
            const d = getTermDate(date.getUTCFullYear() + 1, '小寒');
            next = { name: '小寒', zhi: '丑', time: d };
        }
        return {
            zhi: best.zhi,
            jieName: best.name,
            jieTime: best.time,
            nextJie: next
        };
    }

    return {
        DEG, RAD,
        TERMS_BY_LON, TERMS_BY_NAME,
        earthHeliocentric, nutation, apparentSolarLongitude,
        solveLongitude, dateToJDE,
        getTermDate, getYearTerms, getMonthJian
    };
})();

if (typeof module !== 'undefined' && module.exports) {
    module.exports = SolarTerms;
} else if (typeof window !== 'undefined') {
    window.SolarTerms = SolarTerms;
}
