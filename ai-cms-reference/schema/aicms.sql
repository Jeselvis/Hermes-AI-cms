-- DRAFT T-SQL for Azure SQL / SQL Server. Review before use.
-- Local SQLite adapter maps aicms.X to aicms_X and substitutes equivalent types.

CREATE SCHEMA aicms;
GO

CREATE TABLE aicms.PageTypes (
  Id              UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
  Name            NVARCHAR(100)  NOT NULL UNIQUE,
  SkillRef        NVARCHAR(400)  NULL,          -- path/id of the skill folder
  DefaultRenderer NVARCHAR(30)   NOT NULL DEFAULT 'spec'
                  CHECK (DefaultRenderer IN ('spec','function','iframe')),
  Config          NVARCHAR(MAX)  NOT NULL DEFAULT '{}' CHECK (ISJSON(Config) = 1),
  CreatedAt       DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME()
);

CREATE TABLE aicms.Pages (
  Id               UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
  Slug             NVARCHAR(200) NOT NULL UNIQUE,
  Title            NVARCHAR(300) NOT NULL,
  TypeId           UNIQUEIDENTIFIER NOT NULL REFERENCES aicms.PageTypes(Id),
  Status           NVARCHAR(20)  NOT NULL DEFAULT 'draft'
                   CHECK (Status IN ('draft','published','archived')),
  OwnerId          NVARCHAR(200) NOT NULL,       -- id from the sign-in service
  CurrentVersionId UNIQUEIDENTIFIER NULL,        -- FK added below
  CreatedAt        DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
  UpdatedAt        DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);

CREATE TABLE aicms.Versions (
  Id              UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
  PageId          UNIQUEIDENTIFIER NOT NULL REFERENCES aicms.Pages(Id),
  VersionNumber   INT NOT NULL,
  ParentVersionId UNIQUEIDENTIFIER NULL REFERENCES aicms.Versions(Id),
  AuthorKind      NVARCHAR(10) NOT NULL CHECK (AuthorKind IN ('person','ai')),
  AuthorId        NVARCHAR(200) NOT NULL,
  Label           NVARCHAR(200) NULL,
  StorageKey      NVARCHAR(500) NOT NULL,        -- location in FileStore
  ContentHash     CHAR(64) NOT NULL,             -- SHA-256 hex of the bundle
  Manifest        NVARCHAR(MAX) NOT NULL CHECK (ISJSON(Manifest) = 1),
  Renderer        NVARCHAR(30) NULL CHECK (Renderer IN ('spec','function','iframe')),
  CheckStatus     NVARCHAR(20) NOT NULL DEFAULT 'pending'
                  CHECK (CheckStatus IN ('pending','passed','failed')),
  CheckReport     NVARCHAR(MAX) NULL CHECK (CheckReport IS NULL OR ISJSON(CheckReport) = 1),
  ConfigSnapshot  NVARCHAR(MAX) NULL CHECK (ConfigSnapshot IS NULL OR ISJSON(ConfigSnapshot) = 1),
  CreatedAt       DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
  CONSTRAINT UQ_Versions_Page_Number UNIQUE (PageId, VersionNumber)
);

ALTER TABLE aicms.Pages
  ADD CONSTRAINT FK_Pages_CurrentVersion
  FOREIGN KEY (CurrentVersionId) REFERENCES aicms.Versions(Id);

CREATE TABLE aicms.Settings (
  Id        UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
  Scope     NVARCHAR(10)  NOT NULL CHECK (Scope IN ('global','type','page')),
  ScopeId   UNIQUEIDENTIFIER NULL,               -- null for global
  [Key]     NVARCHAR(200) NOT NULL,
  Value     NVARCHAR(MAX) NOT NULL CHECK (ISJSON(Value) = 1),
  UpdatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
  UpdatedBy NVARCHAR(200) NULL,
  CONSTRAINT UQ_Settings UNIQUE (Scope, ScopeId, [Key])
);

CREATE TABLE aicms.ActivityLog (
  Id         BIGINT IDENTITY(1,1) PRIMARY KEY,
  At         DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
  ActorId    NVARCHAR(200) NOT NULL,
  Action     NVARCHAR(100) NOT NULL,
  TargetKind NVARCHAR(50)  NULL,
  TargetId   NVARCHAR(100) NULL,
  Detail     NVARCHAR(MAX) NULL CHECK (Detail IS NULL OR ISJSON(Detail) = 1)
);

-- Phase 2 (add when features turn on): Libraries, CheckReports, PermissionRequests,
-- PageData, AccessKeys, Sharing, Comments. See docs/05-data-model.md.
