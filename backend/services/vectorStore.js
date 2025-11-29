const { Document } = require("@langchain/core/documents");
const embeddingService = require("./embeddingService");

/**
 * Custom in-memory vector store compatible with LangChain
 * Implements similarity search using cosine similarity
 */
class VectorStore {
  constructor() {
    this.documents = []; // Array of {id, document: Document, embedding}
  }

  // Calculate cosine similarity between two vectors
  cosineSimilarity(vecA, vecB) {
    if (vecA.length !== vecB.length) {
      throw new Error("Vectors must have the same length");
    }

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }

    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  // Add a single document
  async addDocument(id, text, embedding, metadata = {}) {
    // Create a LangChain Document
    const doc = new Document({
      pageContent: text,
      metadata: {
        id,
        ...metadata,
      },
    });

    // If embedding not provided, generate it
    if (!embedding) {
      embedding = await embeddingService.generateEmbedding(text);
    }

    this.documents.push({
      id,
      document: doc,
      embedding,
    });
  }

  // Add multiple documents (batch operation)
  async addDocuments(docs) {
    for (const doc of docs) {
      // If embedding not provided, generate it
      let embedding = doc.embedding;
      if (!embedding) {
        embedding = await embeddingService.generateEmbedding(doc.text);
      }

      const langchainDoc = new Document({
        pageContent: doc.text,
        metadata: {
          id: doc.id,
          ...doc.metadata,
        },
      });

      this.documents.push({
        id: doc.id,
        document: langchainDoc,
        embedding,
      });
    }
  }

  // Search by embedding vector
  async search(queryEmbedding, topK = 5) {
    if (this.documents.length === 0) {
      return [];
    }

    // Calculate similarity for all documents
    const similarities = this.documents.map((item) => ({
      id: item.id,
      text: item.document.pageContent,
      metadata: item.document.metadata,
      similarity: this.cosineSimilarity(queryEmbedding, item.embedding),
      score: this.cosineSimilarity(queryEmbedding, item.embedding),
    }));

    // Sort by similarity (highest first) and return top K
    return similarities
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, topK);
  }

  // Search by query text (generates embedding automatically)
  async searchByText(queryText, topK = 5) {
    const queryEmbedding = await embeddingService.generateEmbedding(queryText);
    return this.search(queryEmbedding, topK);
  }

  // LangChain-compatible retriever interface
  asRetriever(k = 3) {
    const self = this;
    return {
      async getRelevantDocuments(query) {
        // Generate embedding for query
        const queryEmbedding = await embeddingService.generateEmbedding(query);

        // Search for similar documents
        const results = await self.search(queryEmbedding, k);

        // Return as LangChain Documents
        return results.map((result) => result.document || new Document({
          pageContent: result.text,
          metadata: result.metadata,
        }));
      },
    };
  }

  // Clear all documents
  clear() {
    this.documents = [];
  }

  // Get count of documents
  getCount() {
    return this.documents.length;
  }

  // Get all documents (for debugging)
  getAllDocuments() {
    return this.documents.map((item) => ({
      id: item.id,
      text: item.document.pageContent,
      metadata: item.document.metadata,
    }));
  }
}

module.exports = new VectorStore();
