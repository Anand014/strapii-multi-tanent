/**
 * Seed config for groups, document types, and documents.
 * Add a new object here to create another group (e.g. Retail).
 */
export interface SeedDocumentType {
  name: string;
  description?: string;
}

export interface SeedDocument {
  title: string;
  body?: string;
  docTypeName: string;
}

export interface SeedGroupConfig {
  name: string;
  description?: string;
  /** Admin role names for this BU (used to seed Group.roleNames at bootstrap). */
  roleNames?: string[];
  documentTypes: SeedDocumentType[];
  documents: SeedDocument[];
}

export const SEED_GROUPS: SeedGroupConfig[] = [
  {
    name: "TFB",
    description: "TFB group",
    roleNames: ["BU-TFB", "Admin-TFB", "Editor-TFB"],
    documentTypes: [
      { name: "Use Case", description: "" },
      { name: "Authentication", description: "" },
      { name: "Glossary", description: "" },
      { name: "Release notes", description: "" },
    ],
    documents: [
      { title: "TFB Use Case 1", body: "Sample TFB use case content.", docTypeName: "Use Case" },
    ],
  },
  {
    name: "Wholesale",
    description: "Wholesale group",
    roleNames: ["BU-Wholesale", "Admin-Wholesale", "Editor-wholesale", "BU-WHOLESALE"],
    documentTypes: [
      { name: "Content 1", description: "" },
      { name: "Content 2", description: "" },
    ],
    documents: [
      {
        title: "Wholesale Content 1 sample",
        body: "Sample Wholesale content.",
        docTypeName: "Content 1",
      },
    ],
  },
];
