# Project Plan: PDF Chat with RAG

## 1. Recommended Ollama Models

For your local RAG setup, you'll need TWO models:

### Embedding Model
- **`nomic-embed-text`** - Lightweight, fast, excellent for embeddings (274MB)
- Install: `ollama pull nomic-embed-text`

### Chat Model (choose based on your hardware)
- **`llama3.2:3b`** - Good balance, 2GB RAM (recommended for most systems)
- **`mistral:7b`** - Better quality, needs 8GB RAM
- **`phi3:mini`** - Very lightweight, 2.3GB (if limited resources)

## 2. Architecture Overview

```
PDF Upload → Text Extraction → Chunking → Embeddings → Vector Store
                                                             ↓
User Question → Embed Question → Similarity Search → Context + Question → LLM → Response
```

## 3. Tech Stack (JavaScript Only)

### Backend (Node.js)
- **Express.js** - API server
- **`pdf-parse`** - PDF text extraction
- **`ollama`** - Ollama client for Node.js
- **`langchain`** - Optional, helps with chunking and RAG orchestration

### Vector Storage Options
- **Simple**: In-memory with cosine similarity (good for MVP)
- **Better**: `hnswlib-node` - Fast vector search library
- **Production**: ChromaDB with JS client

### Frontend
- React or vanilla HTML/JS
- File upload component
- Chat interface

## 4. Implementation Flow

### Phase 1: PDF Processing
1. Upload PDF file
2. Extract text using pdf-parse
3. Split text into chunks (500-1000 chars with overlap)
4. Generate embeddings for each chunk using nomic-embed-text
5. Store chunks + embeddings in vector store

### Phase 2: Chat Interface
1. User asks question
2. Generate embedding for question
3. Find top-k similar chunks (cosine similarity)
4. Construct prompt: context chunks + user question
5. Send to chat model (llama3.2)
6. Stream response back to user

## 5. Project Structure

```
docuchat/
├── backend/
│   ├── server.js
│   ├── services/
│   │   ├── pdfProcessor.js
│   │   ├── embeddingService.js
│   │   ├── vectorStore.js
│   │   └── chatService.js
│   └── routes/
│       ├── upload.js
│       └── chat.js
├── frontend/
│   ├── index.html
│   ├── app.js
│   └── styles.css
├── uploads/ (temp PDF storage)
└── package.json
```

## 6. Key Considerations

- **Chunking Strategy**: 500-1000 characters with 100-200 char overlap
- **Vector Dimensions**: nomic-embed-text outputs 768-dimensional vectors
- **Context Window**: Keep 3-5 most relevant chunks (don't exceed model context)
- **Chunk Metadata**: Store page numbers, file name for citations

## 7. Implementation Steps

### Step 1: Setup
- Initialize Node.js project
- Install dependencies
- Pull required Ollama models

### Step 2: Backend Core
- Create Express server
- Implement PDF upload endpoint
- Build PDF text extraction service
- Implement chunking logic

### Step 3: Embedding & Vector Store
- Create embedding service with Ollama
- Build in-memory vector store with cosine similarity
- Test embedding generation and search

### Step 4: Chat Service
- Implement RAG query flow
- Create chat endpoint
- Add streaming support for responses

### Step 5: Frontend
- Build file upload UI
- Create chat interface
- Add real-time message streaming

### Step 6: Testing & Refinement
- Test with various PDF documents
- Optimize chunk size and overlap
- Fine-tune number of retrieved chunks
