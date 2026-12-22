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
    { name: '中國語文', credits: '3～6', program: 'ge', group: '中文', recommended: '中文系 #62303', note: '語文通識' },
    { name: '外國語文', credits: 6, program: 'ge', group: '外文', recommended: '外文中心 #62396', note: '語文通識' },
    { name: '人文學領域', credits: '3～7', program: 'ge', group: '人文', recommended: '各開課單位', note: '核通需人文／社會／自然至少兩領域各 1 門' },
    { name: '社會科學領域', credits: '3～7', program: 'ge', group: '社會', recommended: '各開課單位', note: '核通需人文／社會／自然至少兩領域各 1 門' },
    { name: '自然科學領域', credits: '3～7', program: 'ge', group: '自然', recommended: '各開課單位', note: '核通需人文／社會／自然至少兩領域各 1 門' },
    { name: '資訊領域', credits: '2～3', program: 'ge', group: '資訊', recommended: '資訊相關系所為 0～3', note: '不限核心通識' },
    { name: '書院通識', credits: '0～3', program: 'ge', group: '書院', recommended: '通識中心 #63871', note: '' }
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
