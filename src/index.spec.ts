import * as fs from "fs";
import {
  filetypeextension,
  filetypeinfo,
  filetypemime,
  filetypename,
  register,
} from "./index";

const getBytes = (filename: string) => {
  const file = require.resolve(`./testfiles/${filename}`);
  const buffer = fs.readFileSync(file);
  return Array.prototype.slice.call(buffer, 0);
};

describe("Tests the public API", () => {
  it("detects woff", () => {
    const bytes = getBytes("font.woff");
    const [result] = filetypeinfo(bytes);
    expect(result).toBeDefined();
    expect(result).toStrictEqual({
      typename: "woff",
      mime: "font/woff",
      extension: "woff",
    });
  });
  it("detects woff2", () => {
    const bytes = getBytes("inter.woff2");
    const [result] = filetypeinfo(bytes);
    expect(result).toBeDefined();
    expect(result).toStrictEqual({
      typename: "woff2",
      mime: "font/woff2",
      extension: "woff2",
    });
  });
  it("detects tar with offset", () => {
    const bytes = getBytes("a.tar");
    const [result] = filetypeinfo(bytes);
    expect(result).toBeDefined();
    expect(result.typename).toBe("tar");
  });

  it("reports the XZ MIME type for both xz and tar.xz", () => {
    const bytes = [0xfd, 0x37, 0x7a, 0x58, 0x5a, 0x00, 0x00, 0x04];
    expect(filetypemime(bytes)).toStrictEqual([
      "application/x-xz",
      "application/x-xz",
    ]);
  });

  it("detects apng", () => {
    const bytes = getBytes("a.apng");
    const result = filetypeinfo(bytes);
    expect(result).toHaveLength(2);
    const [png, apng] = result;
    expect(png.typename).toBe("png");
    expect(png.mime).toBe("image/png");
    expect(apng.typename).toBe("apng");
    expect(apng.mime).toBe("image/apng");
  });

  it("detects mp4", () => {
    const bytes = getBytes("a.mp4");
    const [result] = filetypeinfo(bytes);
    expect(result).toBeDefined();
    expect(result.typename).toBe("mp4");
    expect(result.mime).toBe("video/mp4");
  });

  describe("detects ogg containers", () => {
    it("detects ogv", () => {
      const bytes = getBytes("a.ogv");
      const [result] = filetypeinfo(bytes);
      expect(result).toBeDefined();
      expect(result.typename).toBe("ogv");
      expect(result.mime).toBe("video/ogg");
    });

    it("detects ogm", () => {
      const bytes = getBytes("a.ogm");
      const [result] = filetypeinfo(bytes);
      expect(result).toBeDefined();
      expect(result.typename).toBe("ogm");
      expect(result.mime).toBe("video/ogg");
    });

    it("detects oga", () => {
      const bytes = getBytes("a.oga");
      const [result] = filetypeinfo(bytes);
      expect(result).toBeDefined();
      expect(result.typename).toBe("oga");
      expect(result.mime).toBe("audio/ogg");
    });

    it("detects spx", () => {
      const bytes = getBytes("a.spx");
      const [result] = filetypeinfo(bytes);
      expect(result).toBeDefined();
      expect(result.typename).toBe("spx");
      expect(result.mime).toBe("audio/ogg");
    });

    it("detects ogg", () => {
      const bytes = getBytes("a.ogg");
      const [result] = filetypeinfo(bytes);
      expect(result).toBeDefined();
      expect(result.typename).toBe("ogg");
      expect(result.mime).toBe("audio/ogg");
    });

    it("detects ogx", () => {
      const bytes = getBytes("a.ogx");
      const [result] = filetypeinfo(bytes);
      expect(result).toBeDefined();
      expect(result.typename).toBe("ogx");
      expect(result.mime).toBe("application/ogg");
    });
  });

  it("detects webm as both audio and video", () => {
    // EBML header with DocType "webm"
    const bytes = [
      0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x86, 0x81, 0x01, 0x42, 0xf7, 0x81,
      0x01, 0x42, 0xf2, 0x81, 0x04, 0x42, 0xf3, 0x81, 0x08, 0x42, 0x82, 0x84,
      0x77, 0x65, 0x62, 0x6d,
    ];
    const result = filetypeinfo(bytes).filter((e) => e.typename === "webm");
    expect(result).toEqual([
      { typename: "webm", mime: "audio/webm", extension: "webm" },
      { typename: "webm", mime: "video/webm", extension: "webm" },
    ]);
  });

  describe("detects mov", () => {
    it("detects mov (moov)", () => {
      const bytes = getBytes("a.moov.mov");
      const [result] = filetypeinfo(bytes);
      expect(result).toBeDefined();
      expect(result.typename).toBe("mov");
      expect(result.extension).toBe("mov");
      expect(result.mime).toBe("video/quicktime");
    });
    it("detects mov (mdat)", () => {
      const bytes = getBytes("a.mdat.mov");
      const [result] = filetypeinfo(bytes);
      expect(result).toBeDefined();
      expect(result.typename).toBe("mov");
      expect(result.extension).toBe("mov");
      expect(result.mime).toBe("video/quicktime");
    });
    it("detects mov (ftypqt)", () => {
      const bytes = getBytes("a.ftypqt.mov");
      const [result] = filetypeinfo(bytes);
      expect(result).toBeDefined();
      expect(result.typename).toBe("mov");
      expect(result.extension).toBe("mov");
      expect(result.mime).toBe("video/quicktime");
    });
  });

  it("filetypeinfo", () => {
    const bytes = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    const result = filetypeinfo(bytes);
    expect(result).toHaveLength(2);
    expect(result[0]).toHaveProperty("typename");
  });

  it("filetypename", () => {
    const bytes = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    const result = filetypename(bytes);
    expect(result).toHaveLength(2);
    expect(result).toEqual(["png", "apng"]);
  });

  it("detects an ELF binary and not RAR", () => {
    const bytes = [0x7f, 0x45, 0x4c, 0x46, 0x02, 0x01, 0x01, 0x00];
    const result = filetypename(bytes);
    expect(result).toEqual(["ELF"]);
  });

  it("filetypename failure", () => {
    const bytes = [0x89, 0x00, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    const result = filetypename(bytes);
    expect(result).toHaveLength(0);
    expect(result).toEqual([]);
  });

  it("does not match a signature longer than the input", () => {
    register("wildtail", ["0x77", "0x69", "0x6c", "0x64", "?", "?"]);
    const result = filetypename([0x77, 0x69, 0x6c, 0x64]);
    expect(result).not.toContain("wildtail");
  });

  it("matches a wildcard signature that shares a prefix with a specific-byte signature", () => {
    register("wildmid", ["0x57", "0x4d", "?", "0x43"]);
    register("specmid", ["0x57", "0x4d", "0x42", "0x44"]);
    expect(filetypename([0x57, 0x4d, 0x58, 0x43])).toContain("wildmid");
    expect(filetypename([0x57, 0x4d, 0x42, 0x43])).toContain("wildmid");
    expect(filetypename([0x57, 0x4d, 0x42, 0x44])).toContain("specmid");
    expect(filetypename([0x57, 0x4d, 0x42, 0x44])).not.toContain("wildmid");
  });

  it("filetypemime", () => {
    const bytes = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    const result = filetypemime(bytes);
    expect(result).toHaveLength(2);
    expect(result).toEqual(["image/png", "image/apng"]);
  });

  it("filetypemime not found", () => {
    const bytes = [0x89, 0x50, 0x00, 0x47, 0x00, 0x0a, 0x1a, 0x0a];
    const result = filetypemime(bytes);
    expect(result).toHaveLength(0);
    expect(result).toEqual([]);
  });

  it("filetypeextension", () => {
    const bytes = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    const result = filetypeextension(bytes);
    expect(result).toHaveLength(2);
    expect(result).toEqual(["png", "apng"]);
  });

  it("filetypeextension not found", () => {
    const bytes = [0x89, 0x50, 0x4e, 0x47, 0x00, 0x0a, 0x1a, 0x0a];
    const result = filetypeextension(bytes);
    expect(result).toHaveLength(0);
    expect(result).toEqual([]);
  });

  it("filetypeextension has no leading dot", () => {
    expect(filetypeextension(getBytes("a.json"))).toEqual(["json"]);
    expect(filetypeextension(getBytes("a_array.json"))).toEqual(["json"]);
    expect(filetypeextension(getBytes("a.ps"))).toEqual(["ps"]);
    expect(filetypeextension(getBytes("a.sqlite"))).toEqual([
      "sqlite",
      "sqlite3",
    ]);
    expect(filetypeextension([0x7f, 0x45, 0x4c, 0x46])).toEqual(["elf"]);
    expect(
      filetypeextension([0x52, 0x65, 0x63, 0x65, 0x69, 0x76, 0x65, 0x64, 0x3a])
    ).toEqual(["eml"]);
  });

  it("reports the same mime and extension for every Mach-O magic", () => {
    const expected = [
      {
        typename: "Mach-O",
        mime: "application/x-mach-binary",
        extension: "o",
      },
    ];
    expect(filetypeinfo([0xfe, 0xed, 0xfa, 0xce])).toEqual(expected);
    expect(filetypeinfo([0xfe, 0xed, 0xfa, 0xcf])).toEqual(expected);
    expect(filetypeinfo([0xce, 0xfa, 0xed, 0xfe])).toEqual(expected);
    expect(filetypeinfo([0xcf, 0xfa, 0xed, 0xfe])).toEqual(expected);
  });

  it("detects utf8", () => {
    const file = getBytes("a.utf8");
    const result = filetypemime(file);
    expect(result).toContain("text/plain; charset=UTF-8");
  });

  it("detects utf16le", () => {
    const file = getBytes("a.utf16le");
    const result = filetypemime(file);
    expect(result).toContain("text/plain; charset=UTF-16LE");
  });

  it("detects utf16be", () => {
    const file = getBytes("a.utf16be");
    const result = filetypemime(file);
    expect(result).toContain("text/plain; charset=UTF-16BE");
  });

  it("detects json object", () => {
    const fileObj = getBytes("a.json");
    const fileArray = getBytes("a_array.json");
    const result = filetypemime(fileObj);
    const result2 = filetypemime(fileArray);
    expect(result).toContain("application/json");
    expect(result2).toContain("application/json");
  });

  it("detects srt", () => {
    const file = getBytes("a.srt");
    const result = filetypemime(file);
    expect(result).toContain("application/x-subrip");
  });

  it("detects vtt", () => {
    const file = getBytes("a.vtt");
    const result = filetypemime(file);
    expect(result).toContain("text/vtt");
  });

  it("detects jpeg (photoshop)", () => {
    // File created with Adobe Photoshop 2024 via "Save As" menu
    const file = getBytes("photoshop.jpg");
    const result = filetypemime(file);
    expect(result).toContain("image/jpeg");
  });

  it("detects jpeg (photoshop export)", () => {
    // File created with Adobe Photoshop 2024 via "Export As" menu
    const file = getBytes("photoshop-export.jpg");
    const result = filetypemime(file);
    expect(result).toContain("image/jpeg");
  });

  it("detects jpeg (png2jpg)", () => {
    // File created using https://png2jpg.com
    const file = getBytes("png2jpg.jpg");
    const result = filetypemime(file);
    expect(result).toContain("image/jpeg");
  });

  describe("add new custom types", () => {
    beforeAll(() => {
      register('customNoInfo', ["0xde", "0xad", "0xbe", "0xef"]);
      register('customMime', ["0x12", "0x34", "0x56", "0x78"], {
        mime: 'application/vnd-custom',
        extension: '.cust'
      });
      register('customOffset', ["0xab", "0xcb"], {
        mime: 'application/vnd-custom-offset',
        extension: '.custoff'
      }, 2);
    });

    it("detects customNoInfo file", () => {
      const bytes = [0xde, 0xad, 0xbe, 0xef, 0x00];
      const result = filetypeinfo(bytes);
      expect(result).toEqual(expect.arrayContaining([
        expect.objectContaining({
          "typename": "customNoInfo",
        })]
      ));
    });

    it("detects customMime file", () => {
      const bytes = [0x12, 0x34, 0x56, 0x78];
      const result = filetypeinfo(bytes);
      expect(result).toEqual(expect.arrayContaining([
        expect.objectContaining({
          "typename": "customMime",
          "mime": "application/vnd-custom",
          "extension": ".cust"
        })]
      ));
    });

    it("detects customOffset file", () => {
      const bytes = [0x12, 0x34, 0xab, 0xcb];
      const result = filetypeinfo(bytes);
      expect(result).toEqual(expect.arrayContaining([
        expect.objectContaining({
          "typename": "customOffset",
          "mime": "application/vnd-custom-offset",
          "extension": ".custoff"
        })]
      ));
    });
  })
  
  it("detects sqlite (SQLite 3 database file)", () => {
	  const file = getBytes("a.sqlite")
	  const result = filetypemime(file);
	  expect(result).toContain("application/vnd.sqlite3");
  });
  
  it("detects pdf (Libreoffice export)", () => {
    // File created using libreoffice writter export to pdf
    const file = getBytes("a.pdf");
    const result = filetypemime(file);
    expect(result).toContain("application/pdf");
  });

  it("detects a PDF prefixed with a UTF-8 byte order mark", () => {
    const file = [0xef, 0xbb, 0xbf, ...getBytes("a.pdf")];
    const result = filetypeinfo(file);

    expect(result).toEqual([
      {
        typename: "pdf",
        mime: "application/pdf",
        extension: "pdf",
      },
    ]);
  });

  it("detects a BOM prefixed PDF passed as a Uint8Array", () => {
    const file = Uint8Array.from([0xef, 0xbb, 0xbf, ...getBytes("a.pdf")]);
    const result = filetypemime(file);

    expect(result).toContain("application/pdf");
  });

  it("does not detect a bare UTF-8 byte order mark as a pdf", () => {
    expect(filetypename([0xef, 0xbb, 0xbf])).not.toContain("pdf");
  });

  it("does not detect a BOM prefixed non-pdf as a pdf", () => {
    // UTF-8 BOM followed by "hello" - text, not a pdf. The BOM alone must not be
    // enough to claim the type.
    const file = [0xef, 0xbb, 0xbf, 0x68, 0x65, 0x6c, 0x6c, 0x6f];

    expect(filetypename(file)).not.toContain("pdf");
  });

  it("does not detect a truncated BOM prefixed pdf signature", () => {
    // BOM plus "%PD" - the signature is cut short, so nothing matches yet.
    const file = [0xef, 0xbb, 0xbf, 0x25, 0x50, 0x44];

    expect(filetypename(file)).not.toContain("pdf");
  });

  it("does not detect a pdf whose BOM is preceded by other bytes", () => {
    // The BOM only counts at the very start of the file.
    const file = [0x00, 0xef, 0xbb, 0xbf, ...getBytes("a.pdf")];

    expect(filetypename(file)).not.toContain("pdf");
  });

  it("detects both types of a file matching at an offset and at offset 0", () => {
    // A PDF carrying a tar header at offset 257 is still a PDF. Reporting only the
    // offset match would hide the pdf from anyone validating against an allowlist.
    const file = getBytes("a.pdf");
    while (file.length < 512) file.push(0x00);
    [0x75, 0x73, 0x74, 0x61, 0x72, 0x00, 0x30, 0x30].forEach(
      (byte, i) => (file[257 + i] = byte)
    );

    const result = filetypename(file);
    expect(result).toContain("tar");
    expect(result).toContain("pdf");
  });

  it("detects types matching at more than one offset", () => {
    const file = new Array(4200).fill(0x00);
    [0x66, 0x74, 0x79, 0x70].forEach((byte, i) => (file[4 + i] = byte)); // mp4
    [0x44, 0x49, 0x43, 0x4d].forEach((byte, i) => (file[128 + i] = byte)); // dcm

    const result = filetypename(file);
    expect(result).toContain("mp4");
    expect(result).toContain("dcm");
  });

  it("does not hand out the internal match objects", () => {
    const bytes = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    const first = filetypeinfo(bytes);
    first[0].mime = "mutated/by-caller";

    expect(filetypeinfo(bytes)[0].mime).toBe("image/png");
  });

  it("reports a signature registered twice only once", () => {
    register("twice", ["0xe1", "0xe2"], { mime: "x/twice" });
    register("twice", ["0xe1", "0xe2"], { mime: "x/twice" });

    expect(filetypename([0xe1, 0xe2])).toEqual(["twice"]);
  });

  it("detects poscript (pdf2ps)", () => {
    // File created using pdf2ps from https://www.ghostscript.com
    const file = getBytes("a.ps");
    const result = filetypemime(file);
    expect(result).toContain("application/postscript");
  });

  it("detects svg", () => {
    // File created using https://png2jpg.com
    const file = getBytes("a.svg");
    const result = filetypemime(file);
    expect(result).toContain("image/svg+xml");
  });

  it("detects avif", () => {
    // File created using avifenc on a.apng
    const file = getBytes("a.avif");
    const result = filetypemime(file);
    expect(result).toContain("image/avif");
  });

  it("detects aac", () => {
    // File created using FFmpeg on a.ogg
    const file = getBytes("a.aac");
    const result = filetypemime(file);
    expect(result).toContain("audio/aac");
  });
  
  it("detects flac", () => {
    // File created using FFmpeg on a.ogg
    const file = getBytes("a.flac");
    const result = filetypemime(file);
    expect(result).toContain("audio/flac");
  });

  it("builds the pattern tree lazily on first use", () => {
    jest.isolateModules(() => {
      const treeModule = require("./model/tree");
      const spy = jest.spyOn(treeModule, "createComplexNode");
      const fresh = require("./index");

      expect(spy).not.toHaveBeenCalled();
      expect(
        fresh.filetypename([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
      ).toEqual(["png", "apng"]);
      const callsAfterFirst = spy.mock.calls.length;
      expect(callsAfterFirst).toBeGreaterThan(0);

      fresh.filetypename([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      expect(spy).toHaveBeenCalledTimes(callsAfterFirst);
      spy.mockRestore();
    });
  });

  it("initializes built-in types when register is called before detection", () => {
    jest.isolateModules(() => {
      const fresh = require("./index");
      fresh.register("earlyCustom", ["0xaa", "0xbb", "0xcc", "0xdd"]);

      expect(fresh.filetypename([0xaa, 0xbb, 0xcc, 0xdd])).toEqual([
        "earlyCustom",
      ]);
      expect(
        fresh.filetypename([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
      ).toEqual(["png", "apng"]);
    });
  });

  it("validates and copies arguments passed to register before detection", () => {
    jest.isolateModules(() => {
      const fresh = require("./index");
      expect(() => fresh.register("bad", [0xaa])).toThrow();

      const sig = ["0xaa", "0xbb", "0xcc", "0xdd"];
      const info = { mime: "application/x-test", extension: "tst" };
      fresh.register("mutatedCustom", sig, info);
      sig[0] = "0x00";
      info.mime = "application/x-changed";

      expect(fresh.filetypeinfo([0xaa, 0xbb, 0xcc, 0xdd])).toEqual([
        {
          typename: "mutatedCustom",
          mime: "application/x-test",
          extension: "tst",
        },
      ]);
    });
  });

  describe("svg with XML prolog or DOCTYPE", () => {
    const toBytes = (text: string) => [...Buffer.from(text)];

    it("detects svg with <?xml and <!DOCTYPE svg", () => {
      const svg =
        '<?xml version="1.0" standalone="no"?>\n' +
        '<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">\n\n' +
        '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"></svg>';
      expect(filetypemime(toBytes(svg))).toEqual([
        "image/svg+xml",
        "application/xml",
      ]);
    });

    it("detects svg with <?xml and comment", () => {
      const svg = '<?xml version="1.0"?>\n<!-- generated -->\n<svg></svg>';
      expect(filetypemime(toBytes(svg))).toEqual([
        "image/svg+xml",
        "application/xml",
      ]);
    });

    it("detects svg with UTF-8 BOM first", () => {
      const svg = [0xef, 0xbb, 0xbf, ...toBytes("<svg></svg>")];
      expect(filetypemime(svg)).toEqual([
        "image/svg+xml",
        "text/plain; charset=UTF-8",
      ]);
    });

    it("detects svg with only <!DOCTYPE svg", () => {
      const svg = '<!DOCTYPE svg>\n<svg xmlns="http://www.w3.org/2000/svg"/>';
      expect(filetypemime(toBytes(svg))).toEqual(["image/svg+xml"]);
    });

    it("does not detect non-svg xml or html containing inline svg", () => {
      const xml = '<?xml version="1.0"?><root><svg/></root>';
      const html = "<!DOCTYPE html><html><body><svg></svg></body></html>";
      expect(filetypemime(toBytes(xml))).toEqual(["application/xml"]);
      expect(filetypemime(toBytes(html))).toEqual([]);
      expect(filetypemime(toBytes("<SVG></SVG>"))).toEqual([]);
      expect(filetypemime(toBytes("<!doctype svg><svg/>"))).toEqual([]);
      expect(
        filetypemime([
          ...toBytes('<?xml version="1.0"?>'),
          0xa0,
          ...toBytes("<svg/>"),
        ])
      ).toEqual(["application/xml"]);
    });
  });

  describe("signature false positives", () => {
    const toBytes = (text: string) => [...Buffer.from(text)];

    it("detects text BOMs as txt and not class", () => {
      expect(filetypename([0xef, 0xbb, 0xbf, ...toBytes("hello")])).toEqual([
        "txt",
      ]);
      expect(filetypename([0xff, 0xfe, 0x68, 0x00, 0x69, 0x00])).toEqual([
        "txt",
      ]);
      expect(
        filetypename([0xff, 0xfe, 0x00, 0x00, 0x68, 0x00, 0x00, 0x00])
      ).toEqual(["txt"]);
    });

    it("detects Java class and Mach-O binaries separately", () => {
      expect(
        filetypename([0xca, 0xfe, 0xba, 0xbe, 0x00, 0x00, 0x00, 0x41])
      ).toEqual(["class"]);
      expect(
        filetypename([0xfe, 0xed, 0xfa, 0xce, 0x00, 0x00, 0x00, 0x07])
      ).toEqual(["Mach-O"]);
      expect(
        filetypename([0xfe, 0xed, 0xfa, 0xcf, 0x01, 0x00, 0x00, 0x07])
      ).toEqual(["Mach-O"]);
      expect(
        filetypename([0xce, 0xfa, 0xed, 0xfe, 0x07, 0x00, 0x00, 0x00])
      ).toEqual(["Mach-O"]);
      expect(
        filetypename([0xcf, 0xfa, 0xed, 0xfe, 0x07, 0x00, 0x00, 0x01])
      ).toEqual(["Mach-O"]);
    });

    it("detects MPEG transport streams without matching text starting with G", () => {
      expect(filetypename(toBytes("GET /index.html HTTP/1.1"))).toEqual([]);
      expect(filetypename(toBytes("Git 2.19 Release Notes"))).toEqual([]);
      expect(filetypename([0x00, 0x00, 0x01, 0xba])).toContain("mpeg");
      expect(filetypename([0x00, 0x00, 0x01, 0xb3])).toContain("mpeg");

      const ts = new Uint8Array(564);
      ts[0] = 0x47;
      ts[188] = 0x47;
      ts[376] = 0x47;
      expect(filetypeinfo(ts)).toEqual([
        { typename: "mpeg", mime: "video/mpeg", extension: "mpeg" },
      ]);

      const gifWithSyncBytes = new Uint8Array(564);
      gifWithSyncBytes.set([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]);
      gifWithSyncBytes[188] = 0x47;
      gifWithSyncBytes[376] = 0x47;
      expect(filetypename(gifWithSyncBytes)).toEqual(["gif"]);
    });

    it("distinguishes ar archives from deb packages", () => {
      expect(filetypename(toBytes("!<arch>\nhello.txt/      "))).toEqual([
        "ar",
      ]);
      expect(filetypename(toBytes("!<arch>\ndebian-binary   "))).toEqual([
        "deb",
      ]);
      expect(filetypemime(toBytes("!<arch>\ndebian-binary   "))).toEqual([
        "application/vnd.debian.binary-package",
      ]);
    });

    it("detects LZ4 frames as lz2 and lz4", () => {
      const lz4 = [0x04, 0x22, 0x4d, 0x18, 0x64, 0x40, 0xa7];
      expect(filetypename(lz4)).toEqual(["lz2", "lz4"]);
      expect(filetypemime(lz4)).toEqual(["application/x-lz4"]);
      expect(filetypeextension(lz4)).toEqual(["lz4"]);
    });

    it("detects 3GP and 3G2 by their ftyp brand at offset 4", () => {
      const threeGp = [
        0x00, 0x00, 0x00, 0x14, 0x66, 0x74, 0x79, 0x70, 0x33, 0x67, 0x70, 0x34,
      ];
      expect(filetypemime(threeGp)).toEqual(["video/3gpp"]);
      expect(filetypeextension(threeGp)).toEqual(["3gp"]);
      expect(filetypename(threeGp)).not.toContain("mp4");

      const threeG2 = [
        0x00, 0x00, 0x00, 0x14, 0x66, 0x74, 0x79, 0x70, 0x33, 0x67, 0x32, 0x61,
      ];
      expect(filetypemime(threeG2)).toEqual(["video/3gpp2"]);
      expect(filetypeextension(threeG2)).toEqual(["3g2"]);
      expect(filetypename(threeG2)).not.toContain("mp4");
    });

    it("detects 10-bit HEIC (heix brand) without misidentifying as mp4", () => {
      const heix = [
        0x00, 0x00, 0x00, 0x24, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x78,
        0x00, 0x00, 0x00, 0x00,
      ];
      expect(filetypemime(heix)).toEqual(["image/heif"]);
      expect(filetypeextension(heix)).toEqual(["heic"]);
      expect(filetypename(heix)).toContain("heif");
      expect(filetypename(heix)).not.toContain("mp4");
    });

    it("detects still and animated AVIF without misidentifying as mp4", () => {
      const still = getBytes("a.avif");
      expect(filetypemime(still)).toEqual(["image/avif"]);
      expect(filetypename(still)).toContain("avif");
      expect(filetypename(still)).not.toContain("mp4");

      const sequence = [
        0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69, 0x73,
      ];
      expect(filetypemime(sequence)).toEqual(["image/avif"]);
      expect(filetypeextension(sequence)).toEqual(["avif"]);
      expect(filetypename(sequence)).toContain("avif");
      expect(filetypename(sequence)).not.toContain("mp4");

      const truncated = [
        0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69,
      ];
      expect(filetypemime(truncated)).toEqual(["video/mp4"]);
      expect(filetypename(truncated)).toContain("mp4");
    });

    it("detects EOT fonts by version at offset 8 and little-endian magic at offset 34 without matching PL text", () => {
      const makeEot = (version: number[]) => {
        const header = new Array(36).fill(0x00);
        header.splice(0, 4, 0x40, 0x10, 0x00, 0x00); // EOTSize
        header.splice(4, 4, 0x00, 0x10, 0x00, 0x00); // FontDataSize
        header.splice(8, 4, ...version); // Version (LE)
        header.splice(28, 4, 0x90, 0x01, 0x00, 0x00); // Weight = 400 (LE)
        header.splice(34, 2, 0x4c, 0x50); // MagicNumber 0x504C (LE)
        return header;
      };

      const expected = [
        {
          typename: "eot",
          mime: "application/vnd.ms-fontobject",
          extension: "eot",
        },
      ];

      expect(filetypeinfo(makeEot([0x00, 0x00, 0x01, 0x00]))).toEqual(expected);
      expect(filetypeinfo(makeEot([0x01, 0x00, 0x02, 0x00]))).toEqual(expected);
      expect(filetypeinfo(makeEot([0x02, 0x00, 0x02, 0x00]))).toEqual(expected);

      expect(filetypename(toBytes("PLEASE READ THIS"))).toEqual([]);
      expect(
        filetypename(toBytes("0123456789012345678901234567890123LP"))
      ).toEqual([]);
      expect(
        filetypename(makeEot([0x01, 0x00, 0x02, 0x00]).slice(0, 35))
      ).toEqual([]);

      const wrongByteOrder = makeEot([0x01, 0x00, 0x02, 0x00]);
      wrongByteOrder[34] = 0x50;
      wrongByteOrder[35] = 0x4c;
      expect(filetypename(wrongByteOrder)).toEqual([]);
    });
  });

  it("detects pcap captures in microsecond and nanosecond byte orders", () => {
    const expected = [
      {
        typename: "pcap",
        mime: "application/vnd.tcpdump.pcap",
        extension: "pcap",
      },
    ];
    expect(filetypeinfo([0xd4, 0xc3, 0xb2, 0xa1, 0x02, 0x00])).toEqual(
      expected
    );
    expect(filetypeinfo([0xa1, 0xb2, 0xc3, 0xd4, 0x00, 0x02])).toEqual(
      expected
    );
    expect(filetypeinfo([0x4d, 0x3c, 0xb2, 0xa1, 0x02, 0x00])).toEqual(
      expected
    );
    expect(filetypeinfo([0xa1, 0xb2, 0x3c, 0x4d, 0x00, 0x02])).toEqual(
      expected
    );
  });

  it("detects CRC-protected MP3 files without an ID3 tag", () => {
    const header = [0xff, 0xfa, 0x50, 0xc4, 0xad, 0x82, 0x00, 0x03];
    expect(filetypeinfo(header)).toEqual([
      { typename: "mp3", mime: "audio/mpeg", extension: "mp3" },
    ]);
  });

  it("detects cfbf containers with doc, xls, ppt, msg, and msi", () => {
    const cfbf = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
    expect(filetypeinfo(cfbf)).toEqual([
      { typename: "doc", mime: "application/msword", extension: "doc" },
      {
        typename: "xls",
        mime: "application/vnd.ms-excel",
        extension: "xls",
      },
      {
        typename: "ppt",
        mime: "application/vnd.ms-powerpoint",
        extension: "ppt",
      },
      {
        typename: "msg",
        mime: "application/vnd.ms-outlook",
        extension: "msg",
      },
      { typename: "msi", mime: "application/x-msi", extension: "msi" },
      { typename: "cfbf", mime: "application/x-cfb", extension: "cfb" },
    ]);
    expect(filetypeextension(cfbf)).toEqual([
      "doc",
      "xls",
      "ppt",
      "msg",
      "msi",
      "cfb",
    ]);
    expect(filetypemime(cfbf)).toEqual([
      "application/msword",
      "application/vnd.ms-excel",
      "application/vnd.ms-powerpoint",
      "application/vnd.ms-outlook",
      "application/x-msi",
      "application/x-cfb",
    ]);
  });
});
