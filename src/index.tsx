import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { renderer } from './renderer'

type Bindings = {
  DB: D1Database;
}

const app = new Hono<{ Bindings: Bindings }>()

// Enable CORS for API routes
app.use('/api/*', cors())

app.use(renderer)

// API Routes for Psychology Events

// Initialize database tables
const initializeDatabase = async (db: D1Database) => {
  try {
    // Create events table
    await db.prepare(`
      CREATE TABLE IF NOT EXISTS events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        event_type TEXT NOT NULL CHECK (event_type IN ('conference', 'seminar', 'workshop', 'symposium', 'meeting')),
        event_date DATE NOT NULL,
        end_date DATE,
        location TEXT NOT NULL,
        organizer TEXT NOT NULL,
        contact_email TEXT NOT NULL,
        contact_phone TEXT,
        website_url TEXT,
        participation_requirements TEXT NOT NULL,
        registration_deadline DATE,
        fees TEXT,
        max_participants INTEGER,
        current_participants INTEGER DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'ongoing', 'completed', 'cancelled')),
        category TEXT NOT NULL CHECK (category IN ('clinical', 'cognitive', 'developmental', 'social', 'educational', 'experimental', 'neuropsychology', 'general')),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `).run();

    // Create subscribers table
    await db.prepare(`
      CREATE TABLE IF NOT EXISTS subscribers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        affiliation TEXT,
        specialization TEXT,
        phone TEXT,
        is_active BOOLEAN DEFAULT TRUE,
        notification_preferences TEXT DEFAULT 'all',
        preferred_categories TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `).run();

    // Insert sample data if tables are empty
    const eventCount = await db.prepare('SELECT COUNT(*) as count FROM events').first();
    if (eventCount && eventCount.count === 0) {
      await db.prepare(`
        INSERT INTO events (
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
        )
      `).run();
    }

  } catch (error) {
    console.error('Database initialization failed:', error);
  }
};

// Get all events
app.get('/api/events', async (c) => {
  try {
    const { env } = c;
    
    if (env.DB) {
      // Initialize database first
      await initializeDatabase(env.DB);
      
      const events = await env.DB.prepare(`
        SELECT 
          id, title, description, event_type, event_date, end_date, 
          location, organizer, contact_email, contact_phone, website_url,
          participation_requirements, registration_deadline, fees, 
          max_participants, current_participants, status, category,
          created_at
        FROM events 
        WHERE status IN ('upcoming', 'ongoing')
        ORDER BY event_date ASC
      `).all();
      
      return c.json({ success: true, events: events.results });
    }
    
    // Fallback data for development
    return c.json({ 
      success: true, 
      events: [
        {
          id: 1,
          title: "المؤتمر الدولي لعلم النفس المعرفي 2025",
          description: "مؤتمر دولي يناقش أحدث التطورات في علم النفس المعرفي",
          event_type: "conference",
          event_date: "2025-03-15",
          location: "جامعة الملك سعود - الرياض",
          organizer: "الجمعية السعودية لعلم النفس",
          category: "cognitive"
        }
      ]
    });
  } catch (error) {
    console.error('API Error:', error);
    return c.json({ success: false, error: 'Failed to fetch events' }, 500);
  }
})

// Get single event
app.get('/api/events/:id', async (c) => {
  try {
    const { env } = c;
    const eventId = c.req.param('id');
    
    if (env.DB) {
      await initializeDatabase(env.DB);
      
      const event = await env.DB.prepare(`
        SELECT * FROM events WHERE id = ?
      `).bind(eventId).first();
      
      if (!event) {
        return c.json({ success: false, error: 'الفعالية غير موجودة' }, 404);
      }
      
      return c.json({ success: true, event });
    }
    
    return c.json({ success: false, error: 'قاعدة البيانات غير متاحة' }, 500);
  } catch (error) {
    return c.json({ success: false, error: 'فشل في تحميل الفعالية' }, 500);
  }
})

