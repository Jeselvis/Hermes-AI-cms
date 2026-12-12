import type Database from 'better-sqlite3';

const migrations = [
  {
    version: 1,
    name: 'initial',
    up(db: Database.Database) {
      db.exec(`
        CREATE TABLE IF NOT EXISTS aicms_PageTypes (
          Id              TEXT NOT NULL PRIMARY KEY,
          Name            TEXT NOT NULL UNIQUE,
          SkillRef        TEXT NULL,
          DefaultRenderer TEXT NOT NULL DEFAULT 'spec'
                          CHECK (DefaultRenderer IN ('spec','function','iframe')),
          Config          TEXT NOT NULL DEFAULT '{}',
          CreatedAt       TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS aicms_Pages (
          Id               TEXT NOT NULL PRIMARY KEY,
          Slug             TEXT NOT NULL UNIQUE,
          Title            TEXT NOT NULL,
          TypeId           TEXT NOT NULL REFERENCES aicms_PageTypes(Id),
          Status           TEXT NOT NULL DEFAULT 'draft'
                           CHECK (Status IN ('draft','published','archived')),
          OwnerId          TEXT NOT NULL,
          CurrentVersionId TEXT NULL,
          CreatedAt        TEXT NOT NULL DEFAULT (datetime('now')),
          UpdatedAt        TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS aicms_Versions (
          Id              TEXT NOT NULL PRIMARY KEY,
          PageId          TEXT NOT NULL REFERENCES aicms_Pages(Id),
          VersionNumber   INTEGER NOT NULL,
          ParentVersionId TEXT NULL REFERENCES aicms_Versions(Id),
          AuthorKind      TEXT NOT NULL CHECK (AuthorKind IN ('person','ai')),
          AuthorId        TEXT NOT NULL,
          Label           TEXT NULL,
          StorageKey      TEXT NOT NULL,
          ContentHash     TEXT NOT NULL,
          Manifest        TEXT NOT NULL,
          Renderer        TEXT NULL CHECK (Renderer IN ('spec','function','iframe')),
          CheckStatus     TEXT NOT NULL DEFAULT 'pending'
                          CHECK (CheckStatus IN ('pending','passed','failed')),
          CheckReport     TEXT NULL,
          ConfigSnapshot  TEXT NULL,
          CreatedAt       TEXT NOT NULL DEFAULT (datetime('now')),
          UNIQUE (PageId, VersionNumber)
        );

        CREATE TABLE IF NOT EXISTS aicms_Settings (
          Id        TEXT NOT NULL PRIMARY KEY,
          Scope     TEXT NOT NULL CHECK (Scope IN ('global','type','page')),
          ScopeId   TEXT NULL,
          Key_      TEXT NOT NULL,
          Value     TEXT NOT NULL,
          UpdatedAt TEXT NOT NULL DEFAULT (datetime('now')),
          UpdatedBy TEXT NULL,
          UNIQUE (Scope, ScopeId, Key_)
        );

        CREATE TABLE IF NOT EXISTS aicms_ActivityLog (
          Id         INTEGER PRIMARY KEY AUTOINCREMENT,
          At         TEXT NOT NULL DEFAULT (datetime('now')),
          ActorId    TEXT NOT NULL,
          Action     TEXT NOT NULL,
          TargetKind TEXT NULL,
          TargetId   TEXT NULL,
          Detail     TEXT NULL
        );
      `);
    },
  },
  {
    version: 2,
    name: 'content-blocks',
    up(db: Database.Database) {
      db.exec(`
        CREATE TABLE IF NOT EXISTS aicms_ContentBlocks (
          Id               TEXT NOT NULL PRIMARY KEY,
          PageId           TEXT NOT NULL REFERENCES aicms_Pages(Id),
          SlotKey          TEXT NOT NULL,
          Title            TEXT NOT NULL,
          Status           TEXT NOT NULL DEFAULT 'draft'
                           CHECK (Status IN ('draft','published','archived')),
          OwnerId          TEXT NOT NULL,
          CurrentVersionId TEXT NULL,
          CreatedAt        TEXT NOT NULL DEFAULT (datetime('now')),
          UpdatedAt        TEXT NOT NULL DEFAULT (datetime('now')),
          UNIQUE (PageId, SlotKey)
        );

        CREATE TABLE IF NOT EXISTS aicms_BlockVersions (
          Id              TEXT NOT NULL PRIMARY KEY,
          BlockId         TEXT NOT NULL REFERENCES aicms_ContentBlocks(Id),
          VersionNumber   INTEGER NOT NULL,
          ParentVersionId TEXT NULL REFERENCES aicms_BlockVersions(Id),
          AuthorKind      TEXT NOT NULL CHECK (AuthorKind IN ('person','ai')),
          AuthorId        TEXT NOT NULL,
          Label           TEXT NULL,
          StorageKey      TEXT NOT NULL,
          ContentHash     TEXT NOT NULL,
          Manifest        TEXT NOT NULL,
          Renderer        TEXT NULL CHECK (Renderer IN ('spec','function','iframe')),
          CheckStatus     TEXT NOT NULL DEFAULT 'pending'
                          CHECK (CheckStatus IN ('pending','passed','failed','imported')),
          CheckReport     TEXT NULL,
          ConfigSnapshot  TEXT NULL,
          CreatedAt       TEXT NOT NULL DEFAULT (datetime('now')),
          UNIQUE (BlockId, VersionNumber)
        );
      `);
    },
  },
  {
    version: 3,
    name: 'versions-imported-status',
    up(db: Database.Database) {
      // SQLite can't ALTER a CHECK constraint — recreate table with 'imported' added
      db.exec(`
        ALTER TABLE aicms_Versions RENAME TO aicms_Versions_v2;

        CREATE TABLE aicms_Versions (
          Id              TEXT NOT NULL PRIMARY KEY,
          PageId          TEXT NOT NULL REFERENCES aicms_Pages(Id),
          VersionNumber   INTEGER NOT NULL,
          ParentVersionId TEXT NULL,
          AuthorKind      TEXT NOT NULL CHECK (AuthorKind IN ('person','ai')),
          AuthorId        TEXT NOT NULL,
          Label           TEXT NULL,
          StorageKey      TEXT NOT NULL,
          ContentHash     TEXT NOT NULL,
          Manifest        TEXT NOT NULL,
          Renderer        TEXT NULL CHECK (Renderer IN ('spec','function','iframe')),
          CheckStatus     TEXT NOT NULL DEFAULT 'pending'
                          CHECK (CheckStatus IN ('pending','passed','failed','imported')),
          CheckReport     TEXT NULL,
          ConfigSnapshot  TEXT NULL,
          CreatedAt       TEXT NOT NULL DEFAULT (datetime('now')),
          UNIQUE (PageId, VersionNumber)
        );

        INSERT INTO aicms_Versions SELECT * FROM aicms_Versions_v2;
        DROP TABLE aicms_Versions_v2;
      `);
    },
  },
];

export function runMigrations(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS aicms_Migrations (
      Version   INTEGER NOT NULL PRIMARY KEY,
      Name      TEXT NOT NULL,
      AppliedAt TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const applied = new Set(
    (db.prepare('SELECT Version FROM aicms_Migrations').all() as Array<{ Version: number }>)
      .map(r => r.Version)
  );

  for (const migration of migrations) {
    if (!applied.has(migration.version)) {
      db.transaction(() => {
        migration.up(db);
        db.prepare('INSERT OR IGNORE INTO aicms_Migrations (Version, Name) VALUES (?, ?)')
          .run(migration.version, migration.name);
      })();
      console.log(`Migration ${migration.version} applied: ${migration.name}`);
    }
  }
}
