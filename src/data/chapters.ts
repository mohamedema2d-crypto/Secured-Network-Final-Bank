import type { ChapterMeta } from '../types';

export const COURSE_INFO = {
  university: 'Helwan International Technological University (HITU)',
  code: 'Secured Network Final Bank',
  titleEn: 'Secured Network',
  titleAr: 'الشبكات المؤمّنة',
  subtitleEn: 'Complete Exam Review — Dr. Mohamed Ramadan',
  subtitleAr: 'المراجعة الكاملة للامتحان — د. محمد رمضان',
  totalQuestions: 118,
  tfCount: 49,
  mcqCount: 49,
  shortCount: 20,
  diagramCount: 6,
  sourceNotes: [
    {
      id: 'missing-q1',
      titleEn: 'Q1 skipped in True/False & MCQ source sections',
      titleAr: 'السؤال Q1 مش موجود في الفيديو الأصلي للصح/غلط والاختياري',
      detailEn:
        'Both Section 1 (True & False) and Section 2 (Multiple Choice) begin at Q2 and end at Q50 (49 questions each). Q1 was skipped in the original source video and is intentionally not invented here.',
      detailAr:
        'القسم الأول (صح/غلط) والقسم التاني (الاختياري) بيبدأوا من Q2 لحد Q50 (49 سؤال في كل قسم). سؤال Q1 اتفوت في الفيديو الأصلي فإحنا مألفناش سؤال من عندنا.',
    },
    {
      id: 'matrix-scale',
      titleEn: 'Implicit 1–3 scale on qualitative risk matrix questions',
      titleAr: 'مقياس 1–3 الضمني في أسئلة مصفوفة المخاطر',
      detailEn:
        'T/F Q28, MCQ Q45, and Short Answer Q11 assume Low = 1, Medium = 2, High = 3 and High Risk band = 6–9 (Score = Likelihood × Impact) without restating the full table inside each question prompt.',
      detailAr:
        'أسئلة T/F Q28 و MCQ Q45 و Short Answer Q11 بتفترض إن منخفض=1، متوسط=2، عالي=3، والخطر العالي من 6 لـ 9 (الدرجة = الاحتمال × الأثر) من غير ما تعيد الجدول جوه كل سؤال.',
    },
    {
      id: 'cheatsheet-ups',
      titleEn: 'Minor summary note in Cheat Sheet p.8 vs. Exam Review Q14/Q36',
      titleAr: 'ملحوظة صغيرة في ورقة البصمجة ص8 مقارنة بأسئلة Q14 و Q36',
      detailEn:
        'Page 8 of the Basmaga Cheat Sheet lists UPS next to Physical controls. In the Complete Exam Review, Short Q14 classifies Physical as CCTV & Mantrap, and MCQ Q36 identifies UPS specifically as power-loss protection equipment.',
      detailAr:
        'صفحة 8 في ملخص البصمجة حاطة الـ UPS جنب الحاجات الفيزيائية، بس في المراجعة الكاملة المقالي Q14 بيصنف الفيزيائي كـ CCTV و Mantrap، وسؤال Q36 بيعرّف الـ UPS إنه جهاز حماية من قطع الكهربا.',
    },
  ],
};

export const CHAPTERS: ChapterMeta[] = [
  {
    id: 'core-cia',
    number: 1,
    titleEn: 'Core Security & CIA Triad',
    titleAr: 'أساسيات الأمن ومثلث الـ CIA',
    summaryEn: 'Secured network fundamentals, Confidentiality/Integrity/Availability, key characteristics, motivations, compliance, and least privilege.',
    summaryAr: 'يعني إيه شبكة متأمّنة، التلات أركان (السرية والسلامة والإتاحة)، الخمس خصائص، ليه الناس بتأمّن نفسها، الامتثال، ومبدأ أقل صلاحية.',
  },
  {
    id: 'threats-attacks',
    number: 2,
    titleEn: 'Threats, Attacks & Spoofing',
    titleAr: 'التهديدات والهجمات والتزوير',
    summaryEn: 'Assets, threats, vulnerabilities, exploits, DoS/DDoS, rate limiting, MitM, phishing, ransomware, and IP/ARP/DNS/Email spoofing.',
    summaryAr: 'الفرق بين الأصل والتهديد والثغرة والاستغلال، هجمات DoS وDDoS وتحديد المعدل، رجل في النص، الفيشينج، الفدية، وأنواع التزوير الـ 4.',
  },
  {
    id: 'scanning-risk',
    number: 3,
    titleEn: 'Scanning, Tools & Risk Assessment',
    titleAr: 'الفحص والأدوات وحساب المخاطر',
    summaryEn: 'Nmap, Nessus, Wireshark, common ports (22, 80, 445), authorization rules, CVSS context, risk matrix, and the 6-step workflow.',
    summaryAr: 'أدوات Nmap وNessus وWireshark، أهم البورتات (22 و80 و445)، قواعد الإذن قبل الفحص، مصفوفة المخاطر، والـ 6 خطوات.',
  },
  {
    id: 'defense-physical-gov',
    number: 4,
    titleEn: 'Defense in Depth, Physical & Governance',
    titleAr: 'الدفاع المتعمق والأمن الفيزيائي والإدارة',
    summaryEn: 'Three defense layers, physical zones (1–3), mantraps & UPS, Policy/Standard/Procedure/Guideline hierarchy, awareness, and offboarding.',
    summaryAr: 'طبقات الدفاع الـ 3، المناطق الفيزيائية (1 لـ 3)، المانتراب والـ UPS، هرم الورق الإداري، التدريب، ودورة حياة الموظف.',
  },
  {
    id: 'architecture-defenses',
    number: 5,
    titleEn: 'Network Architecture & Technical Defenses',
    titleAr: 'معمارية الشبكة والدفاعات التقنية',
    summaryEn: 'Firewalls, IDS vs IPS, EDR, segmentation, DMZ, VLANs, NAC, SIEM, patching, immutable backups, and case analysis.',
    summaryAr: 'الفايروول، الفرق بين IDS وIPS، تقسيم الشبكة، الـ DMZ والـ VLANs، الـ NAC والـ SIEM، التحديثات، والباك أب المعزول.',
  },
];

