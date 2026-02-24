# PulseChat

Production-ready private room chat with real-time messaging and server-enforced self-destruct timers.

## Stack
- Frontend: Next.js (React)
- Backend: Node.js + Express + Socket.IO
- Database: MongoDB (TTL index for message expiry)

## Features
- Create/join rooms with unique code or shareable link
- Rooms persist in MongoDB with metadata (createdAt, lastActiveAt)
- Real-time messaging via Socket.IO
- Messages expire server-side using TTL index + backend sweep job
- Optional photo attachments with the same expiry model
- Upload progress with optimistic placeholders and retry for image messages
- Mobile-first UI with purple love-themed aesthetic, timers, and micro-animations
- Rate limiting, input validation, and basic abuse protection

## Project Structure
- `backend` - Express API + Socket.IO server
- `frontend` - Next.js app

## Local Setup

### 1) Backend

```bash
cd /Users/ankurpandey/Documents/web/backend
npm install
npm run dev
```

Environment variables (already added in `.env` for local run):

```env
PORT=8080
MONGO_URI=your_mongo_uri
JWT_SECRET=your_secret
CLIENT_ORIGIN=http://localhost:3000
MESSAGE_SWEEP_MS=1000
ROOM_CODE_LENGTH=6
MAX_MESSAGE_LENGTH=500
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX=120
UPLOAD_DIR=uploads
MAX_IMAGE_MB=5
IMAGE_MAX_WIDTH=1280
IMAGE_THUMB_WIDTH=320
IMAGE_QUALITY=80
STORAGE_DRIVER=local
PUBLIC_BASE_URL=http://localhost:8080
S3_BUCKET=
S3_REGION=auto
S3_ENDPOINT=
S3_ACCESS_KEY_ID=
S3_SECRET_ACCESS_KEY=
S3_PUBLIC_URL=
```

### 2) Frontend

```bash
cd /Users/ankurpandey/Documents/web/frontend
npm install
npm run dev
```

Environment variables (already added in `.env` for local run):

```env
NEXT_PUBLIC_API_URL=http://localhost:8080
NEXT_PUBLIC_SOCKET_URL=http://localhost:8080
```

Open `http://localhost:3000`.

## Deployment

### Backend (Render / Railway / Fly.io)
- Build command: `npm install`
- Start command: `npm run start`
- Set env vars: `MONGO_URI`, `JWT_SECRET`, `CLIENT_ORIGIN`, `PORT` (platform often injects `PORT`)

### Frontend (Vercel)
- Import the `frontend` directory as the project root
- Set env vars: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SOCKET_URL`
- Deploy

## Notes
- TTL index deletes expired messages at the database level. The backend also runs a sweep every second to emit `message:delete` events so clients remove messages simultaneously.
- Image uploads are stored locally in `backend/uploads` for development by default. For production, set `STORAGE_DRIVER=s3` and use object storage (S3 or Cloudflare R2). The expiry job also deletes remote objects.
- Compression/thumbnailing: uploads are converted to JPEG, resized to `IMAGE_MAX_WIDTH`, and a `IMAGE_THUMB_WIDTH` thumbnail is generated.
- Rotate the provided credentials if they were publicly exposed.

## S3 / Cloudflare R2 Setup

### S3
Set:
```
STORAGE_DRIVER=s3
S3_BUCKET=your-bucket
S3_REGION=your-region
S3_ACCESS_KEY_ID=your-access-key
S3_SECRET_ACCESS_KEY=your-secret
S3_PUBLIC_URL=https://your-bucket.s3.amazonaws.com
```

### R2
Set:
```
STORAGE_DRIVER=s3
S3_BUCKET=your-r2-bucket
S3_REGION=auto
S3_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
S3_ACCESS_KEY_ID=your-r2-access-key
S3_SECRET_ACCESS_KEY=your-r2-secret
S3_PUBLIC_URL=https://your-public-domain-or-r2-public-bucket-url
```