// Add new event
app.post('/api/events', async (c) => {
  try {
    const { env } = c;
    const eventData = await c.req.json();
    
    const { 
      title, description, event_type, event_date, end_date, location, 
      organizer, contact_email, contact_phone, website_url, 
      participation_requirements, registration_deadline, fees, 
      max_participants, category 
    } = eventData;
    
    if (!title || !description || !event_date || !location || !organizer || !contact_email || !participation_requirements || !category) {
      return c.json({ 
        success: false, 
        error: 'جميع الحقول المطلوبة يجب أن تكون مملوءة' 
      }, 400);
    }
    
    if (env.DB) {
      await initializeDatabase(env.DB);
      
      const result = await env.DB.prepare(`
        INSERT INTO events (
          title, description, event_type, event_date, end_date, location, 
          organizer, contact_email, contact_phone, website_url, 
          participation_requirements, registration_deadline, fees, 
          max_participants, category, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      `).bind(
        title, description, event_type || 'conference', event_date, end_date || null,
        location, organizer, contact_email, contact_phone || null, website_url || null,
        participation_requirements, registration_deadline || null, fees || null,
        max_participants || null, category
      ).run();
      
      return c.json({ 
        success: true, 
        message: 'تم إضافة الفعالية بنجاح',
        eventId: result.meta.last_row_id 
      });
    }
    
    return c.json({ success: true, message: 'تم حفظ الفعالية (وضع التطوير)' });
  } catch (error) {
    console.error('Add Event Error:', error);
    return c.json({ success: false, error: 'فشل في إضافة الفعالية' }, 500);
  }
})

// Get subscribers
app.get('/api/subscribers', async (c) => {
  try {
    const { env } = c;
    
    if (env.DB) {
      await initializeDatabase(env.DB);
      
      const subscribers = await env.DB.prepare(`
        SELECT id, email, name, affiliation, specialization, preferred_categories, created_at
        FROM subscribers 
        WHERE is_active = 1
        ORDER BY created_at DESC
      `).all();
      
      return c.json({ success: true, subscribers: subscribers.results });
    }
    
    return c.json({ success: false, error: 'قاعدة البيانات غير متاحة' }, 500);
  } catch (error) {
    return c.json({ success: false, error: 'فشل في تحميل المشتركين' }, 500);
  }
})

// Subscribe to notifications
app.post('/api/subscribe', async (c) => {
  try {
    const { env } = c;
    const { email, name, affiliation, specialization, phone, preferred_categories } = await c.req.json();
    
    if (!email || !name) {
      return c.json({ success: false, error: 'البريد الإلكتروني والاسم مطلوبان' }, 400);
    }
    
    if (env.DB) {
      // Initialize database first
      await initializeDatabase(env.DB);
      
      const prefCategoriesStr = preferred_categories ? JSON.stringify(preferred_categories) : '[]';
      
      const result = await env.DB.prepare(`
        INSERT OR REPLACE INTO subscribers 
        (email, name, affiliation, specialization, phone, preferred_categories, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
      `).bind(email, name, affiliation || '', specialization || '', phone || '', prefCategoriesStr).run();
      
      return c.json({ success: true, message: 'تم الاشتراك بنجاح في التنبيهات! ستتلقى إشعارات عن الفعاليات الجديدة.' });
    }
    
    return c.json({ success: true, message: 'تم حفظ معلومات الاشتراك (وضع التطوير)' });
  } catch (error) {
    console.error('Subscription Error:', error);
    return c.json({ success: false, error: 'فشل في الاشتراك، يرجى المحاولة مرة أخرى' }, 500);
  }
})

