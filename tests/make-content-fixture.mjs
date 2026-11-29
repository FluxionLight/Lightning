import { deflateSync } from "node:zlib";
import { mkdir, writeFile } from "node:fs/promises";

const objects = [];
const add = value => { objects.push(Buffer.from(value)); return objects.length; };
const stream = (dictionary, bytes) => add(Buffer.concat([
  Buffer.from(`<< ${dictionary} /Length ${bytes.length} >>\nstream\n`), bytes, Buffer.from("\nendstream"),
]));
add("<< /Type /Catalog /Pages 2 0 R >>");
add("<< /Type /Pages /Count 5 /Kids [7 0 R 9 0 R 11 0 R 13 0 R 15 0 R] >>");
add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
stream("/Type /XObject /Subtype /Image /Width 2 /Height 1 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode", deflateSync(Buffer.from([220, 50, 20, 255, 255, 255])));
stream("/Type /XObject /Subtype /Form /BBox [0 0 160 80] /Resources << /XObject << /Im 4 0 R >> >>", Buffer.from("q 160 0 0 80 0 0 cm /Im Do Q"));
stream("/Type /XObject /Subtype /Form /BBox [0 0 200 120] /Resources << /XObject << /Nested 5 0 R >> >>", Buffer.from("q 1 0 0 1 20 20 cm /Nested Do Q"));
const contents = [
  "BT /F1 18 Tf 0 g 25 360 Td (Selectable text) Tj ET\n0.5 g 10 10 30 30 re f\nq 160 0 0 80 50 150 cm /Im Do Q\nBT /F1 14 Tf 0 g 65 170 Td (Over image) Tj ET",
  "q 300 0 0 400 0 0 cm /Im Do Q",
  "BT /F1 18 Tf 0 g 25 360 Td (Nested images) Tj ET\nq 1 0 0 1 30 130 cm /Nested Do Q",
  "BT /F1 18 Tf 0 g 25 360 Td (Rotated text) Tj ET",
];
for (let index = 0; index < contents.length; index++) {
  add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 400] ${index === 3 ? "/Rotate 90" : ""} /Resources << /Font << /F1 3 0 R >> /XObject << /Im 4 0 R /Nested 6 0 R >> >> /Contents ${8 + index * 2} 0 R >>`);
  stream("", Buffer.from(contents[index]));
}
add("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 400] /Resources << /XObject << /Im 17 0 R >> >> /Contents 16 0 R >>");
stream("", Buffer.from("q 80 150 100 80 re W n 160 0 0 80 50 150 cm /Im Do Q"));
stream("/Type /XObject /Subtype /Image /Width 2 /Height 1 /ColorSpace /DeviceRGB /BitsPerComponent 8 /SMask 18 0 R /Filter /FlateDecode", deflateSync(Buffer.from([220, 50, 20, 255, 255, 255])));
stream("/Type /XObject /Subtype /Image /Width 2 /Height 1 /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /FlateDecode", deflateSync(Buffer.from([128, 255])));
let offset = 9;
const chunks = [Buffer.from("%PDF-1.7\n")], offsets = [0];
for (let index = 0; index < objects.length; index++) {
  offsets.push(offset);
  const chunk = Buffer.concat([Buffer.from(`${index + 1} 0 obj\n`), objects[index], Buffer.from("\nendobj\n")]);
  chunks.push(chunk);
  offset += chunk.length;
}
const xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.slice(1).map(value => `${String(value).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${offset}\n%%EOF\n`;
chunks.push(Buffer.from(xref));
await mkdir("tests/fixtures", { recursive: true });
await writeFile("tests/fixtures/content-sample.pdf", Buffer.concat(chunks));
