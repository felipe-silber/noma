-- Firebase Auth passa a ser o provedor de identidade.
-- `firebaseUid` liga a linha do usuário à conta do Firebase e `passwordHash`
-- vira opcional (só contas legadas de email/senha continuam com hash).

ALTER TABLE "User" ADD COLUMN "firebaseUid" TEXT;
ALTER TABLE "User" ALTER COLUMN "passwordHash" DROP NOT NULL;

CREATE UNIQUE INDEX "User_firebaseUid_key" ON "User"("firebaseUid");
