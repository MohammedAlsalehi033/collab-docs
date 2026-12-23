import { expect, test } from "vitest";
import { readFile } from "../lib/import";
import { markdown } from "../lib/markdown";

const read = (name: string, ...parts: BlobPart[]) => readFile(new File(parts, name));
const textOf = async (name: string, text: string) => JSON.stringify((await read(name, text)).content);

test("Markdown keeps its formatting", async () => {
  const { title, content } = await read("My plan.md", "# Goals\n\n**bold** *italic*\n\n- one\n\n1. first\n");
  expect(title).toBe("My plan");
  expect(content.content?.map((node) => node.type)).toEqual([
    "heading",
    "paragraph",
    "bulletList",
    "orderedList",
  ]);
  expect(content.content?.[1].content?.[0].marks).toEqual([{ type: "bold" }]);
});

test("unsupported Markdown is kept as text, not lost", async () => {
  expect(await textOf("a.md", "| Name | Cost |\n|---|---|\n| Tea | 5 |")).toContain("| Tea | 5 |");
  expect(await textOf("a.md", "- [ ] call Bob")).toContain("[ ] call Bob");
  const image = await textOf("a.md", "![A chart](https://example.com/x.png)");
  expect(image).toContain("A chart");
  expect(image).toContain("https://example.com/x.png");
});

test("Markdown common in README files is accepted", async () => {
  const codeLink = await textOf("a.md", "[`code`](https://example.com) and **`bold`**");
  expect(codeLink).toContain("https://example.com");

  const badge = await textOf("a.md", "[![build](https://img.test/x.svg)](https://ci.test)");
  expect(badge).toContain("https://ci.test");
  expect(badge).not.toContain("img.test");

  expect(await textOf("a.md", "Run:\n\n  ```bash\n  npm test\n  ```")).toContain("npm test");
});

test("plain text keeps its lines and is not read as Markdown", async () => {
  const { content } = await read("NOTES.TXT", "# not a heading\r\n\r\nlast");
  expect(content.content?.map((node) => node.content?.[0]?.text)).toEqual([
    "# not a heading",
    undefined,
    "last",
  ]);
});

test("empty files become empty documents", async () => {
  const files = [["a.txt", ""], ["a.md", ""], ["a.md", "[ref]: https://example.com"]];
  for (const [name, text] of files) {
    expect((await read(name, text)).content).toEqual({ type: "doc", content: [{ type: "paragraph" }] });
  }
});

test("other files are rejected with a clear message", async () => {
  await expect(read("a.docx", "x")).rejects.toThrow("Choose a .txt or .md file");
  await expect(read("a.txt", "x".repeat(501 * 1024))).rejects.toThrow("up to 500 KB");
  await expect(read("a.txt", new Uint8Array([0xff, 0xfe, 0, 1]))).rejects.toThrow("not readable");
});

test("a document exported to Markdown can be imported again without changes", async () => {
  const text = (text: string, type?: string) => ({ type: "text", text, ...(type && { marks: [{ type }] }) });
  const paragraph = (...content: object[]) => ({ type: "paragraph", content });
  const content = [
    { type: "heading", attrs: { level: 2 }, content: [text("Plan")] },
    paragraph(text("bold", "bold"), text(" "), text("italic", "italic"), text(" "), text("under", "underline")),
    { type: "bulletList", content: [{ type: "listItem", content: [paragraph(text("one"))] }] },
    ...["# no heading", "- no list", "1. no list", "---", "2 * 3 * 4 <b>"].map((line) => paragraph(text(line))),
    { type: "codeBlock", attrs: { language: "md" }, content: [text("```\ncode\n```")] },
  ];
  const { content: imported } = await read("a.md", markdown.serialize({ type: "doc", content }));
  expect(imported.content).toEqual(content);
});