export const CHEAT_SHEET_SUMMARY = {
  tfRules: [
    {
      ruleEn: 'Rule 1 — Absolute trap words (8 out of 8 are FALSE)',
      ruleAr: 'القاعدة الأولى: كلمات الفخ (أول ما تشوفها حط FALSE علطول — 8 من 8 غلط)',
      items: [
        { word: 'automatically', q: 'Q19, Q25, Q35', fixAr: 'Q19: الـ IPS هو اللي بيبلوك تلقائي • Q25: البورت المفتوح مجرد ملاحظة • Q35: الثغرة مجرد ضعف' },
        { word: 'all [accepted]', q: 'Q29', fixAr: 'الحد 5 طلبات بس (يعني R1–R5 بس اللي بيتقبلوا)' },
        { word: 'alone', q: 'Q36', fixAr: 'رقم الـ CVSS لوحده مش كفاية — لازم نبص على وضع السيرفر وأهميته' },
        { word: 'never', q: 'Q37', fixAr: 'مفيش أداة عمرها ما تغلط — لازم مراجعة بشرية' },
        { word: 'definitive proof', q: 'Q41', fixAr: 'زيادة الترافيك مجرد مؤشر (شوف الأول ده طبيعي ولا لأ)' },
        { word: 'fully immune', q: 'Q48', fixAr: 'الباك أب الأونلاين مش محصّن — لازم يبقى Offline أو Immutable' },
      ],
    },
    {
      ruleEn: 'Rule 2 — Swapped term pairs (9 remaining FALSE)',
      ruleAr: 'القاعدة التانية: تبديل المصطلحات (الـ 9 أسئلة الباقيين الغلط)',
      items: [
        { word: 'C = Connectivity', q: 'Q02', fixAr: 'حرف C معناه السرية (Confidentiality) مش التوصيل' },
        { word: 'Threat = weakness', q: 'Q09', fixAr: 'نقطة الضعف اسمها Vulnerability مش Threat' },
        { word: 'DoS → Confidentiality', q: 'Q11', fixAr: 'الهجوم ده بيضرب الإتاحة (Availability) مش السرية' },
        { word: 'Locks/CCTV = Technical', q: 'Q14', fixAr: 'الأقفال والكاميرات حاجات فيزيائية (Physical) مش تقنية' },
        { word: 'Server room in Zone 1', q: 'Q17', fixAr: 'غرفة السيرفرات بتبقى في Zone 3 (المحظورة)' },
        { word: 'DNS → sender email', q: 'Q32', fixAr: 'تزوير الإيميل اسمه Email spoofing مش DNS' },
        { word: 'Volumetric → memory', q: 'Q40', fixAr: 'الهجوم الحجمي بيخلص سرعة الخط (Bandwidth) مش الرامات' },
        { word: 'Procedure/Policy swapped', q: 'Q44', fixAr: 'شقلبهم: Policy = نية الإدارة • Procedure = خطوات الشغل' },
        { word: 'Impact before Assets', q: 'Q49', fixAr: 'لازم نحدد الأصول (Assets) الأول في خطوة 1' },
      ],
    },
  ],
  quickFacts: [
    { labelEn: 'Ports', labelAr: 'البورتات المهمة', value: '22 = SSH  ·  80 = HTTP  ·  443 = HTTPS  ·  445 = SMB' },
    { labelEn: 'Physical Zones', labelAr: 'المناطق الفيزيائية', value: 'Zone 1 = Public (Lobby)  ·  Zone 2 = Controlled (Offices)  ·  Zone 3 = Restricted (Server Room)' },
    { labelEn: 'Admin Hierarchy', labelAr: 'الهرم الإداري', value: 'Policy → Standard → Procedure → Guideline' },
    { labelEn: '3 Defense Layers', labelAr: 'طبقات الدفاع الـ 3', value: 'Physical (Locks, CCTV, Mantrap) · Administrative (Policy, Training, Offboarding) · Technical (Firewall, IDS/IPS, NAC, SIEM)' },
    { labelEn: 'IDS vs IPS', labelAr: 'الفرق بين IDS و IPS', value: 'IDS = Passive alerts only  ·  IPS = Inline automated blocking' },
    { labelEn: '4 Spoofing Types', labelAr: 'أنواع التزوير الـ 4', value: 'IP (source IP) · ARP (IP-to-MAC) · DNS (domain-to-IP) · Email (SPF/DKIM/DMARC)' },
    { labelEn: 'Nmap & Risk', labelAr: 'الـ Nmap والمخاطر', value: '-sn = host discovery without port scan · Score = L × I (3×2=6 High, 3×3=9 High)' },
  ],
};
