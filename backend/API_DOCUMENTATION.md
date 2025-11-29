# DocuChat API Documentation

Base URL: `http://localhost:3000`

## Table of Contents
- [Health Check](#health-check)
- [Upload PDF](#upload-pdf)
- [Chat (Non-Streaming)](#chat-non-streaming)
- [Chat (Streaming)](#chat-streaming)
- [Get Document Stats](#get-document-stats)

---

## Health Check

Check if the API server is running.

**Endpoint:** `GET /api/health`

**Response:**
```json
{
  "status": "ok",
  "message": "DocuChat API is running"
}
```

**cURL Example:**
```bash
curl http://localhost:3000/api/health
```

---

## Upload PDF

Upload a PDF file to be processed, chunked, embedded, and stored in the vector database.

**Endpoint:** `POST /api/upload`

**Content-Type:** `multipart/form-data`

**Request Parameters:**
- `pdf` (file): PDF file to upload
  - Maximum file size: 10MB
  - Only `.pdf` files are accepted

**Response:**
```json
{
  "message": "PDF processed successfully",
  "success": true,
  "fileName": "example.pdf",
  "chunksProcessed": 25,
  "totalDocuments": 25
}
```

**Error Responses:**

*No file uploaded (400):*
```json
{
  "error": "No file uploaded"
}
```

*Invalid file type (400):*
```json
{
  "error": "Only PDF files are allowed"
}
```

*File too large (413):*
```json
{
  "error": "File too large"
}
```

*Processing error (500):*
```json
{
  "error": "Error message describing what went wrong"
}
```

**cURL Example:**
```bash
# Upload a PDF file
curl -X POST http://localhost:3000/api/upload \
  -F "pdf=@/path/to/your/document.pdf"

# Example with a specific file
curl -X POST http://localhost:3000/api/upload \
  -F "pdf=@./data.pdf"
```

**JavaScript Fetch Example:**
```javascript
const formData = new FormData();
formData.append('pdf', fileInput.files[0]);

const response = await fetch('http://localhost:3000/api/upload', {
  method: 'POST',
  body: formData
});

const result = await response.json();
console.log(result);
```

---

## Chat (Non-Streaming)

Ask a question about the uploaded PDF documents. Returns the complete answer in a single response.

**Endpoint:** `POST /api/chat`

**Content-Type:** `application/json`

**Request Body:**
```json
{
  "question": "What is this document about?"
}
```

**Response:**
```json
{
  "answer": "Based on the document, this is about...",
  "sources": [
    {
      "text": "Relevant chunk of text from the document...",
      "metadata": {
        "fileName": "example.pdf",
        "chunkIndex": 5,
        "totalChunks": 25
      },
      "score": 0.85
    }
  ]
}
```

**Error Responses:**

*No question provided (400):*
```json
{
  "error": "Question is required"
}
```

*No documents uploaded (400):*
```json
{
  "error": "No documents available. Please upload a PDF first."
}
```

*Server error (500):*
```json
{
  "error": "Error message"
}
```

**cURL Example:**
```bash
# Ask a question
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "question": "What is the main topic of this document?"
  }'

# Another example
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "question": "Can you summarize the key points?"
  }'
```

**JavaScript Fetch Example:**
```javascript
const response = await fetch('http://localhost:3000/api/chat', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    question: 'What is this document about?'
  })
});

const result = await response.json();
console.log('Answer:', result.answer);
console.log('Sources:', result.sources);
```

---

## Chat (Streaming)

Ask a question about the uploaded PDF documents. Returns the answer as a stream of Server-Sent Events (SSE).

**Endpoint:** `POST /api/chat/stream`

**Content-Type:** `application/json`

**Request Body:**
```json
{
  "question": "What is this document about?"
}
```

**Response Format:** Server-Sent Events (text/event-stream)

**Event Types:**

1. **Chunk Event** - Partial answer text:
```json
data: {"type": "chunk", "content": "Based on the "}
```

2. **Sources Event** - Relevant source documents:
```json
data: {
  "type": "sources",
  "content": [
    {
      "text": "Relevant text...",
      "metadata": {
        "fileName": "example.pdf",
        "chunkIndex": 5,
        "totalChunks": 25
      },
      "score": 0.85
    }
  ]
}
```

3. **Done Event** - Stream complete:
```json
data: {"type": "done"}
```

4. **Error Event** - Error occurred:
```json
data: {"type": "error", "content": "Error message"}
```

**Error Responses:**

*No question provided (400):*
```json
{
  "error": "Question is required"
}
```

*No documents uploaded (400):*
```json
{
  "error": "No documents available. Please upload a PDF first."
}
```

**cURL Example:**
```bash
# Stream a response
curl -X POST http://localhost:3000/api/chat/stream \
  -H "Content-Type: application/json" \
  -d '{
    "question": "Explain the main concepts in this document"
  }' \
  --no-buffer

# Save streaming output to file
curl -X POST http://localhost:3000/api/chat/stream \
  -H "Content-Type: application/json" \
  -d '{
    "question": "What are the key findings?"
  }' \
  --no-buffer > response.txt
```

**JavaScript EventSource Example:**
```javascript
// Note: EventSource doesn't support POST, so use fetch with streaming
const response = await fetch('http://localhost:3000/api/chat/stream', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    question: 'What is this document about?'
  })
});

const reader = response.body.getReader();
const decoder = new TextDecoder();

while (true) {
  const { done, value } = await reader.read();
  if (done) break;

  const chunk = decoder.decode(value);
  const lines = chunk.split('\n');

  for (const line of lines) {
    if (line.startsWith('data: ')) {
      const data = JSON.parse(line.substring(6));

      if (data.type === 'chunk') {
        console.log(data.content); // Print each chunk
      } else if (data.type === 'sources') {
        console.log('Sources:', data.content);
      } else if (data.type === 'done') {
        console.log('Stream complete');
      } else if (data.type === 'error') {
        console.error('Error:', data.content);
      }
    }
  }
}
```

---

## Get Document Stats

Get statistics about the loaded documents in the vector store.

**Endpoint:** `GET /api/chat/stats`

**Response:**
```json
{
  "documentCount": 25,
  "ready": true
}
```

**Fields:**
- `documentCount` (number): Total number of document chunks in the vector store
- `ready` (boolean): Whether the system is ready to answer questions (true if documentCount > 0)

**cURL Example:**
```bash
curl http://localhost:3000/api/chat/stats
```

**JavaScript Fetch Example:**
```javascript
const response = await fetch('http://localhost:3000/api/chat/stats');
const stats = await response.json();

console.log('Document count:', stats.documentCount);
console.log('Ready:', stats.ready);
```

---

## Complete Workflow Example

Here's a complete example of uploading a PDF and asking questions:

```bash
# 1. Check if server is running
curl http://localhost:3000/api/health

# 2. Upload a PDF
curl -X POST http://localhost:3000/api/upload \
  -F "pdf=@./my-document.pdf"

# 3. Check document stats
curl http://localhost:3000/api/chat/stats

# 4. Ask a question (non-streaming)
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "question": "What is this document about?"
  }'

# 5. Ask a question (streaming)
curl -X POST http://localhost:3000/api/chat/stream \
  -H "Content-Type: application/json" \
  -d '{
    "question": "Can you summarize the key points?"
  }' \
  --no-buffer
```

---

## Prerequisites

Before using the API, ensure:

1. **Server is running:**
   ```bash
   cd backend
   npm start
   ```

2. **Ollama is installed and running** with required models:
   ```bash
   # Install Ollama from https://ollama.ai

   # Pull required models
   ollama pull nomic-embed-text
   ollama pull llama3.2:3b
   ```

3. **Create uploads directory** (if not exists):
   ```bash
   mkdir -p uploads
   ```

---

## Error Handling

All endpoints follow a consistent error response format:

```json
{
  "error": "Description of what went wrong"
}
```

Common HTTP status codes:
- `200` - Success
- `400` - Bad Request (missing parameters, invalid input)
- `413` - Payload Too Large (file size exceeded)
- `500` - Internal Server Error (server-side error)

---

## Rate Limiting

Currently, there are no rate limits implemented. However, consider:
- PDF processing can be CPU intensive for large files
- Each chat request involves:
  - Embedding generation (via Ollama)
  - Vector similarity search
  - LLM response generation (via Ollama)

For production use, consider implementing rate limiting and request queuing.

---

## Technical Details

### PDF Processing Pipeline
1. **Upload**: File received via multipart/form-data
2. **Text Extraction**: PDF parsed using `pdf-parse` library
3. **Chunking**: Text split into 800-character chunks with 200-character overlap
4. **Embedding**: Each chunk embedded using Ollama's `nomic-embed-text` model
5. **Storage**: Embeddings stored in in-memory vector store with cosine similarity
6. **Cleanup**: Original PDF file deleted after processing

### Chat Pipeline
1. **Question Embedding**: User question embedded using `nomic-embed-text`
2. **Retrieval**: Top 3 most similar document chunks retrieved via cosine similarity
3. **Context Building**: Retrieved chunks formatted as context
4. **Generation**: LLM (`llama3.2:3b`) generates answer based on context
5. **Response**: Answer returned with source citations

### Vector Store
- **Type**: In-memory
- **Similarity**: Cosine similarity
- **Persistence**: None (data lost on server restart)
- **Retrieval**: Top-k retrieval (k=3 by default)

---

## Security Considerations

⚠️ **Important**: This is a development/MVP implementation. For production:

1. **File Upload Security:**
   - Implement virus scanning
   - Validate PDF structure
   - Add user authentication
   - Implement per-user file quotas

2. **API Security:**
   - Add authentication (JWT, OAuth)
   - Implement rate limiting
   - Add CORS restrictions
   - Input sanitization

3. **Data Persistence:**
   - Add database for vector storage
   - Implement user isolation
   - Add data encryption

4. **Resource Management:**
   - Add request queuing
   - Implement timeout handling
   - Add memory limits
   - Monitor Ollama resource usage
