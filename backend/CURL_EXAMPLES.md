# DocuChat API - Quick cURL Reference

## Health Check
```bash
curl http://localhost:3000/api/health
```

---

## Upload PDF
```bash
# Basic upload
curl -X POST http://localhost:3000/api/upload \
  -F "pdf=@/path/to/document.pdf"

# With verbose output
curl -v -X POST http://localhost:3000/api/upload \
  -F "pdf=@./data.pdf"
```

---

## Get Document Stats
```bash
curl http://localhost:3000/api/chat/stats
```

---

## Chat - Non-Streaming
```bash
# Simple question
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"question": "What is this document about?"}'

# Pretty print JSON response
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"question": "Summarize the key points"}' | jq

# Save response to file
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"question": "What are the main findings?"}' > response.json
```

---

## Chat - Streaming
```bash
# Stream response
curl -X POST http://localhost:3000/api/chat/stream \
  -H "Content-Type: application/json" \
  -d '{"question": "Explain the main concepts"}' \
  --no-buffer

# Save streaming output
curl -X POST http://localhost:3000/api/chat/stream \
  -H "Content-Type: application/json" \
  -d '{"question": "What are the conclusions?"}' \
  --no-buffer > stream.txt
```

---

## Complete Workflow
```bash
#!/bin/bash

# 1. Check health
echo "=== Checking server health ==="
curl http://localhost:3000/api/health
echo -e "\n"

# 2. Upload PDF
echo "=== Uploading PDF ==="
curl -X POST http://localhost:3000/api/upload \
  -F "pdf=@./data.pdf"
echo -e "\n"

# 3. Check stats
echo "=== Checking document stats ==="
curl http://localhost:3000/api/chat/stats
echo -e "\n"

# 4. Ask question
echo "=== Asking question ==="
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"question": "What is this document about?"}'
echo -e "\n"
```

---

## Testing Error Cases
```bash
# No file uploaded
curl -X POST http://localhost:3000/api/upload

# No question provided
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{}'

# Invalid file type
curl -X POST http://localhost:3000/api/upload \
  -F "pdf=@./test.txt"
```

---

## Advanced Usage

### Multiple Questions in Sequence
```bash
# Create a script to ask multiple questions
questions=(
  "What is the main topic?"
  "Who are the authors?"
  "What are the conclusions?"
)

for q in "${questions[@]}"; do
  echo "Question: $q"
  curl -X POST http://localhost:3000/api/chat \
    -H "Content-Type: application/json" \
    -d "{\"question\": \"$q\"}" | jq -r '.answer'
  echo -e "\n---\n"
done
```

### Upload Multiple PDFs
```bash
# Upload multiple PDFs in sequence
for pdf in *.pdf; do
  echo "Uploading: $pdf"
  curl -X POST http://localhost:3000/api/upload \
    -F "pdf=@$pdf"
  echo -e "\n"
done
```

### Monitor Streaming with Timestamps
```bash
curl -X POST http://localhost:3000/api/chat/stream \
  -H "Content-Type: application/json" \
  -d '{"question": "Explain the document"}' \
  --no-buffer | while IFS= read -r line; do
    echo "[$(date +%H:%M:%S)] $line"
  done
```

---

## Environment Variables

### Using Custom Port
```bash
# If server is running on different port
export API_URL="http://localhost:5000"
curl $API_URL/api/health
```

### Using in CI/CD
```bash
# Wait for server to be ready
until curl -sf http://localhost:3000/api/health > /dev/null; do
  echo "Waiting for server..."
  sleep 1
done

echo "Server is ready!"
```

---

## With Authentication (Future)
```bash
# When authentication is added, use:
TOKEN="your-jwt-token"

curl -X POST http://localhost:3000/api/upload \
  -H "Authorization: Bearer $TOKEN" \
  -F "pdf=@document.pdf"

curl -X POST http://localhost:3000/api/chat \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"question": "What is this about?"}'
```
