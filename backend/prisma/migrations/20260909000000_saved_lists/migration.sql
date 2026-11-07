-- Listas salvas: antes o app guardava isso só no dispositivo.

CREATE TABLE "SavedList" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "listId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SavedList_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "SavedList_userId_listId_key" ON "SavedList"("userId", "listId");
CREATE INDEX "SavedList_userId_idx" ON "SavedList"("userId");

ALTER TABLE "SavedList" ADD CONSTRAINT "SavedList_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SavedList" ADD CONSTRAINT "SavedList_listId_fkey"
  FOREIGN KEY ("listId") REFERENCES "List"("id") ON DELETE CASCADE ON UPDATE CASCADE;
