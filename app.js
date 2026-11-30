// ============================================================
//  六爻算卦应用 (app.js)
//  交互流程：录入铜钱结果 → 自动排卦 → 自动解卦
//  数据流约定：
//    1. 二进制编码索引 0 = 初爻，索引 5 = 上爻（内部存储）
//    2. 卦象图形自上而下绘制（上爻在上，初爻在下）
//    3. 排卦表格自上而下显示（上爻 → 初爻）
// ============================================================

class LiuYaoApp {
    constructor() {
        // 应用状态
        this.coinResults = [];         // 6 爻，每爻 3 个 0/1（1=阳, 0=阴）
        this.currentHexagram = null;   // 当前卦象
        this.paiguaResult = null;       // 排卦结果
        this.jieguaResult = null;       // 解卦结果
        this.inputMode = 'tap';         // 'tap' | 'quick'
        this.quickFormat = 'bits';      // 'bits' (18位0/1串) | 'count' (6位阳面数)
        this.startDate = new Date();    // 起卦时刻（用于干支推算）

        this.initElements();
        this.initEventListeners();
        this.updateDateTime();
        this.buildYaoInputRows();
        this.buildQuickPresets();
        this.highlightNextYao();

        setTimeout(() => this.loadHistory(), 300);
    }

    // ==================== 初始化 ====================

    initElements() {
        // 录入区
        this.yaoInputList = document.getElementById('yaoInputList');
        this.tapPanel = document.getElementById('tapPanel');
        this.quickPanel = document.getElementById('quickPanel');
        this.quickInput = document.getElementById('quickInput');
        this.quickPresets = document.getElementById('quickPresets');
        this.quickPresets2 = document.getElementById('quickPresets2');
        this.modeTabs = document.querySelectorAll('.mode-tab[data-mode]');

        // 按钮
        this.tossBtn = document.getElementById('tossBtn');
        this.resetBtn = document.getElementById('resetBtn');
        this.progressFill = document.getElementById('progressFill');
        this.currentYaoEl = document.getElementById('currentYao');

        // 卦象区
        this.benGuaNameEl = document.getElementById('benGuaName');
        this.benGuaDisplayEl = document.getElementById('benGuaDisplay');
        this.bianGuaBox = document.getElementById('bianGuaBox');
        this.bianGuaNameEl = document.getElementById('bianGuaName');
        this.bianGuaDisplayEl = document.getElementById('bianGuaDisplay');
        this.changingYaosEl = document.getElementById('changingYaos');
        this.shangGuaEl = document.getElementById('shangGua');
        this.xiaGuaEl = document.getElementById('xiaGua');
        this.guaNumberEl = document.getElementById('guaNumber');
        this.guaGongEl = document.getElementById('guaGong');
        this.guaInfoGrid = document.getElementById('guaInfoGrid');

        // 排卦区
        this.paiguaBody = document.getElementById('paiguaBody');
        this.paiguaInfoGrid = document.getElementById('paiguaInfoGrid');
        this.fuShenTitle = document.getElementById('fuShenTitle');
        this.fuShenContainer = document.getElementById('fuShenContainer');
        this.fuShenBody = document.getElementById('fuShenBody');

        // 解卦区
        this.interpretationContent = document.getElementById('interpretationContent');
        this.questionSelect = document.getElementById('questionSelect');
        this.genderRadios = document.querySelectorAll('input[name="gender"]');

        // 历史区
        this.historyList = document.getElementById('historyList');
        this.clearHistoryBtn = document.getElementById('clearHistoryBtn');

        // 导航
        this.navBtns = document.querySelectorAll('.nav-btn');

        // 头部
        this.dateDisplay = document.getElementById('dateDisplay');
        this.ganzhiDisplay = document.getElementById('ganzhiDisplay');

        // 弹窗 / toast
        this.ruleModal = document.getElementById('ruleModal');
        this.toastEl = document.getElementById('toast');
    }

