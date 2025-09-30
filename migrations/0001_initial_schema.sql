-- Psychology Events Database Schema
-- This database stores information about academic and scientific psychology events

-- Events table - stores information about psychology conferences, seminars, and meetings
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
);

-- Subscribers table - stores information about users who want to receive notifications
CREATE TABLE IF NOT EXISTS subscribers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  affiliation TEXT, -- University, institution, or organization
  specialization TEXT, -- Area of specialization in psychology
  phone TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  notification_preferences TEXT DEFAULT 'all', -- 'all', 'category', 'none'
  preferred_categories TEXT, -- JSON array of preferred categories
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Event registrations table - tracks who registered for which event
CREATE TABLE IF NOT EXISTS event_registrations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id INTEGER NOT NULL,
  subscriber_id INTEGER NOT NULL,
  registration_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  status TEXT NOT NULL DEFAULT 'registered' CHECK (status IN ('registered', 'attended', 'cancelled')),
  notes TEXT,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  FOREIGN KEY (subscriber_id) REFERENCES subscribers(id) ON DELETE CASCADE,
  UNIQUE(event_id, subscriber_id)
);

-- Notifications table - stores sent notifications for tracking
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id INTEGER NOT NULL,
  subscriber_id INTEGER NOT NULL,
  notification_type TEXT NOT NULL CHECK (notification_type IN ('new_event', 'reminder', 'update', 'cancellation')),
  sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  delivery_status TEXT DEFAULT 'pending' CHECK (delivery_status IN ('pending', 'sent', 'failed')),
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  FOREIGN KEY (subscriber_id) REFERENCES subscribers(id) ON DELETE CASCADE
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_events_date ON events(event_date);
CREATE INDEX IF NOT EXISTS idx_events_category ON events(category);
CREATE INDEX IF NOT EXISTS idx_events_status ON events(status);
CREATE INDEX IF NOT EXISTS idx_subscribers_email ON subscribers(email);
CREATE INDEX IF NOT EXISTS idx_registrations_event ON event_registrations(event_id);
CREATE INDEX IF NOT EXISTS idx_registrations_subscriber ON event_registrations(subscriber_id);
CREATE INDEX IF NOT EXISTS idx_notifications_event ON notifications(event_id);
CREATE INDEX IF NOT EXISTS idx_notifications_subscriber ON notifications(subscriber_id);