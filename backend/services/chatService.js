const ollama = require('ollama').default;
const embeddingService = require('./embeddingService');
const vectorStore = require('./vectorStore');

class ChatService {
  constructor() {
    this.chatModel = 'llama3.2:3b';
    this.topK = 4; // Number of relevant chunks to retrieve
  }

  // Query the RAG system
  async query(question) {
    try {
      // Step 1: Generate embedding for the question
      console.log('Generating embedding for question...');
      const questionEmbedding = await embeddingService.generateEmbedding(question);

      // Step 2: Search for relevant chunks
      console.log('Searching for relevant chunks...');
      const relevantDocs = vectorStore.search(questionEmbedding, this.topK);

      if (relevantDocs.length === 0) {
        return {
          answer: 'No documents found. Please upload a PDF first.',
          sources: []
        };
      }

      // Step 3: Construct context from relevant chunks
      const context = relevantDocs
        .map((doc, idx) => `[${idx + 1}] ${doc.text}`)
        .join('\n\n');

      // Step 4: Create prompt with context
      const prompt = this.buildPrompt(context, question);

      // Step 5: Generate answer using chat model
      console.log('Generating answer...');
      const response = await ollama.generate({
        model: this.chatModel,
        prompt: prompt,
        stream: false
      });

      return {
        answer: response.response,
        sources: relevantDocs.map(doc => ({
          text: doc.text.substring(0, 150) + '...',
          fileName: doc.metadata.fileName,
          chunkIndex: doc.metadata.chunkIndex,
          similarity: doc.similarity.toFixed(3)
        }))
      };
    } catch (error) {
      console.error('Error in chat query:', error);
      throw new Error(`Failed to process query: ${error.message}`);
    }
  }

  // Stream response from the chat model
  async queryStream(question, onChunk) {
    try {
      // Step 1: Generate embedding for the question
      const questionEmbedding = await embeddingService.generateEmbedding(question);

      // Step 2: Search for relevant chunks
      const relevantDocs = vectorStore.search(questionEmbedding, this.topK);

      if (relevantDocs.length === 0) {
        onChunk('No documents found. Please upload a PDF first.');
        return {
          sources: []
        };
      }

      // Step 3: Construct context
      const context = relevantDocs
        .map((doc, idx) => `[${idx + 1}] ${doc.text}`)
        .join('\n\n');

      // Step 4: Create prompt
      const prompt = this.buildPrompt(context, question);

      // Step 5: Stream response
      const response = await ollama.generate({
        model: this.chatModel,
        prompt: prompt,
        stream: true
      });

      for await (const part of response) {
        onChunk(part.response);
      }

      return {
        sources: relevantDocs.map(doc => ({
          text: doc.text.substring(0, 150) + '...',
          fileName: doc.metadata.fileName,
          chunkIndex: doc.metadata.chunkIndex,
          similarity: doc.similarity.toFixed(3)
        }))
      };
    } catch (error) {
      console.error('Error in streaming chat query:', error);
      throw error;
    }
  }

  // Build the RAG prompt
  buildPrompt(context, question) {
    return `You are a helpful assistant that answers questions based on the provided context from PDF documents.

Context from documents:
${context}

Question: ${question}

Instructions:
- Answer the question based ONLY on the information in the context above
- If the answer cannot be found in the context, say "I cannot find this information in the provided documents"
- Be concise and accurate
- Quote relevant parts when helpful

Answer:`;
  }

  // Set chat model (allow changing model)
  setChatModel(model) {
    this.chatModel = model;
  }

  // Get current chat model
  getChatModel() {
    return this.chatModel;
  }
}

module.exports = new ChatService();
