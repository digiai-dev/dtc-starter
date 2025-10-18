import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import multer from "multer";
import { transcribeAudio } from "../../../../services/elevenlabs";
import { Modules } from "@medusajs/framework/utils";
import { createCartWorkflow } from "@medusajs/medusa/core-flows";

// Configure multer for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024, // 25MB limit (ElevenLabs supports up to 3GB, but we limit for performance)
  },
  fileFilter: (req, file, cb) => {
    // Accept audio files
    const allowedMimes = [
      "audio/mpeg",
      "audio/mp3",
      "audio/wav",
      "audio/webm",
      "audio/ogg",
      "audio/m4a",
      "audio/mp4",
    ];

    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Invalid file type. Only audio files are allowed."));
    }
  },
});

// Helper to get or create cart (same as main chat route)
async function getOrCreateCart(
  req: MedusaRequest,
  res: MedusaResponse
): Promise<string> {
  const cookieCartId = req.cookies?._medusa_cart_id;

  if (cookieCartId) {
    try {
      const cartModuleService = req.scope.resolve(Modules.CART);
      await cartModuleService.retrieveCart(cookieCartId);
      return cookieCartId;
    } catch (error) {
      // Cart not found, will create new one
    }
  }

  if (req.session?.cartId) {
    try {
      const cartModuleService = req.scope.resolve(Modules.CART);
      await cartModuleService.retrieveCart(req.session.cartId);
      res.cookie("_medusa_cart_id", req.session.cartId, {
        maxAge: 1000 * 60 * 60 * 24 * 365,
        httpOnly: true,
        sameSite: "lax",
      });
      return req.session.cartId;
    } catch (error) {
      // Cart not found
    }
  }

  // Create new cart
  const regionModuleService = req.scope.resolve(Modules.REGION);
  const [regions] = await regionModuleService.listAndCountRegions(
    {},
    { take: 1 }
  );

  if (!regions || regions.length === 0) {
    throw new Error("No regions available. Please configure regions first.");
  }

  const region = regions[0];

  const { result } = await createCartWorkflow(req.scope).run({
    input: {
      region_id: region.id,
      currency_code: region.currency_code,
    },
  });

  res.cookie("_medusa_cart_id", result.id, {
    maxAge: 1000 * 60 * 60 * 24 * 365,
    httpOnly: true,
    sameSite: "lax",
  });

  if (req.session) {
    req.session.cartId = result.id;
  }

  return result.id;
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  try {
    // Use multer middleware to handle file upload
    const uploadMiddleware = upload.single("audio");

    await new Promise<void>((resolve, reject) => {
      uploadMiddleware(req as any, res as any, (err: any) => {
        if (err) reject(err);
        else resolve();
      });
    });

    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({
        error: "No audio file uploaded. Please provide an audio file.",
      });
    }

    console.log("Received audio file:", {
      filename: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
    });

    // Transcribe audio using ElevenLabs
    const transcribedText = await transcribeAudio(
      req.file.buffer,
      req.file.originalname
    );

    console.log("Transcribed text:", transcribedText);

    // Get or create cart
    const cartId = await getOrCreateCart(req, res);

    return res.json({
      text: transcribedText,
      cartId: cartId,
    });
  } catch (error) {
    console.error("Transcribe API Error:", error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
}
