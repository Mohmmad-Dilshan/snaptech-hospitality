import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  QR_PRINT_LAYOUTS,
  chunkPrintableCards,
  countA4Pages,
  expandCardCopies,
  getFillPageCopies,
  getQrPrintLayout,
} from "../src/lib/qr/print-layouts.ts";

describe("QR print layout engine", () => {
  it("provides balanced A4 presets from 1 to 12 per page", () => {
    assert.deepEqual(
      QR_PRINT_LAYOUTS.map((l) => l.perPage),
      [1, 2, 4, 6, 9, 12],
    );
    assert.equal(getQrPrintLayout(6).cols, 2);
    assert.equal(getQrPrintLayout(6).rows, 3);
    assert.equal(getQrPrintLayout(12).cols, 3);
    assert.equal(getQrPrintLayout(12).rows, 4);
  });

  it("chunks cards into exact A4 pages without losing items", () => {
    const cards = ["T1", "T2", "T3", "T4", "T5", "T6", "T7"];
    const pages = chunkPrintableCards(cards, 6);
    assert.equal(pages.length, 2);
    assert.deepEqual(pages[0], ["T1", "T2", "T3", "T4", "T5", "T6"]);
    assert.deepEqual(pages[1], ["T7"]);
    assert.equal(countA4Pages(7, 6), 2);
    assert.equal(countA4Pages(0, 6), 0);
    assert.equal(countA4Pages(12, 12), 1);
  });

  it("expands copies per QR safely within bounds and computes fill-page copies", () => {
    assert.deepEqual(expandCardCopies(["T1", "T2"], 2), ["T1", "T1", "T2", "T2"]);
    assert.equal(expandCardCopies(["T1"], 99).length, 24);
    assert.equal(expandCardCopies(["T1"], 0).length, 1);
    assert.equal(getFillPageCopies(1, 12), 12);
    assert.equal(getFillPageCopies(2, 6), 3);
    assert.equal(getFillPageCopies(3, 9), 3);
    assert.equal(getFillPageCopies(0, 6), 1);
  });
});
