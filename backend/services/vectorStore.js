// In-memory vector store with cosine similarity

class VectorStore {
  constructor() {
    this.documents = []; // Array of {id, text, embedding, metadata}
  }

  // Calculate cosine similarity between two vectors
  cosineSimilarity(vecA, vecB) {
    if (vecA.length !== vecB.length) {
      throw new Error('Vectors must have the same length');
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

  // Add a document with its embedding
  addDocument(id, text, embedding, metadata = {}) {
    this.documents.push({
      id,
      text,
      embedding,
      metadata
    });
  }

  // Add multiple documents at once
  addDocuments(docs) {
    docs.forEach(doc => {
      this.addDocument(doc.id, doc.text, doc.embedding, doc.metadata);
    });
  }

  // Search for similar documents
  search(queryEmbedding, topK = 5) {
    // Calculate similarity for all documents
    const similarities = this.documents.map(doc => ({
      ...doc,
      similarity: this.cosineSimilarity(queryEmbedding, doc.embedding)
    }));

    // Sort by similarity (highest first) and return top K
    return similarities
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, topK);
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
    return this.documents;
  }
}

module.exports = new VectorStore();
