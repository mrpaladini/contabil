-- CreateTable
CREATE TABLE "companies" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "cnpj" TEXT,
    "name" TEXT NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "statement_docs" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "company_id" INTEGER NOT NULL,
    "fiscal_year" INTEGER NOT NULL,
    "original_name" TEXT NOT NULL,
    "stored_path" TEXT NOT NULL,
    "extracted_text" TEXT NOT NULL,
    "uploaded_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "statement_docs_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "financial_years" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "company_id" INTEGER NOT NULL,
    "fiscal_year" INTEGER NOT NULL,
    "auditado" BOOLEAN NOT NULL DEFAULT true,
    "balanco" TEXT NOT NULL,
    "dre" TEXT NOT NULL,
    "dfc" TEXT NOT NULL,
    "qualitativo" TEXT NOT NULL,
    "source_doc_id" INTEGER,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "financial_years_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "analyses" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "company_id" INTEGER NOT NULL,
    "generated_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "indicators" TEXT NOT NULL,
    "sections" TEXT NOT NULL,
    "model_used" TEXT NOT NULL,
    "fiscal_years" TEXT NOT NULL,
    CONSTRAINT "analyses_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "statement_docs_company_id_idx" ON "statement_docs"("company_id");

-- CreateIndex
CREATE UNIQUE INDEX "financial_years_company_id_fiscal_year_key" ON "financial_years"("company_id", "fiscal_year");

-- CreateIndex
CREATE INDEX "analyses_company_id_idx" ON "analyses"("company_id");
