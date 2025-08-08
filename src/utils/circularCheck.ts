// Assuming Part and ConstituentPart are already defined

import Part from "../models/Part";

export async function hasCircularDependency(
  rootPartId: string,
  partsToCheck: { partId: string; quantity: number }[],
  visited: Set<string> = new Set()
): Promise<boolean> {
  for (const { partId } of partsToCheck) {
    // Direct circular dependency: current part equals root part
    if (partId === rootPartId) {
      return true;
    }

    // Cycle detected if part already visited in this path
    if (visited.has(partId)) {
      return true;
    }

    visited.add(partId); // Mark this partId as visited before recursion

    const part = await Part.findById(partId);
    if (!part) {
      visited.delete(partId); // Cleanup visited set before continue
      continue;
    }

    if (part.type === "ASSEMBLED" && part.parts && part.parts.length > 0) {
      const circular = await hasCircularDependency(
        rootPartId,
        part.parts,
        visited
      );
      if (circular) return true;
    }

    visited.delete(partId); // Backtrack: remove from visited set after recursion
  }

  return false;
}