// Admin page for adding events
app.get('/admin', (c) => {
  return c.render(
    <div class="min-h-screen bg-gray-50">
      <div class="container mx-auto px-4 py-8">
        <div class="max-w-4xl mx-auto">
          <header class="text-center mb-8">
            <h1 class="text-3xl font-bold text-gray-800 mb-4">
              🏛️ لوحة إدارة الفعاليات النفسية
            </h1>
            <div class="flex justify-center space-x-4 mb-6">
              <a href="/" class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600">
                الصفحة الرئيسية
              </a>
              <a href="/stats" class="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600">
                الإحصائيات
              </a>
            </div>
          </header>

          <div class="bg-white rounded-lg shadow-md p-6 mb-8">
            <h2 class="text-2xl font-bold text-gray-800 mb-6">إضافة فعالية جديدة</h2>
            <form id="add-event-form">
              <div class="grid md:grid-cols-2 gap-4 mb-4">
                <input
                  type="text"
                  id="title"
                  placeholder="عنوان الفعالية *"
                  required
                  class="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
                <select
                  id="event_type"
                  required
                  class="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">نوع الفعالية *</option>
                  <option value="conference">مؤتمر</option>
                  <option value="seminar">ندوة</option>
                  <option value="workshop">ورشة عمل</option>
                  <option value="symposium">ملتقى</option>
                  <option value="meeting">لقاء</option>
                </select>
              </div>
              
              <div class="mb-4">
                <textarea
                  id="description"
                  placeholder="وصف الفعالية *"
                  required
                  rows="4"
                  class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                ></textarea>
              </div>

              <div class="grid md:grid-cols-2 gap-4 mb-4">
                <input
                  type="date"
                  id="event_date"
                  placeholder="تاريخ البداية *"
                  required
                  class="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="date"
                  id="end_date"
                  placeholder="تاريخ النهاية (اختياري)"
                  class="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div class="mb-4">
                <input
                  type="text"
                  id="location"
                  placeholder="المكان *"
                  required
                  class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div class="grid md:grid-cols-2 gap-4 mb-4">
                <input
                  type="text"
                  id="organizer"
                  placeholder="الجهة المنظمة *"
                  required
                  class="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
                <select
                  id="category"
                  required
                  class="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">التخصص *</option>
                  <option value="clinical">علم النفس الإكلينيكي</option>
                  <option value="cognitive">علم النفس المعرفي</option>
                  <option value="developmental">علم النفس التطويري</option>
                  <option value="social">علم النفس الاجتماعي</option>
                  <option value="educational">علم النفس التربوي</option>
                  <option value="experimental">علم النفس التجريبي</option>
                  <option value="neuropsychology">علم النفس العصبي</option>
                  <option value="general">علم النفس العام</option>
                </select>
              </div>

              <div class="grid md:grid-cols-2 gap-4 mb-4">
                <input
                  type="email"
                  id="contact_email"
                  placeholder="البريد الإلكتروني للتواصل *"
                  required
                  class="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="text"
                  id="contact_phone"
                  placeholder="رقم الهاتف (اختياري)"
                  class="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div class="mb-4">
                <input
                  type="url"
                  id="website_url"
                  placeholder="رابط الموقع الإلكتروني (اختياري)"
                  class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div class="mb-4">
                <textarea
                  id="participation_requirements"
                  placeholder="شروط المشاركة *"
                  required
                  rows="3"
                  class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                ></textarea>
              </div>

              <div class="grid md:grid-cols-3 gap-4 mb-6">
                <input
                  type="date"
                  id="registration_deadline"
                  placeholder="آخر موعد للتسجيل"
                  class="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="text"
                  id="fees"
                  placeholder="الرسوم (اختياري)"
                  class="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="number"
                  id="max_participants"
                  placeholder="الحد الأقصى للمشاركين"
                  class="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div class="text-center">
                <button
                  type="submit"
                  class="bg-blue-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-blue-700 transition duration-300"
                >
                  إضافة الفعالية
                </button>
              </div>
            </form>
            <div id="add-event-message" class="mt-4 hidden"></div>
          </div>
        </div>
      </div>

      <script dangerouslySetInnerHTML={{
        __html: `
          document.getElementById('add-event-form').addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const formData = {
              title: document.getElementById('title').value,
              event_type: document.getElementById('event_type').value,
              description: document.getElementById('description').value,
              event_date: document.getElementById('event_date').value,
              end_date: document.getElementById('end_date').value,
              location: document.getElementById('location').value,
              organizer: document.getElementById('organizer').value,
              category: document.getElementById('category').value,
              contact_email: document.getElementById('contact_email').value,
              contact_phone: document.getElementById('contact_phone').value,
              website_url: document.getElementById('website_url').value,
              participation_requirements: document.getElementById('participation_requirements').value,
              registration_deadline: document.getElementById('registration_deadline').value,
              fees: document.getElementById('fees').value,
              max_participants: document.getElementById('max_participants').value
            };
            
            try {
              const response = await fetch('/api/events', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json'
                },
                body: JSON.stringify(formData)
              });

              const data = await response.json();
              const messageDiv = document.getElementById('add-event-message');
              
              if (data.success) {
                messageDiv.className = 'mt-4 bg-green-100 text-green-800 p-3 rounded-lg';
                messageDiv.textContent = data.message;
                document.getElementById('add-event-form').reset();
              } else {
                messageDiv.className = 'mt-4 bg-red-100 text-red-800 p-3 rounded-lg';
                messageDiv.textContent = data.error || 'حدث خطأ أثناء إضافة الفعالية';
              }
              
              messageDiv.classList.remove('hidden');
              setTimeout(() => messageDiv.classList.add('hidden'), 5000);
              
            } catch (error) {
              const messageDiv = document.getElementById('add-event-message');
              messageDiv.className = 'mt-4 bg-red-100 text-red-800 p-3 rounded-lg';
              messageDiv.textContent = 'خطأ في الاتصال بالخادم';
              messageDiv.classList.remove('hidden');
            }
          });
        `
      }} />
    </div>
  )
})

