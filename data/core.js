/**
 * NCCU Courses Organizer — Initial Default Data (Clean Public Template)
 * Starts empty so any NCCU student can configure their own major/double-major/minor/programs
 * in Settings or import their 全人系統「課業學習」JSON.
 */

window.NCCU_DATA = (() => {
  const PROGRAMS = [
    {
      id: 'ge',
      name: '共同必修／通識',
      shortName: '通識',
      color: '#ca8a04',
      accent: '#eab308',
      softBg: '#fef9c3',
      targetCredits: 28,
      targetType: 'credits',
      description: '官方總計 28 學分（中文3–6、外文6、人文3–7、社會3–7、自然3–7、資訊0–3/2–3、書院0–3）；核通至少兩領域（不含資訊）各一門。超修不計入畢業學分。',
      rules: [
        { label: '中文通識', type: 'credits', group: '中文', target: 3 },
        { label: '外文通識', type: 'credits', group: '外文', target: 6 },
        { label: '人文通識', type: 'credits', group: '人文', target: 3 },
        { label: '社會通識', type: 'credits', group: '社會', target: 3 },
        { label: '自然通識', type: 'credits', group: '自然', target: 3 },
        { label: '資訊通識', type: 'credits', group: '資訊', target: 0 }
      ]
    },
    {
      id: 'pe',
      name: '體育',
      shortName: '體育',
      color: '#991b1b',
      accent: '#b91c1c',
      softBg: '#ffe4e6',
      targetCredits: 4,
      targetType: 'courses',
      description: '一、二年級計 4 學期必修（每學期 2 小時採計 1 學分，總計 4 學分）',
      rules: [
        { label: '門數', type: 'courses', target: 4 }
      ]
    }
  ];

  const DEFAULT_SEMESTERS = [
    { id: '114-1', label: '一上', year: '114-1', note: '' },
    { id: '114-2', label: '一下', year: '114-2', note: '' },
    { id: '115-1', label: '二上', year: '115-1', note: '' },
    { id: '115-2', label: '二下', year: '115-2', note: '' },
    { id: '116-1', label: '三上', year: '116-1', note: '' },
    { id: '116-2', label: '三下', year: '116-2', note: '' },
    { id: '117-1', label: '四上', year: '117-1', note: '' },
    { id: '117-2', label: '四下', year: '117-2', note: '' }
  ];

  const DEFAULT_SETTINGS = {
    graduationTarget: 128,
    includePeInTotal: false,
    currentSemester: '115-2'
  };

  // Blank initial course list for public use
  const DEFAULT_COURSES = [];

  // Official NCCU General Education requirement domains (114.06 修訂版)
  const REQUIREMENT_CATALOG = [
    // --- 共同必修／通識（114.06 修訂版，總計 28 學分）---
    { name: '中國語文', credits: '3～6', program: 'ge', group: '中文', recommended: '中文系 #62303', note: '語文通識' },
    { name: '外國語文', credits: 6, program: 'ge', group: '外文', recommended: '外文中心 #62396', note: '語文通識' },
    { name: '人文學領域', credits: '3～7', program: 'ge', group: '人文', recommended: '各開課單位', note: '核通需人文／社會／自然至少兩領域各 1 門' },
    { name: '社會科學領域', credits: '3～7', program: 'ge', group: '社會', recommended: '各開課單位', note: '核通需人文／社會／自然至少兩領域各 1 門' },
    { name: '自然科學領域', credits: '3～7', program: 'ge', group: '自然', recommended: '各開課單位', note: '核通需人文／社會／自然至少兩領域各 1 門' },
    { name: '資訊領域', credits: '0～3', program: 'ge', group: '資訊', recommended: '資管適用 0～3', note: '一般學系 2～3，不限核通' },
    { name: '書院通識', credits: '0～3', program: 'ge', group: '書院', recommended: '通識中心 #63871', note: '' },

    // --- 資管系（114 學年度入學，規定必修 57 學分）---
    { name: '微積分', credits: 3, program: 'mis', group: '必修', recommended: '一上／一下', note: '代碼 000712・不限開課單位' },
    { name: '初級會計學（一）', credits: 3, program: 'mis', group: '必修', recommended: '一上', note: '本院開課・商院共同必修' },
    { name: '計算機概論', credits: 2, program: 'mis', group: '必修', recommended: '一上', note: '本系開課' },
    { name: '程式設計一', credits: 2, program: 'mis', group: '必修', recommended: '一上', note: '本系開課' },
    { name: '經濟學', credits: 3, program: 'mis', group: '必修', recommended: '一上', note: '不限開課單位・商院共同必修' },
    { name: '管理學', credits: 3, program: 'mis', group: '必修', recommended: '一下／二上', note: '本院開課・商院共同必修' },
    { name: '初級會計學（二）', credits: 3, program: 'mis', group: '必修', recommended: '一下', note: '本院開課・商院共同必修' },
    { name: '程式設計二', credits: 2, program: 'mis', group: '必修', recommended: '一下', note: '本系開課' },
    { name: '系統分析與設計', credits: 3, program: 'mis', group: '必修', recommended: '二上', note: '本系開課' },
    { name: '統計學（一）', credits: 3, program: 'mis', group: '必修', recommended: '二上', note: '本院開課・商院共同必修' },
    { name: '資料結構', credits: 3, program: 'mis', group: '必修', recommended: '二上', note: '本系開課' },
    { name: '資訊管理', credits: 3, program: 'mis', group: '必修', recommended: '二上', note: '本系開課' },
    { name: '商事法', credits: 2, program: 'mis', group: '必修', recommended: '二下', note: '代碼 000604・不限開課單位' },
    { name: '資料庫管理', credits: 3, program: 'mis', group: '必修', recommended: '二下', note: '本系開課' },
    { name: '管理科學', credits: 3, program: 'mis', group: '必修', recommended: '二下', note: '本系開課' },
    { name: '企業倫理與社會責任', credits: 1, program: 'mis', group: '必修', recommended: '三四全', note: '本院開課・商院共同必修' },
    { name: '資訊系統專案設計', credits: 9, program: 'mis', group: '必修', recommended: '三上～四上（3學期）', note: '須連續修習三學期' },
    { name: '企業資料通訊', credits: 3, program: 'mis', group: '必修', recommended: '三上', note: '本系開課' },
    { name: '作業系統', credits: 3, program: 'mis', group: '群A', recommended: '三上／三下', note: '群A 兩門選一門・本系開課' },
    { name: '網頁程式設計', credits: 3, program: 'mis', group: '群A', recommended: '三上／三下', note: '群A 兩門選一門・本系開課' },

    // --- 心理系輔系（114 學年度官方表，共 31 學分：必修 19＋群修 12）---
    { name: '普通心理學', credits: 6, program: 'psy', group: '必修', recommended: '隨系附修', note: '須為心理所開設之必修普通心理學' },
    { name: '心理及教育統計學', credits: 6, program: 'psy', group: '必修', recommended: '隨系附修', note: '先修：普通心理學' },
    { name: '心理實驗法', credits: 4, program: 'psy', group: '必修', recommended: '隨系附修', note: '先修：普通心理學' },
    { name: '心理測驗（含實習）', credits: 3, program: 'psy', group: '必修', recommended: '隨系附修', note: '先修：普通心理學' },
    { name: '人體生理學', credits: 3, program: 'psy', group: '群修', recommended: '隨系附修', note: '群修 7 選 4・先修：普通心理學' },
    { name: '生理心理學', credits: 3, program: 'psy', group: '群修', recommended: '隨系附修', note: '群修 7 選 4・先修：普通心理學' },
    { name: '性格心理學', credits: 3, program: 'psy', group: '群修', recommended: '隨系附修', note: '群修 7 選 4・先修：普通心理學' },
    { name: '發展心理學', credits: 3, program: 'psy', group: '群修', recommended: '隨系附修', note: '群修 7 選 4・先修：普通心理學' },
    { name: '人類學習與認知', credits: 3, program: 'psy', group: '群修', recommended: '隨系附修', note: '群修 7 選 4・先修：普通心理學' },
    { name: '社會心理學', credits: 3, program: 'psy', group: '群修', recommended: '隨系附修', note: '群修 7 選 4・先修：普通心理學' },
    { name: '知覺心理學', credits: 3, program: 'psy', group: '群修', recommended: '隨系附修', note: '群修 7 選 4・先修：普通心理學' },

    // --- 大腦科學學分學程（111 學年度官方表，共 17 學分）---
    { name: '專題研究 I', credits: 2, program: 'neuro', group: '必', recommended: '1(上)', note: '神科所・代碼 070176001' },
    { name: '專題研究 II', credits: 2, program: 'neuro', group: '必', recommended: '1(下)', note: '神科所・代碼 070177001' },
    { name: '生理心理學', credits: 3, program: 'neuro', group: '群A', recommended: '1(上)', note: '心理系・群A（2選1）' },
    { name: '神經科學', credits: 3, program: 'neuro', group: '群A', recommended: '1(上)', note: '神科所・群A（2選1）' },
    { name: '人體生理學', credits: 3, program: 'neuro', group: '群B', recommended: '1(下)', note: '心理系・群B（3選1）' },
    { name: '分子神經生物學', credits: 3, program: 'neuro', group: '群B', recommended: '1(下)', note: '心理系・群B（3選1）' },
    { name: '細胞分子生物學', credits: 2, program: 'neuro', group: '群B', recommended: '1(上)', note: '神科所・群B（3選1）' },
    { name: '神經發育與疾病', credits: 3, program: 'neuro', group: '選', recommended: '1(上)', note: '神科所・碩' },
    { name: '神經傳遞物質', credits: 2, program: 'neuro', group: '選', recommended: '1(上)', note: '神科所・碩' },
    { name: '離子通道與疾病', credits: 2, program: 'neuro', group: '選', recommended: '1(上)', note: '神科所・碩' },
    { name: '生物實驗技術原理', credits: 2, program: 'neuro', group: '選', recommended: '1(上)', note: '神科所・碩' },
    { name: '神經退化及再生', credits: 2, program: 'neuro', group: '選', recommended: '1(下)', note: '神科所・碩' },
    { name: '精神健康神經生物學', credits: 3, program: 'neuro', group: '選', recommended: '1(下)', note: '神科所・碩' },
    { name: '神經藥理學', credits: 2, program: 'neuro', group: '選', recommended: '1(下)', note: '神科所・碩' },
    { name: '神經科學研究的動物行為模式', credits: 2, program: 'neuro', group: '選', recommended: '1(下)', note: '神科所・碩' },
    { name: '細胞訊息傳遞', credits: 2, program: 'neuro', group: '選', recommended: '1(下)', note: '神科所・碩' },
    { name: '人體生物學', credits: 3, program: 'neuro', group: '選', recommended: '1(下)', note: '神科所・學士班' },
    { name: '生物資訊概論與實務', credits: 3, program: 'neuro', group: '選', recommended: '1(上/下)', note: '資科系・碩' },

    // --- 人工智慧應用學士學位學程（112–113 官方表 + 群C/群D 修正後完整列表）---
    { name: '計算思維與人工智慧應用導論', credits: 3, program: 'ai', group: '必', recommended: '一下', note: '本院開課・通識版不可抵' },
    { name: '人工智慧實務專題', credits: 3, program: 'ai', group: '必', recommended: '四上', note: '本院開課' },
    // 群A
    { name: '人工智慧方法與工具', credits: 3, program: 'ai', group: '群A', recommended: '一下', note: '非資訊系群A至少 2 門' },
    { name: '計算機程式設計', credits: 3, program: 'ai', group: '群A', recommended: '一下', note: '創國程式設計可申請替代' },
    { name: '資料結構', credits: 3, program: 'ai', group: '群A', recommended: '一下', note: '資管資料結構直接認列' },
    { name: '人工智慧程式設計', credits: 3, program: 'ai', group: '群A', recommended: '二上', note: '' },
    { name: '演算法', credits: 3, program: 'ai', group: '群A', recommended: '二上', note: '' },
    { name: '物件導向程式設計', credits: 3, program: 'ai', group: '群A', recommended: '二上', note: '' },
    // 群B
    { name: '統計學（一）', credits: 3, program: 'ai', group: '群B', recommended: '一下', note: '非資訊系群B至少 1 門' },
    { name: '機率論', credits: 3, program: 'ai', group: '群B', recommended: '一下', note: '' },
    { name: '離散數學', credits: 3, program: 'ai', group: '群B', recommended: '一下', note: '' },
    { name: '數學軟體應用', credits: 3, program: 'ai', group: '群B', recommended: '二上', note: '' },
    { name: '線性代數', credits: 3, program: 'ai', group: '群B', recommended: '二上', note: '' },
    // 群C（C-01～C-21）
    { name: 'AI導論(英)', credits: 3, program: 'ai', group: '群C', recommended: '彈性', note: 'C-01' },
    { name: '人工智慧概論', credits: 3, program: 'ai', group: '群C', recommended: '彈性', note: 'C-02' },
    { name: '大型語言模型與資訊安全系統(英)', credits: 3, program: 'ai', group: '群C', recommended: '彈性', note: 'C-03' },
    { name: '生成式AI應用系統與工程', credits: 3, program: 'ai', group: '群C', recommended: '彈性', note: 'C-04' },
    { name: '生成式AI：文字與圖像生成的原理與實務', credits: 3, program: 'ai', group: '群C', recommended: '彈性', note: 'C-05' },
    { name: '自然語言處理', credits: 3, program: 'ai', group: '群C', recommended: '彈性', note: 'C-06' },
    { name: '貝氏資料分析', credits: 3, program: 'ai', group: '群C', recommended: '彈性', note: 'C-07' },
    { name: '卷積神經網路與進階神經網路', credits: 3, program: 'ai', group: '群C', recommended: '彈性', note: 'C-08' },
    { name: '深度學習：基礎及應用', credits: 3, program: 'ai', group: '群C', recommended: '彈性', note: 'C-09' },
    { name: '智慧製造執行系統', credits: 3, program: 'ai', group: '群C', recommended: '彈性', note: 'C-10' },
    { name: '資料科學', credits: 3, program: 'ai', group: '群C', recommended: '彈性', note: 'C-11' },
    { name: '資料採掘', credits: 3, program: 'ai', group: '群C', recommended: '彈性', note: 'C-12' },
    { name: '資訊視覺化', credits: 3, program: 'ai', group: '群C', recommended: '彈性', note: 'C-13' },
    { name: '電腦視覺', credits: 3, program: 'ai', group: '群C', recommended: '彈性', note: 'C-14' },
    { name: '電腦圖學', credits: 3, program: 'ai', group: '群C', recommended: '彈性', note: 'C-15' },
    { name: '網路搜索與探勘', credits: 3, program: 'ai', group: '群C', recommended: '彈性', note: 'C-16' },
    { name: '影像處理', credits: 3, program: 'ai', group: '群C', recommended: '彈性', note: 'C-17' },
    { name: '數據分析實作(英)', credits: 3, program: 'ai', group: '群C', recommended: '彈性', note: 'C-18' },
    { name: '機器學習概論', credits: 3, program: 'ai', group: '群C', recommended: '彈性', note: 'C-19' },
    { name: '機器學習觀念與應用', credits: 3, program: 'ai', group: '群C', recommended: '彈性', note: 'C-20' },
    { name: '應用機器學習(英)', credits: 3, program: 'ai', group: '群C', recommended: '彈性', note: 'C-21' },
    // 群D（D-01～D-25）
    { name: '人機互動', credits: 3, program: 'ai', group: '群D', recommended: '彈性', note: 'D-01' },
    { name: '人工智慧倫理', credits: 3, program: 'ai', group: '群D', recommended: '彈性', note: 'D-02' },
    { name: '人工智慧與法律', credits: 3, program: 'ai', group: '群D', recommended: '彈性', note: 'D-03' },
    { name: '人工智慧與跨域創新', credits: 3, program: 'ai', group: '群D', recommended: '彈性', note: 'D-04' },
    { name: '人工智慧與會計應用', credits: 3, program: 'ai', group: '群D', recommended: '彈性', note: 'D-05' },
    { name: '人工智慧與商業應用(英)', credits: 3, program: 'ai', group: '群D', recommended: '彈性', note: 'D-06' },
    { name: '人工智慧、資訊安全與法律', credits: 2, program: 'ai', group: '群D', recommended: '彈性', note: 'D-07' },
    { name: '人工智慧生成圖像與創造力', credits: 3, program: 'ai', group: '群D', recommended: '彈性', note: 'D-08' },
    { name: '大數據分析與社會科學', credits: 3, program: 'ai', group: '群D', recommended: '彈性', note: 'D-09' },
    { name: '大數據與社會分析(英)', credits: 3, program: 'ai', group: '群D', recommended: '彈性', note: 'D-10' },
    { name: '生成式AI及資料科學應用實作(英)', credits: 3, program: 'ai', group: '群D', recommended: '彈性', note: 'D-11' },
    { name: '生成式人工智慧的人文導論', credits: 3, program: 'ai', group: '群D', recommended: '彈性', note: 'D-12' },
    { name: '生物資訊概論與實務(英)', credits: 3, program: 'ai', group: '群D', recommended: '彈性', note: 'D-13' },
    { name: '自主行動機器人導論', credits: 3, program: 'ai', group: '群D', recommended: '彈性', note: 'D-14' },
    { name: '社群媒體探勘', credits: 3, program: 'ai', group: '群D', recommended: '彈性', note: 'D-15' },
    { name: '金融科技導論', credits: 3, program: 'ai', group: '群D', recommended: '彈性', note: 'D-16' },
    { name: '設計思考與人工智慧', credits: 3, program: 'ai', group: '群D', recommended: '彈性', note: 'D-17' },
    { name: '無人機智慧系統開發與實作', credits: 3, program: 'ai', group: '群D', recommended: '彈性', note: 'D-18' },
    { name: '量子計算(英)', credits: 3, program: 'ai', group: '群D', recommended: '彈性', note: 'D-19' },
    { name: '資料科學與財政研究', credits: 3, program: 'ai', group: '群D', recommended: '彈性', note: 'D-20' },
    { name: '實體人工智慧', credits: 3, program: 'ai', group: '群D', recommended: '彈性', note: 'D-21' },
    { name: '語料處理', credits: 3, program: 'ai', group: '群D', recommended: '停採', note: 'D-22・⚠️ 114學年度起不再採計為群D' },
    { name: '踏石智慧跨領域', credits: 2, program: 'ai', group: '群D', recommended: '彈性', note: 'D-23-1（2學分）' },
    { name: '踏石智慧跨領域 (3學分)', credits: 3, program: 'ai', group: '群D', recommended: '彈性', note: 'D-23-2（3學分）' },
    { name: '機器學習與其在行為科學之應用', credits: 3, program: 'ai', group: '群D', recommended: '彈性', note: 'D-24' },
    { name: '機器導航與探索', credits: 3, program: 'ai', group: '群D', recommended: '彈性', note: 'D-25' }
  ];

  // NCCU period labels (exact university order: 1-4, C, D, 5-8, E-H)
  const PERIODS = [
    { id: '1', label: '1', time: '08:10' },
    { id: '2', label: '2', time: '09:10' },
    { id: '3', label: '3', time: '10:10' },
    { id: '4', label: '4', time: '11:10' },
    { id: 'C', label: 'C', time: '12:10' },
    { id: 'D', label: 'D', time: '13:10' },
    { id: '5', label: '5', time: '14:10' },
    { id: '6', label: '6', time: '15:10' },
    { id: '7', label: '7', time: '16:10' },
    { id: '8', label: '8', time: '17:10' },
    { id: 'E', label: 'E', time: '18:10' },
    { id: 'F', label: 'F', time: '19:10' },
    { id: 'G', label: 'G', time: '20:10' },
    { id: 'H', label: 'H', time: '21:10' }
  ];

  const DAYS = [
    { id: 1, label: '一' },
    { id: 2, label: '二' },
    { id: 3, label: '三' },
    { id: 4, label: '四' },
    { id: 5, label: '五' }
  ];

  return {
    PROGRAMS,
    DEFAULT_SEMESTERS,
    DEFAULT_SETTINGS,
    DEFAULT_COURSES,
    REQUIREMENT_CATALOG,
    PERIODS,
    DAYS
  };
})();
