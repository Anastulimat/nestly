-- La couleur d'un compte est désormais déterminée par son type (src/features/accounts/colors.ts).
UPDATE "accounts" SET "color" = CASE "type"
  WHEN 'CHECKING'    THEN '#0ea5e9'
  WHEN 'SAVINGS'     THEN '#8b5cf6'
  WHEN 'CASH'        THEN '#f59e0b'
  WHEN 'CREDIT_CARD' THEN '#ef4444'
  WHEN 'INVESTMENT'  THEN '#10b981'
END;
