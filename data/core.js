/**
 * NCCU Courses Organizer — Initial Data
 * Extracted from the user's Excel workbook (必修科目表 & 學分安排表).
 */

window.NCCU_DATA = (() => {
  const PROGRAMS = [
    {
      id: 'mis',
      name: '資訊管理學系（主修）',
      shortName: '資管',
      color: '#0284c7',
      accent: '#00B0F0',
      softBg: '#e0f2fe',
      targetCredits: 57,
      targetType: 'credits',
      description: '資管系必修與群修學分（114入學：群A作業系統/網頁程式設計2選1，系辦電話：89057）',
      rules: [
        { label: '總學分', type: 'credits', target: 57 }
      ]
    },
    {
      id: 'ge',
      name: '共同必修／通識',
      shortName: '通識',
      color: '#ca8a04',
      accent: '#eab308',
      softBg: '#fef9c3',
      targetCredits: 21,
      targetType: 'credits',
      description: '官方總計 28 學分（中文3-6、外文6、人文3-7、社會3-7、自然3-7、資訊資管0-3、書院0-3）；核通至少兩領域（不含資訊）各一門。超修不計入畢業學分。',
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
      id: 'ai',
      name: '人工智慧應用學程',
      shortName: '人智應',
      color: '#d97706',
      accent: '#f59e0b',
      softBg: '#fef3c7',
      targetCredits: 42,
      targetType: 'credits',
      description: '群A（程式）≥2門、群B（數理）≥1門、A+B ≥4門、群C（技術）≥4門、群D ≥4門',
      rules: [
        { label: '必', type: 'courses', group: '必', target: 2 },
        { label: '群A（程式）', type: 'courses', group: '群A', target: 2 },
        { label: '群B（數理）', type: 'courses', group: '群B', target: 1 },
        { label: '群C（技術）', type: 'courses', group: '群C', target: 4 },
        { label: '群D（跨域）', type: 'courses', group: '群D', target: 4 }
      ]
    },
    {
      id: 'psy',
      name: '心理系輔系',
      shortName: '心理',
      color: '#65a30d',
      accent: '#84cc16',
      softBg: '#ecfccb',
      targetCredits: 31,
      targetType: 'credits',
      description: '共計 31 學分（114官方標準）：必修 4 門共 19 學分、群修至少 4 門共 12 學分（電話：62981）',
      rules: [
        { label: '必修', type: 'credits', group: '必修', target: 19 },
        { label: '群修', type: 'credits', group: '群修', target: 12 }
      ]
    },
    {
      id: 'neuro',
      name: '神經科學學分學程（腦科）',
      shortName: '腦科',
      color: '#dc2626',
      accent: '#ef4444',
      softBg: '#fee2e2',
      targetCredits: 17,
      targetType: 'credits',
      description: '須修滿 17 學分方得結業，且至少 6 學分非本系必修；群A 和群B 至少各選一門（碩士班課限大三以上）。',
      rules: [
        { label: '必（專題）', type: 'courses', group: '必', target: 2 },
        { label: '群A', type: 'courses', group: '群A', target: 1 },
        { label: '群B', type: 'courses', group: '群B', target: 1 },
        { label: '選修', type: 'courses', group: '選', target: 0 }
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
      description: '需修滿 4 門體育課',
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
    { id: '117-2', label: '四下', year: '117-2', note: '交換', isExchange: true },
    { id: '118-1', label: '五上', year: '118-1', note: '' },
    { id: '118-2', label: '五下', year: '118-2', note: '' }
  ];

  const DEFAULT_SETTINGS = {
    graduationTarget: 128,
    includePeInTotal: false,
    currentSemester: '115-1'
  };

  /**
   * Default courses mapped from Sheet 2 (學分安排表) and enriched with
   * Sheet 1 (必修科目表) group tags and completed status.
   * Note: Dual-counted courses carry multiple IDs in `programs`.
   */
  const DEFAULT_COURSES = [
    // --- 114-1 (一上) ---
    {
      id: 'c-114-1-1',
      name: '經濟學上',
      credits: 3,
      semester: '114-1',
      programs: ['mis'],
      groups: { mis: '必修' },
      status: 'completed',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-114-1-2',
      name: '設計思維與軟體',
      credits: 3,
      semester: '114-1',
      programs: ['ge'],
      groups: { ge: '資訊' },
      status: 'completed',
      timeSlots: [],
      note: '資訊通識(普3)'
    },
    {
      id: 'c-114-1-3',
      name: '統計學一',
      credits: 3,
      semester: '114-1',
      programs: ['mis', 'ai', 'psy'],
      groups: { mis: '必修', ai: '群B', psy: '必修' },
      status: 'completed',
      waiveTarget: '心理及教育統計學',
      timeSlots: [],
      note: '可抵創國統計學一、心理及教育統計學（多抵：資管＋人智應＋心理）'
    },
    {
      id: 'c-114-1-4',
      name: '程式設計',
      credits: 3,
      semester: '114-1',
      programs: ['ai'],
      groups: { ai: '群A' },
      status: 'completed',
      timeSlots: [],
      note: '可抵計算機程式設計／創國程式設計'
    },
    {
      id: 'c-114-1-5',
      name: '程式設計一',
      credits: 2,
      semester: '114-1',
      programs: ['mis'],
      groups: { mis: '必修' },
      status: 'completed',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-114-1-6',
      name: '計算機概論',
      credits: 2,
      semester: '114-1',
      programs: ['mis'],
      groups: { mis: '必修' },
      status: 'completed',
      timeSlots: [],
      note: ''
    },

    // --- 114-2 (一下) ---
    {
      id: 'c-114-2-1',
      name: '經濟學下',
      credits: 3,
      semester: '114-2',
      programs: ['mis'],
      groups: { mis: '必修' },
      status: 'completed',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-114-2-2',
      name: '教育探索',
      credits: 3,
      semester: '114-2',
      programs: ['ge'],
      groups: { ge: '社會' },
      status: 'completed',
      timeSlots: [],
      note: '社會通識(核3)'
    },
    {
      id: 'c-114-2-3',
      name: '統計學二',
      credits: 3,
      semester: '114-2',
      programs: ['psy'],
      groups: { psy: '必修' },
      status: 'completed',
      waiveTarget: '心理及教育統計學',
      timeSlots: [],
      note: '已抵免心理及教育統計學(6)'
    },
    {
      id: 'c-114-2-4',
      name: '桌球初級',
      credits: 1,
      semester: '114-2',
      programs: ['pe'],
      groups: { pe: '體育' },
      status: 'completed',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-114-2-5',
      name: '程式設計二',
      credits: 2,
      semester: '114-2',
      programs: ['mis'],
      groups: { mis: '必修' },
      status: 'completed',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-114-2-6',
      name: '進階程式設計',
      credits: 3,
      semester: '114-2',
      programs: [],
      groups: {},
      status: 'completed',
      timeSlots: [],
      note: '選修／強化程式'
    },
    {
      id: 'c-114-2-7',
      name: '計算思維與人工智慧',
      credits: 3,
      semester: '114-2',
      programs: ['ai'],
      groups: { ai: '必' },
      status: 'completed',
      timeSlots: [],
      note: '計算思維與人工智慧應用導論'
    },
    {
      id: 'c-114-2-8',
      name: '微積分丙',
      credits: 3,
      semester: '114-2',
      programs: ['mis'],
      groups: { mis: '必修' },
      status: 'completed',
      timeSlots: [],
      note: ''
    },

    // --- 115-1 (二上) ---
    {
      id: 'c-115-1-1',
      name: '資訊管理',
      credits: 3,
      semester: '115-1',
      programs: ['mis'],
      groups: { mis: '必修' },
      status: 'completed',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-115-1-2',
      name: '系統分析與設計',
      credits: 3,
      semester: '115-1',
      programs: ['mis'],
      groups: { mis: '必修' },
      status: 'completed',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-115-1-3',
      name: '資料結構',
      credits: 3,
      semester: '115-1',
      programs: ['mis', 'ai'],
      groups: { mis: '必修', ai: '群A' },
      status: 'completed',
      timeSlots: [],
      note: '雙抵：資管必修＋人智應群A'
    },
    {
      id: 'c-115-1-4',
      name: '大學日文一',
      credits: 3,
      semester: '115-1',
      programs: ['ge'],
      groups: { ge: '外文' },
      status: 'completed',
      timeSlots: [],
      note: '外文通識上'
    },
    {
      id: 'c-115-1-5',
      name: '生活律動',
      credits: 3,
      semester: '115-1',
      programs: ['ge'],
      groups: { ge: '自然' },
      status: 'completed',
      timeSlots: [],
      note: '自然通識(核3)'
    },
    {
      id: 'c-115-1-6',
      name: '游泳初級',
      credits: 1,
      semester: '115-1',
      programs: ['pe'],
      groups: { pe: '體育' },
      status: 'completed',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-115-1-7',
      name: '普通心理學上',
      credits: 3,
      semester: '115-1',
      programs: ['psy'],
      groups: { psy: '必修' },
      status: 'completed',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-115-1-8',
      name: '初級會計學（一）',
      credits: 3,
      semester: '115-1',
      programs: ['mis'],
      groups: { mis: '必修' },
      status: 'completed',
      timeSlots: [],
      note: ''
    },

    // --- 115-2 (二下) ---
    {
      id: 'c-115-2-1',
      name: '大學日文二',
      credits: 3,
      semester: '115-2',
      programs: ['ge'],
      groups: { ge: '外文' },
      status: 'planned',
      timeSlots: [],
      note: '外文通識下'
    },
    {
      id: 'c-115-2-2',
      name: '初級會計學（二）',
      credits: 3,
      semester: '115-2',
      programs: ['mis'],
      groups: { mis: '必修' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-115-2-3',
      name: '普通心理學下',
      credits: 3,
      semester: '115-2',
      programs: ['psy'],
      groups: { psy: '必修' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-115-2-4',
      name: '管理科學',
      credits: 3,
      semester: '115-2',
      programs: ['mis'],
      groups: { mis: '必修' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-115-2-5',
      name: '線性代數',
      credits: 3,
      semester: '115-2',
      programs: ['ai'],
      groups: { ai: '群B' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-115-2-6',
      name: '資料庫管理',
      credits: 3,
      semester: '115-2',
      programs: ['mis'],
      groups: { mis: '必修' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-115-2-7',
      name: '機率論',
      credits: 3,
      semester: '115-2',
      programs: ['ai'],
      groups: { ai: '群B' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-115-2-8',
      name: '人體生物學',
      credits: 3,
      semester: '115-2',
      programs: ['neuro'],
      groups: { neuro: '選' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-115-2-9',
      name: '體育',
      credits: 1,
      semester: '115-2',
      programs: ['pe'],
      groups: { pe: '體育' },
      status: 'planned',
      timeSlots: [],
      note: '第 3 門體育'
    },

    // --- 116-1 (三上) ---
    {
      id: 'c-116-1-1',
      name: '資訊系統專案設計（一）',
      credits: 3,
      semester: '116-1',
      programs: ['mis'],
      groups: { mis: '必修' },
      status: 'planned',
      timeSlots: [],
      note: '資管專案 1/3（共9學分）'
    },
    {
      id: 'c-116-1-2',
      name: '企業資料通訊',
      credits: 3,
      semester: '116-1',
      programs: ['mis'],
      groups: { mis: '必修' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-116-1-3',
      name: '體育',
      credits: 1,
      semester: '116-1',
      programs: ['pe'],
      groups: { pe: '體育' },
      status: 'planned',
      timeSlots: [],
      note: '第 4 門體育'
    },
    {
      id: 'c-116-1-4',
      name: '心理實驗法',
      credits: 2,
      semester: '116-1',
      programs: ['psy'],
      groups: { psy: '必修' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-116-1-5',
      name: '離散數學',
      credits: 3,
      semester: '116-1',
      programs: ['ai'],
      groups: { ai: '群B' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-116-1-6',
      name: '管理學',
      credits: 3,
      semester: '116-1',
      programs: ['mis'],
      groups: { mis: '必修' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-116-1-7',
      name: '生理心理學',
      credits: 3,
      semester: '116-1',
      programs: ['psy', 'neuro'],
      groups: { psy: '群修', neuro: '群A' },
      status: 'planned',
      timeSlots: [],
      note: '雙抵：心理群修＋腦科群A'
    },
    {
      id: 'c-116-1-8',
      name: '人智應（待定）',
      credits: 3,
      semester: '116-1',
      programs: ['ai'],
      groups: { ai: '群C' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },

    // --- 116-2 (三下) ---
    {
      id: 'c-116-2-1',
      name: '資訊系統專案設計（二）',
      credits: 3,
      semester: '116-2',
      programs: ['mis'],
      groups: { mis: '必修' },
      status: 'planned',
      timeSlots: [],
      note: '資管專案 2/3'
    },
    {
      id: 'c-116-2-2',
      name: '作業系統',
      credits: 3,
      semester: '116-2',
      programs: ['mis'],
      groups: { mis: '群A' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-116-2-3',
      name: '人體生理學',
      credits: 3,
      semester: '116-2',
      programs: ['psy', 'neuro'],
      groups: { psy: '群修', neuro: '群B' },
      status: 'planned',
      timeSlots: [],
      note: '雙抵：心理群修＋腦科群B'
    },
    {
      id: 'c-116-2-4',
      name: '心理學群修',
      credits: 3,
      semester: '116-2',
      programs: ['psy'],
      groups: { psy: '群修' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-116-2-5',
      name: '腦科選修',
      credits: 3,
      semester: '116-2',
      programs: ['neuro'],
      groups: { neuro: '選' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-116-2-6',
      name: '機器學習',
      credits: 3,
      semester: '116-2',
      programs: ['ai'],
      groups: { ai: '群C' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-116-2-7',
      name: '商事法',
      credits: 2,
      semester: '116-2',
      programs: ['mis'],
      groups: { mis: '必修' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-116-2-8',
      name: '企業倫理與社會責任',
      credits: 1,
      semester: '116-2',
      programs: ['mis'],
      groups: { mis: '必修' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },

    // --- 117-1 (四上) ---
    {
      id: 'c-117-1-1',
      name: '資訊系統專案設計（三）',
      credits: 3,
      semester: '117-1',
      programs: ['mis'],
      groups: { mis: '必修' },
      status: 'planned',
      timeSlots: [],
      note: '資管專案 3/3'
    },
    {
      id: 'c-117-1-2',
      name: '變態心理學',
      credits: 3,
      semester: '117-1',
      programs: [],
      groups: {},
      status: 'planned',
      timeSlots: [],
      note: '額外修習'
    },
    {
      id: 'c-117-1-3',
      name: '人智應（待定）',
      credits: 3,
      semester: '117-1',
      programs: ['ai'],
      groups: { ai: '群C' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-117-1-4',
      name: '中文通識',
      credits: 3,
      semester: '117-1',
      programs: ['ge'],
      groups: { ge: '中文' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-117-1-5',
      name: '人文通識',
      credits: 3,
      semester: '117-1',
      programs: ['ge'],
      groups: { ge: '人文' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-117-1-6',
      name: '人智應（待定）',
      credits: 3,
      semester: '117-1',
      programs: ['ai'],
      groups: { ai: '群D' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-117-1-7',
      name: '人智應（待定）',
      credits: 3,
      semester: '117-1',
      programs: ['ai'],
      groups: { ai: '群D' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },

    // --- 118-1 (五上) ---
    {
      id: 'c-118-1-1',
      name: '腦科選修',
      credits: 3,
      semester: '118-1',
      programs: ['neuro'],
      groups: { neuro: '選' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-118-1-2',
      name: '心理測驗',
      credits: 3,
      semester: '118-1',
      programs: ['psy'],
      groups: { psy: '必修' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-118-1-3',
      name: '人智應（待定）',
      credits: 3,
      semester: '118-1',
      programs: ['ai'],
      groups: { ai: '群D' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-118-1-4',
      name: '心理學群修',
      credits: 3,
      semester: '118-1',
      programs: ['psy'],
      groups: { psy: '群修' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-118-1-5',
      name: '微積分甲上',
      credits: 3,
      semester: '118-1',
      programs: [],
      groups: {},
      status: 'planned',
      timeSlots: [],
      note: '自由選修／進修'
    },
    {
      id: 'c-118-1-6',
      name: '專題研究 I（腦科必修）',
      credits: 2,
      semester: '118-1',
      programs: ['neuro'],
      groups: { neuro: '必' },
      status: 'planned',
      timeSlots: [],
      note: '表定 117-1，可依實際排課調整'
    },
    {
      id: 'c-118-1-7',
      name: '人工智慧實務專題',
      credits: 3,
      semester: '118-1',
      programs: ['ai'],
      groups: { ai: '必' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },

    // --- 118-2 (五下) ---
    {
      id: 'c-118-2-1',
      name: '人智應（待定）',
      credits: 3,
      semester: '118-2',
      programs: ['ai'],
      groups: { ai: '群C' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-118-2-2',
      name: '人智應（待定）',
      credits: 3,
      semester: '118-2',
      programs: ['ai'],
      groups: { ai: '群C' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-118-2-3',
      name: '人智應（待定）',
      credits: 3,
      semester: '118-2',
      programs: ['ai'],
      groups: { ai: '群D' },
      status: 'planned',
      timeSlots: [],
      note: ''
    },
    {
      id: 'c-118-2-4',
      name: '微積分甲下',
      credits: 3,
      semester: '118-2',
      programs: [],
      groups: {},
      status: 'planned',
      timeSlots: [],
      note: '自由選修／進修'
    },
    {
      id: 'c-118-2-5',
      name: '專題研究 II（腦科必修）',
      credits: 2,
      semester: '118-2',
      programs: ['neuro'],
      groups: { neuro: '必' },
      status: 'planned',
      timeSlots: [],
      note: '表定 117-2，可依實際排課調整'
    }
  ];

  /**
   * Reference catalog from Sheet 1 (必修科目表) so users can quickly browse
   * eligible electives/requirements and drag or click to schedule them.
   */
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
