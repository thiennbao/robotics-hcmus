-- Internal legacy schema snapshot; execute only through empty-database.sql.
-- This is not a baseline for, and must not be applied to, an existing database.
CREATE TYPE "Role" AS ENUM ('ROOT', 'ADMIN');

CREATE TABLE "Banner" (
    "name" TEXT NOT NULL, "image" TEXT NOT NULL, "address" TEXT NOT NULL, "order" INTEGER NOT NULL,
    CONSTRAINT "Banner_pkey" PRIMARY KEY ("name")
);
CREATE TABLE "Activity" (
    "title" TEXT NOT NULL, "image" TEXT NOT NULL, "order" INTEGER NOT NULL,
    CONSTRAINT "Activity_pkey" PRIMARY KEY ("title")
);
CREATE TABLE "Course" (
    "name" TEXT NOT NULL, "thumbnail" TEXT NOT NULL, "brief" TEXT NOT NULL,
    "overview" TEXT NOT NULL, "organization" TEXT NOT NULL, "description" TEXT NOT NULL,
    "time" TEXT NOT NULL, "gallery" TEXT[], "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "order" INTEGER NOT NULL,
    CONSTRAINT "Course_pkey" PRIMARY KEY ("name")
);
CREATE TABLE "News" (
    "title" TEXT NOT NULL, "thumbnail" TEXT NOT NULL, "content" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "News_pkey" PRIMARY KEY ("title")
);
CREATE TABLE "Competition" (
    "title" TEXT NOT NULL, "address" TEXT NOT NULL, "description" TEXT NOT NULL,
    "thumbnail" TEXT NOT NULL, "order" INTEGER NOT NULL,
    CONSTRAINT "Competition_pkey" PRIMARY KEY ("title")
);
CREATE TABLE "Contact" (
    "title" TEXT NOT NULL, "address" TEXT NOT NULL, "order" INTEGER NOT NULL,
    CONSTRAINT "Contact_pkey" PRIMARY KEY ("title")
);
CREATE TABLE "Faq" (
    "question" TEXT NOT NULL, "answer" TEXT NOT NULL, "order" INTEGER NOT NULL,
    CONSTRAINT "Faq_pkey" PRIMARY KEY ("question")
);
CREATE TABLE "Message" (
    "id" TEXT NOT NULL, "name" TEXT NOT NULL, "email" TEXT NOT NULL, "phone" TEXT NOT NULL,
    "message" TEXT NOT NULL, "read" BOOLEAN NOT NULL DEFAULT false,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Message_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Register" (
    "id" TEXT NOT NULL, "courseId" TEXT NOT NULL, "name" TEXT NOT NULL,
    "parentName" TEXT NOT NULL, "dob" TIMESTAMP(3) NOT NULL, "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL, "time" TEXT NOT NULL, "read" BOOLEAN NOT NULL DEFAULT false,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Register_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Register_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("name") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE "User" (
    "username" TEXT NOT NULL, "password" TEXT NOT NULL, "role" "Role" NOT NULL DEFAULT 'ADMIN',
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "User_pkey" PRIMARY KEY ("username")
);
