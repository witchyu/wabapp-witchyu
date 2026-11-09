-- Link the automatic booking chat message to its uploaded payment proof.
ALTER TABLE "Message" ADD COLUMN "paymentProofId" TEXT;

CREATE UNIQUE INDEX "Message_paymentProofId_key"
ON "Message"("paymentProofId");

ALTER TABLE "Message"
ADD CONSTRAINT "Message_paymentProofId_fkey"
FOREIGN KEY ("paymentProofId") REFERENCES "PaymentProof"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
