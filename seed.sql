-- Sample data for Psychology Events App
-- Insert sample events

INSERT OR IGNORE INTO events (
  title, description, event_type, event_date, end_date, location, organizer, 
  contact_email, contact_phone, website_url, participation_requirements, 
  registration_deadline, fees, max_participants, category
) VALUES 
(
  'المؤتمر الدولي لعلم النفس المعرفي 2025',
  'مؤتمر دولي يناقش أحدث التطورات في علم النفس المعرفي والعمليات العقلية العليا، مع مشاركة باحثين من جامعات عربية وعالمية رائدة.',
  'conference',
  '2025-03-15',
  '2025-03-17',
  'جامعة الملك سعود - الرياض، المملكة العربية السعودية',
  'الجمعية السعودية لعلم النفس',
  'info@cogpsych2025.sa',
  '+966112345678',
  'https://cogpsych2025.sa',
  'حاصل على درجة البكالوريوس في علم النفس أو التخصصات ذات الصلة. إرسال ملخص البحث قبل الموعد المحدد.',
  '2025-02-15',
  'الباحثون: 500 ريال، الطلاب: 200 ريال',
  300,
  'cognitive'
),
(
  'ورشة عمل العلاج النفسي للأطفال',
  'ورشة تدريبية متخصصة في تقنيات العلاج النفسي الحديثة للأطفال والمراهقين، تتضمن التدريب العملي والحالات الإكلينيكية.',
  'workshop',
  '2025-01-20',
  '2025-01-22',
  'مركز الإرشاد النفسي - جامعة الإمارات العربية المتحدة',
  'د. فاطمة العلي',
  'fatima.ali@uaeu.ac.ae',
  '+971234567890',
  'https://psychology.uaeu.ac.ae/workshop',
  'أخصائي نفسي مرخص أو طالب ماجستير في علم النفس الإكلينيكي',
  '2025-01-10',
  '800 درهم إماراتي',
  50,
  'clinical'
),
(
  'ندوة علم نفس التربوي في العصر الرقمي',
  'ندوة علمية تناقش تحديات وفرص علم النفس التربوي في عصر التكنولوجيا الرقمية والتعلم الإلكتروني.',
  'seminar',
  '2025-02-10',
  NULL,
  'جامعة القاهرة - كلية الآداب - قسم علم النفس',
  'جمعية علم النفس التربوي المصرية',
  'contact@edupsych.org.eg',
  '+20223456789',
  'https://edupsych.org.eg/seminar2025',
  'مفتوح لجميع المهتمين بعلم النفس التربوي',
  '2025-02-05',
  'مجانية',
  200,
  'educational'
),
(
  'المؤتمر العربي لعلم النفس الاجتماعي',
  'مؤتمر إقليمي يجمع باحثين من الدول العربية لمناقشة القضايا النفسية الاجتماعية المعاصرة في المجتمعات العربية.',
  'conference',
  '2025-04-05',
  '2025-04-07',
  'الجامعة الأردنية - عمان، الأردن',
  'الاتحاد العربي لعلم النفس',
  'info@arabpsychology.org',
  '+962612345678',
  'https://arabpsychology.org/conference2025',
  'حملة الدكتوراه أو الماجستير في علم النفس مع خبرة بحثية',
  '2025-03-01',
  '300 دولار أمريكي للأعضاء، 400 للغير أعضاء',
  250,
  'social'
);

-- Insert sample subscribers
INSERT OR IGNORE INTO subscribers (
  email, name, affiliation, specialization, phone, preferred_categories
) VALUES 
(
  'ahmed.hassan@psy.edu',
  'د. أحمد حسن',
  'جامعة الأزهر - قسم علم النفس',
  'علم النفس المعرفي',
  '+201234567890',
  '["cognitive", "experimental"]'
),
(
  'sara.mohamed@clinic.com',
  'سارة محمد',
  'مركز العلاج النفسي المتقدم',
  'علم النفس الإكلينيكي',
  '+966501234567',
  '["clinical", "developmental"]'
),
(
  'khalid.ali@university.ae',
  'د. خالد علي',
  'جامعة الإمارات العربية المتحدة',
  'علم النفس التربوي',
  '+971501234567',
  '["educational", "developmental"]'
),
(
  'fatima.ibrahim@research.org',
  'فاطمة إبراهيم',
  'مركز البحوث النفسية والاجتماعية',
  'علم النفس الاجتماعي',
  '+20101234567',
  '["social", "general"]'
);

-- Insert sample registrations
INSERT OR IGNORE INTO event_registrations (event_id, subscriber_id, notes) VALUES 
(1, 1, 'مهتم بتقديم ورقة بحثية حول الذاكرة العاملة'),
(1, 2, 'مشاركة كحضور'),
(2, 2, 'خبرة 5 سنوات في العلاج النفسي للأطفال'),
(3, 3, 'باحث في تقنيات التعلم الرقمي'),
(4, 4, 'متخصص في قضايا المجتمع العربي');

-- Update participant counts
UPDATE events SET current_participants = (
  SELECT COUNT(*) FROM event_registrations WHERE event_id = events.id
);