-- ============================================================
-- Migration: 20260419090000_add_class_and_related
-- Purpose  : Create Class and all related tables that were
--            missing from migration history. Must run BEFORE
--            20260419100000_add_calendar_events.
-- ============================================================

-- Step 1 – Add missing columns to User (not present in earlier migrations)
ALTER TABLE `User`
  -- ADD COLUMN `sessionVersion` INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN `pendingApproval` BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN `teacherSubject` VARCHAR(191) NULL;

-- Step 2 – Add classId column to Book (not present in earlier migrations)
ALTER TABLE `Book`
  ADD COLUMN `classId` INTEGER NULL;

-- Step 3 – Add classId column to Paper (created in 20260322160000_add_papers)
ALTER TABLE `Paper`
  ADD COLUMN `classId` INTEGER NULL;

-- Step 4 – Add classId column to Quiz (created in 20260315001000_add_quizzes_mvp)
ALTER TABLE `Quiz`
  ADD COLUMN `classId` INTEGER NULL;

-- Step 5 – CreateTable Class
CREATE TABLE `Class` (
    `id`           INTEGER NOT NULL AUTO_INCREMENT,
    `name`         VARCHAR(191) NOT NULL,
    `description`  TEXT NULL,
    `teacherId`    INTEGER NOT NULL,
    `meetingLink`  TEXT NULL,
    `status`       ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'PUBLISHED',
    `requiresCode` BOOLEAN NOT NULL DEFAULT false,
    `createdAt`    DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt`    DATETIME(3) NOT NULL,
    `deletedAt`    DATETIME(3) NULL,

    INDEX `Class_teacherId_status_idx`(`teacherId`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Step 6 – CreateTable ClassEnrollment
CREATE TABLE `ClassEnrollment` (
    `id`                   INTEGER NOT NULL AUTO_INCREMENT,
    `classId`              INTEGER NOT NULL,
    `studentId`            INTEGER NOT NULL,
    `status`               VARCHAR(191) NOT NULL DEFAULT 'ENROLLED',
    `performanceIndicator` TEXT NULL,
    `teacherNotes`         TEXT NULL,
    `createdAt`            DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt`            DATETIME(3) NOT NULL,

    UNIQUE INDEX `ClassEnrollment_classId_studentId_key`(`classId`, `studentId`),
    INDEX `ClassEnrollment_studentId_idx`(`studentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Step 7 – CreateTable ClassJoinCode
CREATE TABLE `ClassJoinCode` (
    `id`        INTEGER NOT NULL AUTO_INCREMENT,
    `code`      VARCHAR(191) NOT NULL,
    `classId`   INTEGER NOT NULL,
    `isUsed`    BOOLEAN NOT NULL DEFAULT false,
    `usedById`  INTEGER NULL,
    `usedAt`    DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `ClassJoinCode_code_key`(`code`),
    INDEX `ClassJoinCode_classId_isUsed_idx`(`classId`, `isUsed`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Step 8 – CreateTable RecordedLesson
CREATE TABLE `RecordedLesson` (
    `id`          INTEGER NOT NULL AUTO_INCREMENT,
    `classId`     INTEGER NOT NULL,
    `title`       VARCHAR(191) NOT NULL,
    `videoUrl`    TEXT NOT NULL,
    `description` TEXT NULL,
    `order`       INTEGER NOT NULL DEFAULT 0,
    `createdAt`   DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt`   DATETIME(3) NOT NULL,
    `deletedAt`   DATETIME(3) NULL,

    INDEX `RecordedLesson_classId_order_idx`(`classId`, `order`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Step 9 – CreateTable ClassAssignment
CREATE TABLE `ClassAssignment` (
    `id`          INTEGER NOT NULL AUTO_INCREMENT,
    `classId`     INTEGER NOT NULL,
    `title`       VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `dueDate`     DATETIME(3) NULL,
    `createdAt`   DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt`   DATETIME(3) NOT NULL,

    INDEX `ClassAssignment_classId_dueDate_idx`(`classId`, `dueDate`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Step 10 – CreateTable StudentSubmission
CREATE TABLE `StudentSubmission` (
    `id`           INTEGER NOT NULL AUTO_INCREMENT,
    `assignmentId` INTEGER NOT NULL,
    `studentId`    INTEGER NOT NULL,
    `fileUrl`      TEXT NULL,
    `grade`        VARCHAR(191) NULL,
    `teacherNotes` TEXT NULL,
    `submittedAt`  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `StudentSubmission_assignmentId_studentId_key`(`assignmentId`, `studentId`),
    INDEX `StudentSubmission_studentId_idx`(`studentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Step 11 – CreateTable AttendanceRecord
CREATE TABLE `AttendanceRecord` (
    `id`         INTEGER NOT NULL AUTO_INCREMENT,
    `classId`    INTEGER NOT NULL,
    `studentId`  INTEGER NOT NULL,
    `markedById` INTEGER NULL,
    `date`       DATETIME(3) NOT NULL,
    `status`     ENUM('PRESENT', 'ABSENT', 'LATE', 'EXCUSED') NOT NULL DEFAULT 'PRESENT',
    `createdAt`  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt`  DATETIME(3) NOT NULL,

    UNIQUE INDEX `AttendanceRecord_classId_studentId_date_key`(`classId`, `studentId`, `date`),
    INDEX `AttendanceRecord_classId_date_idx`(`classId`, `date`),
    INDEX `AttendanceRecord_studentId_date_idx`(`studentId`, `date`),
    INDEX `AttendanceRecord_markedById_idx`(`markedById`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Step 12 – CreateTable StudentActivityEvent
CREATE TABLE `StudentActivityEvent` (
    `id`        INTEGER NOT NULL AUTO_INCREMENT,
    `classId`   INTEGER NOT NULL,
    `studentId` INTEGER NOT NULL,
    `type`      ENUM('LOGIN', 'VIEW_LESSON', 'VIEW_BOOK', 'VIEW_PAPER', 'TAKE_QUIZ', 'SUBMIT_ASSIGNMENT', 'OTHER') NOT NULL,
    `points`    INTEGER NOT NULL DEFAULT 1,
    `metadata`  JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `StudentActivityEvent_classId_createdAt_idx`(`classId`, `createdAt`),
    INDEX `StudentActivityEvent_studentId_createdAt_idx`(`studentId`, `createdAt`),
    INDEX `StudentActivityEvent_classId_studentId_createdAt_idx`(`classId`, `studentId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- ============================================================
-- Foreign Keys – Class as parent (must come after CREATE TABLE)
-- ============================================================

-- Class.teacherId -> User
ALTER TABLE `Class` ADD CONSTRAINT `Class_teacherId_fkey`
  FOREIGN KEY (`teacherId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- ClassEnrollment -> Class, User
ALTER TABLE `ClassEnrollment` ADD CONSTRAINT `ClassEnrollment_classId_fkey`
  FOREIGN KEY (`classId`) REFERENCES `Class`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `ClassEnrollment` ADD CONSTRAINT `ClassEnrollment_studentId_fkey`
  FOREIGN KEY (`studentId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- ClassJoinCode -> Class, User
ALTER TABLE `ClassJoinCode` ADD CONSTRAINT `ClassJoinCode_classId_fkey`
  FOREIGN KEY (`classId`) REFERENCES `Class`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `ClassJoinCode` ADD CONSTRAINT `ClassJoinCode_usedById_fkey`
  FOREIGN KEY (`usedById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- RecordedLesson -> Class
ALTER TABLE `RecordedLesson` ADD CONSTRAINT `RecordedLesson_classId_fkey`
  FOREIGN KEY (`classId`) REFERENCES `Class`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- ClassAssignment -> Class
ALTER TABLE `ClassAssignment` ADD CONSTRAINT `ClassAssignment_classId_fkey`
  FOREIGN KEY (`classId`) REFERENCES `Class`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- StudentSubmission -> ClassAssignment, User
ALTER TABLE `StudentSubmission` ADD CONSTRAINT `StudentSubmission_assignmentId_fkey`
  FOREIGN KEY (`assignmentId`) REFERENCES `ClassAssignment`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `StudentSubmission` ADD CONSTRAINT `StudentSubmission_studentId_fkey`
  FOREIGN KEY (`studentId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AttendanceRecord -> Class, User (student), User (markedBy)
ALTER TABLE `AttendanceRecord` ADD CONSTRAINT `AttendanceRecord_classId_fkey`
  FOREIGN KEY (`classId`) REFERENCES `Class`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `AttendanceRecord` ADD CONSTRAINT `AttendanceRecord_studentId_fkey`
  FOREIGN KEY (`studentId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `AttendanceRecord` ADD CONSTRAINT `AttendanceRecord_markedById_fkey`
  FOREIGN KEY (`markedById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- StudentActivityEvent -> Class, User
ALTER TABLE `StudentActivityEvent` ADD CONSTRAINT `StudentActivityEvent_classId_fkey`
  FOREIGN KEY (`classId`) REFERENCES `Class`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `StudentActivityEvent` ADD CONSTRAINT `StudentActivityEvent_studentId_fkey`
  FOREIGN KEY (`studentId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- Book.classId -> Class
ALTER TABLE `Book` ADD CONSTRAINT `Book_classId_fkey`
  FOREIGN KEY (`classId`) REFERENCES `Class`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX IF NOT EXISTS `Book_classId_idx` ON `Book` (`classId`);

-- Paper.classId -> Class
ALTER TABLE `Paper` ADD CONSTRAINT `Paper_classId_fkey`
  FOREIGN KEY (`classId`) REFERENCES `Class`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX IF NOT EXISTS `Paper_classId_idx` ON `Paper` (`classId`);

-- Quiz.classId -> Class
ALTER TABLE `Quiz` ADD CONSTRAINT `Quiz_classId_fkey`
  FOREIGN KEY (`classId`) REFERENCES `Class`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX IF NOT EXISTS `Quiz_classId_idx` ON `Quiz` (`classId`);
