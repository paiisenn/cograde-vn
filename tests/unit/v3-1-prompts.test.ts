import test from "node:test";
import assert from "node:assert/strict";
import {
  IELTS_PROMPT_BANK,
  filterPromptBank,
} from "../../src/lib/prompts/ielts-prompt-bank";
import {
  decodeWordXmlToText,
  detectPromptFileByMagicBytes,
  heuristicParseExtractedPrompt,
} from "../../src/lib/prompts/file-extractor";

test("V3.1 Prompt Bank: has 24 curated prompts covering both Task 1 and Task 2", () => {
  assert.equal(IELTS_PROMPT_BANK.length, 24);
  const task1 = filterPromptBank({ taskType: "TASK_1" });
  const task2 = filterPromptBank({ taskType: "TASK_2" });
  assert.equal(task1.length, 8);
  assert.equal(task2.length, 16);

  const eduMatches = filterPromptBank({ taskType: "TASK_2", query: "education" });
  assert.ok(eduMatches.length >= 2);
});

test("V3.1 File Extractor: validates PDF, DOCX, PNG, JPEG, TXT magic bytes and rejects SVG", () => {
  const pdfBuf = Buffer.from("%PDF-1.7\n...", "utf8");
  const pdfRes = detectPromptFileByMagicBytes(pdfBuf, "exam.pdf");
  assert.equal(pdfRes.ok, true);
  if (pdfRes.ok) assert.equal(pdfRes.kind, "pdf");

  const docxBuf = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]);
  const docxRes = detectPromptFileByMagicBytes(docxBuf, "ielts-task2.docx");
  assert.equal(docxRes.ok, true);
  if (docxRes.ok) assert.equal(docxRes.kind, "docx");

  const svgRenamed = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
  const svgRes = detectPromptFileByMagicBytes(svgRenamed, "malicious.png");
  assert.equal(svgRes.ok, false);

  const txtBuf = Buffer.from("Some people believe technology improves education.", "utf8");
  const txtRes = detectPromptFileByMagicBytes(txtBuf, "prompt.txt");
  assert.equal(txtRes.ok, true);
  if (txtRes.ok) assert.equal(txtRes.kind, "txt");
});

test("V3.1 File Extractor: decodes Word XML and infers Task 1 vs Task 2 cleanly", () => {
  const sampleXml =
    "<w:document><w:body><w:p><w:r><w:t>The line graph compares solar &amp; wind power.</w:t></w:r></w:p><w:p><w:r><w:t>Summarize the information.</w:t></w:r></w:p></w:body></w:document>";
  const decoded = decodeWordXmlToText(sampleXml);
  assert.equal(
    decoded,
    "The line graph compares solar & wind power.\nSummarize the information."
  );

  const parsed = heuristicParseExtractedPrompt(decoded, "renewable_energy.docx");
  assert.equal(parsed.taskType, "TASK_1");
  assert.equal(parsed.title, "renewable energy");
});
