import mongoose from "mongoose";
import { Request, Response, NextFunction } from "express";
import { v4 as uuidv4 } from "uuid";
import Part, { PartType, ConstituentPart } from "../models/Part";
import { AppError } from "../utils/AppError";
import { hasCircularDependency } from "../utils/circularCheck";

export const createPart = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { name, type, parts } = req.body;

    // Basic validation
    if (!name || !type) {
      return next(new AppError("Name and type are required", 400));
    }

    // Check if part with same name already exists
    const existingPart = await Part.findOne({ name });
    if (existingPart) {
      return next(new AppError("Part with this name already exists", 400));
    }

    // Validate part type
    if (type !== PartType.RAW && type !== PartType.ASSEMBLED) {
      return next(new AppError("Invalid part type", 400));
    }

    // For assembled parts, parts array is required
    if (type === PartType.ASSEMBLED) {
      if (!parts || !Array.isArray(parts) || parts.length === 0) {
        return next(
          new AppError("Parts array is required for assembled parts", 400)
        );
      }
    }

    // Generate new part ID
    const newPartId = uuidv4();

    // Check circular dependency for assembled parts
    if (type === PartType.ASSEMBLED && parts.length > 0) {
      const hasCycle = await hasCircularDependency(newPartId, parts);
      if (hasCycle) {
        return next(new AppError("Circular dependency detected", 400));
      }
    }

    // Create new part document
    const newPart = new Part({
      _id: newPartId,
      name,
      type,
      parts: type === PartType.ASSEMBLED ? parts : [],
      quantityInStock: 0,
    });

    await newPart.save();

    return res.status(201).json({
      id: newPartId,
      name: newPart.name,
      type: newPart.type,
      parts: newPart.parts || [],
    });
  } catch (error) {
    return next(error);
  }
};

export const addPartQuantity = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const partId = req.params.partId;
    const { quantity } = req.body;

    if (!quantity || quantity <= 0) {
      await session.abortTransaction();
      session.endSession();
      return next(new AppError("Quantity must be a positive number", 400));
    }

    // Fetch the part with session to participate in transaction
    const part = await Part.findById(partId).session(session);
    if (!part) {
      await session.abortTransaction();
      session.endSession();
      return next(new AppError("Part not found", 404));
    }

    if (part.type === PartType.RAW) {
      // Simply increase quantity for raw parts
      part.quantityInStock += quantity;
      await part.save({ session });

      await session.commitTransaction();
      session.endSession();

      return res.json({ status: "SUCCESS" });
    }

    // ASSEMBLED part: deduct constituent parts atomically

    async function deductConstituentParts(
      parts: ConstituentPart[],
      qtyMultiplier: number
    ): Promise<void> {
      for (const { partId: childPartId, quantity: childQty } of parts) {
        const totalRequired = childQty * qtyMultiplier;

        const childPart = await Part.findById(childPartId).session(session);
        if (!childPart) {
          throw new AppError(`Constituent part not found: ${childPartId}`, 400);
        }

        if (childPart.quantityInStock < totalRequired) {
          throw new AppError(`Insufficient quantity - ${childPart.name}`, 400);
        }

        if (childPart.type === PartType.ASSEMBLED && childPart.parts?.length) {
          // Recursive deduction for nested assembled parts
          await deductConstituentParts(childPart.parts, totalRequired);
        }

        // Deduct quantity
        childPart.quantityInStock -= totalRequired;
        await childPart.save({ session });
      }
    }

    // Perform deduction of constituents
    await deductConstituentParts(part.parts || [], quantity);

    // Finally, add quantity to assembled part
    part.quantityInStock += quantity;
    await part.save({ session });

    await session.commitTransaction();
    session.endSession();

    return res.json({ status: "SUCCESS" });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    next(error);
  }
};
