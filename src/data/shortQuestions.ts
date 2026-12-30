import type { ShortAnswerQuestion } from '../types';

export const SHORT_QUESTIONS: ShortAnswerQuestion[] = [
  {
    id: 'SA-Q1',
    sourceLabel: 'Q1',
    type: 'short',
    chapterId: 'core-cia',
    tag: '[Define]',
    questionEn: 'Define a Secured Network and list its three core pillars (CIA Triad).',
    questionAr: 'عرّف الشبكة المؤمّنة واذكر أركانها التلاتة (مثلث CIA).',
    modelAnswerEn:
      'A secured network is an interconnected system of computers, servers, and devices that uses advanced security measures to protect data, users, and infrastructure from unauthorized access, theft, or damage.\nIts three core pillars are Confidentiality (preventing unauthorized disclosure), Integrity (preventing unauthorized alteration), and Availability (ensuring timely access for authorized users).',
    modelAnswerAr:
      'ببساطة، الشبكة المتأمّنة هي مجموعة أجهزة وسيرفرات متوصلة ببعض وعليها حماية قوية عشان تحمي الداتا والناس من إن حد يدخلها من غير إذن أو يسرقها أو يبوّظها.\nوالـ 3 أركان بتوعها:\n• السرية (Confidentiality): محدش يشوف الداتا غير أصحابها.\n• السلامة (Integrity): محدش يلعب فيها أو يعدّلها.\n• الإتاحة (Availability): الخدمة تفضل شغالة للي محتاجها.',
    filteredAnswerEn:
      'Secured Network: Connected systems protected against unauthorized access, theft, or damage.\nCIA Triad: Confidentiality (prevent leak) · Integrity (prevent change) · Availability (keep accessible).',
    explanationEn: 'Combines the formal definition of a secured network with all three pillars of the CIA triad.',
    explanationAr: 'السؤال عايز سطر تعريف الشبكة المتأمّنة + التلات أركان بتوع الـ CIA باختصار.',
    memoryHookAr: 'احفظ سطر التعريف + 3 كلمات CIA: سرية leak، عدم تغيير change، إتاحة access.',
  },
  {
    id: 'SA-Q2',
    sourceLabel: 'Q2',
    type: 'short',
    chapterId: 'core-cia',
    tag: '[Draw a Diagram]',
    diagramId: 'cia-triad',
    questionEn: 'Draw a labeled diagram illustrating the CIA Triad and briefly state what each pillar protects.',
    questionAr: 'ارسم مثلث الحماية CIA واكتب كل ركن بيحمي إيه باختصار.',
    modelAnswerEn:
      'The CIA Triad illustrates the three interdependent pillars of data and network security:\n• Confidentiality: Prevent unauthorized disclosure (Encryption, MFA, Access Control).\n• Integrity: Prevent unauthorized alteration (Hashing, Checksums, Controls).\n• Availability: Keep services accessible (Backups, Redundancy, DDoS Defense).',
    modelAnswerAr:
      'ارسم مثلث واكتب جواه Data & Network Security، وعلى التلات أركان:\n• Confidentiality (فوق): بتمنع تسريب الداتا (تشفير، MFA، تحكم في الدخول).\n• Integrity (تحت شمال): بتمنع التعديل في الداتا (Hashing و Checksums).\n• Availability (تحت يمين): بتخلي الخدمة شغالة (باك أب، تكرار، حماية من DDoS).',
    filteredAnswerEn:
      '3 Pillars around Data & Network Security:\n• Confidentiality → stop leaks (Encryption, MFA, Access Control).\n• Integrity → stop tampering (Hashing, Checksums).\n• Availability → keep access (Backups, Redundancy, DDoS Defense).',
    explanationEn: 'Includes the CIA Triad triangle diagram with controls supporting each pillar around Data & Network Security.',
    explanationAr: 'لازم ترسم المثلث بالبيانات بتاعته وتكتب مثالين حماية لكل ركن.',
    memoryHookAr: 'ارسم مثلث جواه Data & Network Security، وفوق Confidentiality وتحت Integrity وAvailability.',
  },
  {
    id: 'SA-Q3',
    sourceLabel: 'Q3',
    type: 'short',
    chapterId: 'core-cia',
    tag: '[Explain]',
    questionEn: 'Explain the five key characteristics of a secured network.',
    questionAr: 'اشرح الخمس خصائص الأساسية لأي شبكة متأمّنة.',
    modelAnswerEn:
      '1. Controlled Access (passwords, MFA, IAM).\n2. Encrypted Data (HTTPS, VPNs).\n3. Monitored Traffic (Firewalls, IDS/IPS).\n4. Segmented Architecture (isolated zones to prevent lateral movement).\n5. Up-to-Date Defenses (regular software, OS, and firmware patching).',
    modelAnswerAr:
      'أي شبكة قوية فيها 5 حاجات:\n1. تحكم في الدخول (باسوردات، MFA، IAM).\n2. تشفير للداتا (HTTPS وVPN).\n3. مراقبة للترافيك (فايروول وIDS/IPS).\n4. تقسيم الشبكة (عشان الهاكر ما يتنقلش بحريته لو دخل جزء).\n5. تحديثات أول بأول (تقفيل الثغرات في البرامج والأنظمة).',
    filteredAnswerEn:
      '1. Controlled Access (passwords, MFA, IAM) | 2. Encrypted Data (HTTPS, VPN) | 3. Monitored Traffic (Firewall, IDS/IPS) | 4. Segmented Zones (stop lateral move) | 5. Patching (OS/apps).',
    explanationEn: 'Five foundational security characteristics covering access, encryption, monitoring, segmentation, and patching.',
    explanationAr: 'احفظ الخمس كلمات المفتاحية دي وادي مثال لكل واحدة.',
    memoryHookAr: '5 حاجات: Access + Encrypt + Monitor + Segment + Patch.',
  },
  {
    id: 'SA-Q4',
    sourceLabel: 'Q4',
    type: 'short',
    chapterId: 'core-cia',
    tag: '[Compare]',
    questionEn: 'Compare the cybersecurity motivations for Governments, Organizations, and Individuals.',
    questionAr: 'قارن ليه الحكومات والشركات والأفراد بيهتموا بالأمن السيبراني.',
    modelAnswerEn:
      '• Governments: Protect national security, critical infrastructure (power/water), and citizen records.\n• Organizations: Protect intellectual property, business continuity, regulatory compliance (GDPR/HIPAA), and reputation.\n• Individuals: Protect personal privacy, financial accounts, and device integrity.',
    modelAnswerAr:
      'كل جهة بتحمي اللي يهمها:\n• الحكومات: أمن قومي، محطات كهربا وميه، وبيانات المواطنين.\n• الشركات: أفكارها وشغلها (IP)، استمرارية الشغل، الالتزام بالقوانين (GDPR/HIPAA)، والسمعة.\n• الأفراد: خصوصيتهم، حساباتهم في البنك، وأجهزتهم.',
    filteredAnswerEn:
      '• Governments: National security, power/water grids, citizen data.\n• Organizations: IP, continuity, compliance (GDPR/HIPAA), reputation.\n• Individuals: Privacy, bank accounts, device safety.',
    explanationEn: 'Contrasts public-sector national priorities, enterprise business/compliance goals, and personal privacy/finance.',
    explanationAr: 'فرّق بين هدف الحكومة، هدف الشركة، وهدف الشخص العادي.',
    memoryHookAr: 'حكومة: أمن قومي وكهربا وميه • شركة: ملكية فكرية وGDPR وسمعة • فرد: خصوصية وفلوس وجهاز.',
  },
  {
    id: 'SA-Q5',
    sourceLabel: 'Q5',
    type: 'short',
    chapterId: 'threats-attacks',
    tag: '[Differentiate]',
    questionEn: 'Differentiate between a Threat, a Vulnerability, an Exploit, and Risk.',
    questionAr: 'إيه الفرق بين Threat و Vulnerability و Exploit و Risk؟',
    modelAnswerEn:
      '• Threat: Potential event or actor that could cause harm (e.g., ransomware).\n• Vulnerability: Weakness in a system (e.g., unpatched VPN).\n• Exploit: Technique that takes advantage of a vulnerability.\n• Risk: Potential harm combining likelihood and impact.',
    modelAnswerAr:
      'الـ 4 كلمات دول ورا بعض:\n• Threat (تهديد): الخطر أو الهاكر اللي ممكن يأذيك (زي فيروس الفدية).\n• Vulnerability (ثغرة): نقطة الضعف في السيستم بتاعك (زي برنامج مش محدّث).\n• Exploit (استغلال): الطريقة أو الكود اللي الهاكر بيستغل بيه نقطة الضعف.\n• Risk (مخاطر): الضرر المتوقع (الاحتمال × الأثر).',
    filteredAnswerEn:
      'Threat: Danger/attacker (e.g., ransomware) | Vulnerability: System weakness (e.g., unpatched VPN) | Exploit: Method/code using the weakness | Risk: Likelihood × Impact.',
    explanationEn: 'Establishes the causal chain from weakness to attack method to combined business risk.',
    explanationAr: 'افهمهم كسلسلة: فيه تهديد، عندك ثغرة، استغلها بـ exploit، ده يعملك risk.',
    memoryHookAr: 'Threat خطر • Vulnerability ضعف • Exploit طريقة الاختراق • Risk = احتمال × ضرر.',
  },
  {
    id: 'SA-Q6',
    sourceLabel: 'Q6',
    type: 'short',
    chapterId: 'threats-attacks',
    tag: '[Draw a Diagram]',
    diagramId: 'mitm-flow',
    questionEn: 'Draw a conceptual diagram showing a Man-in-the-Middle (MitM) communication path.',
    questionAr: 'ارسم مخطط يوضح مسار هجوم رجل في المنتصف (MitM) وطرق الحماية منه.',
    modelAnswerEn:
      'Flow: Client (Authorized User) <-> Attacker (MitM: Intercepts, Reads, or Alters) <-> Server (Protected Resource).\nDefense / Protection: Authenticated Encryption (HTTPS / TLS) • Certificate Validation • Secure Wi-Fi • ARP Monitoring protect both confidentiality and integrity.',
    modelAnswerAr:
      'المسار: Client (المستخدم) <-> Attacker (الهاكر قاعد في النص بيقرا أو يعدّل) <-> Server (السيرفر).\nالحماية تحتهم: تشفير HTTPS/TLS • التأكد من الشهادات • واي فاي آمن • مراقبة الـ ARP.',
    filteredAnswerEn:
      'Path: Client <-> Attacker (reads/alters) <-> Server.\nDefenses: HTTPS/TLS, Certificate Validation, Secure Wi-Fi, ARP Monitoring.',
    explanationEn: 'Shows the attacker sitting between client and server, alongside the 4 defensive controls that mitigate MitM.',
    explanationAr: 'ارسم التلات مربعات جنب بعض وتحتهم شريط طرق الحماية الأربعة.',
    memoryHookAr: 'مربعين على الأطراف Client وServer وفي النص مربع أحمر Attacker وتحتهم HTTPS/TLS.',
    sourceNote: 'Note: The original PDF image had a reversed parenthesis typo "ATTACKER (MitM(". The interactive vector diagram corrects it cleanly.',
  },
  {
    id: 'SA-Q7',
    sourceLabel: 'Q7',
    type: 'short',
    chapterId: 'threats-attacks',
    tag: '[Compare]',
    questionEn: 'Compare DoS and DDoS attacks in terms of source, impact, and mitigation.',
    questionAr: 'قارن بين DoS و DDoS من حيث المصدر، التأثير، وإزاي نحمي نفسنا.',
    modelAnswerEn:
      'DoS originates from a single source/system, while DDoS originates from many distributed devices (botnets). DDoS creates much larger combined load and cannot be stopped by blocking one IP.\nMitigation includes rate limiting, upstream filtering, traffic scrubbing, and ISP/cloud support.',
    modelAnswerAr:
      '• المصدر: الـ DoS من جهاز واحد، إنما الـ DDoS من أجهزة كتير جداً متوزعة (Botnets).\n• التأثير: الـ DDoS ضغطه ضخم أوي ومش هيتحل بإنك تعمل بلوك لـ IP واحد.\n• الحل والحماية: Rate limiting، تصفية قبل ما الترافيك يوصلك، تنظيف الترافيك (Scrubbing)، ودعم من شركة النت أو الكلاود.',
    filteredAnswerEn:
      'Source: DoS = 1 source | DDoS = many botnets.\nImpact: DDoS sends huge load (1 IP block fails).\nMitigation: Rate limiting, upstream filtering, scrubbing, ISP/cloud protection.',
    explanationEn: 'Distinguishes single-source vs. distributed attacks across source, scale, and mitigation layers.',
    explanationAr: 'المقارنة دايماً في 3 نقط: المصدر، التأثير، وطرق الحماية.',
    memoryHookAr: 'DoS من جهاز واحد vs DDoS من أجهزة كتير Botnets — الحماية: Rate limit + Scrubbing + ISP.',
  },
  {
    id: 'SA-Q8',
    sourceLabel: 'Q8',
    type: 'short',
    chapterId: 'threats-attacks',
    tag: '[Explain]',
    questionEn: 'Explain the four common types of Identity Spoofing covered in the course.',
    questionAr: 'اشرح الـ 4 أنواع بتوع تزوير الهوية (Spoofing) اللي في المنهج.',
    modelAnswerEn:
      '1. IP Spoofing: Falsifying source IP in packets.\n2. ARP Spoofing: Falsifying IP-to-MAC mapping on a local network.\n3. DNS Spoofing: Returning false name-to-address responses.\n4. Email Spoofing: Forging a sender’s identity or domain.',
    modelAnswerAr:
      '1. IP Spoofing: تزييف رقم الـ IP بتاع الراسل في الباكيتس.\n2. ARP Spoofing: تزييف ربط الـ IP بـ MAC جوه الشبكة المحلية.\n3. DNS Spoofing: ترجيع IP غلط لاسم موقع.\n4. Email Spoofing: انتحال إيميل أو دومين اللي باعت الرسالة.',
    filteredAnswerEn:
      '1. IP: Fake source IP | 2. ARP: Fake IP-to-MAC on LAN | 3. DNS: Fake domain-to-IP reply | 4. Email: Fake sender address/domain.',
    explanationEn: 'Covers all four spoofing techniques across Layer 2, Layer 3, application naming, and email.',
    explanationAr: 'أربع أنواع تزوير، كل واحد بسطر واحد واضح ومباشر.',
    memoryHookAr: '4 تزويرات: IP رقم المرسل • ARP ربط MAC • DNS موقع لـ IP • Email عنوان المرسل.',
  },
  {
    id: 'SA-Q9',
    sourceLabel: 'Q9',
    type: 'short',
    chapterId: 'scanning-risk',
    tag: '[Explain]',
    questionEn: 'Explain why an open port discovered during an Nmap scan is not automatically a vulnerability.',
    questionAr: 'اشرح ليه البورت المفتوح اللي بيظهر في Nmap مش معناه تلقائي إن فيه ثغرة.',
    modelAnswerEn:
      'An open port simply indicates a listening service (observation). It may be legitimate and required for the system’s function (such as HTTPS on port 443).\nCalling it a vulnerability requires further evidence—such as an outdated version, weak configuration, or unnecessary exposure.',
    modelAnswerAr:
      'لأن البورت المفتوح مجرد ملاحظة إن فيه خدمة شغالة وبتستقبل طلبات، وممكن تكون خدمة طبيعية ومطلوبة أصلاً زي HTTPS على بورت 443.\nعشان تقول إنها ثغرة لازم دليل زيادة، زي إن النسخة قديمة أو الإعدادات ضعيفة أو الخدمة ملهاش لازمة تبقى مفتوحة.',
    filteredAnswerEn:
      'Open port = just a running service (observation), maybe needed (like HTTPS 443). Needs proof to be a flaw: outdated software, weak config, or unneeded exposure.',
    explanationEn: 'Separates passive observation (service running) from confirmed risk (evidence of flaw/misconfiguration).',
    explanationAr: 'فرّق بين "خدمة شغالة" و"ثغرة مؤكدة بدليل".',
    memoryHookAr: 'البورت المفتوح معناه خدمة شغالة وبس زي HTTPS 443؛ الثغرة لازم برنامج قديم أو إعداد ضعيف.',
  },
  {
    id: 'SA-Q10',
    sourceLabel: 'Q10',
    type: 'short',
    chapterId: 'scanning-risk',
    tag: '[List]',
    questionEn: 'List five mandatory rules for safe and authorized network scanning.',
    questionAr: 'اكتب 5 قواعد إجبارية عشان تعمل فحص شبكات آمن وبإذن.',
    modelAnswerEn:
      '1. Obtain written authorization.\n2. Define exact target IP ranges and scope.\n3. Agree on approved timing and scan intensity.\n4. Start with low-impact discovery and document command/timestamp/output.\n5. Protect reports and rescan after remediation.',
    modelAnswerAr:
      '1. خد إذن مكتوب الأول.\n2. حدد بالظبط رينج الـ IPs ونطاق الشغل.\n3. اتفق على الميعاد وقوة الفحص.\n4. ابدأ بفحص خفيف وسجّل الأمر والوقت والنتايج.\n5. احمي التقارير وارجع افحص تاني بعد التصليح.',
    filteredAnswerEn:
      '1. Written authorization | 2. Defined IP scope | 3. Approved time & speed | 4. Low-impact start & log everything | 5. Protect reports & rescan after fix.',
    explanationEn: 'Enforces legal authorization, scoping, low-impact execution, documentation, and post-fix validation.',
    explanationAr: 'دي خطوات الشغل المحترف عشان الفحص ما يوقعش الشبكة ولا يورطك قانونياً.',
    memoryHookAr: '5 قواعد: إذن مكتوب • تحديد IP • ميعاد وسرعة • ابدأ خفيف وسجّل • احمي التقرير وافحص تاني.',
  },
  {
    id: 'SA-Q11',
    sourceLabel: 'Q11',
    type: 'short',
    chapterId: 'scanning-risk',
    tag: '[Calculate]',
    questionEn: 'Using the qualitative risk matrix (Score = L × I), calculate and classify: (A) L=3, I=2; (B) L=2, I=3; (C) L=3, I=3.',
    questionAr: 'باستخدام معادلة الخطر (Score = L × I)، احسب وصنّف الحالات التلاتة.',
    modelAnswerEn:
      '• Case A: L=3 × I=2 = 6 -> High Risk (Urgent mitigation: patching, VLANs, MFA).\n• Case B: L=2 × I=3 = 6 -> High Risk (Urgent mitigation: patching, VLANs, MFA).\n• Case C: L=3 × I=3 = 9 -> High Risk (Top priority; immediate mitigation).\nSummary: All three cases fall within the High Risk band (6–9) and require urgent mitigation.',
    modelAnswerAr:
      '• حالة A: 3 × 2 = 6 -> خطر عالي (لازم حل عاجل زي باتشات وVLANs وMFA).\n• حالة B: 2 × 3 = 6 -> خطر عالي (نفس الكلام، حل عاجل).\n• حالة C: 3 × 3 = 9 -> خطر عالي (أولوية أولى ولازم يتعالج فوراً).\nالخلاصة: التلاتة في منطقة الخطر العالي (من 6 لـ 9).',
    filteredAnswerEn:
      'Case A (3×2=6) & Case B (2×3=6): High Risk → Urgent fix (patching, VLANs, MFA).\nCase C (3×3=9): High Risk → Top priority, fix immediately.',
    explanationEn: 'All three multiplied scores lie in the 6–9 High Risk band, with C (9) taking top priority.',
    explanationAr: 'الضرب بسيط، بس ما تنساش تكتب إن التلاتة High Risk وC هي الأولوية الأولى.',
    memoryHookAr: 'اضرب L × I: 3×2=6 و 2×3=6 و 3×3=9 — التلاتة High Risk (6–9) ومحتاجين حل عاجل.',
    sourceNote: 'The prompt does not print the full threshold table inline; the model answer uses High Risk band = 6–9.',
  },
  {
    id: 'SA-Q12',
    sourceLabel: 'Q12',
    type: 'short',
    chapterId: 'scanning-risk',
    tag: '[Draw a Diagram]',
    diagramId: 'risk-workflow',
    questionEn: 'Draw the 6-step practical Risk Assessment workflow.',
    questionAr: 'ارسم دورة تقييم المخاطر المكونة من 6 خطوات بالترتيب.',
    modelAnswerEn:
      '1. Identify Assets & Owners -> 2. Identify Threat Events -> 3. Find Weaknesses & Exposure -> 4. Estimate Likelihood -> 5. Estimate Impact -> 6. Rate, Treat, Document & Reassess.\nRisk Responses: Mitigate • Avoid • Transfer / Share • Formally Accept — continuously reassessed in a cycle.',
    modelAnswerAr:
      '1. حدد الأصول وملاكها -> 2. حدد التهديدات -> 3. طلع نقط الضعف والتعرض -> 4. قدّر الاحتمال -> 5. قدّر الأثر -> 6. قيّم وعالج ووثّق وعيد التقييم.\nالـ 4 طرق للتعامل مع الخطر: تخفيف (Mitigate) • تجنب (Avoid) • نقل/تأمين (Transfer) • قبول رسمي (Accept).',
    filteredAnswerEn:
      '6 Steps: 1. Assets & Owners → 2. Threats → 3. Weaknesses → 4. Likelihood → 5. Impact → 6. Rate, Treat, Document & Reassess.\n4 Responses: Mitigate • Avoid • Transfer • Accept.',
    explanationEn: 'Sequential 6-step assessment loop paired with the 4 standard risk treatment options.',
    explanationAr: 'الترتيب هنا مهم جداً خصوصاً إن خطوة 1 هي الأصول (Assets).',
    memoryHookAr: '6 خطوات: 1. أصول 2. تهديدات 3. ضعف 4. احتمال 5. ضرر 6. تقييم وعلاج (Mitigate/Avoid/Transfer/Accept).',
  },
  {
    id: 'SA-Q13',
    sourceLabel: 'Q13',
    type: 'short',
    chapterId: 'defense-physical-gov',
    tag: '[Explain]',
    questionEn: 'Explain the philosophy of Defense in Depth and name its three layers.',
    questionAr: 'اشرح فكرة الدفاع المتعمق (Defense in Depth) وسمّي طبقاته التلاتة.',
    modelAnswerEn:
      'Defense in Depth assumes no single control is perfect. By deploying multiple independent layers—Physical, Administrative, and Technical—a failure or bypass in one layer is still prevented, detected, or limited by the others.',
    modelAnswerAr:
      'الفكرة ببساطة إن مفيش حاجز حماية واحد كامل 100%. فبنحط كذا طبقة مستقلة ورا بعض: فيزيائية (Physical)، إدارية (Administrative)، وتقنية (Technical). لو واحدة فشلت أو اتعدت، الباقي يوقف الهجوم أو يقلل خسارته.',
    filteredAnswerEn:
      'Idea: No single control is perfect, so use 3 independent layers (Physical, Administrative, Technical). If one layer fails, the others stop or limit the attack.',
    explanationEn: 'Layered resilience ensures redundancy against failure or bypass of any single control.',
    explanationAr: 'زي الأبواب الكتير ورا بعض — لو واحد اتفتح، التاني يوقف الحرامي.',
    memoryHookAr: 'مفيش حاجز واحد كامل، فنحط 3 طبقات ورا بعض Physical + Administrative + Technical.',
  },
  {
    id: 'SA-Q14',
    sourceLabel: 'Q14',
    type: 'short',
    chapterId: 'defense-physical-gov',
    tag: '[Classify]',
    questionEn: 'Classify the following controls into Physical, Administrative, or Technical: CCTV, Security Policy, NAC, Mantrap, Offboarding, SIEM.',
    questionAr: 'صنّف الحاجات دي لفيزيائي أو إداري أو تقني: CCTV، Security Policy، NAC، Mantrap، Offboarding، SIEM.',
    modelAnswerEn:
      '• Physical: CCTV, Mantrap.\n• Administrative: Security Policy, Offboarding.\n• Technical: NAC, SIEM.',
    modelAnswerAr:
      '• فيزيائي (حاجات مادية): CCTV و Mantrap.\n• إداري (ورق وبشر): Security Policy و Offboarding.\n• تقني (أجهزة وبرامج): NAC و SIEM.',
    filteredAnswerEn:
      'Physical: CCTV, Mantrap | Administrative: Security Policy, Offboarding | Technical: NAC, SIEM.',
    explanationEn: 'Maps each tangible, governance/HR, and software/network control to its correct layer.',
    explanationAr: 'سؤال سهل ومضمون: الملموس فيزيائي، الورق إداري، السوفتوير تقني.',
    memoryHookAr: 'فيزيائي ملموس: CCTV, Mantrap • إداري: Policy, Offboarding • تقني: NAC, SIEM.',
  },
  {
    id: 'SA-Q15',
    sourceLabel: 'Q15',
    type: 'short',
    chapterId: 'defense-physical-gov',
    tag: '[Draw a Diagram]',
    diagramId: 'physical-zones',
    questionEn: 'Draw the three Physical Security Zones and give one campus example for each.',
    questionAr: 'ارسم الـ 3 مناطق الأمنية الفيزيائية وأدّي مثال لكل منطقة في الجامعة.',
    modelAnswerEn:
      '• Zone 1 (Public): Building Lobby / Reception — Guard, CCTV, Visitor Sign-In.\n• Zone 2 (Controlled): Staff Offices / Computer Labs — Badge Reader, Turnstile, Escort.\n• Zone 3 (Restricted): Data Center / Server Room — Mantrap, Locked Racks, Biometrics, Fire Suppression, UPS, HVAC, Door Alarm.\nSummary: Controls become progressively stronger as access moves closer to critical assets.',
    modelAnswerAr:
      '• Zone 1 (عامة): اللوبي/الاستقبال — حارس، كاميرات، تسجيل زوار.\n• Zone 2 (متحكم فيها): مكاتب الموظفين والمعامل — كارت دخول وبوابات.\n• Zone 3 (محظورة): السيرفر روم — مانتراب، راكات مقفولة، بصمة، إطفاء حريق، UPS، تكييف وإنذار.\nالخلاصة: كل ما تقرب للسيرفرات كل ما الحماية بتشد.',
    filteredAnswerEn:
      'Zone 1 (Public): Lobby/Reception (Guard, CCTV, Sign-in).\nZone 2 (Controlled): Offices/Labs (Badge, Turnstile, Escort).\nZone 3 (Restricted): Data Center/Server Room (Mantrap, Biometrics, UPS, HVAC, Alarms).',
    explanationEn: 'Nested concentric zones showing escalating physical controls toward critical server rooms.',
    explanationAr: 'ارسم 3 مربعات جوه بعض من بره لجوه وحط مثال الجامعة في كل واحد.',
    memoryHookAr: '3 دوائر جوه بعض: بره Zone 1 Public (Lobby)، جواه Zone 2 Controlled (Labs)، وجوه خالص Zone 3 Restricted (Server Room).',
  },
  {
    id: 'SA-Q16',
    sourceLabel: 'Q16',
    type: 'short',
    chapterId: 'defense-physical-gov',
    tag: '[Draw a Diagram]',
    diagramId: 'doc-hierarchy',
    questionEn: 'Draw the Administrative Document Hierarchy pyramid from highest to lowest level.',
    questionAr: 'ارسم هرم الوثائق الإدارية من فوق لتحت.',
    modelAnswerEn:
      '1. Policy — Management intent (What & why).\n2. Standard — Mandatory minimum requirements.\n3. Procedure — Step-by-step instructions.\n4. Guideline — Recommended good practice.\nOrganizes security governance from broad strategic intent (Policy) down to practical guidance (Guideline).',
    modelAnswerAr:
      'من فوق لتحت:\n1. Policy (السياسة): نية الإدارة.\n2. Standard (المعيار): الحد الأدنى الإجباري.\n3. Procedure (الإجراء): خطوات التنفيذ.\n4. Guideline (الدليل الإرشادي): نصايح مستحبة اختيارية.',
    filteredAnswerEn:
      'Top to Bottom: 1. Policy (intent) → 2. Standard (mandatory rules) → 3. Procedure (step-by-step) → 4. Guideline (recommended advice).',
    explanationEn: 'Four-tier governance pyramid descending from strategic intent to optional recommendations.',
    explanationAr: 'أربع طبقات من الأعلى والأعم لحد النصايح العملية.',
    memoryHookAr: 'هرم 4 أدوار من فوق لتحت: Policy نية → Standard إلزامي → Procedure خطوات → Guideline نصيحة.',
  },
  {
    id: 'SA-Q17',
    sourceLabel: 'Q17',
    type: 'short',
    chapterId: 'defense-physical-gov',
    tag: '[Explain]',
    questionEn: 'Explain the Joiner–Mover–Leaver (HR Security) process and its security purpose.',
    questionAr: 'اشرح عملية Joiner–Mover–Leaver وإيه فايدتها في الأمان.',
    modelAnswerEn:
      'When staff join, change roles, or leave, HR and system owners notify IT. Accounts, badges, tokens, and permissions are provisioned (joiners), adjusted (movers), or promptly revoked (leavers), and devices are recovered.\nPurpose: Preventing excess privileges and orphan accounts.',
    modelAnswerAr:
      'لما موظف يتعيّن (Joiner) أو ينقل قسم تاني (Mover) أو يسيب الشغل (Leaver)، الـ HR بيبلّغ الـ IT عشان يفتح حساب، يعدّل الصلاحيات، أو يلغي كل حاجة فوراً ويستلم الأجهزة.\nالهدف: نمنع الصلاحيات الزيادة والحسابات اليتيمة المفتوحة.',
    filteredAnswerEn:
      'HR notifies IT on join/move/leave → create, update, or revoke accounts/badges/tokens & take back devices.\nGoal: Stop extra privileges and orphan accounts.',
    explanationEn: 'Aligns HR lifecycle transitions directly with IT access provisioning and revocation.',
    explanationAr: 'ربط شغل الـ HR بفتح وتعديل وقفل حسابات الـ IT أول بأول.',
    memoryHookAr: 'HR يبلغ IT لما موظف يدخل أو ينقل أو يمشي عشان يمنع الصلاحيات الزيادة والحسابات اليتيمة.',
  },
  {
    id: 'SA-Q18',
    sourceLabel: 'Q18',
    type: 'short',
    chapterId: 'architecture-defenses',
    tag: '[Draw a Diagram]',
    diagramId: 'segmented-network',
    questionEn: 'Draw a simple segmented network architecture showing Internet, Firewall, DMZ, and Internal VLANs.',
    questionAr: 'ارسم تصميم شبكة مقسمة فيها الإنترنت، الفايروول، الـ DMZ، والـ VLANs الداخلية.',
    modelAnswerEn:
      'Architecture Flow: Internet (Untrusted) -> Edge Router (Boundary) -> Next-Gen Firewall (IDS/IPS + Rules) -> Core Switch (+ NAC 802.1X) -> Internal VLANs (Staff, Student, Server, Guest). DMZ Zone (Public Web & App Servers) connects to Firewall; SIEM/Logs monitor Core Switch; Isolated Backup stays Offline/Immutable.\nKey Rules: Default-Deny between segments • MFA for admins • Centralized SIEM logs • Offline immutable backups.',
    modelAnswerAr:
      'ارسم المسار بالترتيب: الإنترنت -> Edge Router -> NGFW (معاه الـ DMZ تحتيه للسيرفرات العامة) -> Core Switch (عليه NAC و SIEM) -> الـ VLANs الداخلية (موظفين، طلاب، سيرفرات، ضيوف) + باك أب معزول Offline.\nالـ 4 قواعد: المنع الافتراضي بين المناطق • MFA للأدمن • SIEM مركزي • باك أب معزول غير قابل للتعديل.',
    filteredAnswerEn:
      'Flow: Internet → Edge Router → NGFW (+ DMZ) → Core Switch (NAC 802.1X + SIEM) → VLANs (Staff, Student, Server, Guest) + Offline Backup.\n4 Rules: Default-Deny • Admin MFA • Central SIEM • Offline Immutable Backups.',
    explanationEn: 'Full campus segmented design separating untrusted internet, DMZ, internal VLANs, SIEM, and immutable backup.',
    explanationAr: 'مهم تحط الفايروول بين النت والداخل، وتطلع الـ DMZ منه، وتعزل الباك أب عن الكل.',
    memoryHookAr: 'Internet → Edge Router → NGFW (+DMZ) → Core Switch (NAC+SIEM) → VLANs + Offline Backup.',
  },
  {
    id: 'SA-Q19',
    sourceLabel: 'Q19',
    type: 'short',
    chapterId: 'architecture-defenses',
    tag: '[Compare]',
    questionEn: 'Differentiate between Firewalls, IDS, and IPS as technical network defenses.',
    questionAr: 'فرّق بين الفايروول والـ IDS والـ IPS.',
    modelAnswerEn:
      '• Firewalls: Filter traffic at network boundaries based on rules (allow/block).\n• IDS: Passively monitors traffic for attack patterns and alerts administrators.\n• IPS: Sits inline to detect suspicious behavior and automatically block threats.',
    modelAnswerAr:
      '• Firewall: بوابة على حدود الشبكة، بيسمح أو يمنع حسب قواعد (Rules).\n• IDS: مراقب صامت بيبص على الترافيك ويبعت إنذار بس.\n• IPS: قاعد عالخط مباشرة، بيكتشف الهجوم ويمنعه تلقائي.',
    filteredAnswerEn:
      'Firewall: Boundary filter (allow/block by rules) | IDS: Passive monitor + alerts only | IPS: Inline active monitor + auto-blocks threats.',
    explanationEn: 'Contrasts boundary rule filtering, passive alerting, and inline active blocking.',
    explanationAr: 'ثلاث سطور مفيش أسهل منهم — واحد بيفلتر، واحد بينبّه، واحد بيمنع تلقائي.',
    memoryHookAr: 'Firewall فلتر عالباب • IDS مراقب صامت بينبّه فقط • IPS قاعد عالخط يكتشف ويمنع تلقائي.',
  },
  {
    id: 'SA-Q20',
    sourceLabel: 'Q20',
    type: 'short',
    chapterId: 'architecture-defenses',
    tag: '[Analyze]',
    questionEn: 'A university server exposes admin access to the internet without MFA or patches. Identify the risks and propose 4 controls.',
    questionAr: 'سيرفر جامعة فاتح لوحة الأدمن على النت من غير MFA ولا تحديثات. طلع المخاطر واقترح 4 حلول.',
    modelAnswerEn:
      'Risks: Unauthorized admin takeover, ransomware, data breach (L=3, I=3 -> Score=9 High).\nControls: 1. Restrict admin access to VPN/management VLAN. 2. Enable MFA. 3. Apply overdue patches. 4. Monitor logs centrally and maintain isolated tested backups.',
    modelAnswerAr:
      'المخاطر: سرقة حساب الأدمن، فيروس فدية، تسريب داتا (L=3 × I=3 = Score 9 خطر عالي).\n4 حلول عملية:\n1. اقفل لوحة الأدمن عن النت وخليها من VPN أو VLAN إدارة بس.\n2. فعّل الـ MFA.\n3. نزّل التحديثات المتأخرة.\n4. راقب اللوجات بـ SIEM واحتفظ بباك أب معزول ومختبر.',
    filteredAnswerEn:
      'Risks: Admin takeover, ransomware, data breach (L=3, I=3 → Score 9 High).\n4 Controls: 1. VPN/Management VLAN · 2. Enable MFA · 3. Apply patches · 4. Central logs + offline tested backups.',
    explanationEn: 'Capstone analysis combining risk scoring (Score 9 High) with 4 layered technical controls.',
    explanationAr: 'اكتب المخاطر مع رقم 9 من 9 وبعدين رص الـ 4 حلول واضحين.',
    memoryHookAr: 'أدمن مكشوف عالنت من غير MFA وباتش = خطر 9 من 9. الحل: VPN/VLAN + MFA + Patch + Logs & Backup.',
  },
];
