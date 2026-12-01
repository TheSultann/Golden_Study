-- CreateEnum
CREATE TYPE "TopicScoreMode" AS ENUM ('TOPIC', 'READING');

-- AlterTable
ALTER TABLE "Group" ADD COLUMN "topicScoreMode" "TopicScoreMode" NOT NULL DEFAULT 'TOPIC';
