/**
 * @file GVariant's text format as `gdbus` prints it, read into plain JavaScript values: strings
 * (single or double quoted, with escapes), numbers (including the typed literals `uint16 76`,
 * `byte 0x10`, `int16 -60`), `true`/`false`, arrays, dictionaries, variants and tuples, and the
 * `@a{sv} {}` / `@as []` type annotations around a value, and byte strings (`b'\200\001'`) as
 * arrays of their bytes. A dictionary becomes an object whose keys
 * are the printed keys (an object path, a UUID, a number in decimal). A variant's payload is the
 * value itself, and a tuple is an array.
 */

const TYPE_WORDS = [
  "boolean",
  "byte",
  "int16",
  "uint16",
  "int32",
  "uint32",
  "int64",
  "uint64",
  "handle",
  "double",
  "string",
  "objectpath",
  "signature",
];

const isTypeWord = (word: string): boolean => {
  for (const type of TYPE_WORDS) if (type === word) return true;
  return false;
};

const isSpace = (char: string): boolean => char === " " || char === "\t" || char === "\n" || char === "\r";

const isDigit = (char: string): boolean => char >= "0" && char <= "9";

const isNameStart = (char: string): boolean =>
  (char >= "a" && char <= "z") || (char >= "A" && char <= "Z") || char === "_";

const isNamePart = (char: string): boolean => isNameStart(char) || isDigit(char);

const hexValue = (char: string): number => {
  if (char >= "0" && char <= "9") return char.charCodeAt(0) - 48;
  if (char >= "a" && char <= "f") return char.charCodeAt(0) - 87;
  if (char >= "A" && char <= "F") return char.charCodeAt(0) - 55;
  return -1;
};

class Parser {
  text: string;
  at = 0;

  constructor(text: string) {
    this.text = text;
  }

  private fail(what: string): never {
    throw new Error(what + " at " + String(this.at));
  }

  private peek(): string {
    return this.at < this.text.length ? (this.text[this.at] as string) : "";
  }

  private skipSpace(): void {
    while (this.at < this.text.length && isSpace(this.peek())) this.at += 1;
  }

  private expect(char: string): void {
    this.skipSpace();
    if (this.peek() !== char) this.fail("expected " + char);
    this.at += 1;
  }

  value(): unknown {
    this.skipSpace();
    const char = this.peek();
    if (char === "") this.fail("unexpected end");
    if (char === "'" || char === '"') return this.string(char);
    if (char === "b" && (this.text[this.at + 1] === "'" || this.text[this.at + 1] === '"')) return this.bytes();
    if (char === "[") return this.array();
    if (char === "{") return this.dictionary();
    if (char === "(") return this.tuple();
    if (char === "<") return this.variant();
    if (char === "@") return this.annotation();
    if (char === "-" || char === "+" || isDigit(char)) return this.number();
    if (isNameStart(char)) return this.word();
    this.fail("unexpected " + char);
  }

  private string(quote: string): string {
    this.at += 1;
    let out = "";
    for (;;) {
      if (this.at >= this.text.length) this.fail("unterminated string");
      const char = this.peek();
      this.at += 1;
      if (char === quote) return out;
      if (char !== "\\") {
        out += char;
        continue;
      }
      if (this.at >= this.text.length) this.fail("unterminated escape");
      const escape = this.peek();
      this.at += 1;
      if (escape === "n") out += "\n";
      else if (escape === "t") out += "\t";
      else if (escape === "r") out += "\r";
      else if (escape === "b") out += "\b";
      else if (escape === "f") out += "\f";
      else if (escape === "u") out += this.unicode(4);
      else if (escape === "x") out += this.unicode(2);
      else out += escape;
    }
  }

  /**
   * A byte string, `b'\200\001'`, which gdbus prints for a byte array that reads as text (BlueZ's
   * codec capabilities): its bytes, octal escapes and C's single-letter ones read.
   */
  private bytes(): number[] {
    this.at += 1;
    const quote = this.peek();
    this.at += 1;
    const out: number[] = [];
    for (;;) {
      if (this.at >= this.text.length) this.fail("unterminated byte string");
      const char = this.peek();
      this.at += 1;
      if (char === quote) return out;
      if (char !== "\\") {
        out.push(char.charCodeAt(0) & 0xff);
        continue;
      }
      if (this.at >= this.text.length) this.fail("unterminated escape");
      const escape = this.peek();
      if (escape >= "0" && escape <= "7") {
        let value = 0;
        for (let i = 0; i < 3 && this.peek() >= "0" && this.peek() <= "7"; i += 1) {
          value = value * 8 + (this.peek().charCodeAt(0) - 48);
          this.at += 1;
        }
        out.push(value & 0xff);
        continue;
      }
      this.at += 1;
      if (escape === "n") out.push(10);
      else if (escape === "t") out.push(9);
      else if (escape === "r") out.push(13);
      else if (escape === "b") out.push(8);
      else if (escape === "f") out.push(12);
      else if (escape === "a") out.push(7);
      else if (escape === "v") out.push(11);
      else out.push(escape.charCodeAt(0) & 0xff);
    }
  }

