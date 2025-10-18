import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import * as fs from "fs";
import * as path from "path";

export async function GET(
  req: MedusaRequest,
  res: MedusaResponse
) {
  try {
    console.log("Audio request - params:", req.params);
    console.log("Audio request - url:", req.url);

    const { filename } = req.params;

    console.log("Extracted filename:", filename);

    // Validate filename to prevent directory traversal
    if (!filename || filename.includes("..") || filename.includes("/")) {
      console.log("Invalid filename:", filename);
      return res.status(400).json({
        error: "Invalid filename",
        receivedFilename: filename,
        allParams: req.params,
      });
    }

    // Construct file path
    const audioDir = path.join(process.cwd(), "public", "audio");
    const filePath = path.join(audioDir, filename);

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        error: "Audio file not found",
      });
    }

    // Get file stats
    const stat = fs.statSync(filePath);

    // Set headers
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Content-Length", stat.size);
    res.setHeader("Accept-Ranges", "bytes");
    res.setHeader("Cache-Control", "public, max-age=31536000"); // Cache for 1 year

    // Stream the file
    const stream = fs.createReadStream(filePath);
    stream.pipe(res as any);

    // Handle stream errors
    stream.on("error", (error) => {
      console.error("Error streaming audio file:", error);
      if (!res.headersSent) {
        res.status(500).json({
          error: "Failed to stream audio file",
        });
      }
    });
  } catch (error) {
    console.error("Audio serve error:", error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
}
