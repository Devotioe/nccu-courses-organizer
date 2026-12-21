/**
 * Official NCCU Program Regulations & AI Course Recognition Table
 * Digitized from the user's official PDFs/screenshots (updated 2026/08/18).
 */

window.NCCU_OFFICIAL_RULES = {
  programs: [
    {
      id: 'mis',
      title: '資訊管理學系【學士班】專業必修科目表一覽表',
      effective: '114 學年度入學學生適用',
      totalCredits: '規定必修 57 學分・最低畢業總學分 128 學分',
      contact: '系辦電話：89057',
      groupRules: [
        '群A（兩門選一門）：作業系統（3）、網頁程式設計（3）'
      ],
      notes: [
        '微積分（代碼 000712）、商事法（代碼 000604）不限開課單位。',
        '本系必修科目第一修需修本系所開，二修以上可至資科、應數或經系上認可之系修習。',
        '必(群)修科目單學期課程，修習全學年上學期科目學分數逾規定上限時，依表訂學分數採計，下學期計入本系選修學分。',
        '資訊系統專案設計（9 學分）共計分六組，採志願分組，且必須連續修習三學期，否則須重修（僅第三學期不及格或缺修者，只需補修第三學期）。',
        '全民國防教育軍事訓練及體育選修課不採計為畢業學分。',
        '選修外系學分可承認為畢業學分。'
      ]
    },
    {
      id: 'psy',
      title: '心理學系輔系科目表',
      effective: '114 學年度起修讀之輔系生適用',
      totalCredits: '應修總學分 31 學分（必修 4 門共 19 學分＋群修至少 4 門共 12 學分）',
      contact: '聯絡電話：62981',
      groupRules: [
        '必修（4 門 / 19 學分）：普通心理學（6，須本所開設）、心理及教育統計學（6）、心理實驗法（4）、心理測驗（含實習）（3）',
        '群修（任選 4 門以上 / 至少 12 學分）：人體生理學、生理心理學、性格心理學、發展心理學、人類學習與認知、社會心理學、知覺心理學（各 3 學分）',
        '除普通心理學外，以上科目之先修科目皆為「普通心理學」。'
      ],
      notes: [
        '指定科目與群修任選科目的選課資格視同本系生，若選課人數額滿且輔系生確有選課需要時，可至心理系系辦公室辦理人工選課。',
        '除上述科目外，輔系生選修本系其他科目時需受名額限制。'
      ]
    },
    {
      id: 'neuro',
      title: '【大腦科學學分學程】修習科目一覽表',
      effective: '111 學年度起核准修讀學生適用',
      totalCredits: '結業總學分 17 學分（必修 4＋群修＋選修）',
      contact: '神科所／心理系／資科系',
      groupRules: [
        '必修（4 學分）：專題研究 I（2，代碼 070176001，上）、專題研究 II（2，代碼 070177001，下）',
        '群A（2 選 1）：生理心理學（3，心理系）、神經科學（3，神科所）',
        '群B（3 選 1）：人體生理學（3，心理系）、分子神經生物學（3，心理系）、細胞分子生物學（2，神科所）',
        '選修（7 學分）：僅「人體生物學（3）」為學士班；其餘 10 門皆為碩士班課程。'
      ],
      notes: [
        '學生必須修滿 17 學分方得結業，且至少有 6 學分不屬於學生所屬系所之專業必修科目。',
        '群A 和群B 課程中至少須各選一門。',
        '研究所課程限學士班三年級以上始得修習。'
      ]
    },
    {
      id: 'ai',
      title: '人工智慧應用學士學位學程【學士班】修課暨科目認定表',
      effective: '112–113 學年度入學適用（認定表 2026/08/18 更新）',
      totalCredits: '取得學位最低 42 學分（專業必修 6＋群修至少 36）',
      contact: 'AI 學程 / 資訊學院',
      groupRules: [
        '群A（程式設計及方法）：非資訊系至少 2 門；群A＋群B 合計至少 4 門（資訊系含輔系不計入學程畢業學分）。',
        '群B（數理邏輯）：非資訊系至少 1 門；群A＋群B 合計至少 4 門。',
        '群C（技術／工具，C-01～C-21）：非資訊系至少 4 門；資訊系（含輔系）至少 7 門。',
        '群D（應用／能力，D-01～D-25）：非資訊系至少 4 門；資訊系（含輔系）至少 5 門。'
      ],
      notes: [
        '⚠️ 已修過資訊通識「計算思維與人工智慧」（046006xxx）不可抵第一門專業必修，須改修「人工智慧程式設計」後申請替代，且不可重複計入群A。',
        '⚠️ D-22「語料處理」僅採計於 113 學年度（含）以前修習者，114 學年度起不再採計為群D。',
        '修習相近課程需於畢業前依學校規定完成「替代學分認定」申請，最終以學校審查結果為準。',
        '本表含 2026/08/18 官方明確列出之「認列／需申請替代／❌ 不認列」科目，請善用下方搜尋檢查以免踩雷！'
      ]
    },
    {
      id: 'ge',
      title: '本校學士班共同必修科目學分表（通識＋體育）',
      effective: '109 學年度起入學新生適用（114.06 修訂版）',
      totalCredits: '通識總學分 28 學分 ＋ 體育必修 4 學分（4 學期）',
      contact: '中文 #62303・外文 #62396・通識 #63871・體育 #62198',
      groupRules: [
        '語文通識：中國語文 3～6 學分、外國語文 6 學分。',
        '一般通識：人文學 3～7、社會科學 3～7、自然科學 3～7、資訊 2～3（資管／資科／應數／統計／創國／地政土測為 0～3 學分）。',
        '書院通識：0～3 學分。',
        '體育：一、二年級共 4 學期必修，每學期 2 小時採計 1 學分，總計 4 學分。'
      ],
      notes: [
        '⚠️ 核心通識須於人文、社會、自然領域（不含資訊領域）至少修習 2 門不同領域課程；資訊領域可任選不限核通。',
        '⚠️ 超過之通識學分數（含超過單一領域學分上限），不得採計為畢業學分數。'
      ]
    },
    {
      id: 'ge_waiver',
      title: '雙主修、輔系及學分學程認定一般通識規定',
      effective: '通識教育中心（預定畢業當學期辦理）',
      totalCredits: '認抵上限：雙主修 9・單一輔系 6・學分學程 3（合計上限 9 學分）',
      contact: '通識中心 #67874・gecenter@nccu.edu.tw・行政大樓四樓',
      groupRules: [
        '認定原則：可申請認定為「一般或書院通識」，不得認定為核心通識學分。',
        '申請資格：雙主修／輔系達學系規定學分 2/3 以上，或修習校內學分學程者。',
        '截止時間：第一學期 12 月 30 日截止、第二學期 5 月 30 日截止。',
        '申請流程：雙主修／輔系直接交至通識中心；學分學程須先經學程辦公室核章 → 通識中心審查 → 註冊組審核。'
      ],
      notes: [
        '認抵上限合計不得超過 9 學分（二輔系合計上限亦為 9 學分）。',
        '經核定認定並登錄後，不得再進行其他變更申請；當學期修課須俟成績及格後始生效力。'
      ]
    }
  ],

  /**
   * Key entries from the official AI Course Recognition Table (2026/08/18).
   * status: 'yes' (直接認列) | 'alt' (可認列，需申請替代) | 'no' (明確不認列)
   */
  aiRecognition: [
    // 必修
    { group: '必', target: '計算思維與人工智慧應用導論', status: 'yes', code: '783001001', course: '計算思維與人工智慧應用導論', dept: 'AI學程', note: '必' },
    { group: '必', target: '計算思維與人工智慧應用導論', status: 'yes', code: 'ZA0949001/011', course: '計算思維與人工智慧應用導論', dept: '資院學士', note: '' },
    { group: '必', target: '計算思維與人工智慧應用導論', status: 'alt', code: '070393001/011', course: '計算思維與人工智慧應用導論', dept: 'AI中心', note: '非資訊學院開課，需申請替代' },
    { group: '必', target: '計算思維與人工智慧應用導論', status: 'no', code: '046006xxx', course: '計算思維與人工智慧(資訊通識)', dept: 'AI學程', note: '通識不可抵專業必修；請改修「人工智慧程式設計」替代' },
    { group: '必', target: '人工智慧實務專題', status: 'yes', code: '783006001', course: '人工智慧實務專題', dept: 'AI學程', note: '' },
    { group: '必', target: '人工智慧實務專題', status: 'alt', code: '070395001/011/021', course: '人工智慧實務專題', dept: 'AI中心', note: '非資訊學院開課，需申請替代' },
    { group: '必', target: '人工智慧實務專題', status: 'no', code: '701876001', course: '生成式 AI 應用與倫理實務課程', dept: '應數', note: '課程內容不相同' },
    { group: '必', target: '人工智慧實務專題', status: 'no', code: '701893001', course: '人工智慧應用專題', dept: '應數', note: '課程內容不相同' },

    // 群A
    { group: '群A', target: '人工智慧方法與工具', status: 'yes', code: '783003001 / ZA0948xxx / 070394xxx', course: '人工智慧方法與工具', dept: 'AI學程/資院/AI中心', note: '' },
    { group: '群A', target: '計算機程式設計', status: 'yes', code: '302795001 / 207047001', course: '計算機程式設計', dept: '金融/地政', note: '' },
    { group: '群A', target: '計算機程式設計', status: 'alt', code: '703049001', course: '計算機程式設計(一)', dept: '資科一', note: '課名不同，需申請替代' },
    { group: '群A', target: '計算機程式設計', status: 'alt', code: 'ZU1022001', course: '程式設計', dept: '創國學一', note: '呂欣澤，英文，需申請替代' },
    { group: '群A', target: '計算機程式設計', status: 'alt', code: '070422001', course: '基礎程式設計C++(AI聯盟)', dept: 'AI學程', note: '需申請替代' },
    { group: '群A', target: '計算機程式設計', status: 'no', code: '701018001', course: '計算機程式', dept: '應數一', note: '課程內容不相同' },
    { group: '群A', target: '人工智慧程式設計', status: 'yes', code: '783004001', course: '人工智慧程式設計', dept: 'AI學程', note: '紀俊男' },
    { group: '群A', target: '資料結構', status: 'yes', code: '306013001/011', course: '資料結構', dept: '資管二', note: '郁方（中/英）' },
    { group: '群A', target: '資料結構', status: 'yes', code: '703008001 / 782018001', course: '資料結構', dept: '資科二/電物', note: '' },
    { group: '群A', target: '資料結構', status: 'alt', code: '405898001', course: '資料結構與演算法', dept: '傳院一', note: '課名不同，需申請替代' },
    { group: '群A', target: '演算法', status: 'yes', code: '703022001 / 306859001 / 701788001', course: '演算法', dept: '資科/資管/應數', note: '' },
    { group: '群A', target: '演算法', status: 'no', code: '306731001', course: '新型學習演算法', dept: '資管三四', note: '課程內容不相同' },
    { group: '群A', target: '物件導向程式設計', status: 'yes', code: '703009001 / 207770001', course: '物件導向程式設計', dept: '資科二/地二', note: '' },

    // 群B
    { group: '群B', target: '統計學（一）', status: 'yes', code: '000359xxx / ZU1014001', course: '統計學（一）', dept: '統計整開/創國', note: '整開課皆認列' },
    { group: '群B', target: '統計學（一）', status: 'alt', code: '205005011 / 701007001 / 202022001', course: '統計學', dept: '財政/應數/政治', note: '課名不同，需申請替代' },
    { group: '群B', target: '機率論', status: 'yes', code: '703017001 / 701006001 / 304025001 / 304847001', course: '機率論', dept: '資科/應數/統計', note: '' },
    { group: '群B', target: '機率論', status: 'alt', code: '070416001', course: '機率與統計(AI聯盟)', dept: 'AI學程', note: '需申請替代' },
    { group: '群B', target: '離散數學', status: 'yes', code: '703007001 / 701011001', course: '離散數學', dept: '資科二/應數三', note: '' },
    { group: '群B', target: '數學軟體應用', status: 'yes', code: '701772001', course: '數學軟體應用', dept: '應數一', note: '' },
    { group: '群B', target: '線性代數', status: 'yes', code: '304004xxx / 701002xxx / 703002001', course: '線性代數', dept: '統計/應數/資科', note: '' },

    // 群C（重點與不認列）
    { group: '群C', target: 'C-01 AI導論', status: 'yes', code: 'ZU1017001', course: 'AI導論', dept: '創國學一', note: '英文，卞中佩' },
    { group: '群C', target: 'C-02 人工智慧概論', status: 'yes', code: '703038001 / 783008001', course: '人工智慧概論', dept: '資科/AI學程', note: '魏綾音' },
    { group: '群C', target: 'C-02 人工智慧概論', status: 'alt', code: '070423001', course: '人工智慧導論(AI聯盟)', dept: 'AI學程', note: '需申請替代' },
    { group: '群C', target: 'C-03 大型語言模型與資訊安全系統', status: 'yes', code: '070448001', course: '大型語言模型與資訊安全系統', dept: 'AI學程(碩)', note: '英文，聯盟課程' },
    { group: '群C', target: 'C-04 生成式AI應用系統與工程', status: 'yes', code: '070449001', course: '生成式AI應用系統與工程', dept: 'AI學程(碩)', note: '聯盟課程' },
    { group: '群C', target: 'C-05 生成式AI：文字與圖像生成的原理與實務', status: 'yes', code: '701889001', course: '生成式AI：文字與圖像生成的原理與實務', dept: '應數三四', note: '蔡炎龍，聯盟課程' },
    { group: '群C', target: 'C-06 自然語言處理', status: 'yes', code: '783007001 / 703834001 / 555758001 / 070421001', course: '自然語言處理', dept: 'AI/資科/語言', note: '' },
    { group: '群C', target: 'C-06 自然語言處理', status: 'alt', code: 'ZU1934001', course: 'Python與自然語言處理的應用', dept: '創國', note: '需申請替代' },
    { group: '群C', target: 'C-07 貝氏資料分析', status: 'yes', code: '702744001', course: '貝氏資料分析', dept: '心理三', note: '楊立行' },
    { group: '群C', target: 'C-08 卷積神經網路與進階神經網路', status: 'yes', code: '資管選', course: '卷積神經網路與進階神經網路', dept: '資管三四', note: '蔡瑞煌' },
    { group: '群C', target: 'C-09 深度學習：基礎及應用', status: 'yes', code: '753826001', course: '深度學習：基礎及應用', dept: '資科碩', note: '英文' },
    { group: '群C', target: 'C-11 資料科學', status: 'yes', code: '703837001 / ZU1015001', course: '資料科學', dept: '資科/創國', note: '' },
    { group: '群C', target: 'C-11 資料科學', status: 'alt', code: '306732001', course: '網路安全的資料科學', dept: '資管三四', note: '蕭舜文，英文，需申請替代' },
    { group: '群C', target: 'C-11 資料科學', status: 'no', code: '303818001/011', course: '資料科學核心技術專題', dept: '會計三', note: '課程內容不相同' },
    { group: '群C', target: 'C-12 資料採掘', status: 'yes', code: '703844001 / 753935001', course: '資料採掘', dept: '資訊三四/碩', note: '' },
    { group: '群C', target: 'C-13 資訊視覺化', status: 'yes', code: '703842001', course: '資訊視覺化', dept: '資科三四', note: '' },
    { group: '群C', target: 'C-13 資訊視覺化', status: 'alt', code: '405886001 / 405908001', course: '資訊視覺化與資訊圖表 / 資訊圖表與視覺化', dept: '傳院二', note: '需申請替代' },
    { group: '群C', target: 'C-14 電腦視覺', status: 'yes', code: '703918001', course: '電腦視覺', dept: '資科四', note: '' },
    { group: '群C', target: 'C-15 電腦圖學', status: 'yes', code: '703053001', course: '電腦圖學', dept: '資科三四', note: '' },
    { group: '群C', target: 'C-18 數據分析實作', status: 'yes', code: 'ZU1920001', course: '數據分析實作', dept: '創國三四', note: '英文，卞中佩' },
    { group: '群C', target: 'C-19 機器學習概論', status: 'yes', code: '703901001', course: '機器學習概論', dept: '資科三四', note: '劉昭麟' },
    { group: '群C', target: 'C-19 機器學習概論', status: 'alt', code: '304835001', course: '統計機器學習', dept: '統計四', note: '需申請替代' },
    { group: '群C', target: 'C-19 機器學習概論', status: 'no', code: '308847001', course: '機器學習與人工智慧個案實作', dept: '風管三四', note: '課程內容不相同' },
    { group: '群C', target: 'C-20 機器學習觀念與應用', status: 'yes', code: '783005001', course: '機器學習觀念與應用', dept: 'AI學程', note: '魏綾音' },
    { group: '群C', target: 'C-21 應用機器學習', status: 'yes', code: '306722001', course: '應用機器學習', dept: '資管三四', note: '英文，向倩儀' },

    // 群D（重點與不認列）
    { group: '群D', target: 'D-01 人機互動', status: 'yes', code: '703055001', course: '人機互動', dept: '資科三四', note: '廖文宏' },
    { group: '群D', target: 'D-01 人機互動', status: 'alt', code: '070426001', course: '智慧人機互動(AI聯盟)', dept: 'AI學程', note: '需申請替代' },
    { group: '群D', target: 'D-01 人機互動', status: 'no', code: '781043001 / 405902001 等', course: '人機互動設計', dept: '數位/傳院', note: '課程內容不相同（全部班次皆不認列）' },
    { group: '群D', target: 'D-02 人工智慧倫理', status: 'yes', code: '070417001', course: '人工智慧倫理', dept: 'AI學程', note: '聯盟課程' },
    { group: '群D', target: 'D-02 人工智慧倫理', status: 'alt', code: '601386001', course: '專題三：AI與倫理', dept: '法律三四', note: '需申請替代' },
    { group: '群D', target: 'D-02 人工智慧倫理', status: 'no', code: '206789001', course: '人工智慧治理', dept: '公行三四', note: '學分數不同' },
    { group: '群D', target: 'D-03 人工智慧與法律', status: 'yes', code: '601348001', course: '人工智慧與法律', dept: '法律三四', note: '' },
    { group: '群D', target: 'D-03 人工智慧與法律', status: 'no', code: '042221001', course: '人工智慧與法律(社會通識)', dept: '法學院', note: '通識性質不同，不可替代' },
    { group: '群D', target: 'D-04 人工智慧與跨域創新', status: 'yes', code: '703810001', course: '人工智慧與跨域創新', dept: '資訊四', note: '劉吉軒' },
    { group: '群D', target: 'D-06 人工智慧與商業應用', status: 'yes', code: '300798001', course: '人工智慧與商業應用', dept: '商院學士', note: '英文' },
    { group: '群D', target: 'D-07 人工智慧、資訊安全與法律', status: 'yes', code: '601421001', course: '人工智慧、資訊安全與法律', dept: '法律三四', note: '2 學分' },
    { group: '群D', target: 'D-08 人工智慧生成圖像與創造力', status: 'yes', code: '703990001', course: '人工智慧生成圖像與創造力', dept: '學士班', note: '李怡志' },
    { group: '群D', target: 'D-09 大數據分析與社會科學', status: 'yes', code: '202817001', course: '大數據分析與社會科學', dept: '政治三四', note: '' },
    { group: '群D', target: 'D-10 大數據與社會分析', status: 'yes', code: 'ZU1942001', course: '大數據與社會分析', dept: '創國學三', note: '英文' },
    { group: '群D', target: 'D-11 生成式AI及資料科學應用實作', status: 'yes', code: 'ZU1870001', course: '生成式AI及資料科學應用實作', dept: '創國', note: '英文' },
    { group: '群D', target: 'D-11 生成式AI及資料科學應用實作', status: 'alt', code: 'ZU1883001', course: '生成式AI實作', dept: '創國', note: '需申請替代' },
    { group: '群D', target: 'D-13 生物資訊概論與實務', status: 'yes', code: '703815001 / 753845001', course: '生物資訊概論與實務', dept: '資訊三四/資科碩', note: '' },
    { group: '群D', target: 'D-15 社群媒體探勘', status: 'yes', code: '783010001', course: '社群媒體探勘', dept: 'AI學程', note: '郭正佩' },
    { group: '群D', target: 'D-17 設計思考與人工智慧', status: 'yes', code: '080002001 / 070217xxx / 300781001', course: '設計思考與人工智慧', dept: '應數碩/創創/商院', note: '' },
    { group: '群D', target: 'D-19 量子計算', status: 'yes', code: '782014001', course: '量子計算', dept: '電物學程', note: '' },
    { group: '群D', target: 'D-20 資料科學與財政研究', status: 'yes', code: '205844001', course: '資料科學與財政研究', dept: '財政三四', note: '' },
    { group: '群D', target: 'D-21 實體人工智慧', status: 'yes', code: '070450001', course: '實體人工智慧', dept: 'AI學程', note: '聯盟課程' },
    { group: '群D', target: 'D-22 語料處理', status: 'no', code: '161774001', course: '語料處理', dept: '華文碩', note: '114 學年度起不再採計為群D' },
    { group: '群D', target: 'D-23 踏石智慧跨領域', status: 'yes', code: '783948001', course: '踏石智慧跨領域', dept: '人智學程', note: '2 或 3 學分' },
    { group: '群D', target: 'D-24 機器學習與其在行為科學之應用', status: 'yes', code: '702888001', course: '機器學習與其在行為科學之應用', dept: '心理三', note: '黃柏僩' },
    { group: '群D', target: 'D-25 機器導航與探索', status: 'yes', code: '70420001', course: '機器導航與探索', dept: 'AI學程(碩)', note: '聯盟課程' }
  ]
};
