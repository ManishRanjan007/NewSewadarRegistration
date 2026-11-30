-- Proposed SQL Server schema for New Sewadar Registration (next phase, after the demo).
-- Searchable fields are real columns; the full form section data is also kept as JSON for flexibility.

CREATE SEQUENCE dbo.FormNoSeq AS INT START WITH 1240 INCREMENT BY 1;  -- set START WITH to the first form number
GO

CREATE TABLE dbo.Applications (
    Id                  INT IDENTITY(1,1) PRIMARY KEY,
    FormNo              INT NOT NULL CONSTRAINT DF_Applications_FormNo DEFAULT (NEXT VALUE FOR dbo.FormNoSeq),
    Status              VARCHAR(20) NOT NULL,          -- Applicant | Sponsor | Documents | Review | Badge | Approval | Completed | Rejected
    RejectedAtStep      VARCHAR(20) NULL,
    RejectionReason     NVARCHAR(500) NULL,

    FirstName           NVARCHAR(100) NULL,
    MiddleName          NVARCHAR(100) NULL,
    LastName            NVARCHAR(100) NULL,
    AadhaarNo           CHAR(12) NULL,
    Mobile              VARCHAR(15) NULL,
    DateOfBirth         DATE NULL,
    DepartmentAllotted  NVARCHAR(100) NULL,
    BadgeNo             NVARCHAR(30) NULL,
    Area                NVARCHAR(100) NULL,
    Centre              NVARCHAR(100) NULL,
    ResidenceCity       NVARCHAR(100) NULL,
    ResidenceState      NVARCHAR(60) NULL,
    ResidencePincode    CHAR(6) NULL,
    IsRelocated         BIT NOT NULL DEFAULT 0,        -- relocated from another centre (NOC requested): sponsor details optional

    -- ApplicantJson keeps the full section, incl. residenceAddress/officeAddress as
    -- { line1, line2, city, state, pincode } and languagesReadWrite/languagesSpeak/languagesUnderstand.
    -- SponsorJson keeps knownSinceValue (number) + knownSinceUnit ('Months' | 'Years'), minimum 6 months.
    ApplicantJson       NVARCHAR(MAX) NOT NULL CHECK (ISJSON(ApplicantJson) = 1),
    SponsorJson         NVARCHAR(MAX) NULL CHECK (ISJSON(SponsorJson) = 1),
    ReviewJson          NVARCHAR(MAX) NULL CHECK (ISJSON(ReviewJson) = 1),
    BadgeJson           NVARCHAR(MAX) NULL CHECK (ISJSON(BadgeJson) = 1),
    ApprovalJson        NVARCHAR(MAX) NULL CHECK (ISJSON(ApprovalJson) = 1),

    CreatedAt           DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CreatedBy           NVARCHAR(100) NULL,
    UpdatedAt           DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedBy           NVARCHAR(100) NULL,
    RowVer              ROWVERSION,                    -- optimistic concurrency for edits from multiple devices

    CONSTRAINT UQ_Applications_FormNo UNIQUE (FormNo)
);
CREATE UNIQUE INDEX UQ_Applications_BadgeNo ON dbo.Applications(BadgeNo) WHERE BadgeNo IS NOT NULL;
CREATE INDEX IX_Applications_Status ON dbo.Applications(Status);
CREATE INDEX IX_Applications_Mobile ON dbo.Applications(Mobile);
CREATE INDEX IX_Applications_Aadhaar ON dbo.Applications(AadhaarNo);
GO

-- Photos, ID proof, address proof, plus any number of additional documents.
CREATE TABLE dbo.ApplicationDocuments (
    Id              INT IDENTITY(1,1) PRIMARY KEY,
    ApplicationId   INT NOT NULL REFERENCES dbo.Applications(Id) ON DELETE CASCADE,
    DocType         VARCHAR(20) NOT NULL,   -- PassportPhoto | IdProof | AddressProof | LivePhoto | Additional
    FileName        NVARCHAR(200) NOT NULL,
    ContentType     VARCHAR(100) NOT NULL,
    Content         VARBINARY(MAX) NOT NULL, -- or store a blob/file-share path instead
    UploadedAt      DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UploadedBy      NVARCHAR(100) NULL
);
CREATE UNIQUE INDEX UQ_ApplicationDocuments ON dbo.ApplicationDocuments(ApplicationId, DocType) WHERE DocType <> 'Additional';
GO