// Stats page
app.get('/stats', (c) => {
  return c.render(
    <div class="min-h-screen bg-gray-50">
      <div class="container mx-auto px-4 py-8">
        <div class="max-w-4xl mx-auto">
          <header class="text-center mb-8">
            <h1 class="text-3xl font-bold text-gray-800 mb-4">
              📊 إحصائيات المنصة
            </h1>
            <div class="flex justify-center space-x-4 mb-6">
              <a href="/" class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600">
                الصفحة الرئيسية
              </a>
              <a href="/admin" class="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600">
                إدارة الفعاليات
              </a>
            </div>
          </header>

          <div class="grid md:grid-cols-2 gap-6 mb-8">
            <div class="bg-white rounded-lg shadow-md p-6">
              <h3 class="text-lg font-semibold text-gray-800 mb-4">الفعاليات</h3>
              <div id="events-stats" class="text-center">
                <div class="loader"></div>
                <p class="mt-2 text-gray-600">جاري تحميل الإحصائيات...</p>
              </div>
            </div>
            
            <div class="bg-white rounded-lg shadow-md p-6">
              <h3 class="text-lg font-semibold text-gray-800 mb-4">المشتركون</h3>
              <div id="subscribers-stats" class="text-center">
                <div class="loader"></div>
                <p class="mt-2 text-gray-600">جاري تحميل الإحصائيات...</p>
              </div>
            </div>
          </div>

          <div class="bg-white rounded-lg shadow-md p-6">
            <h3 class="text-lg font-semibold text-gray-800 mb-4">المشتركون الجدد</h3>
            <div id="subscribers-list">
              <div class="text-center py-4">
                <div class="loader"></div>
                <p class="mt-2 text-gray-600">جاري تحميل قائمة المشتركين...</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <script dangerouslySetInnerHTML={{
        __html: `
          async function loadStats() {
            try {
              // Load events stats
              const eventsResponse = await fetch('/api/events');
              const eventsData = await eventsResponse.json();
              
              if (eventsData.success) {
                const eventsCount = eventsData.events.length;
                const categoryCounts = eventsData.events.reduce((acc, event) => {
                  acc[event.category] = (acc[event.category] || 0) + 1;
                  return acc;
                }, {});
                
                document.getElementById('events-stats').innerHTML = \`
                  <div class="text-3xl font-bold text-blue-600 mb-2">\${eventsCount}</div>
                  <p class="text-gray-600">إجمالي الفعاليات</p>
                  <div class="mt-4 text-sm">
                    \${Object.entries(categoryCounts).map(([cat, count]) => 
                      \`<div class="flex justify-between"><span>\${getCategoryName(cat)}</span><span>\${count}</span></div>\`
                    ).join('')}
                  </div>
                \`;
              }

              // Load subscribers stats
              const subscribersResponse = await fetch('/api/subscribers');
              const subscribersData = await subscribersResponse.json();
              
              if (subscribersData.success) {
                const subscribersCount = subscribersData.subscribers.length;
                document.getElementById('subscribers-stats').innerHTML = \`
                  <div class="text-3xl font-bold text-green-600 mb-2">\${subscribersCount}</div>
                  <p class="text-gray-600">إجمالي المشتركين</p>
                \`;
                
                // Display subscribers list
                const subscribersList = subscribersData.subscribers.map(subscriber => \`
                  <div class="border-b border-gray-200 py-3 flex justify-between items-center">
                    <div>
                      <div class="font-semibold">\${subscriber.name}</div>
                      <div class="text-sm text-gray-600">\${subscriber.email}</div>
                      <div class="text-xs text-gray-500">\${subscriber.affiliation || 'غير محدد'}</div>
                    </div>
                    <div class="text-xs text-gray-500">
                      \${new Date(subscriber.created_at).toLocaleDateString('ar-SA')}
                    </div>
                  </div>
                \`).join('');
                
                document.getElementById('subscribers-list').innerHTML = subscribersList || '<div class="text-center py-4 text-gray-600">لا يوجد مشتركون</div>';
              }

            } catch (error) {
              console.error('Stats loading error:', error);
              document.getElementById('events-stats').innerHTML = '<div class="text-red-600">خطأ في تحميل الإحصائيات</div>';
              document.getElementById('subscribers-stats').innerHTML = '<div class="text-red-600">خطأ في تحميل الإحصائيات</div>';
            }
          }

          function getCategoryName(category) {
            const categories = {
              'clinical': 'إكلينيكي',
              'cognitive': 'معرفي',
              'developmental': 'تطويري',
              'social': 'اجتماعي',
              'educational': 'تربوي',
              'experimental': 'تجريبي',
              'neuropsychology': 'عصبي',
              'general': 'عام'
            };
            return categories[category] || category;
          }

          // Load stats on page load
          loadStats();
        `
      }} />
    </div>
  )
})