  private unicode(digits: number): string {
    let code = 0;
    for (let i = 0; i < digits; i += 1) {
      const value = hexValue(this.peek());
      if (value < 0) this.fail("expected a hex digit");
      code = code * 16 + value;
      this.at += 1;
    }
    return String.fromCharCode(code);
  }

  private number(): number {
    const start = this.at;
    if (this.peek() === "-" || this.peek() === "+") this.at += 1;
    if (this.peek() === "0" && (this.text[this.at + 1] === "x" || this.text[this.at + 1] === "X")) {
      this.at += 2;
      let value = 0;
      let found = false;
      while (hexValue(this.peek()) >= 0) {
        value = value * 16 + hexValue(this.peek());
        this.at += 1;
        found = true;
      }
      if (!found) this.fail("expected a hex number");
      const sign = this.text[start] === "-" ? -1 : 1;
      return sign * value;
    }
    while (isDigit(this.peek())) this.at += 1;
    if (this.peek() === ".") {
      this.at += 1;
      while (isDigit(this.peek())) this.at += 1;
    }
    if (this.peek() === "e" || this.peek() === "E") {
      this.at += 1;
      if (this.peek() === "-" || this.peek() === "+") this.at += 1;
      while (isDigit(this.peek())) this.at += 1;
    }
    const text = this.text.slice(start, this.at);
    const value = Number(text);
    if (!Number.isFinite(value)) this.fail("bad number");
    return value;
  }

  private word(): unknown {
    const start = this.at;
    while (isNamePart(this.peek())) this.at += 1;
    const word = this.text.slice(start, this.at);
    if (word === "true") return true;
    if (word === "false") return false;
    if (word === "nothing") return null;
    if (isTypeWord(word)) {
      this.skipSpace();
      const char = this.peek();
      if (char === "'" || char === '"') return this.string(char);
      return this.number();
    }
    this.fail("unknown word " + word);
  }

  private annotation(): unknown {
    this.at += 1;
    while (this.at < this.text.length && !isSpace(this.peek())) this.at += 1;
    return this.value();
  }

  private array(): unknown[] {
    this.at += 1;
    const out: unknown[] = [];
    this.skipSpace();
    if (this.peek() === "]") {
      this.at += 1;
      return out;
    }
    for (;;) {
      out.push(this.value());
      this.skipSpace();
      if (this.peek() === ",") {
        this.at += 1;
        this.skipSpace();
        if (this.peek() === "]") {
          this.at += 1;
          return out;
        }
        continue;
      }
      this.expect("]");
      return out;
    }
  }

  private dictionary(): Record<string, unknown> {
    this.at += 1;
    const out: Record<string, unknown> = {};
    this.skipSpace();
    if (this.peek() === "}") {
      this.at += 1;
      return out;
    }
    for (;;) {
      const key = this.value();
      this.expect(":");
      out[String(key)] = this.value();
      this.skipSpace();
      if (this.peek() === ",") {
        this.at += 1;
        this.skipSpace();
        if (this.peek() === "}") {
          this.at += 1;
          return out;
        }
        continue;
      }
      this.expect("}");
      return out;
    }
  }

  private tuple(): unknown[] {
    this.at += 1;
    const out: unknown[] = [];
    this.skipSpace();
    if (this.peek() === ")") {
      this.at += 1;
      return out;
    }
    for (;;) {
      out.push(this.value());
      this.skipSpace();
      if (this.peek() === ",") {
        this.at += 1;
        this.skipSpace();
        if (this.peek() === ")") {
          this.at += 1;
          return out;
        }
        continue;
      }
      this.expect(")");
      return out;
    }
  }

  private variant(): unknown {
    this.expect("<");
    const value = this.value();
    this.expect(">");
    return value;
  }
}

/** Parse one GVariant text value; throws on text that does not parse. */
export const parseGVariant = (text: string): unknown => {
  const parser = new Parser(text);
  return parser.value();
};
