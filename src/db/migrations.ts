export interface Migration {
  version: number;
  name: string;
  sql: string;
}

export const MIGRATIONS: Migration[] = [
  {
    version: 1,
    name: '001_initial_schema',
    sql: `
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        applied_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'work',
        duration_min INTEGER NOT NULL DEFAULT 30,
        scheduled_date TEXT NOT NULL,
        is_completed INTEGER NOT NULL DEFAULT 0,
        completed_at TEXT,
        project_step_id TEXT,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS time_blocks (
        id TEXT PRIMARY KEY,
        task_id TEXT,
        title TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'work',
        date TEXT NOT NULL,
        start_minute INTEGER NOT NULL,
        duration_min INTEGER NOT NULL DEFAULT 30,
        actual_seconds INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'planned',
        timer_started_at TEXT,
        accumulated_seconds INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS weekly_goals (
        id TEXT PRIMARY KEY,
        week_start_date TEXT NOT NULL,
        slot_index INTEGER NOT NULL,
        title TEXT NOT NULL DEFAULT '',
        is_completed INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS events (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        event_type TEXT NOT NULL DEFAULT 'appointment',
        date TEXT NOT NULL,
        month_day TEXT NOT NULL,
        is_yearly INTEGER NOT NULL DEFAULT 0,
        notes TEXT NOT NULL DEFAULT ''
      );

      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        color TEXT NOT NULL DEFAULT '#C9B6E8',
        icon TEXT NOT NULL DEFAULT 'folder',
        target_date TEXT,
        is_focus INTEGER NOT NULL DEFAULT 0,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS project_steps (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL,
        title TEXT NOT NULL,
        is_completed INTEGER NOT NULL DEFAULT 0,
        due_date TEXT,
        recurrence_type TEXT NOT NULL DEFAULT 'none',
        recurrence_days TEXT NOT NULL DEFAULT '[]',
        linked_task_id TEXT,
        sort_order INTEGER NOT NULL DEFAULT 0,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS habits (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        icon TEXT NOT NULL DEFAULT 'droplet',
        days_of_week TEXT NOT NULL DEFAULT '[1,2,3,4,5,6,7]',
        room_item TEXT NOT NULL DEFAULT 'cup',
        maya_action TEXT NOT NULL DEFAULT 'rest',
        is_archived INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS habit_logs (
        id TEXT PRIMARY KEY,
        habit_id TEXT NOT NULL,
        date TEXT NOT NULL,
        completed_at TEXT NOT NULL,
        UNIQUE(habit_id, date),
        FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS sleep_logs (
        id TEXT PRIMARY KEY,
        date TEXT NOT NULL UNIQUE,
        bed_at TEXT NOT NULL,
        wake_at TEXT NOT NULL,
        duration_min INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS day_journals (
        date TEXT PRIMARY KEY,
        mood INTEGER NOT NULL DEFAULT 3,
        note TEXT NOT NULL DEFAULT '',
        day_ended INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS dump_items (
        id TEXT PRIMARY KEY,
        content TEXT NOT NULL,
        created_at TEXT NOT NULL,
        converted_task_id TEXT,
        is_archived INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS board_items (
        id TEXT PRIMARY KEY,
        item_type TEXT NOT NULL,
        content TEXT NOT NULL,
        x REAL NOT NULL DEFAULT 40,
        y REAL NOT NULL DEFAULT 40,
        width REAL NOT NULL DEFAULT 180,
        height REAL NOT NULL DEFAULT 180,
        rotation REAL NOT NULL DEFAULT 0,
        z_index INTEGER NOT NULL DEFAULT 1,
        color TEXT NOT NULL DEFAULT '#F9E2A0',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS outfit (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        hair_id TEXT NOT NULL DEFAULT 'shoulder',
        hair_color_id TEXT NOT NULL DEFAULT 'chestnut',
        face_id TEXT NOT NULL DEFAULT 'happy',
        accessory_id TEXT NOT NULL DEFAULT 'none',
        top_id TEXT NOT NULL DEFAULT 'detective_cape',
        bottom_id TEXT NOT NULL DEFAULT 'pleated_skirt',
        shoe_id TEXT NOT NULL DEFAULT 'brown_boots',
        room_theme_id TEXT NOT NULL DEFAULT 'secret_hq'
      );

      CREATE TABLE IF NOT EXISTS inventory (
        item_id TEXT PRIMARY KEY,
        category TEXT NOT NULL,
        unlocked INTEGER NOT NULL DEFAULT 1,
        unlocked_at TEXT
      );

      CREATE TABLE IF NOT EXISTS settings (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        user_name TEXT NOT NULL DEFAULT '',
        wake_time TEXT NOT NULL DEFAULT '08:00',
        sleep_time TEXT NOT NULL DEFAULT '23:30',
        sound_enabled INTEGER NOT NULL DEFAULT 1,
        notifications_enabled INTEGER NOT NULL DEFAULT 1,
        quest_mode_enabled INTEGER NOT NULL DEFAULT 0,
        reduced_motion INTEGER NOT NULL DEFAULT 0,
        stars_balance INTEGER NOT NULL DEFAULT 0,
        last_cookie_date TEXT,
        onboarding_completed INTEGER NOT NULL DEFAULT 0,
        monthly_intentions_json TEXT NOT NULL DEFAULT '{}'
      );

      INSERT OR IGNORE INTO outfit (id) VALUES (1);
      INSERT OR IGNORE INTO settings (id) VALUES (1);
    `,
  },
  {
    version: 2,
    name: '002_water_and_time_capsules',
    sql: `
      CREATE TABLE IF NOT EXISTS water_logs (
        date TEXT PRIMARY KEY,
        cups INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS time_capsules (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        open_date TEXT NOT NULL,
        is_opened INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );
    `,
  },
  {
    version: 3,
    name: '003_culture_media_and_pets_coins',
    sql: `
      CREATE TABLE IF NOT EXISTS media_items (
        id TEXT PRIMARY KEY,
        media_type TEXT NOT NULL,
        subtype TEXT NOT NULL DEFAULT '',
        title TEXT NOT NULL,
        creator TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'planned',
        progress INTEGER NOT NULL DEFAULT 0,
        total INTEGER NOT NULL DEFAULT 0,
        rating INTEGER NOT NULL DEFAULT 0,
        tags TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        is_favorite INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS pet_slots (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        floor_pet TEXT NOT NULL DEFAULT 'sarman',
        bird_pet TEXT NOT NULL DEFAULT 'none',
        aquarium_pets_json TEXT NOT NULL DEFAULT '[]'
      );

      INSERT OR IGNORE INTO pet_slots (id) VALUES (1);
    `,
  },
  {
    version: 4,
    name: '004_clear_default_magnifier',
    sql: `
      UPDATE outfit SET accessory_id = 'none' WHERE id = 1 AND accessory_id = 'magnifier';
    `,
  },
];