-- Optional comment per document type (one comment covers all Additional documents).
CREATE TABLE dbo.ApplicationDocumentComments (
    ApplicationId   INT NOT NULL REFERENCES dbo.Applications(Id) ON DELETE CASCADE,
    DocType         VARCHAR(20) NOT NULL,
    Comment         NVARCHAR(1000) NOT NULL,
    PRIMARY KEY (ApplicationId, DocType)
);

-- Signatures of applicant, sponsor, HOD Sewa Samiti and authorized signatory.
CREATE TABLE dbo.ApplicationSignatures (
    Id              INT IDENTITY(1,1) PRIMARY KEY,
    ApplicationId   INT NOT NULL REFERENCES dbo.Applications(Id) ON DELETE CASCADE,
    SignerRole      VARCHAR(30) NOT NULL,   -- Applicant | Sponsor | HodSewaSamiti | AuthorizedSignatory
    SignerName      NVARCHAR(150) NULL,
    ImagePng        VARBINARY(MAX) NOT NULL,
    SignedAt        DATETIME2 NOT NULL,
    FromSavedSignature BIT NOT NULL DEFAULT 0,      -- applied from the centre template's saved signature
    CONSTRAINT UQ_ApplicationSignatures UNIQUE (ApplicationId, SignerRole)
);

-- Audit trail of every step completion, edit, rejection and reopen.
CREATE TABLE dbo.ApplicationHistory (
    Id              BIGINT IDENTITY(1,1) PRIMARY KEY,
    ApplicationId   INT NOT NULL REFERENCES dbo.Applications(Id) ON DELETE CASCADE,
    At              DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    Action          NVARCHAR(200) NOT NULL,
    Note            NVARCHAR(500) NULL,
    UserName        NVARCHAR(100) NULL
);
CREATE INDEX IX_ApplicationHistory_App ON dbo.ApplicationHistory(ApplicationId, At);

-- Users and access levels (Admin = all access incl. settings; User = workflow only)
CREATE TABLE dbo.Users (
    Id              INT IDENTITY PRIMARY KEY,
    Username        NVARCHAR(50)  NOT NULL UNIQUE,
    DisplayName     NVARCHAR(100) NOT NULL,
    PasswordHash    NVARCHAR(200) NOT NULL,           -- use ASP.NET Core Identity hasher on the server
    Role            NVARCHAR(10)  NOT NULL CHECK (Role IN ('admin','user')),
    Active          BIT           NOT NULL DEFAULT 1,
    CreatedAt       DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);

-- Template: centres (name -> address printed under "RADHA SOAMI SATSANG BEAS"), default area and signers
CREATE TABLE dbo.Centres (
    Id              INT IDENTITY PRIMARY KEY,
    Name            NVARCHAR(100) NOT NULL UNIQUE,
    Address         NVARCHAR(1000) NOT NULL,
    Area            NVARCHAR(100) NOT NULL DEFAULT 'B1',
    SortOrder       INT NOT NULL DEFAULT 0              -- lowest = default centre
);

-- HOD Sewa Samiti list and Authorized Signatory per centre, with optional saved signature
CREATE TABLE dbo.CentreSigners (
    Id              INT IDENTITY PRIMARY KEY,
    CentreId        INT NOT NULL REFERENCES dbo.Centres(Id) ON DELETE CASCADE,
    SignerRole      VARCHAR(30) NOT NULL CHECK (SignerRole IN ('HodSewaSamiti','AuthorizedSignatory')),
    Name            NVARCHAR(150) NOT NULL,
    SignaturePng    VARBINARY(MAX) NULL,
    SortOrder       INT NOT NULL DEFAULT 0              -- lowest HOD = default HOD
);
CREATE UNIQUE INDEX UQ_CentreSigners_Signatory ON dbo.CentreSigners(CentreId) WHERE SignerRole = 'AuthorizedSignatory';

-- Other key/value settings (e.g. NextFormNo)
CREATE TABLE dbo.Settings (
    [Key]           NVARCHAR(50)  PRIMARY KEY,
    [Value]         NVARCHAR(MAX) NULL
);
