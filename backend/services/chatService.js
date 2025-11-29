const ollama = require("ollama").default;
const { PromptTemplate } = require("@langchain/core/prompts");
const vectorStore = require("./vectorStore");

class ChatService {
  constructor() {
    this.chatModel = "llama3.2:3b";
    this.topK = 3; // Number of relevant chunks to retrieve

    // Custom prompt template for RAG
    this.promptTemplate = PromptTemplate.fromTemplate(`You are a helpful assistant that answers questions based on the provided context from PDF documents.

Context from documents:
{context}

Question: {question}

Instructions:
- Answer the question based ONLY on the information in the context above
- If the answer cannot be found in the context, say "I cannot find this information in the provided documents"
- Be concise and accurate
- Quote relevant parts when helpful

Answer:`);
  }

  // Query the RAG system
  async query(question) {
    try {
      // Check if vector store has documents
      if (vectorStore.getCount() === 0) {
        return {
          answer: "No documents found. Please upload a PDF first.",
          sources: [],
        };
      }

      console.log("Retrieving relevant documents...");

      // Get retriever
      const retriever = vectorStore.asRetriever(this.topK);

      // Retrieve relevant documents
      const relevantDocs = await retriever.getRelevantDocuments(question);

      if (relevantDocs.length === 0) {
        return {
          answer: "No relevant information found in the documents.",
          sources: [],
        };
      }

      // Build context
      const context = relevantDocs
        .map((doc, idx) => `[${idx + 1}] ${doc.pageContent}`)
        .join("\n\n");

      // Format prompt
      const prompt = await this.promptTemplate.format({
        context: context,
        question: question,
      });

      console.log("Generating answer...");

      // Generate response using Ollama
      const response = await ollama.generate({
        model: this.chatModel,
        prompt: prompt,
        stream: false,
      });

      console.log("Query completed");

      // Format sources
      const sources = relevantDocs.map((doc) => ({
        text: doc.pageContent.substring(0, 150) + "...",
        fileName: doc.metadata.fileName || "unknown",
        chunkIndex: doc.metadata.chunkIndex || 0,
        page: doc.metadata.page || doc.metadata.loc?.pageNumber || 0,
      }));

      return {
        answer: response.response,
        sources: sources,
      };
    } catch (error) {
      console.error("Error in chat query:", error);
      throw new Error(`Failed to process query: ${error.message}`);
    }
  }

  // Stream response from the chat model
  async queryStream(question, onChunk) {
    try {
      // Check if vector store has documents
      if (vectorStore.getCount() === 0) {
        onChunk("No documents found. Please upload a PDF first.");
        return {
          sources: [],
        };
      }

      console.log("Retrieving relevant documents...");

      // Get retriever
      const retriever = vectorStore.asRetriever(this.topK);

      // Retrieve relevant documents
      const relevantDocs = await retriever.getRelevantDocuments(question);

      if (relevantDocs.length === 0) {
        onChunk("No relevant information found in the documents.");
        return {
          sources: [],
        };
      }

      // Build context
      const context = relevantDocs
        .map((doc, idx) => `[${idx + 1}] ${doc.pageContent}`)
        .join("\n\n");

      // Format prompt
      const prompt = await this.promptTemplate.format({
        context: context,
        question: question,
      });

      console.log("Streaming response...");

      // Stream response from Ollama
      const response = await ollama.generate({
        model: this.chatModel,
        prompt: prompt,
        stream: true,
      });

      for await (const part of response) {
        onChunk(part.response);
      }

      console.log("Streaming completed");

      // Format sources
      const sources = relevantDocs.map((doc) => ({
        text: doc.pageContent.substring(0, 150) + "...",
        fileName: doc.metadata.fileName || "unknown",
        chunkIndex: doc.metadata.chunkIndex || 0,
        page: doc.metadata.page || doc.metadata.loc?.pageNumber || 0,
      }));

      return {
        sources: sources,
      };
    } catch (error) {
      console.error("Error in streaming chat query:", error);
      throw error;
    }
  }

  // Set chat model
  setChatModel(model) {
    this.chatModel = model;
  }

  // Get current chat model
  getChatModel() {
    return this.chatModel;
  }

  // Set top K for retrieval
  setTopK(k) {
    this.topK = k;
  }
}

module.exports = new ChatService();
