import fs from "fs/promises";
import path from "path";
import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";

const getDriver = () => process.env.STORAGE_DRIVER || "local";
const getUploadDir = () => process.env.UPLOAD_DIR || "uploads";

const buildLocalPath = (key) => path.resolve(getUploadDir(), key);

const getS3Client = () => {
  const region = process.env.S3_REGION || "auto";
  const endpoint = process.env.S3_ENDPOINT;
  const accessKeyId = process.env.S3_ACCESS_KEY_ID;
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;

  if (!accessKeyId || !secretAccessKey) {
    throw new Error("Missing S3 credentials");
  }

  return new S3Client({
    region,
    endpoint,
    forcePathStyle: Boolean(endpoint),
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
};

const getPublicBaseUrl = () => process.env.S3_PUBLIC_URL || "";

export const saveObject = async ({
  key,
  buffer,
  contentType,
  cacheControl,
}) => {
  if (getDriver() === "s3") {
    const bucket = process.env.S3_BUCKET;
    if (!bucket) {
      throw new Error("Missing S3_BUCKET");
    }
    const client = getS3Client();
    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: buffer,
        ContentType: contentType,
        CacheControl: cacheControl,
      })
    );
    const base = getPublicBaseUrl();
    if (!base) {
      throw new Error("Missing S3_PUBLIC_URL for public access");
    }
    return `${base.replace(/\/$/, "")}/${key}`;
  }

  const target = buildLocalPath(key);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, buffer);
  return null;
};

export const getLocalUrl = (key, baseUrl) => {
  if (!key) return "";
  const base = baseUrl.replace(/\/$/, "");
  return `${base}/uploads/${key}`;
};

export const deleteObjects = async (keys = []) => {
  const uniqueKeys = [...new Set(keys.filter(Boolean))];
  if (!uniqueKeys.length) return;

  if (getDriver() === "s3") {
    const bucket = process.env.S3_BUCKET;
    if (!bucket) return;
    const client = getS3Client();
    await Promise.all(
      uniqueKeys.map((key) =>
        client
          .send(
            new DeleteObjectCommand({
              Bucket: bucket,
              Key: key,
            })
          )
          .catch(() => undefined)
      )
    );
    return;
  }

  await Promise.all(
    uniqueKeys.map(async (key) => {
      const target = buildLocalPath(key);
      try {
        await fs.unlink(target);
      } catch {
        // Ignore missing files
      }
    })
  );
};

export const getStorageDriver = () => getDriver();