// Main page
app.get('/', (c) => {
  return c.render(
    <div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div class="container mx-auto px-4 py-8">
        <header class="text-center mb-12">
          <h1 class="text-4xl font-bold text-gray-800 mb-4">
            🧠 منصة الفعاليات النفسية الأكاديمية
          </h1>
          <p class="text-xl text-gray-600 max-w-3xl mx-auto">
            منصة متخصصة للإعلان عن المؤتمرات والملتقيات والندوات الأكاديمية والعلمية في مجال علم النفس
          </p>
        </header>

        {/* Features Section */}
        <div class="grid md:grid-cols-3 gap-8 mb-12">
          <div class="bg-white rounded-lg shadow-md p-6 text-center">
            <div class="text-3xl mb-4">📅</div>
            <h3 class="text-lg font-semibold mb-2">الفعاليات القادمة</h3>
            <p class="text-gray-600">استعرض جميع المؤتمرات والملتقيات القادمة في علم النفس</p>
          </div>
          <div class="bg-white rounded-lg shadow-md p-6 text-center">
            <div class="text-3xl mb-4">🔔</div>
            <h3 class="text-lg font-semibold mb-2">التنبيهات الفورية</h3>
            <p class="text-gray-600">احصل على إشعارات فورية عند إضافة فعاليات جديدة</p>
          </div>
          <div class="bg-white rounded-lg shadow-md p-6 text-center">
            <div class="text-3xl mb-4">🎯</div>
            <h3 class="text-lg font-semibold mb-2">تخصص علم النفس</h3>
            <p class="text-gray-600">محتوى مخصص بالكامل للمجال النفسي الأكاديمي والعلمي</p>
          </div>
        </div>

        {/* Events Section */}
        <div class="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 class="text-2xl font-bold text-gray-800 mb-6">الفعاليات القادمة</h2>
          <div id="events-container">
            <div class="text-center py-8">
              <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
              <p class="mt-4 text-gray-600">جاري تحميل الفعاليات...</p>
            </div>
          </div>
        </div>

        {/* Subscription Section */}
        <div class="bg-indigo-600 rounded-lg shadow-md p-6 text-white">
          <h2 class="text-2xl font-bold mb-6 text-center">اشترك في التنبيهات</h2>
          <form id="subscription-form" class="max-w-2xl mx-auto">
            <div class="grid md:grid-cols-2 gap-4 mb-4">
              <input
                type="text"
                id="name"
                placeholder="الاسم الكامل"
                required
                class="px-4 py-3 rounded-lg text-gray-800 border-0 focus:ring-2 focus:ring-indigo-300"
              />
              <input
                type="email"
                id="email"
                placeholder="البريد الإلكتروني"
                required
                class="px-4 py-3 rounded-lg text-gray-800 border-0 focus:ring-2 focus:ring-indigo-300"
              />
            </div>
            <div class="grid md:grid-cols-2 gap-4 mb-4">
              <input
                type="text"
                id="affiliation"
                placeholder="الجامعة أو المؤسسة"
                class="px-4 py-3 rounded-lg text-gray-800 border-0 focus:ring-2 focus:ring-indigo-300"
              />
              <input
                type="text"
                id="phone"
                placeholder="رقم الهاتف (اختياري)"
                class="px-4 py-3 rounded-lg text-gray-800 border-0 focus:ring-2 focus:ring-indigo-300"
              />
            </div>
            <div class="mb-4">
              <select
                id="specialization"
                class="w-full px-4 py-3 rounded-lg text-gray-800 border-0 focus:ring-2 focus:ring-indigo-300"
              >
                <option value="">اختر تخصصك في علم النفس</option>
                <option value="clinical">علم النفس الإكلينيكي</option>
                <option value="cognitive">علم النفس المعرفي</option>
                <option value="developmental">علم النفس التطويري</option>
                <option value="social">علم النفس الاجتماعي</option>
                <option value="educational">علم النفس التربوي</option>
                <option value="experimental">علم النفس التجريبي</option>
                <option value="neuropsychology">علم النفس العصبي</option>
                <option value="general">علم النفس العام</option>
              </select>
            </div>
            <div class="text-center">
              <button
                type="submit"
                class="bg-white text-indigo-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition duration-300"
              >
                اشترك في التنبيهات
              </button>
            </div>
          </form>
          <div id="subscription-message" class="mt-4 text-center hidden"></div>
        </div>
      </div>

      {/* JavaScript for functionality */}
      <script dangerouslySetInnerHTML={{
        __html: `
          // Load events
          async function loadEvents() {
            try {
              const response = await fetch('/api/events');
              const data = await response.json();
              
              if (data.success && data.events) {
                displayEvents(data.events);
              } else {
                displayError('فشل في تحميل الفعاليات');
              }
            } catch (error) {
              displayError('خطأ في الاتصال بالخادم');
            }
          }

          function displayEvents(events) {
            const container = document.getElementById('events-container');
            
            if (events.length === 0) {
              container.innerHTML = '<div class="text-center py-8 text-gray-600">لا توجد فعاليات قادمة حالياً</div>';
              return;
            }

            const eventsHtml = events.map(event => \`
              <div class="border-b border-gray-200 pb-6 mb-6 last:border-b-0">
                <div class="flex flex-wrap items-start justify-between mb-3">
                  <h3 class="text-xl font-semibold text-gray-800 mb-2">\${event.title}</h3>
                  <span class="bg-indigo-100 text-indigo-800 text-sm px-3 py-1 rounded-full">\${getCategoryName(event.category)}</span>
                </div>
                <p class="text-gray-600 mb-4">\${event.description}</p>
                <div class="grid md:grid-cols-2 gap-4 text-sm text-gray-700">
                  <div><strong>📅 التاريخ:</strong> \${formatDate(event.event_date)}</div>
                  <div><strong>📍 المكان:</strong> \${event.location}</div>
                  <div><strong>🏢 المنظم:</strong> \${event.organizer}</div>
                  <div><strong>📧 التواصل:</strong> \${event.contact_email}</div>
                </div>
              </div>
            \`).join('');

            container.innerHTML = eventsHtml;
          }

          function displayError(message) {
            const container = document.getElementById('events-container');
            container.innerHTML = \`<div class="text-center py-8 text-red-600">\${message}</div>\`;
          }

          function getCategoryName(category) {
            const categories = {
              'clinical': 'إكلينيكي',
              'cognitive': 'معرفي',
              'developmental': 'تطويري',
              'social': 'اجتماعي',
              'educational': 'تربوي',
              'experimental': 'تجريبي',
              'neuropsychology': 'عصبي',
              'general': 'عام'
            };
            return categories[category] || category;
          }

          function formatDate(dateString) {
            const date = new Date(dateString);
            return date.toLocaleDateString('ar-SA', {
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            });
          }

          // Handle subscription form
          document.getElementById('subscription-form').addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const name = document.getElementById('name').value;
            const email = document.getElementById('email').value;
            const affiliation = document.getElementById('affiliation').value;
            const phone = document.getElementById('phone').value;
            const specialization = document.getElementById('specialization').value;
            
            try {
              const response = await fetch('/api/subscribe', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                  name,
                  email,
                  affiliation,
                  phone,
                  specialization,
                  preferred_categories: [specialization].filter(Boolean)
                })
              });

              const data = await response.json();
              const messageDiv = document.getElementById('subscription-message');
              
              if (data.success) {
                messageDiv.className = 'mt-4 text-center bg-green-100 text-green-800 p-3 rounded-lg';
                messageDiv.textContent = data.message;
                document.getElementById('subscription-form').reset();
              } else {
                messageDiv.className = 'mt-4 text-center bg-red-100 text-red-800 p-3 rounded-lg';
                messageDiv.textContent = data.error || 'حدث خطأ أثناء الاشتراك';
              }
              
              messageDiv.classList.remove('hidden');
              setTimeout(() => messageDiv.classList.add('hidden'), 5000);
              
            } catch (error) {
              const messageDiv = document.getElementById('subscription-message');
              messageDiv.className = 'mt-4 text-center bg-red-100 text-red-800 p-3 rounded-lg';
              messageDiv.textContent = 'خطأ في الاتصال بالخادم';
              messageDiv.classList.remove('hidden');
            }
          });

          // Load events on page load
          loadEvents();
        `
      }} />
    </div>
  )
})

export default app