    initEventListeners() {
        // 模式切换
        this.modeTabs.forEach(tab => {
            tab.addEventListener('click', () => this.switchMode(tab.dataset.mode));
        });

        // 自动排卦
        if (this.tossBtn) this.tossBtn.addEventListener('click', () => this.doPaigua());
        // 重置
        if (this.resetBtn) this.resetBtn.addEventListener('click', () => this.resetApp());

        // 导航
        this.navBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const section = e.target.dataset.section;
                if (section) this.showSection(section);
            });
        });

        // 问事类型 / 性别
        if (this.questionSelect) this.questionSelect.addEventListener('change', () => this.generateInterpretation());
        this.genderRadios.forEach(r => r.addEventListener('change', () => this.generateInterpretation()));

        // 清空历史
        if (this.clearHistoryBtn) this.clearHistoryBtn.addEventListener('click', () => this.clearHistory());

        // 快速输入
        if (this.quickInput) {
            this.quickInput.addEventListener('input', () => this.handleQuickInput());
        }

        // 快速输入格式切换
        this.formatTabs = document.querySelectorAll('.format-tab');
        this.formatTabs.forEach(tab => {
            tab.addEventListener('click', () => this.switchQuickFormat(tab.dataset.format));
        });
    }

    // ==================== 录入界面构建 ====================

    /**
     * 构建六爻的录入行
     * 顺序：自上而下 = 初爻 → 上爻（与实掷铜钱顺序、快速输入格式一致）
     */
    buildYaoInputRows() {
        if (!this.yaoInputList) return;
        this.yaoInputList.innerHTML = '';
        this.yaoRows = [];

        const posNames = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'];
        // displayIdx 0 → position 1（初爻）显示在最上方
        for (let displayIdx = 0; displayIdx <= 5; displayIdx++) {
            const position = displayIdx + 1;
            const row = document.createElement('div');
            row.className = 'yao-input-row';
            row.dataset.position = position;

            const label = document.createElement('div');
            label.className = 'yao-pos-label';
            // 初爻标注「第一掷」，明确起手位置
            label.innerHTML = `${posNames[displayIdx]}<span class="up">${position === 1 ? '第一掷' : '第' + position + '爻'}</span>`;
            row.appendChild(label);

            const picks = document.createElement('div');
            picks.className = 'coin-picks';
            const coinBtns = [];
            for (let c = 0; c < 3; c++) {
                const btn = document.createElement('div');
                btn.className = 'coin-pick';
                btn.textContent = '?';
                btn.dataset.position = position;
                btn.dataset.coin = c;
                btn.addEventListener('click', () => this.toggleCoin(position, c));
                picks.appendChild(btn);
                coinBtns.push(btn);
            }
            row.appendChild(picks);

            const summary = document.createElement('div');
            summary.className = 'yao-summary';
            summary.innerHTML = '<span class="yao-name">待录</span><span class="yao-val">—</span>';
            row.appendChild(summary);

            this.yaoInputList.appendChild(row);
            this.yaoRows.push({ position, row, coinBtns, summary });
        }
    }

    /**
     * 构建快速输入的预设按钮
     */
    buildQuickPresets() {
        if (!this.quickPresets) return;

        // 预设：常见爻象的 18 位串
        const presets = [
            { label: '全阳（乾）', value: '111111111111111111' },
            { label: '全阴（坤）', value: '000000000000000000' },
            { label: '六爻皆动', value: '111000111000111000' }
        ];
        this.quickPresets.innerHTML = '';
        presets.forEach(p => {
            const btn = document.createElement('button');
            btn.className = 'preset-chip';
            btn.textContent = p.label;
            btn.addEventListener('click', () => {
                this.quickInput.value = p.value;
                this.handleQuickInput();
            });
            this.quickPresets.appendChild(btn);
        });

        // 第二组：单爻快捷
        if (this.quickPresets2) {
            this.quickPresets2.innerHTML = '';
            const singles = [
                { label: '老阳（动）', value: '111' },
                { label: '少阳', value: '100' },
                { label: '少阴', value: '110' },
                { label: '老阴（动）', value: '000' }
            ];
            singles.forEach(s => {
                const btn = document.createElement('button');
                btn.className = 'preset-chip';
                btn.textContent = s.label;
                btn.addEventListener('click', () => {
                    const cur = this.quickInput.value.replace(/\s/g, '');
                    // 替换第一组为该预设
                    const rest = cur.slice(3);
                    this.quickInput.value = s.value + rest;
                    this.handleQuickInput();
                });
                this.quickPresets2.appendChild(btn);
            });
        }
    }

    /**
     * 切换快速输入格式
     */
    switchQuickFormat(format) {
        if (this.quickFormat === format) return;
        this.quickFormat = format;
        this.formatTabs.forEach(t => t.classList.toggle('active', t.dataset.format === format));

        const hint = document.getElementById('quickHint');
        const input = this.quickInput;
        if (format === 'count') {
            if (hint) hint.innerHTML =
                '按 <code>初→上</code> 顺序输入 <strong>6 个数字</strong>，每爻一个（阳面个数）。<br>' +
                '<code>0</code>=老阴(动)｜<code>1</code>=少阳｜<code>2</code>=少阴｜<code>3</code>=老阳(动)';
            if (input) {
                input.maxLength = 6;
                input.placeholder = '3 2 0 1 2 0';
                // 依新格式重新解释现有输入
                this.handleQuickInput();
            }
        } else {
            if (hint) hint.innerHTML =
                '按 <code>初→上</code> 顺序输入 <strong>18 个数字</strong>（<code>1</code>=阳，<code>0</code>=阴），每 3 个为一爻。<br>' +
                '例：<code>111</code>=老阳(动)｜<code>100</code>=少阳｜<code>110</code>=少阴｜<code>000</code>=老阴(动)';
            if (input) {
                input.maxLength = 18;
                input.placeholder = '111 000 100 100 110 011';
                this.handleQuickInput();
            }
        }
    }

    /**
     * 切换录入模式
     */
    switchMode(mode) {
        this.inputMode = mode;
        this.modeTabs.forEach(t => t.classList.toggle('active', t.dataset.mode === mode));
        if (mode === 'tap') {
            this.tapPanel.style.display = 'block';
            this.quickPanel.style.display = 'none';
        } else {
            this.tapPanel.style.display = 'none';
            this.quickPanel.style.display = 'block';
            // 同步：把已录入的点选结果写入快速输入框
            this.syncTapToQuick();
        }
        this.updateProgress();
        this.highlightNextYao();
    }

    // ==================== 录入逻辑 ====================

    /**
     * 点击切换某枚铜钱的阴阳
     */
    toggleCoin(position, coinIndex) {
        if (!this.coinResults[position - 1]) this.coinResults[position - 1] = [null, null, null];
        const arr = this.coinResults[position - 1];
        // 三态循环：未选 → 阳 → 阴 → 未选
        if (arr[coinIndex] === null || arr[coinIndex] === undefined) arr[coinIndex] = 1;
        else if (arr[coinIndex] === 1) arr[coinIndex] = 0;
        else arr[coinIndex] = null;

        this.refreshYaoRow(position);
        this.updateProgress();
        this.highlightNextYao();
        this.syncQuickToTap();
    }

    /**
     * 刷新某爻的显示
     */
    refreshYaoRow(position) {
        const rowInfo = this.yaoRows.find(r => r.position === position);
        if (!rowInfo) return;
        const arr = this.coinResults[position - 1] || [null, null, null];

        rowInfo.coinBtns.forEach((btn, i) => {
            const v = arr[i];
            btn.classList.remove('yang', 'yin');
            if (v === 1) { btn.classList.add('yang'); btn.textContent = '●'; }
            else if (v === 0) { btn.classList.add('yin'); btn.textContent = '○'; }
            else { btn.textContent = '?'; }
        });

        const filled = arr.every(v => v !== null && v !== undefined);
        rowInfo.row.classList.toggle('filled', filled);

        if (filled) {
            const yaoValue = this.calculateYaoValue(arr);
            const info = this.getYaoInfo(yaoValue);
            rowInfo.summary.innerHTML =
                `<span class="yao-name">${info.name}</span><span class="yao-val ${info.cls}">${info.symbol}</span>`;
        } else {
            rowInfo.summary.innerHTML = '<span class="yao-name">待录</span><span class="yao-val">—</span>';
        }
    }

    /**
     * 标记「下一爻待录」——高亮当前应填写的那一行
     */
    highlightNextYao() {
        if (!this.yaoRows) return;
        // 找到第一个未填满的爻
        let next = null;
        for (let p = 1; p <= 6; p++) {
            const arr = this.coinResults[p - 1];
            if (!arr || !arr.every(v => v !== null && v !== undefined)) { next = p; break; }
        }
        this.yaoRows.forEach(r => {
            r.row.classList.toggle('active', r.position === next);
        });
    }

    /**
     * 由三枚铜钱结果计算爻值
     * 3 阳=老阳(9)、2 阳=少阴(8)、1 阳=少阳(7)、0 阳=老阴(6)
     */
    calculateYaoValue(arr) {
        const yangCount = arr.reduce((a, b) => a + (b === 1 ? 1 : 0), 0);
        switch (yangCount) {
            case 3: return 9;   // 老阳（动）
            case 2: return 8;   // 少阴
            case 1: return 7;   // 少阳
            default: return 6;  // 老阴（动）
        }
    }

    /**
     * 爻值 → 名称/符号/样式类
     */
    getYaoInfo(yaoValue) {
        switch (yaoValue) {
            case 9: return { name: '老阳', symbol: '⚊', cls: 'old-yang', isYang: true, isChanging: true };
            case 8: return { name: '少阴', symbol: '⚋', cls: 'shao-yin', isYang: false, isChanging: false };
            case 7: return { name: '少阳', symbol: '⚊', cls: 'shao-yang', isYang: true, isChanging: false };
            default: return { name: '老阴', symbol: '⚋', cls: 'old-yin', isYang: false, isChanging: true };
        }
    }

    /**
     * 处理快速输入框内容
     * 支持两种格式（由 quickFormat 明确指定，避免 6 位输入时的歧义）：
     *   'bits'  → 18 位 0/1 串，每 3 位一爻（1=阳，0=阴）
     *   'count' → 6 个 0-3 的数字，表示每爻的阳面个数
     */
    handleQuickInput() {
        if (!this.quickInput) return;
        const raw = this.quickInput.value.replace(/[^0-3]/g, '');

        if (this.quickFormat === 'count') {
            // 阳面个数格式：每爻一个数字
            this.coinResults = [];
            for (let i = 0; i < 6; i++) {
                const c = raw[i];
                if (c === undefined) {
                    this.coinResults.push([null, null, null]);
                } else {
                    const n = parseInt(c, 10);
                    const arr = [];
                    for (let k = 0; k < 3; k++) arr.push(k < n ? 1 : 0);
                    this.coinResults.push(arr);
                }
            }
        } else {
            // 0/1 位串格式：每 3 位一爻
            const bits = raw.split('');
            this.coinResults = [];
            for (let i = 0; i < 6; i++) {
                const group = bits.slice(i * 3, i * 3 + 3);
                if (group.length < 3) {
                    this.coinResults.push([null, null, null]);
                } else {
                    this.coinResults.push(group.map(c => c === '1' ? 1 : 0));
                }
            }
        }

        // 刷新显示
        for (let p = 1; p <= 6; p++) this.refreshYaoRow(p);
        this.updateProgress();
        this.highlightNextYao();
    }

    /**
     * 把点选结果同步到快速输入框
     */
    syncTapToQuick() {
        if (this.inputMode !== 'tap' || !this.quickInput) return;
        const groups = [];
        for (let i = 0; i < 6; i++) {
            const arr = this.coinResults[i] || [null, null, null];
            groups.push(arr.map(v => (v === null || v === undefined) ? '' : String(v)).join(''));
        }
        this.quickInput.value = groups.join(' ');
    }

    /**
     * 把快速输入结果同步到点选面板
     */
    syncQuickToTap() {
        if (this.inputMode !== 'quick') return;
        for (let p = 1; p <= 6; p++) this.refreshYaoRow(p);
    }

    /**
     * 更新进度
     */
    updateProgress() {
        const filled = this.coinResults.filter(a => a && a.every(v => v !== null && v !== undefined)).length;
        const pct = (filled / 6) * 100;
        if (this.progressFill) this.progressFill.style.width = pct + '%';
        if (this.currentYaoEl) this.currentYaoEl.textContent = filled;

        if (this.tossBtn) {
            this.tossBtn.disabled = filled !== 6;
            this.tossBtn.innerHTML = filled === 6
                ? '<span>🔮</span> 自动排卦'
                : `<span>🔮</span> 自动排卦（${filled}/6）`;
        }
    }

    /**
     * 是否已完整录入
     */
    isComplete() {
        return this.coinResults.length === 6 &&
            this.coinResults.every(a => a && a.every(v => v !== null && v !== undefined));
    }

    // ==================== 自动排卦 ====================

    /**
     * 执行排卦 + 解卦
     */
    doPaigua() {
        if (!this.isComplete()) {
            this.showToast('请先完整录入六爻的铜钱结果');
            return;
        }

        try {
            this.startDate = new Date();

            // 1. 爻值
            const yaoValues = this.coinResults.map(arr => this.calculateYaoValue(arr));

            // 2. 生成卦象
            this.currentHexagram = this.generateHexagram(yaoValues);

            // 3. 显示卦象
            this.displayHexagram();

            // 4. 排卦
            this.paiguaResult = paiguaEngine.generatePaigua(this.currentHexagram, this.startDate);
            this.displayPaigua();

            // 5. 解卦（若已选问事类型则直接生成，否则给出提示）
            this.generateInterpretation();

            // 6. 跳转
            this.showSection('hexagram');

            // 7. 保存历史
            this.saveToHistory();

            this.showToast('✅ 排卦完成，已自动解卦');
        } catch (error) {
            console.error('排卦失败:', error);
            alert('排卦失败：' + error.message);
        }
    }

    /**
     * 生成卦象对象
     */
    generateHexagram(yaoValues) {
        const benBinary = yaoValues.map(v => (v === 9 || v === 7) ? 1 : 0);
        const bianBinary = yaoValues.map(v => {
            if (v === 9) return 0;
            if (v === 6) return 1;
            return (v === 7) ? 1 : 0;
        });
        const changingYaos = yaoValues.map((v, i) => (v === 6 || v === 9) ? i + 1 : null).filter(x => x !== null);

        const benData = hexagramDatabase.findHexagramByBinary(benBinary.join(''));
        const bianData = hexagramDatabase.findHexagramByBinary(bianBinary.join(''));
        const xiaName = hexagramDatabase.getGuaName(benBinary.slice(0, 3).join(''));
        const shangName = hexagramDatabase.getGuaName(benBinary.slice(3, 6).join(''));
        const guaText = hexagramDatabase.getHexagramText(benData.number);

        return {
            benGua: {
                binary: benBinary,
                binaryStr: benBinary.join(''),
                shangGua: shangName,
                xiaGua: xiaName,
                name: benData.name,
                number: benData.number,
                guaGong: benData.guaGong,
                shiWei: benData.shiWei,
                yingWei: benData.yingWei,
                wuXing: benData.wuXing,
                guaType: benData.guaType,
                guaText: guaText.text,
                explanation: guaText.explanation,
                judgment: guaText.judgment
            },
            bianGua: {
                binary: bianBinary,
                binaryStr: bianBinary.join(''),
                name: bianData.name,
                number: bianData.number
            },
            changingYaos: changingYaos,
            yaoValues: [...yaoValues],
            coinResults: this.coinResults.map(a => [...a]),
            timestamp: new Date().toISOString()
        };
    }

    // ==================== 卦象显示 ====================

    displayHexagram() {
        if (!this.currentHexagram) return;
        const { benGua, bianGua, changingYaos = [] } = this.currentHexagram;

        if (this.benGuaNameEl) this.benGuaNameEl.textContent = benGua.name || '未知卦';
        if (this.shangGuaEl) this.shangGuaEl.textContent = benGua.shangGua || '未知';
        if (this.xiaGuaEl) this.xiaGuaEl.textContent = benGua.xiaGua || '未知';
        if (this.guaNumberEl) this.guaNumberEl.textContent = benGua.number || '-';
        if (this.guaGongEl) this.guaGongEl.textContent = benGua.guaGong || '-';

        // 绘制本卦（上爻在上）
        this.renderYaoLines(this.benGuaDisplayEl, benGua.binary, changingYaos, true);
        // 绘制变卦
        this.renderYaoLines(this.bianGuaDisplayEl, bianGua.binary, [], false);

        // 变卦显示控制
        if (bianGua && changingYaos.length > 0) {
            if (this.bianGuaBox) this.bianGuaBox.style.display = 'block';
            if (this.bianGuaNameEl) this.bianGuaNameEl.textContent = bianGua.name || '未知卦';
        } else if (this.bianGuaBox) {
            this.bianGuaBox.style.display = 'none';
        }

        // 动爻信息
        if (this.changingYaosEl) {
            if (changingYaos.length > 0) {
                const names = changingYaos.map(p => this.getYaoPosName(p));
                this.changingYaosEl.innerHTML =
                    `⚡ 动爻：${names.join('、')}　→　变卦《${bianGua.name}》`;
            } else {
                this.changingYaosEl.innerHTML = '📌 无动爻（静卦），事体格局已定';
            }
        }

        // 卦象信息卡
        this.displayGuaInfo();
    }

    /**
     * 绘制六爻线条
     */
    renderYaoLines(container, binary, changingYaos, showMarker) {
        if (!container) return;
        container.innerHTML = '';
        for (let i = 5; i >= 0; i--) {
            const div = document.createElement('div');
            div.className = 'yao-line ' + (binary[i] === 1 ? 'yao-yang' : 'yao-yin');
            if (changingYaos.includes(i + 1)) div.classList.add('yao-changing');
            if (showMarker) {
                const marker = document.createElement('span');
                marker.className = 'yao-marker';
                const isChanging = changingYaos.includes(i + 1);
                marker.textContent = this.getYaoPosName(i + 1) + (isChanging ? ' ⚡' : '');
                div.appendChild(marker);
            }
            container.appendChild(div);
        }
    }

    /**
     * 卦象信息卡
     */
    displayGuaInfo() {
        if (!this.guaInfoGrid || !this.currentHexagram) return;
        const b = this.currentHexagram.benGua;
        const text = hexagramDatabase.getHexagramText(b.number);

        const items = [
            { label: '卦名', value: b.name },
            { label: '卦宫', value: `${b.guaGong}宫（${b.guaType || ''}）` },
            { label: '卦五行', value: b.wuXing },
            { label: '世爻', value: `${this.getYaoPosName(b.shiWei)}（${b.shiWei}爻）` },
            { label: '应爻', value: `${this.getYaoPosName(b.yingWei)}（${b.yingWei}爻）` },
            { label: '动爻', value: this.currentHexagram.changingYaos.length ? this.currentHexagram.changingYaos.map(p => this.getYaoPosName(p)).join('、') : '无（静卦）' }
        ];
        this.guaInfoGrid.innerHTML = items.map(i =>
            `<div class="info-card"><span class="label">${i.label}</span><span class="value">${i.value}</span></div>`
        ).join('');

        // 卦辞
        if (text.text) {
            const card = document.createElement('div');
            card.className = 'info-card';
            card.style.gridColumn = '1 / -1';
            card.innerHTML = `<span class="label">卦辞</span><span class="value" style="font-size:0.92rem; line-height:1.7;">${text.text}</span>`;
            this.guaInfoGrid.appendChild(card);
        }
    }

    // ==================== 排卦显示 ====================

    displayPaigua() {
        if (!this.paiguaBody || !this.paiguaResult) return;
        const pg = this.paiguaResult;

        // 信息卡
        if (this.paiguaInfoGrid) {
            const d = pg.dateInfo;
            const items = [
                { label: '起卦时间', value: d.date.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) },
                { label: '日干支', value: d.dayGanZhi },
                { label: '月建', value: `${d.yueJian}月（${d.yueJianName}后）` },
                { label: '日辰', value: d.riChen },
                { label: '旬空', value: d.xunKongText },
                { label: '月破', value: d.yueBreak },
                { label: '时辰', value: `${d.shiGanZhi}（${d.shiChenRange}）` },
                { label: '日纳音', value: d.dayNaYin },
                { label: '卦气', value: pg.summary.qiStrength?.level || '平' }
            ];
            this.paiguaInfoGrid.innerHTML = items.map(i =>
                `<div class="info-card"><span class="label">${i.label}</span><span class="value">${i.value}</span></div>`
            ).join('');
        }

        // 排卦表（自上而下：上爻 → 初爻）
        this.paiguaBody.innerHTML = '';
        for (let i = 5; i >= 0; i--) {
            const y = pg.yaoData[i];
            if (!y) continue;

            const row = document.createElement('tr');

            // 爻象
            const yaoCell = `<span style="font-weight:700;">${y.symbol}</span>`;

            // 纳甲
            const naJiaCell = `${y.dizhi}<br><span style="font-size:0.72rem;color:var(--gray);">${y.diZhiWuXing}</span>`;

            // 六亲
            const liuQinCell = `<span style="font-weight:600;">${y.liuQin}</span>`;

            // 六神
            const liuShenCell = y.liuShen;

            // 世应
            let syCell = '';
            if (y.shiYing === '世') syCell = '<span class="tag tag-shi">世</span>';
            else if (y.shiYing === '应') syCell = '<span class="tag tag-ying">应</span>';

            // 旺衰
            const grade = y.wangShuai.overall;
            const wangCls = (grade === '旺' || grade === '极旺') ? 'tag-wang'
                : (grade === '衰' || grade === '极衰') ? 'tag-shuai' : 'tag-ping';
            const wangCell = `<span class="tag ${wangCls}">${grade}</span>`;

            // 空破墓
            const kp = [];
            if (y.kongPo.isKong) kp.push('<span class="tag tag-kong">空</span>');
            if (y.kongPo.isPo) kp.push('<span class="tag tag-po">破</span>');
            if (y.muJue.isMu) kp.push('<span class="tag tag-mu">墓</span>');
            if (y.anDong) kp.push('<span class="tag tag-an">暗动</span>');
            const kpCell = kp.join(' ');

            // 动化
            let huaCell = '';
            if (y.isChanging) {
                huaCell = '<span class="tag tag-hua">动</span>';
                if (y.bianHua) {
                    huaCell += `<br><span style="font-size:0.75rem;">${y.bianHua.dizhi} ${y.bianHua.liuQin}</span>`;
                }
            }

            row.innerHTML = `
                <td style="font-weight:700;">${this.getYaoPosName(y.position)}</td>
                <td>${yaoCell}</td>
                <td>${naJiaCell}</td>
                <td>${liuQinCell}</td>
                <td>${liuShenCell}</td>
                <td>${syCell}</td>
                <td>${wangCell}</td>
                <td>${kpCell}</td>
                <td>${huaCell}</td>
            `;
            this.paiguaBody.appendChild(row);
        }

        // 伏神
        this.displayFuShen(pg.fuShen);
    }

    /**
     * 显示伏神
     */
    displayFuShen(fuShenList) {
        if (!this.fuShenBody) return;
        if (!fuShenList || fuShenList.length === 0) {
            this.fuShenTitle.style.display = 'none';
            this.fuShenContainer.style.display = 'none';
            return;
        }
        this.fuShenTitle.style.display = 'block';
        this.fuShenContainer.style.display = 'block';
        this.fuShenBody.innerHTML = '';

        fuShenList.forEach(f => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td style="font-weight:700;">${f.liuQin}</td>
                <td>${this.getYaoPosName(f.position)}</td>
                <td>${f.dizhi}<br><span style="font-size:0.72rem;color:var(--gray);">${f.diZhiWuXing}</span></td>
                <td>${f.wangShuai.overall}</td>
                <td>${f.feiShenLiuQin}<br><span style="font-size:0.72rem;color:var(--gray);">${f.feiShenDizhi}</span></td>
                <td style="font-size:0.78rem; text-align:left;">${f.status.status}<br><span style="color:var(--gray);">${f.status.reasons.join('；')}</span></td>
            `;
            this.fuShenBody.appendChild(row);
        });
    }

    // ==================== 解卦显示 ====================

    /**
     * 生成解卦
     */
    generateInterpretation() {
        if (!this.currentHexagram) {
            this.showInterpretationMessage('请先录入铜钱结果并完成排卦');
            return;
        }
        if (!this.questionSelect || !this.questionSelect.value) {
            this.showBasicInterpretation();
            return;
        }
        try {
            const gender = document.querySelector('input[name="gender"]:checked')?.value || 'male';
            this.jieguaResult = jieGuaEngine.generateInterpretation(
                this.currentHexagram, this.paiguaResult, this.questionSelect.value, gender
            );
            this.displayInterpretation();
        } catch (error) {
            console.error('解卦失败:', error);
            this.showBasicInterpretation();
        }
    }

    /**
     * HTML 转义
     */
    escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    /**
     * 将分析文本渲染为 HTML：突出「结论」与「依据（引证）」两块
     */
    formatAnalysis(text) {
        if (!text) return '';
        const lines = String(text).split('\n');
        let html = '';
        let mode = 'body';

        const closeBlock = () => {
            if (mode === 'conclusion' || mode === 'basis') html += '</div>';
            mode = 'body';
        };

        for (const raw of lines) {
            const line = raw.trim();
            if (line.startsWith('【结论】')) {
                closeBlock();
                mode = 'conclusion';
                html += `<div class="jl-conclusion"><span class="jl-conclusion-label">结论</span>${this.escapeHtml(line.replace(/^【结论】/, ''))}</div>`;
                continue;
            }
            if (line.startsWith('【依据】')) {
                closeBlock();
                mode = 'basis';
                html += '<div class="jl-basis"><span class="jl-basis-label">依据</span>';
                continue;
            }
            if (mode === 'basis') {
                if (line) {
                    html += `<div class="jl-cite">${this.escapeHtml(line.replace(/^[·•]\s*/, ''))}</div>`;
                } else {
                    closeBlock();
                }
                continue;
            }
            if (line.startsWith('【')) {
                closeBlock();
                html += `<span class="jl-heading">${this.escapeHtml(line)}</span><br>`;
                continue;
            }
            html += this.escapeHtml(line) + '<br>';
        }
        closeBlock();
        return html;
    }

    /**
     * 显示完整解卦
     */
    displayInterpretation() {
        if (!this.interpretationContent) return;
        const jr = this.jieguaResult;
        if (!jr) { this.showBasicInterpretation(); return; }

        const hexagram = this.currentHexagram.benGua;
        const verdictCls = this.getVerdictClass(jr.verdictDetail?.level);

        let html = '<div class="interpretation-container">';

        // 结论
        html += `
            <div class="interpretation-item">
                <div class="verdict-badge ${verdictCls}">${jr.verdictDetail?.level || '—'}</div>
                <h4>🔮 总断</h4>
                <p>${jr.overall ? jr.overall.replace(/\n/g, '<br>') : ''}</p>
            </div>
        `;

        // 用神
        if (jr.yongShen) {
            html += `
                <div class="interpretation-item">
                    <h4>🎯 用神分析 <span style="font-size:0.8rem;font-weight:400;color:var(--gray);">${jr.yongShenType}</span></h4>
                    <p>${this.formatAnalysis(jr.yongShen)}</p>
                </div>
            `;
        }

        // 动爻
        html += `
            <div class="interpretation-item">
                <h4>🔄 动爻分析</h4>
                <p>${this.formatAnalysis(jr.changingYaos || '无动爻')}</p>
            </div>
        `;

        // 世应
        if (jr.shiYing) {
            html += `
                <div class="interpretation-item">
                    <h4>⚖️ 世应关系</h4>
                    <p>${this.formatAnalysis(jr.shiYing)}</p>
                </div>
            `;
        }

        // 伏神
        if (jr.fuShen) {
            html += `
                <div class="interpretation-item">
                    <h4>🫥 伏神</h4>
                    <p>${this.formatAnalysis(jr.fuShen)}</p>
                </div>
            `;
        }

        // 三合局
        if (jr.heJu) {
            html += `
                <div class="interpretation-item">
                    <h4>🔗 三合局 / 六合</h4>
                    <p>${this.formatAnalysis(jr.heJu)}</p>
                </div>
            `;
        }

        // 五行
        if (jr.wuXing) {
            html += `
                <div class="interpretation-item">
                    <h4>🜁 五行分布</h4>
                    <p>${this.formatAnalysis(jr.wuXing)}</p>
                </div>
            `;
        }

        // 应期
        if (jr.yingQi) {
            html += `
                <div class="interpretation-item">
                    <h4>📅 应期推算</h4>
                    <p>${this.formatAnalysis(jr.yingQi)}</p>
                </div>
            `;
        }

        // 断语
        if (jr.verdict) {
            html += `
                <div class="interpretation-item">
                    <h4>📜 综合断语</h4>
                    <p>${this.formatAnalysis(jr.verdict)}</p>
                </div>
            `;
        }

        // 建议
        if (jr.advice) {
            html += `
                <div class="interpretation-item">
                    <h4>💡 行动建议</h4>
                    <p>${jr.advice.replace(/\n/g, '<br>')}</p>
                </div>
            `;
        }

        html += '</div>';
        this.interpretationContent.innerHTML = html;
    }

    /**
     * 断语等级 → 样式类
     */
    getVerdictClass(level) {
        const map = {
            '大吉': 'v-daji', '吉': 'v-ji', '小吉': 'v-xiaoji',
            '平': 'v-ping', '小凶': 'v-xiaoxiong', '凶': 'v-xiong'
        };
        return map[level] || 'v-ping';
    }

    /**
     * 基础解卦（未选问事类型时）
     */
    showBasicInterpretation() {
        if (!this.interpretationContent) return;
        const hexagram = this.currentHexagram?.benGua;
        if (!hexagram) {
            this.interpretationContent.innerHTML = '<p style="text-align:center;color:var(--gray);padding:20px;">请先录入铜钱结果并完成排卦</p>';
            return;
        }
        const text = hexagramDatabase.getHexagramText(hexagram.number);
        const changing = this.currentHexagram.changingYaos || [];

        this.interpretationContent.innerHTML = `
            <div class="interpretation-container">
                <div class="interpretation-item">
                    <h4>📊 ${hexagram.name}</h4>
                    <p><strong>卦辞：</strong>${text.text || '暂无'}<br>
                       <strong>卦义：</strong>${text.explanation || '暂无'}<br>
                       <strong>卦断：</strong>${text.judgment || '暂无'}</p>
                </div>
                <div class="interpretation-item">
                    <h4>🔄 动爻</h4>
                    <p>${changing.length > 0
                        ? `本卦有${changing.length}个动爻（${changing.map(p => this.getYaoPosName(p)).join('、')}），变卦为《${this.currentHexagram.bianGua.name}》。`
                        : '本卦为静卦，无动爻，事体格局已定、短期无明显变化。'}</p>
                </div>
                <div class="interpretation-item">
                    <h4>💡 请选择问事类型</h4>
                    <p>选择「财运 / 事业 / 感情 / 健康 / 考试」等类型后，程序将依传统六爻断法
                       （用神旺衰、原神忌神、世应生克、伏神、应期推算）给出详细断语。</p>
                </div>
            </div>
        `;
    }

    showInterpretationMessage(message) {
        if (!this.interpretationContent) return;
        this.interpretationContent.innerHTML = `<p style="text-align:center;color:var(--gray);padding:40px;">${message}</p>`;
    }

    // ==================== 历史记录 ====================

    saveToHistory() {
        if (!this.currentHexagram) return;
        const record = {
            id: Date.now(),
            timestamp: new Date().toISOString(),
            hexagram: this.currentHexagram,
            questionType: this.questionSelect?.value || '',
            gender: document.querySelector('input[name="gender"]:checked')?.value || 'male',
            paigua: this.paiguaResult
        };
        try {
            const history = JSON.parse(localStorage.getItem('liuyao_history') || '[]');
            history.unshift(record);
            if (history.length > 50) history.length = 50;
            localStorage.setItem('liuyao_history', JSON.stringify(history));
            this.loadHistory();
        } catch (error) {
            console.error('保存历史记录失败:', error);
        }
    }

    loadHistory() {
        if (!this.historyList) return;
        try {
            const history = JSON.parse(localStorage.getItem('liuyao_history') || '[]');
            this.displayHistory(history);
        } catch (error) {
            this.displayHistory([]);
        }
    }

    displayHistory(records) {
        if (!this.historyList) return;
        if (!records || records.length === 0) {
            this.historyList.innerHTML = '<div class="no-history">📭 暂无历史记录</div>';
            return;
        }
        this.historyList.innerHTML = records.map(r => {
            const coins = (r.hexagram?.coinResults || []).map(a =>
                a.map(v => v === 1 ? '●' : '○').join('')
            ).join(' ');
            return `
            <div class="history-item" data-id="${r.id}">
                <div class="history-item-date">
                    ${new Date(r.timestamp).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                </div>
                <div class="history-item-gua">
                    ${r.hexagram?.benGua?.name || '未知卦'}
                    ${r.hexagram?.changingYaos?.length > 0 ? '⚡ ' + r.hexagram.changingYaos.map(p => this.getYaoPosName(p)).join('') : ''}
                </div>
                ${coins ? `<div class="history-item-yao">${coins}</div>` : ''}
                <div class="history-item-question">${this.getQuestionTypeText(r.questionType)}</div>
            </div>`;
        }).join('');

        this.historyList.querySelectorAll('.history-item').forEach(item => {
            item.addEventListener('click', () => this.viewHistory(parseInt(item.dataset.id)));
        });
    }

    getQuestionTypeText(type) {
        const map = {
            'wealth': '💰 财运', 'career': '💼 事业', 'relationship': '💕 感情',
            'health': '🏥 健康', 'exam': '📚 考试', 'house': '🏠 房产',
            'travel': '🧳 出行', 'children': '👶 子女', 'siblings': '🤝 兄弟',
            'legal': '⚖️ 官非', 'lost': '🔍 失物'
        };
        return map[type] || '❓ 未指定';
    }

    viewHistory(recordId) {
        try {
            const history = JSON.parse(localStorage.getItem('liuyao_history') || '[]');
            const record = history.find(r => r.id === recordId);
            if (!record) { alert('找不到该历史记录'); return; }

            this.currentHexagram = record.hexagram;
            this.paiguaResult = record.paigua;
            this.coinResults = (record.hexagram.coinResults || []).map(a => [...a]);

            // 恢复录入面板
            for (let p = 1; p <= 6; p++) this.refreshYaoRow(p);
            this.updateProgress();

            this.displayHexagram();
            if (this.paiguaResult) this.displayPaigua();

            if (this.questionSelect && record.questionType) this.questionSelect.value = record.questionType;
            const genderRadio = document.querySelector(`input[name="gender"][value="${record.gender || 'male'}"]`);
            if (genderRadio) genderRadio.checked = true;

            this.generateInterpretation();
            this.showSection('hexagram');
        } catch (error) {
            console.error('查看历史记录失败:', error);
            alert('查看历史记录失败');
        }
    }

    clearHistory() {
        if (!confirm('确定要清空所有历史记录吗？')) return;
        try {
            localStorage.removeItem('liuyao_history');
            this.loadHistory();
            this.showToast('历史记录已清空');
        } catch (error) {
            alert('清空历史记录失败');
        }
    }

    // ==================== 导航 / 其他 ====================

    showSection(sectionName) {
        const sections = ['coin', 'hexagram', 'paigua', 'interpretation', 'history'];
        sections.forEach(s => {
            const el = document.getElementById(`${s}Section`);
            if (el) el.style.display = 'none';
        });

        const targetEl = document.getElementById(`${sectionName}Section`);
        if (targetEl) targetEl.style.display = 'block';

        this.navBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.section === sectionName);
            // 未完成排卦时禁用卦象/排卦/解卦
            const needsResult = ['hexagram', 'paigua', 'interpretation'];
            btn.disabled = needsResult.includes(btn.dataset.section) && !this.currentHexagram;
        });

        if (sectionName === 'interpretation' && this.currentHexagram) {
            setTimeout(() => this.generateInterpretation(), 80);
        }
        if (typeof window.scrollTo === 'function') {
            try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { /* jsdom 等环境可能不支持 */ }
        }
    }

    /**
     * 重置录入
     */
    resetApp() {
        this.coinResults = [];
        this.currentHexagram = null;
        this.paiguaResult = null;
        this.jieguaResult = null;

        for (let p = 1; p <= 6; p++) this.refreshYaoRow(p);
        if (this.quickInput) this.quickInput.value = '';
        this.updateProgress();
        this.highlightNextYao();

        // 清空显示
        if (this.benGuaDisplayEl) this.benGuaDisplayEl.innerHTML = '';
        if (this.bianGuaDisplayEl) this.bianGuaDisplayEl.innerHTML = '';
        if (this.benGuaNameEl) this.benGuaNameEl.textContent = '';
        if (this.bianGuaNameEl) this.bianGuaNameEl.textContent = '';
        if (this.changingYaosEl) this.changingYaosEl.textContent = '';
        if (this.shangGuaEl) this.shangGuaEl.textContent = '';
        if (this.xiaGuaEl) this.xiaGuaEl.textContent = '';
        if (this.guaNumberEl) this.guaNumberEl.textContent = '';
        if (this.guaGongEl) this.guaGongEl.textContent = '';
        if (this.guaInfoGrid) this.guaInfoGrid.innerHTML = '';
        if (this.paiguaBody) this.paiguaBody.innerHTML = '';
        if (this.paiguaInfoGrid) this.paiguaInfoGrid.innerHTML = '';
        this.fuShenTitle.style.display = 'none';
        this.fuShenContainer.style.display = 'none';
        this.interpretationContent.innerHTML = '<p style="text-align:center;color:var(--gray);padding:20px;">请先录入铜钱结果并完成排卦</p>';

        this.showSection('coin');
        this.showToast('已重置，请重新录入');
    }

    /**
     * 爻位名
     */
    getYaoPosName(position) {
        return ['初', '二', '三', '四', '五', '上'][position - 1] + '爻';
    }

    /**
     * 更新日期时间 + 干支显示
     */
    updateDateTime() {
        const now = new Date();
        if (this.dateDisplay) {
            const dateStr = now.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
            const timeStr = now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            this.dateDisplay.textContent = `${dateStr} ${timeStr}`;
        }
        if (this.ganzhiDisplay && typeof GanZhiEngine !== 'undefined') {
            try {
                const info = GanZhiEngine.getDateInfo(now);
                this.ganzhiDisplay.textContent =
                    `${info.dayGanZhi}日 · ${info.yueJian}月(${info.yueJianName}后) · ${info.shiChenName} · 旬空${info.xunKongText}`;
            } catch (e) { /* ignore */ }
        }
        setTimeout(() => this.updateDateTime(), 60000);
    }

    /**
     * Toast 提示
     */
    showToast(msg) {
        if (!this.toastEl) return;
        this.toastEl.textContent = msg;
        this.toastEl.classList.add('show');
        clearTimeout(this._toastTimer);
        this._toastTimer = setTimeout(() => this.toastEl.classList.remove('show'), 2600);
    }
}

// ==================== 初始化 ====================
let app;
document.addEventListener('DOMContentLoaded', () => {
    if (typeof hexagramDatabase === 'undefined') {
        alert('六爻数据库加载失败，请刷新页面重试');
        return;
    }
    if (typeof paiguaEngine === 'undefined') {
        alert('排卦引擎加载失败，请刷新页面重试');
        return;
    }
    app = new LiuYaoApp();
    window.app = app;
});
