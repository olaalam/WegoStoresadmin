import { lineKey, serialText } from "../Transfer/transferUtils";

// Turns preview lines into editable rows, keeping anything already entered
export const toRows = (lines, previous = []) => {
  const saved = new Map(previous.map((row) => [row.key, row]));

  return lines.map((line) => {
    const key = lineKey(line);
    const old = saved.get(key);
    const systemSerials = (line.serials ?? []).map(serialText);

    return {
      ...line,
      key,
      systemSerials,
      counted: old?.counted ?? String(line.systemQty),
      countedSerials: old?.countedSerials ?? systemSerials,
      adjustment: old?.adjustment ?? "",
      note: old?.note ?? "",
      cost: old?.cost ?? "",
    };
  });
};

export const countedQty = (row) =>
  row.hasSerial ? row.countedSerials.length : Number(row.counted);

export const difference = (row) => countedQty(row) - Number(row.systemQty);

export const getChoices = (diff) => {
  if (diff > 0) return ["purchase", "edit"];
  if (diff < 0) return ["waste", "edit"];
  return ["none"];
};

export const getAdjustment = (row) => {
  const choices = getChoices(difference(row));
  return choices.includes(row.adjustment) ? row.adjustment : choices[0];
};

export const validateRow = (row) => {
  if (!row.hasSerial && (row.counted === "" || Number(row.counted) < 0)) {
    return "Enter a counted quantity of 0 or more";
  }

  const adjustment = getAdjustment(row);

  if (row.hasSerial && adjustment !== "edit") {
    const missing = row.systemSerials.some(
      (s) => !row.countedSerials.includes(s)
    );
    const added = row.countedSerials.some(
      (s) => !row.systemSerials.includes(s)
    );
    if (
      (adjustment === "none" && (missing || added)) ||
      (adjustment === "purchase" && missing) ||
      (adjustment === "waste" && added)
    ) {
      return "These serials don't match this adjustment";
    }
  }

  if (adjustment !== "none" && !row.note.trim()) return "A note is required";

  if (
    adjustment === "purchase" &&
    (row.cost === "" || Number(row.cost) < 0)
  ) {
    return "Enter a unit cost of 0 or more";
  }

  return "";
};

export const toPayloadLine = (row) => {
  const adjustment = getAdjustment(row);
  return {
    productId: row.productId,
    ...(row.productValueId && { productValueId: row.productValueId }),
    attributes: row.attributes ?? [],
    systemQty: row.systemQty,
    countedQty: countedQty(row),
    serials: row.hasSerial ? row.countedSerials : [],
    adjustment,
    note: adjustment === "none" ? null : row.note.trim(),
    cost: adjustment === "purchase" ? Number(row.cost) : null,
  };
};