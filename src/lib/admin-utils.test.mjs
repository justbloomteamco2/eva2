import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCsvDocument,
  escapeCsvCell,
  isSafeAssetPathOrHttpsUrl,
  isSafeHttpUrl,
  isSafeStoragePath,
  mapPortfolioRow
} from "./admin-utils.js";

test("escapeCsvCell neutralizes spreadsheet formula injection and escapes quotes", () => {
  assert.equal(escapeCsvCell("=CMD|' /C calc'!A0"), `"'=CMD|' /C calc'!A0"`);
  assert.equal(escapeCsvCell("  +SUM(A1:A2)"), `"'  +SUM(A1:A2)"`);
  assert.equal(escapeCsvCell('@evil'), `"'@evil"`);
  assert.equal(escapeCsvCell('Hello "World"'), '"Hello ""World"""');
  assert.equal(escapeCsvCell(["Reels", "Events"]), '"Reels; Events"');
  assert.equal(escapeCsvCell(null), '""');
});

test("buildCsvDocument outputs header and escaped CRLF rows", () => {
  const csv = buildCsvDocument(
    [{ key: "name", label: "Name" }, { key: "note", label: "Note" }],
    [{ name: "Asha", note: "-1+2" }]
  );
  assert.equal(csv, '"Name","Note"\r\n"Asha","\'-1+2"');
});

test("URL and storage path validators reject unsafe schemes and traversal", () => {
  assert.equal(isSafeHttpUrl("https://instagram.com/bardapure"), true);
  assert.equal(isSafeHttpUrl("javascript:alert(1)"), false);
  assert.equal(isSafeAssetPathOrHttpsUrl("/images/instagram/test.jpg"), true);
  assert.equal(isSafeAssetPathOrHttpsUrl("/images/../secret.env"), false);
  assert.equal(isSafeAssetPathOrHttpsUrl("http://insecure.example.com/a.jpg"), false);
  assert.equal(isSafeAssetPathOrHttpsUrl("https://cdn.example.com/a.jpg"), true);
  assert.equal(isSafeStoragePath("ifi/abc/profile.jpg"), true);
  assert.equal(isSafeStoragePath("../private/file.jpg"), false);
  assert.equal(isSafeStoragePath("/abs/path.jpg"), false);
});

test("mapPortfolioRow normalizes valid rows and guards unsafe media links", () => {
  const mapped = mapPortfolioRow({
    id: "123",
    slug: "sample-campaign",
    title: "Sample Campaign",
    category: "Brand Activation",
    location: "Bidar",
    year: "2025",
    format: "Reel",
    image_url: "javascript:alert(1)",
    instagram_url: "https://www.instagram.com/p/test/",
    deliverables: ["Reels", "Coverage", ""]
  });
  assert.equal(mapped.slug, "sample-campaign");
  assert.equal(mapped.image, "/images/instagram/royal-enfield-flying-flea-ride.jpg");
  assert.deepEqual(mapped.deliverables, ["Reels", "Coverage"]);
  assert.equal(mapPortfolioRow({ title: "No slug" }), null);
});
